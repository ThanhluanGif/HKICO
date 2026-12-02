import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  reportFirestoreListenerError,
} from '../firebase';
import {
  ChatConversation,
  ChatMediaType,
  ChatMessage,
  ClassGroup,
  ConversationType,
  CourseSubject,
  PermissionRequestCategory,
  PermissionRequestStatus,
  UserRole,
} from '../types/exam';
import {
  BLUEPRINT_LIMITS,
  isSuperadminRole,
  normalizeClassCode,
  normalizeSubject,
  sanitizeId,
  sanitizeNonEmptyId,
  SUPERADMIN_ACTOR_ID,
  validateChatMessageInput,
} from '../utils/accountValidation';
import {
  buildLastMessagePreview,
  ChatMediaPayload,
  validateChatMediaPayload,
} from '../utils/chatMedia';
import {
  canRecallMessageForEveryone,
  canShareMessage,
  composeForwardedMessageText,
  RECALLED_MESSAGE_PREVIEW_TEXT,
} from '../utils/chatMessageActions';

export const TEACHERS_LOUNGE_CONVERSATION_ID = 'TEACHERS_LOUNGE';

function normalizeMessagingRole(role: UserRole | 'admin' | string): UserRole {
  if (isSuperadminRole(role as UserRole | 'admin')) return 'superadmin';
  if (role === 'teacher') return 'teacher';
  return 'student';
}

/** Translates Firestore messaging exceptions into actionable Vietnamese messages. */
export function formatMessagingError(
  error: unknown,
  actionLabel?: string,
  meta?: { conversationId?: string; actorId?: string }
): string {
  const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = `${code} ${raw}`.toLowerCase();
  const actionPrefix = actionLabel ? `Không thể ${actionLabel}` : 'Không thể thao tác với kênh Tin nhắn';

  if (lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
    console.error('Messaging permission-denied details:', {
      action: actionLabel ?? 'messaging',
      code,
      message: raw,
      conversationId: meta?.conversationId ?? null,
      actorId: meta?.actorId ?? null,
      authUid: auth.currentUser?.uid ?? null,
      authEmail: auth.currentUser?.email ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
    });
    return `${actionPrefix}: tài khoản hiện tại chưa được cấp quyền hoặc dữ liệu đính kèm không đúng chuẩn bảo mật. Vui lòng thử tải lại trang hoặc đăng nhập lại.`;
  }
  if (lower.includes('unavailable') || lower.includes('network')) {
    return 'Không thể kết nối máy chủ tin nhắn. Vui lòng kiểm tra kết nối mạng và thử lại.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return 'Hệ thống tin nhắn tạm thời quá tải hạn mức trong ngày. Vui lòng thử lại sau.';
  }
  return raw ? `${actionPrefix}: ${raw}` : `${actionPrefix}.`;
}

async function safeGetExistingConversation(
  convRef: ReturnType<typeof doc>
): Promise<ChatConversation | null> {
  try {
    const snap = await getDoc(convRef);
    if (snap.exists()) {
      return mapConversation(snap.id, snap.data() as Record<string, unknown>);
    }
    return null;
  } catch (error) {
    const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    if (code.includes('permission-denied') || msg.includes('insufficient permissions')) {
      throw error;
    }
    return null;
  }
}

export function getClassGroupConversationId(classId: string): string {
  return `CLASS_${normalizeClassCode(classId)}`;
}

export function getDirectConversationId(
  type: 'student_teacher' | 'teacher_superadmin' | 'teacher_teacher',
  actorA: string,
  actorB: string
): string {
  const a = sanitizeId(actorA);
  const b = sanitizeId(actorB);
  const [first, second] = a <= b ? [a, b] : [b, a];
  const prefix =
    type === 'student_teacher'
      ? 'ST'
      : type === 'teacher_superadmin'
      ? 'TS'
      : 'TT';
  return sanitizeId(`${prefix}_${first}_${second}`);
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function mapTimestampRecord(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v instanceof Timestamp) {
      out[k] = v.toDate().toISOString();
    } else if (typeof v === 'string') {
      out[k] = v;
    }
  }
  return out;
}

function mapStringRecord(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string') out[k] = v;
  }
  return out;
}

function mapConversation(id: string, data: Record<string, unknown>): ChatConversation {
  const typeRaw = String(data.type ?? 'student_teacher');
  const type: ConversationType =
    typeRaw === 'class_group' ||
    typeRaw === 'teacher_superadmin' ||
    typeRaw === 'teacher_teacher' ||
    typeRaw === 'teacher_lounge'
      ? typeRaw
      : 'student_teacher';
  const subjRaw = String(data.subject ?? '');
  const subject: '' | CourseSubject =
    subjRaw === 'scratch' || subjRaw === 'blockly' || subjRaw === 'python'
      ? subjRaw
      : '';
  const reqCatRaw = String(data.requestCategory ?? '');
  const requestCategory: PermissionRequestCategory =
    reqCatRaw === 'subject_access' ||
    reqCatRaw === 'class_approval' ||
    reqCatRaw === 'student_quota' ||
    reqCatRaw === 'general'
      ? reqCatRaw
      : '';
  const reqStatusRaw = String(data.requestStatus ?? '');
  const requestStatus: PermissionRequestStatus =
    reqStatusRaw === 'pending' ||
    reqStatusRaw === 'approved' ||
    reqStatusRaw === 'resolved' ||
    reqStatusRaw === 'rejected'
      ? reqStatusRaw
      : '';

  return {
    id,
    type,
    title: String(data.title ?? 'Cuộc trò chuyện'),
    classId: String(data.classId ?? ''),
    subject,
    participantIds: Array.isArray(data.participantIds)
      ? data.participantIds.map((x) => String(x))
      : [],
    participantLabels: mapStringRecord(data.participantLabels),
    lastMessageText: String(data.lastMessageText ?? ''),
    lastMessageAt: data.lastMessageAt ? timestampToIso(data.lastMessageAt) : null,
    lastSenderId: String(data.lastSenderId ?? ''),
    lastSenderName: String(data.lastSenderName ?? ''),
    lastReadAtByParticipant: mapTimestampRecord(data.lastReadAtByParticipant),
    requestCategory,
    requestStatus,
    createdByActorId: String(data.createdByActorId ?? ''),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapChatMessage(id: string, data: Record<string, unknown>): ChatMessage {
  const roleRaw = String(data.senderRole ?? 'student');
  const senderRole: UserRole =
    roleRaw === 'superadmin' || roleRaw === 'admin'
      ? 'superadmin'
      : roleRaw === 'teacher'
      ? 'teacher'
      : 'student';
  const attType = String(data.attachmentType ?? '');
  const mediaTypeRaw = String(data.mediaType ?? '');
  const mediaType: ChatMediaType =
    mediaTypeRaw === 'image' || mediaTypeRaw === 'audio' ? mediaTypeRaw : '';
  return {
    id,
    conversationId: String(data.conversationId ?? ''),
    senderId: String(data.senderId ?? ''),
    senderRole,
    senderName: String(data.senderName ?? 'Người dùng'),
    text: String(data.text ?? ''),
    attachmentType:
      attType === 'question' || attType === 'permission_request' ? attType : '',
    attachmentLabel: String(data.attachmentLabel ?? ''),
    attachmentQuestionId: String(data.attachmentQuestionId ?? ''),
    ...(mediaType
      ? {
          mediaType,
          mediaDataUrl: String(data.mediaDataUrl ?? ''),
          mediaMimeType: String(data.mediaMimeType ?? ''),
          mediaDurationSec:
            typeof data.mediaDurationSec === 'number' ? data.mediaDurationSec : 0,
          mediaFileName: String(data.mediaFileName ?? ''),
        }
      : {}),
    isRecalled: data.isRecalled === true,
    recalledAt: data.recalledAt ? timestampToIso(data.recalledAt) : null,
    recalledById: typeof data.recalledById === 'string' ? data.recalledById : undefined,
    recalledByName: typeof data.recalledByName === 'string' ? data.recalledByName : undefined,
    deletedForActorIds: Array.isArray(data.deletedForActorIds)
      ? data.deletedForActorIds.map((x) => String(x))
      : [],
    forwardedFromName:
      typeof data.forwardedFromName === 'string' && data.forwardedFromName.trim()
        ? data.forwardedFromName.trim()
        : undefined,
    forwardedFromMessageId:
      typeof data.forwardedFromMessageId === 'string' && data.forwardedFromMessageId.trim()
        ? data.forwardedFromMessageId.trim()
        : undefined,
    createdAt: timestampToIso(data.createdAt),
  };
}

export function isConversationUnread(
  conv: ChatConversation,
  actorId: string
): boolean {
  if (!conv.lastMessageAt || !conv.lastSenderId) return false;
  if (conv.lastSenderId === actorId) return false;
  const lastRead = conv.lastReadAtByParticipant[actorId];
  if (!lastRead) return true;
  return conv.lastMessageAt > lastRead;
}

export function subscribeActorConversations(params: {
  actorId: string;
  role: UserRole;
  studentClassId?: string;
  teacherClassIds?: string[];
  onData: (conversations: ChatConversation[]) => void;
}): () => void {
  const { actorId, studentClassId, teacherClassIds, onData } = params;
  const role = normalizeMessagingRole(params.role);
  if (!actorId) {
    onData([]);
    return () => {};
  }

  const directMap = new Map<string, ChatConversation>();
  const docMap = new Map<string, ChatConversation>();

  const emitSorted = () => {
    const merged = new Map<string, ChatConversation>();
    for (const [k, v] of directMap.entries()) merged.set(k, v);
    for (const [k, v] of docMap.entries()) merged.set(k, v);
    const list = Array.from(merged.values()).sort((a, b) => {
      const ta = a.lastMessageAt || a.updatedAt;
      const tb = b.lastMessageAt || b.updatedAt;
      return tb.localeCompare(ta);
    });
    onData(list);
  };

  const unsubs: Array<() => void> = [];

  if (role === 'superadmin') {
    const qAll = query(
      collection(db, 'conversations'),
      orderBy('updatedAt', 'desc'),
      limit(100)
    );
    const unsubAll = onSnapshot(
      qAll,
      (snap) => {
        directMap.clear();
        for (const d of snap.docs) {
          directMap.set(d.id, mapConversation(d.id, d.data() as Record<string, unknown>));
        }
        emitSorted();
      },
      (error) => {
        reportFirestoreListenerError(error, OperationType.LIST, 'conversations');
      }
    );
    unsubs.push(unsubAll);
  } else {
    const qDirect = query(
      collection(db, 'conversations'),
      where('participantIds', 'array-contains', actorId),
      limit(80)
    );
    unsubs.push(
      onSnapshot(
        qDirect,
        (snap) => {
          directMap.clear();
          for (const d of snap.docs) {
            directMap.set(d.id, mapConversation(d.id, d.data() as Record<string, unknown>));
          }
          emitSorted();
        },
        (error) => {
          reportFirestoreListenerError(error, OperationType.LIST, 'conversations');
        }
      )
    );

    if (role === 'teacher') {
      unsubs.push(
        onSnapshot(
          doc(db, 'conversations', TEACHERS_LOUNGE_CONVERSATION_ID),
          (snap) => {
            if (snap.exists()) {
              docMap.set(
                snap.id,
                mapConversation(snap.id, snap.data() as Record<string, unknown>)
              );
            } else {
              docMap.delete(TEACHERS_LOUNGE_CONVERSATION_ID);
            }
            emitSorted();
          },
          () => {
            // Ignore if lounge doc not created yet
          }
        )
      );

      for (const rawCid of teacherClassIds ?? []) {
        const cid = normalizeClassCode(rawCid);
        if (!cid) continue;
        const convId = getClassGroupConversationId(cid);
        unsubs.push(
          onSnapshot(
            doc(db, 'conversations', convId),
            (snap) => {
              if (snap.exists()) {
                docMap.set(
                  snap.id,
                  mapConversation(snap.id, snap.data() as Record<string, unknown>)
                );
              } else {
                docMap.delete(convId);
              }
              emitSorted();
            },
            () => {
              // Ignore missing class group conversation
            }
          )
        );
      }
    }

    if (role === 'student' && studentClassId) {
      const convId = getClassGroupConversationId(studentClassId);
      unsubs.push(
        onSnapshot(
          doc(db, 'conversations', convId),
          (snap) => {
            if (snap.exists()) {
              docMap.set(
                snap.id,
                mapConversation(snap.id, snap.data() as Record<string, unknown>)
              );
            } else {
              docMap.delete(convId);
            }
            emitSorted();
          },
          () => {
            // Ignore if class group chat has not been initialized yet
          }
        )
      );
    }
  }

  return () => {
    for (const u of unsubs) u();
  };
}

export function subscribeConversationMessages(
  conversationId: string,
  onData: (messages: ChatMessage[]) => void,
  onError?: (errorVi: string) => void,
  options?: {
    actorId?: string;
    onMissingConversation?: (conversationId: string) => void;
  }
): () => void {
  const safeId = sanitizeNonEmptyId(conversationId);
  if (!safeId) {
    onData([]);
    return () => {};
  }
  const path = `conversations/${safeId}/messages`;
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(150));
  let disposed = false;
  const unsub = onSnapshot(
    q,
    (snap) => {
      const chronological = snap.docs
        .map((d) => mapChatMessage(d.id, d.data() as Record<string, unknown>))
        .reverse();
      onData(chronological);
    },
    (error) => {
      if (disposed || !auth.currentUser) return;
      const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
      const raw = error instanceof Error ? error.message.toLowerCase() : '';
      const isPermDenied =
        code.includes('permission-denied') || raw.includes('insufficient permissions');

      if (isPermDenied && options?.onMissingConversation) {
        void getDocFromServer(doc(db, 'conversations', safeId))
          .then((serverSnap) => {
            if (disposed || !auth.currentUser) return;
            if (!serverSnap.exists()) {
              options.onMissingConversation?.(safeId);
              return;
            }
            reportFirestoreListenerError(error, OperationType.LIST, path);
            onError?.(
              formatMessagingError(error, 'tải lịch sử tin nhắn', {
                conversationId: safeId,
                actorId: options?.actorId,
              })
            );
          })
          .catch(() => {
            if (disposed || !auth.currentUser) return;
            reportFirestoreListenerError(error, OperationType.LIST, path);
            onError?.(
              formatMessagingError(error, 'tải lịch sử tin nhắn', {
                conversationId: safeId,
                actorId: options?.actorId,
              })
            );
          });
        return;
      }

      reportFirestoreListenerError(error, OperationType.LIST, path);
      onError?.(
        formatMessagingError(error, 'tải lịch sử tin nhắn', {
          conversationId: safeId,
          actorId: options?.actorId,
        })
      );
    }
  );
  return () => {
    disposed = true;
    unsub();
  };
}

export async function ensureDirectConversation(params: {
  type: 'student_teacher' | 'teacher_superadmin' | 'teacher_teacher';
  actorId: string;
  actorLabel: string;
  peerId: string;
  peerLabel: string;
  title: string;
  classId?: string;
  subject?: '' | CourseSubject;
  requestCategory?: PermissionRequestCategory;
}): Promise<ChatConversation> {
  const safeActorId = sanitizeNonEmptyId(params.actorId);
  const safePeerId = sanitizeNonEmptyId(params.peerId);
  if (!safeActorId || !safePeerId) {
    throw new Error('Thiếu thông tin người gửi hoặc người nhận.');
  }
  if (safeActorId === safePeerId) {
    throw new Error('Không thể tự tạo cuộc trò chuyện 1-1 với chính mình.');
  }
  const convId = getDirectConversationId(params.type, safeActorId, safePeerId);
  const convRef = doc(db, 'conversations', convId);
  let existing: ChatConversation | null = null;
  try {
    existing = await safeGetExistingConversation(convRef);
  } catch (error) {
    console.error('ensureDirectConversation(getDoc) error:', {
      convId,
      type: params.type,
      actorId: safeActorId,
      peerId: safePeerId,
      error,
    });
    throw error;
  }
  if (existing) {
    return existing;
  }

  const participantIds = Array.from(new Set([safeActorId, safePeerId]));
  const participantLabels: Record<string, string> = {
    [safeActorId]: params.actorLabel.slice(0, 120),
    [safePeerId]: params.peerLabel.slice(0, 120),
  };

  const normalizedClassId = params.classId ? normalizeClassCode(params.classId) : '';
  const safeClassId = BLUEPRINT_LIMITS.classCodePattern.test(normalizedClassId)
    ? normalizedClassId
    : '';
  const safeSubject: '' | CourseSubject =
    params.subject === 'scratch' ||
    params.subject === 'blockly' ||
    params.subject === 'python'
      ? params.subject
      : '';

  const payload = {
    id: convId,
    type: params.type,
    title: params.title.trim().slice(0, 160) || 'Cuộc trò chuyện',
    classId: safeClassId,
    subject: safeSubject,
    participantIds,
    participantLabels,
    lastMessageText: '',
    lastMessageAt: null,
    lastSenderId: '',
    lastSenderName: '',
    lastReadAtByParticipant: {
      [safeActorId]: serverTimestamp(),
    },
    requestCategory: params.requestCategory ?? '',
    requestStatus: (params.requestCategory ? 'pending' : '') as PermissionRequestStatus,
    createdByActorId: safeActorId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(convRef, payload);
  } catch (error) {
    console.error('ensureDirectConversation(setDoc) error:', {
      convId,
      type: params.type,
      actorId: safeActorId,
      peerId: safePeerId,
      classId: safeClassId,
      subject: safeSubject,
      error,
    });
    throw error;
  }
  const nowIso = new Date().toISOString();
  return {
    id: convId,
    type: params.type,
    title: payload.title,
    classId: payload.classId,
    subject: payload.subject,
    participantIds,
    participantLabels,
    lastMessageText: '',
    lastMessageAt: null,
    lastSenderId: '',
    lastSenderName: '',
    lastReadAtByParticipant: { [safeActorId]: nowIso },
    requestCategory: payload.requestCategory,
    requestStatus: payload.requestStatus,
    createdByActorId: payload.createdByActorId,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function ensureClassGroupConversation(params: {
  classGroup: ClassGroup;
  actorId: string;
}): Promise<ChatConversation> {
  const safeActorId = sanitizeId(params.actorId);
  const safeClassId = normalizeClassCode(params.classGroup.classCode || params.classGroup.id);
  const convId = getClassGroupConversationId(safeClassId);
  const convRef = doc(db, 'conversations', convId);
  let existing: ChatConversation | null = null;
  try {
    existing = await safeGetExistingConversation(convRef);
  } catch (error) {
    console.error('ensureClassGroupConversation(getDoc) error:', {
      convId,
      classId: safeClassId,
      actorId: safeActorId,
      error,
    });
    throw error;
  }
  if (existing) {
    return existing;
  }

  const participantIds = params.classGroup.teacherId
    ? [sanitizeId(params.classGroup.teacherId)]
    : [];
  const participantLabels: Record<string, string> = params.classGroup.teacherId
    ? {
        [sanitizeId(params.classGroup.teacherId)]: params.classGroup.teacherName.slice(0, 120),
      }
    : {};

  const payload = {
    id: convId,
    type: 'class_group' as const,
    title: `Nhóm lớp ${safeClassId} · ${params.classGroup.className}`.slice(0, 160),
    classId: safeClassId,
    subject: normalizeSubject(params.classGroup.subject),
    participantIds,
    participantLabels,
    lastMessageText: '',
    lastMessageAt: null,
    lastSenderId: '',
    lastSenderName: '',
    lastReadAtByParticipant: {
      [safeActorId]: serverTimestamp(),
    },
    requestCategory: '' as const,
    requestStatus: '' as PermissionRequestStatus,
    createdByActorId: safeActorId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(convRef, payload);
  } catch (error) {
    console.error('ensureClassGroupConversation(setDoc) error:', {
      convId,
      classId: safeClassId,
      actorId: safeActorId,
      error,
    });
    throw error;
  }
  const nowIso = new Date().toISOString();
  return {
    id: convId,
    type: 'class_group',
    title: payload.title,
    classId: safeClassId,
    subject: payload.subject,
    participantIds,
    participantLabels,
    lastMessageText: '',
    lastMessageAt: null,
    lastSenderId: '',
    lastSenderName: '',
    lastReadAtByParticipant: { [safeActorId]: nowIso },
    requestCategory: '',
    requestStatus: '',
    createdByActorId: safeActorId,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function ensureTeachersLoungeConversation(
  actorId: string
): Promise<ChatConversation> {
  const safeActorId = sanitizeId(actorId);
  const convRef = doc(db, 'conversations', TEACHERS_LOUNGE_CONVERSATION_ID);
  let existing: ChatConversation | null = null;
  try {
    existing = await safeGetExistingConversation(convRef);
  } catch (error) {
    console.error('ensureTeachersLoungeConversation(getDoc) error:', {
      actorId: safeActorId,
      error,
    });
    throw error;
  }
  if (existing) {
    return existing;
  }

  const payload = {
    id: TEACHERS_LOUNGE_CONVERSATION_ID,
    type: 'teacher_lounge' as const,
    title: 'Phòng Giáo viên · Trao đổi chuyên môn HKICO',
    classId: '',
    subject: '' as const,
    participantIds: [SUPERADMIN_ACTOR_ID],
    participantLabels: {
      [SUPERADMIN_ACTOR_ID]: 'Superadmin HKICO',
    },
    lastMessageText: '',
    lastMessageAt: null,
    lastSenderId: '',
    lastSenderName: '',
    lastReadAtByParticipant: {
      [safeActorId]: serverTimestamp(),
    },
    requestCategory: '' as const,
    requestStatus: '' as PermissionRequestStatus,
    createdByActorId: safeActorId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(convRef, payload);
  } catch (error) {
    console.error('ensureTeachersLoungeConversation(setDoc) error:', {
      actorId: safeActorId,
      error,
    });
    throw error;
  }
  const nowIso = new Date().toISOString();
  return {
    id: TEACHERS_LOUNGE_CONVERSATION_ID,
    type: 'teacher_lounge',
    title: payload.title,
    classId: '',
    subject: '',
    participantIds: payload.participantIds,
    participantLabels: payload.participantLabels,
    lastMessageText: '',
    lastMessageAt: null,
    lastSenderId: '',
    lastSenderName: '',
    lastReadAtByParticipant: { [safeActorId]: nowIso },
    requestCategory: '',
    requestStatus: '',
    createdByActorId: payload.createdByActorId,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function sendChatMessage(params: {
  conversationId: string;
  senderId: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  attachmentType?: '' | 'question' | 'permission_request';
  attachmentLabel?: string;
  attachmentQuestionId?: string;
  media?: Partial<ChatMediaPayload> | null;
  forwardedFromName?: string;
  forwardedFromMessageId?: string;
  requestCategory?: PermissionRequestCategory;
  requestStatus?: PermissionRequestStatus;
}): Promise<{ ok: true; messageId: string } | { ok: false; errorVi: string }> {
  const mediaCheck = validateChatMediaPayload(params.media);
  if (!mediaCheck.valid || !mediaCheck.sanitized) {
    return { ok: false, errorVi: mediaCheck.errorVi ?? 'Tệp đính kèm không hợp lệ.' };
  }
  const cleanMedia = mediaCheck.sanitized;
  const hasMedia = Boolean(cleanMedia.mediaType && cleanMedia.mediaDataUrl);
  const cleanQuestionId = (params.attachmentQuestionId ?? '').trim().slice(0, 128);
  const cleanAttachmentType = params.attachmentType ?? '';
  const cleanAttachmentLabel = (params.attachmentLabel ?? '').trim().slice(0, 200);
  const cleanForwardedFromName = (params.forwardedFromName ?? '')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.fullNameMaxLength);
  const cleanForwardedFromMessageId = (params.forwardedFromMessageId ?? '')
    .trim()
    .slice(0, 128);
  const hasQuestionAttachment =
    cleanAttachmentType === 'question' && cleanQuestionId.length > 0;

  const check = validateChatMessageInput(params.text, {
    hasAttachment: hasMedia || hasQuestionAttachment,
  });
  if (!check.valid) {
    return { ok: false, errorVi: check.errorVi ?? 'Tin nhắn chưa hợp lệ.' };
  }

  const safeConvId = sanitizeNonEmptyId(params.conversationId);
  const safeSenderId = sanitizeNonEmptyId(params.senderId);
  if (!safeConvId || !safeSenderId) {
    return { ok: false, errorVi: 'Phiên trò chuyện chưa sẵn sàng. Vui lòng chọn lại cuộc trò chuyện.' };
  }
  const cleanSenderName =
    params.senderName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) || 'Thành viên';
  const msgId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const convRef = doc(db, 'conversations', safeConvId);
  const msgRef = doc(db, 'conversations', safeConvId, 'messages', msgId);
  const lastPreview = buildLastMessagePreview({
    text: check.text,
    mediaType: cleanMedia.mediaType,
    mediaDurationSec: cleanMedia.mediaDurationSec,
    attachmentType: cleanAttachmentType,
    attachmentLabel: cleanAttachmentLabel,
  });

  const safeSenderRole = normalizeMessagingRole(params.senderRole);

  try {
    const batch = writeBatch(db);
    batch.set(msgRef, {
      id: msgId,
      conversationId: safeConvId,
      senderId: safeSenderId,
      senderRole: safeSenderRole,
      senderName: cleanSenderName,
      text: check.text,
      attachmentType: cleanAttachmentType,
      attachmentLabel: cleanAttachmentLabel,
      attachmentQuestionId: cleanQuestionId,
      ...(hasMedia
        ? {
            mediaType: cleanMedia.mediaType,
            mediaDataUrl: cleanMedia.mediaDataUrl,
            mediaMimeType: cleanMedia.mediaMimeType,
            mediaDurationSec: cleanMedia.mediaDurationSec,
            mediaFileName: cleanMedia.mediaFileName,
          }
        : {}),
      ...(cleanForwardedFromName
        ? {
            forwardedFromName: cleanForwardedFromName,
            ...(cleanForwardedFromMessageId
              ? { forwardedFromMessageId: cleanForwardedFromMessageId }
              : {}),
          }
        : {}),
      createdAt: serverTimestamp(),
    });
    batch.update(convRef, {
      lastMessageText: cleanForwardedFromName
        ? `↪ ${lastPreview}`.slice(0, 220)
        : lastPreview,
      lastMessageAt: serverTimestamp(),
      lastSenderId: safeSenderId,
      lastSenderName: cleanSenderName,
      [`lastReadAtByParticipant.${safeSenderId}`]: serverTimestamp(),
      ...(params.requestCategory !== undefined
        ? { requestCategory: params.requestCategory }
        : {}),
      ...(params.requestStatus !== undefined
        ? { requestStatus: params.requestStatus }
        : {}),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, messageId: msgId };
  } catch (error) {
    console.error('sendChatMessage error:', {
      conversationId: safeConvId,
      senderId: safeSenderId,
      senderRole: safeSenderRole,
      hasMedia,
      mediaType: cleanMedia.mediaType,
      mediaLength: cleanMedia.mediaDataUrl.length,
      error,
    });
    return {
      ok: false,
      errorVi: formatMessagingError(error, 'gửi tin nhắn', {
        conversationId: safeConvId,
        actorId: safeSenderId,
      }),
    };
  }
}

/**
 * Recalls a message for everyone in the conversation.
 * Strictly enforced to sender-only and within 24 hours of creation both client-side and in firestore.rules.
 */
export async function recallChatMessageForEveryone(params: {
  conversationId: string;
  message: ChatMessage;
  actorId: string;
  actorName: string;
  isLatestMessage: boolean;
}): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  const safeConvId = sanitizeId(params.conversationId);
  const safeMsgId = sanitizeId(params.message.id);
  const safeActorId = sanitizeId(params.actorId);
  if (!safeConvId || !safeMsgId || !safeActorId) {
    return { ok: false, errorVi: 'Thiếu thông tin tin nhắn để thu hồi.' };
  }

  const eligibility = canRecallMessageForEveryone(params.message, safeActorId);
  if (!eligibility.allowed) {
    return { ok: false, errorVi: eligibility.reasonVi };
  }

  const cleanActorName =
    params.actorName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) || 'Thành viên';

  const msgRef = doc(db, 'conversations', safeConvId, 'messages', safeMsgId);
  const convRef = doc(db, 'conversations', safeConvId);

  try {
    const batch = writeBatch(db);
    batch.update(msgRef, {
      text: '',
      attachmentType: '',
      attachmentLabel: '',
      attachmentQuestionId: '',
      mediaType: '',
      mediaDataUrl: '',
      mediaMimeType: '',
      mediaDurationSec: 0,
      mediaFileName: '',
      isRecalled: true,
      recalledAt: serverTimestamp(),
      recalledById: safeActorId,
      recalledByName: cleanActorName,
    });
    if (params.isLatestMessage) {
      batch.update(convRef, {
        lastMessageText: RECALLED_MESSAGE_PREVIEW_TEXT,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { ok: true };
  } catch (error) {
    console.error('recallChatMessageForEveryone error:', error);
    const raw = String((error as { code?: unknown; message?: unknown })?.code ?? '').toLowerCase();
    if (raw.includes('permission-denied')) {
      return {
        ok: false,
        errorVi:
          'Không thể thu hồi tin nhắn với mọi người (tin nhắn có thể đã quá 24 giờ kể từ lúc gửi hoặc không thuộc quyền gửi của bạn).',
      };
    }
    return { ok: false, errorVi: formatMessagingError(error, 'thu hồi tin nhắn') };
  }
}

/**
 * Deletes/hides a message strictly for `actorId` only ("Chỉ mình bạn").
 * Allowed for any authorized participant at any time (even after 24 hours).
 */
export async function deleteChatMessageForMe(params: {
  conversationId: string;
  messageId: string;
  actorId: string;
}): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  const safeConvId = sanitizeId(params.conversationId);
  const safeMsgId = sanitizeId(params.messageId);
  const safeActorId = sanitizeId(params.actorId);
  if (!safeConvId || !safeMsgId || !safeActorId) {
    return { ok: false, errorVi: 'Thiếu thông tin tin nhắn để xóa.' };
  }

  const msgRef = doc(db, 'conversations', safeConvId, 'messages', safeMsgId);
  try {
    await updateDoc(msgRef, {
      deletedForActorIds: arrayUnion(safeActorId),
    });
    return { ok: true };
  } catch (error) {
    console.error('deleteChatMessageForMe error:', error);
    return { ok: false, errorVi: formatMessagingError(error, 'xóa tin nhắn ở phía bạn') };
  }
}

/**
 * Shares/forwards a non-recalled message (preserving text, attached HKICO question, and image/voice media)
 * into one or more target conversations.
 */
export async function shareChatMessageToConversations(params: {
  message: ChatMessage;
  targetConversationIds: string[];
  senderId: string;
  senderRole: UserRole;
  senderName: string;
  note?: string;
}): Promise<
  | { ok: true; sentCount: number; failedCount: number }
  | { ok: false; errorVi: string }
> {
  if (!canShareMessage(params.message)) {
    return { ok: false, errorVi: 'Tin nhắn này đã thu hồi hoặc không có nội dung để chia sẻ.' };
  }
  const uniqueTargets = Array.from(
    new Set(params.targetConversationIds.map((id) => sanitizeId(id)).filter(Boolean))
  );
  if (uniqueTargets.length === 0) {
    return { ok: false, errorVi: 'Vui lòng chọn ít nhất một cuộc trò chuyện để chia sẻ.' };
  }

  const forwardedText = composeForwardedMessageText(params.message.text, params.note);
  const hasQuestion =
    params.message.attachmentType === 'question' &&
    Boolean(params.message.attachmentQuestionId);
  const hasMedia =
    (params.message.mediaType === 'image' || params.message.mediaType === 'audio') &&
    Boolean(params.message.mediaDataUrl);

  let sentCount = 0;
  let failedCount = 0;
  let lastError = '';

  for (const targetConvId of uniqueTargets) {
    const res = await sendChatMessage({
      conversationId: targetConvId,
      senderId: params.senderId,
      senderRole: params.senderRole,
      senderName: params.senderName,
      text: forwardedText,
      attachmentType: hasQuestion ? 'question' : '',
      attachmentLabel: hasQuestion ? params.message.attachmentLabel : '',
      attachmentQuestionId: hasQuestion ? params.message.attachmentQuestionId : '',
      media: hasMedia
        ? {
            mediaType: params.message.mediaType,
            mediaDataUrl: params.message.mediaDataUrl,
            mediaMimeType: params.message.mediaMimeType,
            mediaDurationSec: params.message.mediaDurationSec,
            mediaFileName: params.message.mediaFileName,
          }
        : null,
      forwardedFromName: params.message.forwardedFromName || params.message.senderName,
      forwardedFromMessageId: params.message.id,
    });
    if (res.ok) {
      sentCount += 1;
    } else {
      failedCount += 1;
      lastError = res.errorVi;
    }
  }

  if (sentCount === 0) {
    return { ok: false, errorVi: lastError || 'Không thể chia sẻ tin nhắn tới các hội thoại đã chọn.' };
  }
  return { ok: true, sentCount, failedCount };
}

export async function markConversationRead(
  conversationId: string,
  actorId: string
): Promise<void> {
  const safeConvId = sanitizeId(conversationId);
  const safeActorId = sanitizeId(actorId);
  if (!safeConvId || !safeActorId) return;
  try {
    await updateDoc(doc(db, 'conversations', safeConvId), {
      [`lastReadAtByParticipant.${safeActorId}`]: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Best-effort read receipt
  }
}

export async function superadminUpdatePermissionRequestStatus(params: {
  conversationId: string;
  requestStatus: PermissionRequestStatus;
  superadminName?: string;
  note?: string;
}): Promise<void> {
  const safeConvId = sanitizeId(params.conversationId);
  if (!safeConvId) return;
  const path = `conversations/${safeConvId}`;
  try {
    await updateDoc(doc(db, 'conversations', safeConvId), {
      requestStatus: params.requestStatus,
      updatedAt: serverTimestamp(),
    });
    if (params.note && params.note.trim()) {
      const msgRes = await sendChatMessage({
        conversationId: safeConvId,
        senderId: SUPERADMIN_ACTOR_ID,
        senderRole: 'superadmin',
        senderName: params.superadminName || 'Superadmin HKICO',
        text: params.note.trim(),
        attachmentType: 'permission_request',
        attachmentLabel:
          params.requestStatus === 'approved'
            ? 'Đã duyệt yêu cầu cấp quyền'
            : params.requestStatus === 'rejected'
            ? 'Từ chối yêu cầu cấp quyền'
            : 'Đã xử lý yêu cầu',
      });
      if (!msgRes.ok) {
        throw new Error(msgRes.errorVi);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
