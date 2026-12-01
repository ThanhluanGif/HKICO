import {
  collection,
  doc,
  getDoc,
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
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ChatConversation,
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
  normalizeClassCode,
  normalizeSubject,
  sanitizeId,
  SUPERADMIN_ACTOR_ID,
  validateChatMessageInput,
} from '../utils/accountValidation';

export const TEACHERS_LOUNGE_CONVERSATION_ID = 'TEACHERS_LOUNGE';

/** Translates Firestore messaging exceptions into actionable Vietnamese messages. */
export function formatMessagingError(error: unknown): string {
  const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = `${code} ${raw}`.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
    return 'Firestore chưa cấp quyền cho kênh Tin nhắn. Quản trị viên cần Publish file firestore.rules mới nhất lên Firebase Console.';
  }
  if (lower.includes('unavailable') || lower.includes('network')) {
    return 'Không thể kết nối máy chủ tin nhắn. Vui lòng kiểm tra kết nối mạng và thử lại.';
  }
  return raw ? `Không thể gửi/tải tin nhắn: ${raw}` : 'Không thể thao tác với hệ thống tin nhắn.';
}

async function safeGetExistingConversation(
  convRef: ReturnType<typeof doc>
): Promise<ChatConversation | null> {
  try {
    const snap = await getDoc(convRef);
    if (snap.exists()) {
      return mapConversation(snap.id, snap.data() as Record<string, unknown>);
    }
  } catch {
    // Proceed to creation if read check on non-existent document is blocked
  }
  return null;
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
  const [first, second] = a.localeCompare(b) <= 0 ? [a, b] : [b, a];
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
  const { actorId, role, studentClassId, teacherClassIds, onData } = params;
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
    const unsubAll = onSnapshot(
      collection(db, 'conversations'),
      (snap) => {
        directMap.clear();
        for (const d of snap.docs) {
          directMap.set(d.id, mapConversation(d.id, d.data() as Record<string, unknown>));
        }
        emitSorted();
      },
      (error) => {
        console.error('subscribeActorConversations(all) error:', error);
      }
    );
    unsubs.push(unsubAll);
  } else {
    const qDirect = query(
      collection(db, 'conversations'),
      where('participantIds', 'array-contains', actorId)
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
          console.error('subscribeActorConversations(participant) error:', error);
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
  onError?: (errorVi: string) => void
): () => void {
  const safeId = sanitizeId(conversationId);
  if (!safeId) {
    onData([]);
    return () => {};
  }
  const path = `conversations/${safeId}/messages`;
  const q = query(collection(db, path), orderBy('createdAt', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => mapChatMessage(d.id, d.data() as Record<string, unknown>))
      );
    },
    (error) => {
      console.error('subscribeConversationMessages error:', error);
      onError?.(formatMessagingError(error));
    }
  );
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
  const safeActorId = sanitizeId(params.actorId);
  const safePeerId = sanitizeId(params.peerId);
  if (!safeActorId || !safePeerId) {
    throw new Error('Thiếu thông tin người gửi hoặc người nhận.');
  }
  const convId = getDirectConversationId(params.type, safeActorId, safePeerId);
  const convRef = doc(db, 'conversations', convId);
  const existing = await safeGetExistingConversation(convRef);
  if (existing) {
    return existing;
  }

  const participantIds = Array.from(new Set([safeActorId, safePeerId]));
  const participantLabels: Record<string, string> = {
    [safeActorId]: params.actorLabel.slice(0, 120),
    [safePeerId]: params.peerLabel.slice(0, 120),
  };

  const payload = {
    id: convId,
    type: params.type,
    title: params.title.trim().slice(0, 160) || 'Cuộc trò chuyện',
    classId: params.classId ? normalizeClassCode(params.classId) : '',
    subject: params.subject ?? '',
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

  await setDoc(convRef, payload);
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
  const existing = await safeGetExistingConversation(convRef);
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

  await setDoc(convRef, payload);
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
  const existing = await safeGetExistingConversation(convRef);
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

  await setDoc(convRef, payload);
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
}): Promise<{ ok: true; messageId: string } | { ok: false; errorVi: string }> {
  const check = validateChatMessageInput(params.text);
  if (!check.valid) {
    return { ok: false, errorVi: check.errorVi ?? 'Tin nhắn chưa hợp lệ.' };
  }

  const safeConvId = sanitizeId(params.conversationId);
  const safeSenderId = sanitizeId(params.senderId);
  if (!safeConvId || !safeSenderId) {
    return { ok: false, errorVi: 'Phiên trò chuyện chưa sẵn sàng. Vui lòng chọn lại cuộc trò chuyện.' };
  }
  const cleanSenderName =
    params.senderName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) || 'Thành viên';
  const msgId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const convRef = doc(db, 'conversations', safeConvId);
  const msgRef = doc(db, 'conversations', safeConvId, 'messages', msgId);

  try {
    const batch = writeBatch(db);
    batch.set(msgRef, {
      id: msgId,
      conversationId: safeConvId,
      senderId: safeSenderId,
      senderRole: params.senderRole,
      senderName: cleanSenderName,
      text: check.text,
      attachmentType: params.attachmentType ?? '',
      attachmentLabel: (params.attachmentLabel ?? '').trim().slice(0, 200),
      attachmentQuestionId: (params.attachmentQuestionId ?? '').trim().slice(0, 128),
      createdAt: serverTimestamp(),
    });
    batch.update(convRef, {
      lastMessageText: check.text,
      lastMessageAt: serverTimestamp(),
      lastSenderId: safeSenderId,
      lastSenderName: cleanSenderName,
      [`lastReadAtByParticipant.${safeSenderId}`]: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, messageId: msgId };
  } catch (error) {
    console.error('sendChatMessage error:', error);
    return { ok: false, errorVi: formatMessagingError(error) };
  }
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
      await sendChatMessage({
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
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
