import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  Copy,
  EyeOff,
  Forward,
  Image as ImageIcon,
  Mic,
  RotateCcw,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ChatConversation,
  ChatMessage,
  ClassGroup,
  UserRole,
} from '../types/exam';
import { formatAudioDuration } from '../utils/chatMedia';
import {
  buildSharedMessageCopyText,
  canRecallMessageForEveryone,
  getShareableConversations,
} from '../utils/chatMessageActions';

interface DeleteMessageModalProps {
  message: ChatMessage | null;
  actorId: string;
  busy: boolean;
  errorVi: string | null;
  onClose: () => void;
  onRecallForEveryone: (message: ChatMessage) => Promise<void>;
  onDeleteForMe: (message: ChatMessage) => Promise<void>;
}

/**
 * Confirmation modal allowing a participant to either:
 * - Recall their own message for everyone (strictly within 24 hours of sending)
 * - Delete any message for themselves only ("Chỉ mình bạn")
 */
export const DeleteMessageModal: React.FC<DeleteMessageModalProps> = ({
  message,
  actorId,
  busy,
  errorVi,
  onClose,
  onRecallForEveryone,
  onDeleteForMe,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!message) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [message, busy, onClose]);

  if (!message) return null;

  const isMine = message.senderId === actorId;
  const recallCheck = canRecallMessageForEveryone(message, actorId, nowMs);

  const previewSnippet = message.isRecalled
    ? 'Tin nhắn đã được thu hồi'
    : message.text.trim()
    ? message.text.trim().slice(0, 120)
    : message.attachmentType === 'question'
    ? `Câu hỏi: ${message.attachmentLabel || message.attachmentQuestionId}`
    : message.mediaType === 'image'
    ? 'Hình ảnh đính kèm'
    : message.mediaType === 'audio'
    ? 'Tin nhắn thoại'
    : 'Tin nhắn';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-msg-modal-title"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 bg-slate-50">
          <div className="flex items-center gap-2">
            <Trash2 className="h-4 w-4 text-rose-600" aria-hidden="true" />
            <h3 id="delete-msg-modal-title" className="text-sm font-bold text-slate-900">
              Xóa hoặc thu hồi tin nhắn
            </h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Đóng hộp thoại xóa tin nhắn"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Quoted target snippet */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
            <div className="font-semibold text-slate-900 mb-0.5">{message.senderName}</div>
            <div className="line-clamp-2 text-slate-600">{previewSnippet}</div>
          </div>

          {errorVi && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              {errorVi}
            </div>
          )}

          <div className="space-y-2.5">
            {/* Option 1: Recall for everyone (only shown for sender's non-recalled messages) */}
            {isMine && !message.isRecalled && (
              <button
                type="button"
                disabled={busy || !recallCheck.allowed}
                onClick={() => void onRecallForEveryone(message)}
                className={`w-full text-left rounded-xl border p-3.5 transition-colors ${
                  recallCheck.allowed
                    ? 'border-rose-200 bg-rose-50/70 hover:bg-rose-100/80 cursor-pointer'
                    : 'border-slate-200 bg-slate-50 opacity-75 cursor-not-allowed'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      recallCheck.allowed
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-xs sm:text-sm font-bold ${
                          recallCheck.allowed ? 'text-rose-900' : 'text-slate-600'
                        }`}
                      >
                        Thu hồi với tất cả mọi người
                      </span>
                      {recallCheck.allowed ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-white border border-rose-200 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          Còn {recallCheck.remainingLabelVi}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          Quá hạn 24 giờ
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                      {recallCheck.allowed
                        ? 'Gỡ bỏ nội dung, ảnh, giọng nói và câu hỏi đính kèm khỏi tất cả thành viên trong cuộc trò chuyện này (chỉ áp dụng trong vòng 24 giờ từ lúc gửi).'
                        : recallCheck.reasonVi}
                    </p>
                  </div>
                </div>
              </button>
            )}

            {/* Option 2: Delete for me only (always available) */}
            <button
              type="button"
              disabled={busy}
              onClick={() => void onDeleteForMe(message)}
              className="w-full text-left rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/40 p-3.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-white">
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-bold text-slate-900">
                    Xóa chỉ mình tôi
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    Tin nhắn này sẽ được ẩn khỏi màn hình của riêng bạn. Các thành viên khác trong cuộc trò chuyện vẫn xem được bình thường.
                  </p>
                </div>
              </div>
            </button>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ShareMessageModalProps {
  message: ChatMessage | null;
  currentConversationId: string;
  conversations: ChatConversation[];
  role: UserRole;
  classesById: Map<string, ClassGroup>;
  busy: boolean;
  errorVi: string | null;
  onClose: () => void;
  onConfirmShare: (params: {
    message: ChatMessage;
    targetConversationIds: string[];
    note: string;
  }) => Promise<void>;
}

const CONV_TYPE_TAG: Record<ChatConversation['type'], string> = {
  student_teacher: 'Hỏi bài 1-1',
  class_group: 'Nhóm lớp',
  teacher_superadmin: 'Superadmin',
  teacher_teacher: 'Giáo viên 1-1',
  teacher_lounge: 'Phòng GV',
};

/**
 * Modal for sharing/forwarding a chat message (text, image, voice clip, or attached HKICO question)
 * to one or more conversations, or copying its formatted summary to clipboard.
 */
export const ShareMessageModal: React.FC<ShareMessageModalProps> = ({
  message,
  currentConversationId,
  conversations,
  role,
  classesById,
  busy,
  errorVi,
  onClose,
  onConfirmShare,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConvIds, setSelectedConvIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!message) return;
    setSearchQuery('');
    setSelectedConvIds([]);
    setNote('');
    setCopied(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [message, busy, onClose]);

  const shareableConversations = useMemo(
    () =>
      getShareableConversations({
        conversations,
        role,
        classesById,
        searchQuery,
      }),
    [conversations, role, classesById, searchQuery]
  );

  if (!message) return null;

  const toggleTarget = (convId: string) => {
    setSelectedConvIds((prev) =>
      prev.includes(convId) ? prev.filter((id) => id !== convId) : [...prev, convId]
    );
  };

  const handleCopy = async () => {
    const text = buildSharedMessageCopyText(message);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy via temporary textarea
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-msg-modal-title"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 bg-slate-50">
          <div className="flex items-center gap-2">
            <Forward className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <h3 id="share-msg-modal-title" className="text-sm font-bold text-slate-900">
              Chia sẻ tin nhắn
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  Đã sao chép
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Sao chép nội dung
                </>
              )}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              aria-label="Đóng hộp thoại chia sẻ"
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Preview card of the message being shared */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-blue-900">
                Nguồn: {message.forwardedFromName || message.senderName}
              </span>
              <span className="text-slate-500">
                {new Date(message.createdAt).toLocaleString('vi-VN', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {message.attachmentType === 'question' && message.attachmentQuestionId && (
                <span className="inline-flex items-center gap-1 rounded-md bg-white border border-blue-200 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                  <BookOpen className="h-3 w-3" aria-hidden="true" />
                  {message.attachmentLabel || 'Câu hỏi HKICO đính kèm'}
                </span>
              )}
              {message.mediaType === 'image' && (
                <span className="inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  <ImageIcon className="h-3 w-3 text-blue-600" aria-hidden="true" />
                  Hình ảnh đính kèm
                </span>
              )}
              {message.mediaType === 'audio' && (
                <span className="inline-flex items-center gap-1 rounded-md bg-white border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  <Mic className="h-3 w-3" aria-hidden="true" />
                  Tin nhắn thoại
                  {typeof message.mediaDurationSec === 'number' && message.mediaDurationSec > 0
                    ? ` (${formatAudioDuration(message.mediaDurationSec)})`
                    : ''}
                </span>
              )}
            </div>

            {message.mediaType === 'image' && message.mediaDataUrl && (
              <img
                src={message.mediaDataUrl}
                alt="Ảnh chuẩn bị chia sẻ"
                className="max-h-28 w-auto rounded-lg border border-slate-200 bg-white object-contain"
              />
            )}

            {message.text.trim() && (
              <p className="text-xs text-slate-700 line-clamp-3 whitespace-pre-wrap">
                {message.text}
              </p>
            )}
          </div>

          {/* Optional accompanying note */}
          <div>
            <label
              htmlFor="share-msg-note"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Lời nhắn kèm theo (không bắt buộc)
            </label>
            <input
              id="share-msg-note"
              type="text"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Cả lớp xem kỹ hướng dẫn câu này nhé..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          {errorVi && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              {errorVi}
            </div>
          )}

          {/* Target conversations picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="share-conv-search"
                className="text-xs font-bold text-slate-800 flex items-center gap-1.5"
              >
                <Users className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                Chọn cuộc trò chuyện nhận chia sẻ
              </label>
              {selectedConvIds.length > 0 && (
                <span className="text-[11px] font-bold text-blue-700">
                  Đã chọn {selectedConvIds.length}
                </span>
              )}
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="share-conv-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên lớp, giáo viên hoặc cuộc trò chuyện..."
                className="w-full rounded-xl border border-slate-200 pl-8 pr-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
              {shareableConversations.length === 0 ? (
                <div className="py-8 px-4 text-center text-xs text-slate-400">
                  Không tìm thấy cuộc trò chuyện phù hợp để chia sẻ.
                </div>
              ) : (
                shareableConversations.map((conv) => {
                  const isChecked = selectedConvIds.includes(conv.id);
                  const isCurrent = conv.id === currentConversationId;
                  return (
                    <label
                      key={conv.id}
                      className={`flex items-center gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                        isChecked ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleTarget(conv.id)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {conv.title}
                          </span>
                          {isCurrent && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 shrink-0">
                              Hiện tại
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {CONV_TYPE_TAG[conv.type]}
                          {conv.classId ? ` · Lớp ${conv.classId}` : ''}
                        </div>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={busy || selectedConvIds.length === 0}
            onClick={() =>
              void onConfirmShare({
                message,
                targetConversationIds: selectedConvIds,
                note,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {busy
              ? 'Đang chia sẻ...'
              : `Chia sẻ ngay${selectedConvIds.length > 0 ? ` (${selectedConvIds.length})` : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
};
