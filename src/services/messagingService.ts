import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, formatFriendlyFirestoreError, reportSoftFirestoreReadError } from '../firebase';
import type { AvatarId, ClassGroup, UserRole } from '../types/exam';
import {
  buildLastMessagePreview,
  type ChatMediaPayload,
  validateChatMediaPayload,
} from '../utils/chatMedia';
import {
  type AuthorizedClassRoom,
  buildDirectThreadId,
  type ChatParticipantProfile,
  type ClassChatMessageRecord,
  type ClassChatRoomRecord,
  type DirectMessageRecord,
  type DirectThreadRecord,
  type DisappearingMode,
  evaluateClassChatUnsend,
  evaluateMessagingPermission,
  evaluateUnsendForEveryone,
  MESSAGE_24H_MS,
} from '../utils/messagingLogic';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  return '';
}

function parseProfileDoc(id: string, data: Record<string, unknown>): ChatParticipantProfile {
  return {
    uid: String(data.uid ?? id),
    fullName: String(data.fullName ?? 'Người dùng'),
    role: String(data.role ?? 'student') as UserRole,
    accountCode: String(data.accountCode ?? ''),
    avatarId: typeof data.avatarId === 'string' ? (data.avatarId as AvatarId) : undefined,
    teacherUid: typeof data.teacherUid === 'string' ? data.teacherUid : undefined,
    createdByUid: typeof data.createdByUid === 'string' ? data.createdByUid : undefined,
    classId: typeof data.classId === 'string' ? data.classId : undefined,
    linkedStudentUid:
      typeof data.linkedStudentUid === 'string' ? data.linkedStudentUid : undefined,
    linkedStudentCode:
      typeof data.linkedStudentCode === 'string' ? data.linkedStudentCode : undefined,
    updatedAt: tsToIso(data.updatedAt),
  };
}

function parseThreadDoc(id: string, data: Record<string, unknown>): DirectThreadRecord | null {
  const rawUids = Array.isArray(data.participantUids)
    ? data.participantUids.map((u) => String(u)).filter(Boolean)
    : [];
  if (rawUids.length !== 2) return null;

  return {
    id: String(data.id ?? id),
    participantUids: [rawUids[0], rawUids[1]],
    participantRoles: (data.participantRoles as Record<string, UserRole>) ?? {},
    participantNames: (data.participantNames as Record<string, string>) ?? {},
    participantCodes: (data.participantCodes as Record<string, string>) ?? {},
    participantAvatars: (data.participantAvatars as Record<string, AvatarId>) ?? undefined,
    contextLabel: typeof data.contextLabel === 'string' ? data.contextLabel : undefined,
    disappearingMode: data.disappearingMode === '24h' ? '24h' : 'off',
    lastMessageText: String(data.lastMessageText ?? ''),
    lastMessageSenderUid: String(data.lastMessageSenderUid ?? ''),
    lastMessageAt: tsToIso(data.lastMessageAt),
    lastReadAtBy: (data.lastReadAtBy as Record<string, string>) ?? {},
    pinnedMessageId: typeof data.pinnedMessageId === 'string' ? data.pinnedMessageId : undefined,
    pinnedMessageText:
      typeof data.pinnedMessageText === 'string' ? data.pinnedMessageText : undefined,
    pinnedMessageSenderName:
      typeof data.pinnedMessageSenderName === 'string' ? data.pinnedMessageSenderName : undefined,
    pinnedBy: (data.pinnedBy as Record<string, boolean>) ?? {},
    archivedBy: (data.archivedBy as Record<string, boolean>) ?? {},
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

function parseMessageDoc(id: string, data: Record<string, unknown>): DirectMessageRecord {
  return {
    id: String(data.id ?? id),
    threadId: String(data.threadId ?? ''),
    senderUid: String(data.senderUid ?? ''),
    senderName: String(data.senderName ?? 'Người dùng'),
    senderRole: String(data.senderRole ?? 'student') as UserRole,
    text: String(data.text ?? ''),
    mediaType:
      data.mediaType === 'image' || data.mediaType === 'audio' ? data.mediaType : '',
    mediaDataUrl: typeof data.mediaDataUrl === 'string' ? data.mediaDataUrl : undefined,
    mediaMimeType: typeof data.mediaMimeType === 'string' ? data.mediaMimeType : undefined,
    mediaFileName: typeof data.mediaFileName === 'string' ? data.mediaFileName : undefined,
    mediaDurationSec:
      typeof data.mediaDurationSec === 'number' ? data.mediaDurationSec : undefined,
    attachedQuestionId:
      typeof data.attachedQuestionId === 'string' ? data.attachedQuestionId : undefined,
    replyToId: typeof data.replyToId === 'string' ? data.replyToId : undefined,
    replyToSenderName:
      typeof data.replyToSenderName === 'string' ? data.replyToSenderName : undefined,
    replyToPreview: typeof data.replyToPreview === 'string' ? data.replyToPreview : undefined,
    reactions:
      data.reactions && typeof data.reactions === 'object'
        ? (data.reactions as Record<string, string>)
        : {},
    expiresAt: tsToIso(data.expiresAt) || undefined,
    deletedFor:
      data.deletedFor && typeof data.deletedFor === 'object'
        ? (data.deletedFor as Record<string, boolean>)
        : {},
    unsentForAll: Boolean(data.unsentForAll),
    unsentAt: tsToIso(data.unsentAt) || undefined,
    unsentByUid: typeof data.unsentByUid === 'string' ? data.unsentByUid : undefined,
    createdAt: tsToIso(data.createdAt) || new Date().toISOString(),
  };
}

/**
 * Publishes the current user's non-PII messaging card into `chat_profiles/{uid}`.
 */
export async function syncChatProfile(profile: ChatParticipantProfile): Promise<void> {
  if (!profile.uid || !profile.fullName || !profile.accountCode) return;
  const payload: Record<string, unknown> = {
    uid: profile.uid,
    fullName: profile.fullName.trim().slice(0, 120),
    role: profile.role,
    accountCode: profile.accountCode.trim().slice(0, 40),
    updatedAt: new Date().toISOString(),
  };
  if (profile.avatarId) payload.avatarId = String(profile.avatarId).slice(0, 64);
  if (profile.teacherUid) payload.teacherUid = profile.teacherUid.slice(0, 128);
  if (profile.createdByUid) payload.createdByUid = profile.createdByUid.slice(0, 128);
  if (profile.classId) payload.classId = profile.classId.slice(0, 128);
  if (profile.linkedStudentUid) payload.linkedStudentUid = profile.linkedStudentUid.slice(0, 128);
  if (profile.linkedStudentCode) {
    payload.linkedStudentCode = profile.linkedStudentCode.slice(0, 40);
  }

  try {
    await setDoc(doc(db, 'chat_profiles', profile.uid), payload, { merge: true });
  } catch (err) {
    reportSoftFirestoreReadError(err, `chat_profiles:sync:${profile.uid}`);
  }
}

export function subscribeChatDirectory(
  onUpdate: (profiles: ChatParticipantProfile[]) => void
): Unsubscribe {
  const q = query(collection(db, 'chat_profiles'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) =>
        parseProfileDoc(d.id, d.data() as Record<string, unknown>)
      );
      onUpdate(list);
    },
    (err) => {
      reportSoftFirestoreReadError(err, 'chat_profiles:list');
      onUpdate([]);
    }
  );
}

export function subscribeMyDirectThreads(
  myUid: string,
  onUpdate: (threads: DirectThreadRecord[]) => void
): Unsubscribe {
  if (!myUid) {
    onUpdate([]);
    return () => {};
  }
  const q = query(
    collection(db, 'direct_threads'),
    where('participantUids', 'array-contains', myUid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const threads = snap.docs
        .map((d) => parseThreadDoc(d.id, d.data() as Record<string, unknown>))
        .filter((t): t is DirectThreadRecord => Boolean(t))
        .sort((a, b) => (b.lastMessageAt || b.updatedAt).localeCompare(a.lastMessageAt || a.updatedAt));
      onUpdate(threads);
    },
    (err) => {
      reportSoftFirestoreReadError(err, `direct_threads:${myUid}`);
      onUpdate([]);
    }
  );
}

export function subscribeThreadMessages(
  threadId: string,
  onUpdate: (messages: DirectMessageRecord[]) => void
): Unsubscribe {
  if (!threadId) {
    onUpdate([]);
    return () => {};
  }
  const q = query(
    collection(db, 'direct_threads', threadId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const msgs = snap.docs.map((d) =>
        parseMessageDoc(d.id, d.data() as Record<string, unknown>)
      );
      onUpdate(msgs);
    },
    (err) => {
      reportSoftFirestoreReadError(err, `direct_threads:${threadId}:messages`);
      onUpdate([]);
    }
  );
}

export async function markDirectThreadRead(threadId: string, myUid: string): Promise<void> {
  if (!threadId || !myUid) return;
  try {
    const ref = doc(db, 'direct_threads', threadId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const nowIso = new Date().toISOString();
    const existing = (snap.data().lastReadAtBy as Record<string, string> | undefined) ?? {};
    await updateDoc(ref, {
      lastReadAtBy: {
        ...existing,
        [myUid]: nowIso,
      },
      updatedAt: nowIso,
    });
  } catch (err) {
    reportSoftFirestoreReadError(err, `direct_threads:read:${threadId}`);
  }
}

export async function toggleThreadPin(
  threadId: string,
  myUid: string,
  nextPinned: boolean
): Promise<void> {
  if (!threadId || !myUid) return;
  try {
    const ref = doc(db, 'direct_threads', threadId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const prev = (snap.data().pinnedBy as Record<string, boolean> | undefined) ?? {};
    await updateDoc(ref, {
      pinnedBy: { ...prev, [myUid]: nextPinned },
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    reportSoftFirestoreReadError(err, `direct_threads:pin:${threadId}`);
  }
}

export async function toggleThreadArchive(
  threadId: string,
  myUid: string,
  nextArchived: boolean
): Promise<void> {
  if (!threadId || !myUid) return;
  try {
    const ref = doc(db, 'direct_threads', threadId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const prev = (snap.data().archivedBy as Record<string, boolean> | undefined) ?? {};
    await updateDoc(ref, {
      archivedBy: { ...prev, [myUid]: nextArchived },
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    reportSoftFirestoreReadError(err, `direct_threads:archive:${threadId}`);
  }
}

export async function setPinnedMessageInThread(
  threadId: string,
  msg: DirectMessageRecord | null
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  if (!threadId) return { ok: false, errorVi: 'Thiếu mã hội thoại.' };
  try {
    const ref = doc(db, 'direct_threads', threadId);
    const preview = msg
      ? (msg.text ||
          (msg.attachedQuestionId
            ? '[Câu hỏi HKICO đính kèm]'
            : msg.mediaType === 'image'
            ? '[Hình ảnh]'
            : msg.mediaType === 'audio'
            ? '[Tin nhắn thoại]'
            : 'Tin nhắn')).slice(0, 280)
      : '';
    await updateDoc(ref, {
      pinnedMessageId: msg ? msg.id : '',
      pinnedMessageText: preview,
      pinnedMessageSenderName: msg ? msg.senderName.slice(0, 120) : '',
      updatedAt: new Date().toISOString(),
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err) };
  }
}

export async function toggleMessageReaction(
  threadId: string,
  messageId: string,
  myUid: string,
  emoji: string,
  currentReactions?: Record<string, string>
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  if (!threadId || !messageId || !myUid) {
    return { ok: false, errorVi: 'Thiếu thông tin tin nhắn.' };
  }
  try {
    const nextReactions: Record<string, string> = { ...(currentReactions ?? {}) };
    if (nextReactions[myUid] === emoji) {
      delete nextReactions[myUid];
    } else {
      nextReactions[myUid] = emoji.slice(0, 16);
    }
    await updateDoc(doc(db, 'direct_threads', threadId, 'messages', messageId), {
      reactions: nextReactions,
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err) };
  }
}

export async function deleteDirectMessage(
  threadId: string,
  messageId: string
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  if (!threadId || !messageId) return { ok: false, errorVi: 'Thiếu mã tin nhắn.' };
  try {
    await deleteDoc(doc(db, 'direct_threads', threadId, 'messages', messageId));
    return { ok: true };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err) };
  }
}

/**
 * Toggles 24-hour auto-disappearing messages mode for a thread.
 */
export async function setThreadDisappearingMode(
  threadId: string,
  mode: DisappearingMode
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  if (!threadId) return { ok: false, errorVi: 'Chưa có hội thoại để bật chế độ tự xóa 24h.' };
  try {
    await updateDoc(doc(db, 'direct_threads', threadId), {
      disappearingMode: mode,
      updatedAt: new Date().toISOString(),
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err, 'cập nhật chế độ tự xóa 24h') };
  }
}

/**
 * "Xóa ở phía bạn (Chỉ mình bạn)": hides the message only for `myUid` (allowed anytime, even after 24h).
 */
export async function deleteMessageForMeOnly(
  threadId: string,
  messageId: string,
  myUid: string,
  currentDeletedFor?: Record<string, boolean>
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  if (!threadId || !messageId || !myUid) {
    return { ok: false, errorVi: 'Thiếu thông tin tin nhắn.' };
  }
  try {
    const nextDeletedFor: Record<string, boolean> = {
      ...(currentDeletedFor ?? {}),
      [myUid]: true,
    };
    await updateDoc(doc(db, 'direct_threads', threadId, 'messages', messageId), {
      deletedFor: nextDeletedFor,
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err, 'xóa tin nhắn ở phía bạn') };
  }
}

/**
 * "Thu hồi với tất cả (Tất cả)": strictly allowed ONLY within 24 hours of sending.
 * Wipes text/media/question/reactions and marks `unsentForAll: true` for everyone.
 */
export async function unsendMessageForEveryone(params: {
  threadId: string;
  message: DirectMessageRecord;
  myUid: string;
  myRole: UserRole;
  isLatestMessage: boolean;
  isPinnedMessage: boolean;
}): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  const check = evaluateUnsendForEveryone(params.message, params.myUid, params.myRole);
  if (!check.allowed) {
    return { ok: false, errorVi: check.reasonVi };
  }

  const nowIso = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'direct_threads', params.threadId, 'messages', params.message.id), {
      unsentForAll: true,
      unsentAt: nowIso,
      unsentByUid: params.myUid,
      text: '',
      mediaType: '',
      mediaDataUrl: '',
      mediaMimeType: '',
      mediaFileName: '',
      mediaDurationSec: 0,
      attachedQuestionId: '',
      reactions: {},
    });

    const threadPatch: Record<string, unknown> = {};
    if (params.isLatestMessage) {
      threadPatch.lastMessageText = 'Tin nhắn đã được thu hồi';
    }
    if (params.isPinnedMessage) {
      threadPatch.pinnedMessageId = '';
      threadPatch.pinnedMessageText = '';
      threadPatch.pinnedMessageSenderName = '';
    }
    if (Object.keys(threadPatch).length > 0) {
      threadPatch.updatedAt = nowIso;
      await updateDoc(doc(db, 'direct_threads', params.threadId), threadPatch).catch(() => {});
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err, 'thu hồi tin nhắn với tất cả') };
  }
}

/**
 * Best-effort background cleanup for expired 24h disappearing messages.
 */
export async function purgeExpiredDirectMessages(
  threadId: string,
  expiredMessageIds: string[]
): Promise<void> {
  if (!threadId || expiredMessageIds.length === 0) return;
  for (const id of expiredMessageIds.slice(0, 10)) {
    await deleteDoc(doc(db, 'direct_threads', threadId, 'messages', id)).catch(() => {});
  }
}

export async function sendDirectMessage(params: {
  actor: ChatParticipantProfile;
  target: ChatParticipantProfile;
  allProfiles: ChatParticipantProfile[];
  classes: ClassGroup[];
  text: string;
  media?: Partial<ChatMediaPayload> | null;
  attachedQuestionId?: string;
  attachedQuestionLabel?: string;
  replyTo?: { id: string; senderName: string; preview: string } | null;
  disappearingMode?: DisappearingMode;
}): Promise<{ ok: true; threadId: string } | { ok: false; errorVi: string }> {
  const perm = evaluateMessagingPermission(
    params.actor,
    params.target,
    params.allProfiles,
    params.classes
  );
  if (!perm.allowed) {
    return {
      ok: false,
      errorVi: 'Vai trò hiện tại không có quyền nhắn tin trực tiếp với tài khoản này.',
    };
  }

  const cleanText = String(params.text ?? '').trim().slice(0, 1500);
  const mediaCheck = validateChatMediaPayload(params.media);
  if (!mediaCheck.valid || !mediaCheck.sanitized) {
    return { ok: false, errorVi: mediaCheck.errorVi ?? 'Tệp đính kèm không hợp lệ.' };
  }
  const media = mediaCheck.sanitized;
  const attachedQId = String(params.attachedQuestionId ?? '').trim().slice(0, 160);

  if (!cleanText && !media.mediaType && !attachedQId) {
    return { ok: false, errorVi: 'Vui lòng nhập nội dung hoặc đính kèm ảnh / thoại / câu hỏi.' };
  }

  const threadId = buildDirectThreadId(params.actor.uid, params.target.uid);
  if (!threadId) {
    return { ok: false, errorVi: 'Không thể khởi tạo mã hội thoại hợp lệ.' };
  }

  const sortedUids: [string, string] =
    params.actor.uid < params.target.uid
      ? [params.actor.uid, params.target.uid]
      : [params.target.uid, params.actor.uid];

  const nowIso = new Date().toISOString();
  const preview = buildLastMessagePreview({
    text: cleanText,
    mediaType: media.mediaType,
    mediaDurationSec: media.mediaDurationSec,
    attachmentType: attachedQId ? 'question' : '',
    attachmentLabel: params.attachedQuestionLabel,
  }).slice(0, 380);

  const threadRef = doc(db, 'direct_threads', threadId);
  const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  try {
    const existingSnap = await getDoc(threadRef);
    const prevReadMap = existingSnap.exists()
      ? ((existingSnap.data().lastReadAtBy as Record<string, string> | undefined) ?? {})
      : {};
    const prevArchivedMap = existingSnap.exists()
      ? ((existingSnap.data().archivedBy as Record<string, boolean> | undefined) ?? {})
      : {};
    const effectiveDisappearing: DisappearingMode =
      params.disappearingMode ??
      (existingSnap.exists() && existingSnap.data().disappearingMode === '24h' ? '24h' : 'off');

    const participantAvatars: Record<string, string> = {};
    if (params.actor.avatarId) participantAvatars[params.actor.uid] = params.actor.avatarId;
    if (params.target.avatarId) participantAvatars[params.target.uid] = params.target.avatarId;

    if (!existingSnap.exists()) {
      await setDoc(threadRef, {
        id: threadId,
        participantUids: sortedUids,
        participantRoles: {
          [params.actor.uid]: params.actor.role,
          [params.target.uid]: params.target.role,
        },
        participantNames: {
          [params.actor.uid]: params.actor.fullName.slice(0, 120),
          [params.target.uid]: params.target.fullName.slice(0, 120),
        },
        participantCodes: {
          [params.actor.uid]: params.actor.accountCode.slice(0, 40),
          [params.target.uid]: params.target.accountCode.slice(0, 40),
        },
        ...(Object.keys(participantAvatars).length > 0 ? { participantAvatars } : {}),
        ...(perm.relationLabel ? { contextLabel: perm.relationLabel.slice(0, 160) } : {}),
        disappearingMode: effectiveDisappearing,
        lastMessageText: preview,
        lastMessageSenderUid: params.actor.uid,
        lastMessageAt: nowIso,
        lastReadAtBy: {
          ...prevReadMap,
          [params.actor.uid]: nowIso,
        },
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    } else {
      // Un-archive for both participants when a fresh message arrives
      await updateDoc(threadRef, {
        participantNames: {
          [params.actor.uid]: params.actor.fullName.slice(0, 120),
          [params.target.uid]: params.target.fullName.slice(0, 120),
        },
        participantCodes: {
          [params.actor.uid]: params.actor.accountCode.slice(0, 40),
          [params.target.uid]: params.target.accountCode.slice(0, 40),
        },
        ...(Object.keys(participantAvatars).length > 0 ? { participantAvatars } : {}),
        lastMessageText: preview,
        lastMessageSenderUid: params.actor.uid,
        lastMessageAt: nowIso,
        lastReadAtBy: {
          ...prevReadMap,
          [params.actor.uid]: nowIso,
        },
        archivedBy: {
          ...prevArchivedMap,
          [params.actor.uid]: false,
          [params.target.uid]: false,
        },
        updatedAt: nowIso,
      });
    }

    const msgPayload: Record<string, unknown> = {
      id: msgId,
      threadId,
      senderUid: params.actor.uid,
      senderName: params.actor.fullName.trim().slice(0, 120) || 'Người dùng',
      senderRole: params.actor.role,
      text: cleanText,
      createdAt: nowIso,
      createdAtTs: serverTimestamp(),
      unsentForAll: false,
    };
    if (effectiveDisappearing === '24h') {
      const expMs = Date.now() + MESSAGE_24H_MS;
      msgPayload.expiresAt = new Date(expMs).toISOString();
      msgPayload.expiresAtTs = Timestamp.fromMillis(expMs);
    }
    if (media.mediaType) {
      msgPayload.mediaType = media.mediaType;
      msgPayload.mediaDataUrl = media.mediaDataUrl;
      msgPayload.mediaMimeType = media.mediaMimeType;
      msgPayload.mediaFileName = media.mediaFileName;
      msgPayload.mediaDurationSec = media.mediaDurationSec;
    }
    if (attachedQId) {
      msgPayload.attachedQuestionId = attachedQId;
    }
    if (params.replyTo?.id) {
      msgPayload.replyToId = params.replyTo.id.slice(0, 160);
      msgPayload.replyToSenderName = params.replyTo.senderName.slice(0, 120);
      msgPayload.replyToPreview = params.replyTo.preview.slice(0, 200);
    }

    await setDoc(doc(db, 'direct_threads', threadId, 'messages', msgId), msgPayload);

    return { ok: true, threadId };
  } catch (err) {
    console.error('[messaging] sendDirectMessage failed:', { threadId, actorUid: params.actor.uid, targetUid: params.target.uid }, err);
    return { ok: false, errorVi: formatFriendlyFirestoreError(err, 'gửi tin nhắn') };
  }
}

/* ============================================================================
   CLASS GROUP CHAT ("NHÓM LỚP") — class_chats/{classId} & messages
   ============================================================================ */

function parseClassChatRoomDoc(
  id: string,
  data: Record<string, unknown>
): ClassChatRoomRecord {
  return {
    id: String(data.id ?? id),
    classId: String(data.classId ?? id),
    className: String(data.className ?? 'Nhóm lớp'),
    classCode: String(data.classCode ?? ''),
    teacherUid: typeof data.teacherUid === 'string' ? data.teacherUid : undefined,
    teacherName: typeof data.teacherName === 'string' ? data.teacherName : undefined,
    lastMessageText: String(data.lastMessageText ?? ''),
    lastMessageSenderUid: String(data.lastMessageSenderUid ?? ''),
    lastMessageSenderName: String(data.lastMessageSenderName ?? ''),
    lastMessageAt: tsToIso(data.lastMessageAt),
    pinnedMessageId: typeof data.pinnedMessageId === 'string' ? data.pinnedMessageId : undefined,
    pinnedMessageText:
      typeof data.pinnedMessageText === 'string' ? data.pinnedMessageText : undefined,
    pinnedMessageSenderName:
      typeof data.pinnedMessageSenderName === 'string' ? data.pinnedMessageSenderName : undefined,
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

function parseClassChatMessageDoc(
  id: string,
  data: Record<string, unknown>
): ClassChatMessageRecord {
  return {
    id: String(data.id ?? id),
    classId: String(data.classId ?? ''),
    senderUid: String(data.senderUid ?? ''),
    senderName: String(data.senderName ?? 'Người dùng'),
    senderRole: String(data.senderRole ?? 'student') as UserRole,
    senderAvatarId:
      typeof data.senderAvatarId === 'string' ? (data.senderAvatarId as AvatarId) : undefined,
    text: String(data.text ?? ''),
    mediaType:
      data.mediaType === 'image' || data.mediaType === 'audio' ? data.mediaType : '',
    mediaDataUrl: typeof data.mediaDataUrl === 'string' ? data.mediaDataUrl : undefined,
    mediaMimeType: typeof data.mediaMimeType === 'string' ? data.mediaMimeType : undefined,
    mediaFileName: typeof data.mediaFileName === 'string' ? data.mediaFileName : undefined,
    mediaDurationSec:
      typeof data.mediaDurationSec === 'number' ? data.mediaDurationSec : undefined,
    attachedQuestionId:
      typeof data.attachedQuestionId === 'string' ? data.attachedQuestionId : undefined,
    replyToId: typeof data.replyToId === 'string' ? data.replyToId : undefined,
    replyToSenderName:
      typeof data.replyToSenderName === 'string' ? data.replyToSenderName : undefined,
    replyToPreview: typeof data.replyToPreview === 'string' ? data.replyToPreview : undefined,
    unsentForAll: Boolean(data.unsentForAll),
    unsentAt: tsToIso(data.unsentAt) || undefined,
    unsentByUid: typeof data.unsentByUid === 'string' ? data.unsentByUid : undefined,
    createdAt: tsToIso(data.createdAt) || new Date().toISOString(),
  };
}

export function subscribeClassChatRoom(
  classId: string,
  onUpdate: (room: ClassChatRoomRecord | null) => void
): Unsubscribe {
  if (!classId) {
    onUpdate(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'class_chats', classId),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(parseClassChatRoomDoc(snap.id, snap.data() as Record<string, unknown>));
    },
    (err) => {
      reportSoftFirestoreReadError(err, `class_chats:${classId}`);
      onUpdate(null);
    }
  );
}

export function subscribeClassChatMessages(
  classId: string,
  onUpdate: (messages: ClassChatMessageRecord[]) => void
): Unsubscribe {
  if (!classId) {
    onUpdate([]);
    return () => {};
  }
  const q = query(
    collection(db, 'class_chats', classId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) =>
        parseClassChatMessageDoc(d.id, d.data() as Record<string, unknown>)
      );
      onUpdate(list);
    },
    (err) => {
      reportSoftFirestoreReadError(err, `class_chats:${classId}:messages`);
      onUpdate([]);
    }
  );
}

export async function sendClassChatMessage(params: {
  actor: ChatParticipantProfile;
  classRoom: AuthorizedClassRoom;
  text: string;
  media?: Partial<ChatMediaPayload> | null;
  attachedQuestionId?: string;
  attachedQuestionLabel?: string;
  replyTo?: { id: string; senderName: string; preview: string } | null;
}): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  if (params.actor.role === 'parent') {
    return { ok: false, errorVi: 'Phụ huynh không tham gia nhóm chat học sinh của lớp.' };
  }
  if (params.actor.role === 'student' && params.actor.classId !== params.classRoom.classId) {
    return { ok: false, errorVi: 'Bạn chỉ có thể nhắn tin trong Nhóm lớp của mình.' };
  }

  const cleanText = String(params.text ?? '').trim().slice(0, 1500);
  const mediaCheck = validateChatMediaPayload(params.media);
  if (!mediaCheck.valid || !mediaCheck.sanitized) {
    return { ok: false, errorVi: mediaCheck.errorVi ?? 'Tệp đính kèm không hợp lệ.' };
  }
  const media = mediaCheck.sanitized;
  const attachedQId = String(params.attachedQuestionId ?? '').trim().slice(0, 160);

  if (!cleanText && !media.mediaType && !attachedQId) {
    return { ok: false, errorVi: 'Vui lòng nhập nội dung hoặc đính kèm ảnh / thoại / câu hỏi.' };
  }

  const classId = params.classRoom.classId;
  const nowIso = new Date().toISOString();
  const preview = buildLastMessagePreview({
    text: cleanText,
    mediaType: media.mediaType,
    mediaDurationSec: media.mediaDurationSec,
    attachmentType: attachedQId ? 'question' : '',
    attachmentLabel: params.attachedQuestionLabel,
  }).slice(0, 380);

  const roomRef = doc(db, 'class_chats', classId);
  const msgId = `cmsg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  try {
    const existingSnap = await getDoc(roomRef);
    if (!existingSnap.exists()) {
      await setDoc(roomRef, {
        id: classId,
        classId,
        className: params.classRoom.className.slice(0, 120),
        classCode: params.classRoom.classCode.slice(0, 40),
        teacherUid: params.classRoom.teacherUid.slice(0, 128),
        teacherName: params.classRoom.teacherName.slice(0, 120),
        lastMessageText: preview,
        lastMessageSenderUid: params.actor.uid,
        lastMessageSenderName: params.actor.fullName.trim().slice(0, 120) || 'Người dùng',
        lastMessageAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    } else {
      await updateDoc(roomRef, {
        className: params.classRoom.className.slice(0, 120),
        classCode: params.classRoom.classCode.slice(0, 40),
        teacherUid: params.classRoom.teacherUid.slice(0, 128),
        teacherName: params.classRoom.teacherName.slice(0, 120),
        lastMessageText: preview,
        lastMessageSenderUid: params.actor.uid,
        lastMessageSenderName: params.actor.fullName.trim().slice(0, 120) || 'Người dùng',
        lastMessageAt: nowIso,
        updatedAt: nowIso,
      });
    }

    const msgPayload: Record<string, unknown> = {
      id: msgId,
      classId,
      senderUid: params.actor.uid,
      senderName: params.actor.fullName.trim().slice(0, 120) || 'Người dùng',
      senderRole: params.actor.role,
      text: cleanText,
      createdAt: nowIso,
      createdAtTs: serverTimestamp(),
      unsentForAll: false,
    };
    if (params.actor.avatarId) {
      msgPayload.senderAvatarId = String(params.actor.avatarId).slice(0, 64);
    }
    if (media.mediaType) {
      msgPayload.mediaType = media.mediaType;
      msgPayload.mediaDataUrl = media.mediaDataUrl;
      msgPayload.mediaMimeType = media.mediaMimeType;
      msgPayload.mediaFileName = media.mediaFileName;
      msgPayload.mediaDurationSec = media.mediaDurationSec;
    }
    if (attachedQId) {
      msgPayload.attachedQuestionId = attachedQId;
    }
    if (params.replyTo?.id) {
      msgPayload.replyToId = params.replyTo.id.slice(0, 160);
      msgPayload.replyToSenderName = params.replyTo.senderName.slice(0, 120);
      msgPayload.replyToPreview = params.replyTo.preview.slice(0, 200);
    }

    await setDoc(doc(db, 'class_chats', classId, 'messages', msgId), msgPayload);
    return { ok: true };
  } catch (err) {
    console.error('[messaging] sendClassChatMessage failed:', { classId, actorUid: params.actor.uid }, err);
    return { ok: false, errorVi: formatFriendlyFirestoreError(err, 'gửi tin nhắn nhóm lớp') };
  }
}

export async function setPinnedClassChatMessage(
  classId: string,
  msg: ClassChatMessageRecord | null
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  if (!classId) return { ok: false, errorVi: 'Thiếu mã nhóm lớp.' };
  try {
    const preview = msg
      ? (msg.text ||
          (msg.attachedQuestionId
            ? '[Câu hỏi HKICO đính kèm]'
            : msg.mediaType === 'image'
            ? '[Hình ảnh]'
            : msg.mediaType === 'audio'
            ? '[Tin nhắn thoại]'
            : 'Tin nhắn')).slice(0, 280)
      : '';
    await updateDoc(doc(db, 'class_chats', classId), {
      pinnedMessageId: msg ? msg.id : '',
      pinnedMessageText: preview,
      pinnedMessageSenderName: msg ? msg.senderName.slice(0, 120) : '',
      updatedAt: new Date().toISOString(),
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err, 'ghim thông báo nhóm lớp') };
  }
}

export async function unsendClassChatMessage(params: {
  classId: string;
  message: ClassChatMessageRecord;
  myUid: string;
  myRole: UserRole;
  canModerate: boolean;
  isLatestMessage: boolean;
  isPinnedMessage: boolean;
}): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  const check = evaluateClassChatUnsend(
    params.message,
    params.myUid,
    params.myRole,
    params.canModerate
  );
  if (!check.allowed) {
    return { ok: false, errorVi: check.reasonVi };
  }

  const nowIso = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'class_chats', params.classId, 'messages', params.message.id), {
      unsentForAll: true,
      unsentAt: nowIso,
      unsentByUid: params.myUid,
      text: '',
      mediaType: '',
      mediaDataUrl: '',
      mediaMimeType: '',
      mediaFileName: '',
      mediaDurationSec: 0,
      attachedQuestionId: '',
    });

    const roomPatch: Record<string, unknown> = {};
    if (params.isLatestMessage) {
      roomPatch.lastMessageText = 'Tin nhắn đã được thu hồi';
    }
    if (params.isPinnedMessage) {
      roomPatch.pinnedMessageId = '';
      roomPatch.pinnedMessageText = '';
      roomPatch.pinnedMessageSenderName = '';
    }
    if (Object.keys(roomPatch).length > 0) {
      roomPatch.updatedAt = nowIso;
      await updateDoc(doc(db, 'class_chats', params.classId), roomPatch).catch(() => {});
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err, 'thu hồi tin nhắn nhóm lớp') };
  }
}
