import {
  ChatConversation,
  ChatMessage,
  ClassGroup,
  UserRole,
} from '../types/exam';
import { formatAudioDuration } from './chatMedia';

/** Maximum time window (24 hours) during which a sender may recall a message for everyone. */
export const MESSAGE_RECALL_WINDOW_MS = 24 * 60 * 60 * 1000;

export const RECALLED_MESSAGE_PREVIEW_TEXT = 'Tin nhắn đã được thu hồi';

export type RecallCheckResult =
  | {
      allowed: true;
      remainingMs: number;
      remainingLabelVi: string;
    }
  | {
      allowed: false;
      reason: 'already_recalled' | 'not_sender' | 'expired_24h' | 'invalid_timestamp';
      reasonVi: string;
    };

/** Formats remaining recall time in concise Vietnamese (e.g. "23 giờ 15 phút" or "42 phút"). */
export function formatRecallRemainingLabel(remainingMs: number): string {
  const safeMs = Math.max(0, remainingMs);
  const totalMinutes = Math.ceil(safeMs / (60 * 1000));
  if (totalMinutes <= 1) return 'dưới 1 phút';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) {
    return `${hours} giờ ${minutes} phút`;
  }
  if (hours > 0) {
    return `${hours} giờ`;
  }
  return `${minutes} phút`;
}

/**
 * Evaluates whether `actorId` can recall `message` for everyone at `nowMs`.
 * Enforces sender ownership and the strict 24-hour recall window.
 */
export function canRecallMessageForEveryone(
  message: Pick<ChatMessage, 'senderId' | 'createdAt' | 'isRecalled'>,
  actorId: string,
  nowMs: number = Date.now()
): RecallCheckResult {
  if (message.isRecalled) {
    return {
      allowed: false,
      reason: 'already_recalled',
      reasonVi: 'Tin nhắn này đã được thu hồi trước đó.',
    };
  }
  if (!actorId || message.senderId !== actorId) {
    return {
      allowed: false,
      reason: 'not_sender',
      reasonVi: 'Chỉ người gửi mới có thể thu hồi tin nhắn với tất cả mọi người.',
    };
  }
  const createdMs = Date.parse(message.createdAt);
  if (!Number.isFinite(createdMs)) {
    return {
      allowed: false,
      reason: 'invalid_timestamp',
      reasonVi: 'Không xác định được thời gian gửi tin nhắn.',
    };
  }
  const elapsedMs = Math.max(0, nowMs - createdMs);
  if (elapsedMs > MESSAGE_RECALL_WINDOW_MS) {
    return {
      allowed: false,
      reason: 'expired_24h',
      reasonVi:
        'Đã quá 24 giờ kể từ lúc gửi nên không thể thu hồi với mọi người. Bạn vẫn có thể chọn "Xóa chỉ mình tôi".',
    };
  }
  const remainingMs = Math.max(0, MESSAGE_RECALL_WINDOW_MS - elapsedMs);
  return {
    allowed: true,
    remainingMs,
    remainingLabelVi: formatRecallRemainingLabel(remainingMs),
  };
}

/** Returns true when `actorId` has deleted this message on their own side. */
export function isMessageHiddenForActor(
  message: Pick<ChatMessage, 'deletedForActorIds'>,
  actorId: string
): boolean {
  if (!actorId || !Array.isArray(message.deletedForActorIds)) return false;
  return message.deletedForActorIds.includes(actorId);
}

/** Filters a conversation message list to exclude messages hidden for `actorId`. */
export function filterVisibleMessagesForActor(
  messages: ChatMessage[],
  actorId: string
): ChatMessage[] {
  if (!actorId) return messages;
  return messages.filter((m) => !isMessageHiddenForActor(m, actorId));
}

/** Returns true when a message has shareable content and has not been recalled. */
export function canShareMessage(
  message: Pick<
    ChatMessage,
    'isRecalled' | 'text' | 'attachmentType' | 'attachmentQuestionId' | 'mediaType' | 'mediaDataUrl'
  >
): boolean {
  if (message.isRecalled) return false;
  const hasText = Boolean(message.text && message.text.trim().length > 0);
  const hasQuestion =
    message.attachmentType === 'question' &&
    Boolean(message.attachmentQuestionId && message.attachmentQuestionId.trim().length > 0);
  const hasMedia =
    (message.mediaType === 'image' || message.mediaType === 'audio') &&
    Boolean(message.mediaDataUrl && message.mediaDataUrl.length >= 24);
  return hasText || hasQuestion || hasMedia;
}

/** Builds a clean plain-text copyable representation of a message for sharing via clipboard. */
export function buildSharedMessageCopyText(message: ChatMessage): string {
  if (message.isRecalled) {
    return RECALLED_MESSAGE_PREVIEW_TEXT;
  }
  const lines: string[] = [];
  lines.push(`[Chia sẻ từ ${message.senderName}]`);
  if (message.attachmentType === 'question' && message.attachmentLabel) {
    lines.push(`Câu hỏi đính kèm: ${message.attachmentLabel}`);
  } else if (message.attachmentLabel) {
    lines.push(`Đính kèm: ${message.attachmentLabel}`);
  }
  if (message.mediaType === 'image') {
    lines.push(`[Hình ảnh đính kèm${message.mediaFileName ? `: ${message.mediaFileName}` : ''}]`);
  } else if (message.mediaType === 'audio') {
    const dur =
      typeof message.mediaDurationSec === 'number' && message.mediaDurationSec > 0
        ? ` (${formatAudioDuration(message.mediaDurationSec)})`
        : '';
    lines.push(`[Tin nhắn thoại${dur}]`);
  }
  if (message.text.trim()) {
    lines.push(message.text.trim());
  }
  return lines.join('\n');
}

/** Composes forwarded message body text combining an optional note with the original text. */
export function composeForwardedMessageText(originalText: string, optionalNote?: string): string {
  const cleanNote = (optionalNote ?? '').trim();
  const cleanOrig = originalText.trim();
  if (cleanNote && cleanOrig) {
    return `${cleanNote}\n\n${cleanOrig}`.slice(0, 2000);
  }
  if (cleanNote) {
    return cleanNote.slice(0, 2000);
  }
  return cleanOrig.slice(0, 2000);
}

/**
 * Filters conversations the user is allowed to forward a message into.
 * Excludes class_group threads where a student's class chat is locked (`chatEnabled === false`).
 */
export function getShareableConversations(params: {
  conversations: ChatConversation[];
  role: UserRole;
  classesById: Map<string, ClassGroup>;
  searchQuery?: string;
}): ChatConversation[] {
  const q = (params.searchQuery ?? '').trim().toLowerCase();
  return params.conversations.filter((conv) => {
    if (
      params.role === 'student' &&
      conv.type === 'class_group' &&
      conv.classId
    ) {
      const cls = params.classesById.get(conv.classId);
      if (cls && cls.chatEnabled === false) {
        return false;
      }
    }
    if (!q) return true;
    const participantText = Object.values(conv.participantLabels ?? {})
      .join(' ')
      .toLowerCase();
    return (
      conv.title.toLowerCase().includes(q) ||
      conv.classId.toLowerCase().includes(q) ||
      participantText.includes(q)
    );
  });
}
