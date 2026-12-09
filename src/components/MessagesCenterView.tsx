import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ImagePlus,
  Loader2,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { ClassGroup, CourseSubject, ExamAttempt, UserRole } from '../types/exam';
import {
  type ChatMediaPayload,
  compressImageFileToDataUrl,
} from '../utils/chatMedia';
import {
  type AuthorizedContact,
  buildAuthorizedContacts,
  buildDirectThreadId,
  type ChatParticipantProfile,
  type DirectMessageRecord,
  type DirectThreadRecord,
  getQuickRepliesForRole,
  getRoleMessagingPolicySummary,
  isRolePairAllowed,
  isThreadUnreadForUser,
  ROLE_DISPLAY_VI,
} from '../utils/messagingLogic';
import {
  markDirectThreadRead,
  sendDirectMessage,
  subscribeThreadMessages,
} from '../services/messagingService';
import {
  type AttachedQuestionDraft,
  QuestionAttachmentBubbleCard,
  QuestionPickerModal,
  QuestionPreviewModal,
} from './QuestionAttachmentPreview';
import { StudentAvatar } from './StudentAvatar';
import { ZoomableImageLightbox } from './ZoomableImageLightbox';

interface MessagesCenterViewProps {
  actor: ChatParticipantProfile;
  directoryProfiles: ChatParticipantProfile[];
  classes: ClassGroup[];
  threads: DirectThreadRecord[];
  allowedSubjects: CourseSubject[];
  studentAttempts: ExamAttempt[];
}

const ROLE_PILL_STYLE: Record<UserRole, string> = {
  student: 'bg-sky-50 text-sky-800 border-sky-200',
  parent: 'bg-teal-50 text-teal-800 border-teal-200',
  teacher: 'bg-amber-50 text-amber-800 border-amber-200',
  superadmin: 'bg-indigo-50 text-indigo-800 border-indigo-200',
};

function formatShortTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

export const MessagesCenterView: React.FC<MessagesCenterViewProps> = ({
  actor,
  directoryProfiles,
  classes,
  threads,
  allowedSubjects,
  studentAttempts,
}) => {
  const [searchText, setSearchText] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [selectedPeerUid, setSelectedPeerUid] = useState<string>('');
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const [messages, setMessages] = useState<DirectMessageRecord[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Composer state
  const [draftText, setDraftText] = useState('');
  const [draftMedia, setDraftMedia] = useState<ChatMediaPayload | null>(null);
  const [draftQuestion, setDraftQuestion] = useState<AttachedQuestionDraft | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  // Modals
  const [pickerOpen, setPickerOpen] = useState(false);
  const [inspectQuestionId, setInspectQuestionId] = useState<string | null>(null);
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Build authorized contacts strictly following role logic
  const authorizedContacts = useMemo(
    () => buildAuthorizedContacts(actor, directoryProfiles, classes),
    [actor, directoryProfiles, classes]
  );

  // Map peerUid -> thread
  const threadByPeerUid = useMemo(() => {
    const map = new Map<string, DirectThreadRecord>();
    for (const t of threads) {
      const peer = t.participantUids.find((u) => u !== actor.uid);
      if (peer) map.set(peer, t);
    }
    return map;
  }, [threads, actor.uid]);

  // Also include peers from existing threads even if their chat_profile hasn't synced yet
  const mergedContacts = useMemo(() => {
    const map = new Map<string, AuthorizedContact>();
    for (const c of authorizedContacts) {
      map.set(c.uid, c);
    }
    for (const t of threads) {
      const peerUid = t.participantUids.find((u) => u !== actor.uid);
      if (!peerUid || map.has(peerUid)) continue;
      const peerRole = t.participantRoles[peerUid] ?? 'student';
      if (!isRolePairAllowed(actor.role, peerRole)) continue;
      map.set(peerUid, {
        uid: peerUid,
        fullName: t.participantNames[peerUid] || 'Người dùng',
        role: peerRole,
        accountCode: t.participantCodes[peerUid] || '',
        avatarId: t.participantAvatars?.[peerUid],
        relationLabel: t.contextLabel || ROLE_DISPLAY_VI[peerRole],
        priority: 5,
      });
    }

    return Array.from(map.values()).sort((a, b) => {
      const ta = threadByPeerUid.get(a.uid);
      const tb = threadByPeerUid.get(b.uid);
      const timeA = ta?.lastMessageAt || '';
      const timeB = tb?.lastMessageAt || '';
      if (timeA && timeB && timeA !== timeB) return timeB.localeCompare(timeA);
      if (timeA && !timeB) return -1;
      if (!timeA && timeB) return 1;
      if (a.priority !== b.priority) return a.priority - b.priority;
      return a.fullName.localeCompare(b.fullName, 'vi');
    });
  }, [authorizedContacts, threads, actor.uid, actor.role, threadByPeerUid]);

  // Allowed role filter chips for this actor
  const availableRoleFilters = useMemo(() => {
    const roles: UserRole[] = (['teacher', 'student', 'parent', 'superadmin'] as UserRole[]).filter(
      (r) => isRolePairAllowed(actor.role, r)
    );
    return roles;
  }, [actor.role]);

  const filteredContacts = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return mergedContacts.filter((c) => {
      if (roleFilter !== 'all' && c.role !== roleFilter) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.accountCode.toLowerCase().includes(q) ||
        c.relationLabel.toLowerCase().includes(q)
      );
    });
  }, [mergedContacts, roleFilter, searchText]);

  // Auto-select first contact on desktop when nothing selected yet
  useEffect(() => {
    if (!selectedPeerUid && mergedContacts.length > 0) {
      setSelectedPeerUid(mergedContacts[0].uid);
    } else if (
      selectedPeerUid &&
      mergedContacts.length > 0 &&
      !mergedContacts.some((c) => c.uid === selectedPeerUid)
    ) {
      setSelectedPeerUid(mergedContacts[0].uid);
    }
  }, [mergedContacts, selectedPeerUid]);

  const activeContact = useMemo(
    () => mergedContacts.find((c) => c.uid === selectedPeerUid) ?? null,
    [mergedContacts, selectedPeerUid]
  );

  const activeThreadId = useMemo(
    () => (activeContact ? buildDirectThreadId(actor.uid, activeContact.uid) : ''),
    [actor.uid, activeContact]
  );

  const activeThread = activeContact ? threadByPeerUid.get(activeContact.uid) ?? null : null;

  // Subscribe to real-time messages for the active thread
  useEffect(() => {
    if (!activeThreadId || !activeThread) {
      setMessages([]);
      setLoadingMessages(false);
      return;
    }
    setLoadingMessages(true);
    const unsub = subscribeThreadMessages(activeThreadId, (list) => {
      setMessages(list);
      setLoadingMessages(false);
    });
    return () => unsub();
  }, [activeThreadId, Boolean(activeThread)]);

  // Mark active thread as read whenever opened or new incoming message arrives
  useEffect(() => {
    if (!activeThread) return;
    if (isThreadUnreadForUser(activeThread, actor.uid)) {
      void markDirectThreadRead(activeThread.id, actor.uid);
    }
  }, [activeThread, actor.uid, messages.length]);

  // Smooth scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, activeThreadId]);

  const completedQuestionIds = useMemo(() => {
    const ids = new Set<string>();
    for (const att of studentAttempts) {
      for (const qId of Object.keys(att.answers ?? {})) {
        ids.add(qId);
      }
    }
    return ids;
  }, [studentAttempts]);

  const quickReplies = useMemo(() => getQuickRepliesForRole(actor.role), [actor.role]);

  const handlePickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSendError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      if (!compressed.ok) {
        setSendError(compressed.errorVi);
        return;
      }
      setDraftMedia(compressed.media);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Không thể nén ảnh đính kèm.');
    }
  };

  const handleSend = async () => {
    if (!activeContact || sending) return;
    setSendError(null);
    setSending(true);
    try {
      const res = await sendDirectMessage({
        actor,
        target: activeContact,
        allProfiles: directoryProfiles,
        classes,
        text: draftText,
        media: draftMedia,
        attachedQuestionId: draftQuestion?.id,
        attachedQuestionLabel: draftQuestion?.label,
      });
      if (!res.ok) {
        setSendError(res.errorVi);
        return;
      }
      setDraftText('');
      setDraftMedia(null);
      setDraftQuestion(null);
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      aria-label="Trung tâm tin nhắn theo vai trò"
      className="mx-auto max-w-6xl space-y-4"
    >
      {/* Compact Header & Role Safety Policy Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 sm:px-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B2242] text-white shrink-0">
            <MessageSquare className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-extrabold text-[#0B2242] leading-tight">
              Tin nhắn &amp; Trao đổi học tập
            </h1>
            <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{getRoleMessagingPolicySummary(actor.role)}</span>
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-bold shrink-0 ${ROLE_PILL_STYLE[actor.role]}`}
        >
          Vai trò: {ROLE_DISPLAY_VI[actor.role]}
        </span>
      </div>

      {/* Main 2-Pane Messaging Container */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px] max-h-[calc(100vh-210px)]">
        {/* LEFT PANE: CONTACTS & THREADS LIST */}
        <aside
          aria-label="Danh sách hội thoại"
          className={`lg:col-span-4 border-r border-slate-200 flex flex-col min-h-0 ${
            mobileShowChat ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Search & Role Filter */}
          <div className="p-3 border-b border-slate-100 space-y-2.5 bg-slate-50/70">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm tên, mã HS/GV/PH..."
                aria-label="Tìm kiếm liên hệ"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8.5 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setRoleFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  roleFilter === 'all'
                    ? 'bg-[#0B2242] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Tất cả ({mergedContacts.length})
              </button>
              {availableRoleFilters.map((r) => {
                const count = mergedContacts.filter((c) => c.role === r).length;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      roleFilter === r
                        ? 'bg-[#0B2242] text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {ROLE_DISPLAY_VI[r]} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contact Rows */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredContacts.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <MessageSquare className="w-7 h-7 text-slate-300 mx-auto" aria-hidden="true" />
                <p className="text-xs font-bold text-slate-700">
                  Chưa tìm thấy liên hệ phù hợp
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Danh sách liên hệ sẽ tự động cập nhật khi giáo viên, phụ huynh hoặc quản trị viên đăng nhập hệ thống.
                </p>
              </div>
            ) : (
              filteredContacts.map((contact) => {
                const thread = threadByPeerUid.get(contact.uid);
                const unread = thread ? isThreadUnreadForUser(thread, actor.uid) : false;
                const isSelected = contact.uid === selectedPeerUid;
                return (
                  <button
                    key={contact.uid}
                    type="button"
                    onClick={() => {
                      setSelectedPeerUid(contact.uid);
                      setMobileShowChat(true);
                      setSendError(null);
                    }}
                    className={`w-full px-3.5 py-3 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50/90 border-l-2 border-l-[#0284C7]'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="relative shrink-0 mt-0.5">
                      <StudentAvatar
                        avatarId={contact.avatarId}
                        role={contact.role}
                        size="sm"
                      />
                      {unread && (
                        <span
                          aria-label="Có tin nhắn chưa đọc"
                          className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-sky-600 ring-2 ring-white"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs sm:text-[13px] truncate ${
                            unread
                              ? 'font-extrabold text-[#0B2242]'
                              : 'font-bold text-slate-900'
                          }`}
                        >
                          {contact.fullName}
                        </span>
                        {thread?.lastMessageAt && (
                          <span className="text-[10.5px] font-mono text-slate-400 shrink-0 tabular-nums">
                            {formatShortTime(thread.lastMessageAt)}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={`inline-flex rounded px-1.5 py-0 text-[10px] font-bold border ${ROLE_PILL_STYLE[contact.role]}`}
                        >
                          {ROLE_DISPLAY_VI[contact.role]}
                        </span>
                        <span className="text-[10.5px] text-slate-500 truncate">
                          {contact.relationLabel}
                        </span>
                      </div>

                      <p
                        className={`text-[11.5px] truncate pt-0.5 ${
                          unread
                            ? 'font-semibold text-slate-900'
                            : 'text-slate-500'
                        }`}
                      >
                        {thread?.lastMessageText
                          ? thread.lastMessageSenderUid === actor.uid
                            ? `Bạn: ${thread.lastMessageText}`
                            : thread.lastMessageText
                          : `Bấm để bắt đầu trao đổi (${contact.accountCode})`}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT PANE: ACTIVE CONVERSATION */}
        <div
          className={`lg:col-span-8 flex flex-col min-h-0 bg-[#F8FAFC]/60 ${
            mobileShowChat ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!activeContact ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-300" aria-hidden="true" />
              <p className="text-sm font-extrabold text-[#0B2242]">
                Chọn một liên hệ bên trái để bắt đầu trò chuyện
              </p>
              <p className="text-xs text-slate-500 max-w-sm">
                Bạn có thể nhắn tin trao đổi tiến độ học tập, gửi ảnh chụp khối lệnh hoặc đính kèm trực tiếp câu hỏi HKICO.
              </p>
            </div>
          ) : (
            <>
              {/* Active Contact Header */}
              <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    aria-label="Quay lại danh sách liên hệ"
                    className="lg:hidden p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <StudentAvatar
                    avatarId={activeContact.avatarId}
                    role={activeContact.role}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-sm font-extrabold text-[#0B2242] truncate">
                        {activeContact.fullName}
                      </h2>
                      <span
                        className={`inline-flex rounded-md border px-1.5 py-0 text-[10px] font-bold ${ROLE_PILL_STYLE[activeContact.role]}`}
                      >
                        {ROLE_DISPLAY_VI[activeContact.role]}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {activeContact.relationLabel}
                      {activeContact.accountCode ? ` · ${activeContact.accountCode}` : ''}
                    </p>
                  </div>
                </div>
              </div>

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loadingMessages ? (
                  <div className="flex items-center justify-center py-12 text-xs text-slate-500 gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-sky-600" aria-hidden="true" />
                    Đang tải lịch sử tin nhắn...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center space-y-2 max-w-md mx-auto my-6">
                    <Sparkles className="w-6 h-6 text-sky-600 mx-auto" aria-hidden="true" />
                    <p className="text-xs font-bold text-[#0B2242]">
                      Bắt đầu cuộc trò chuyện với {activeContact.fullName}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Chọn nhanh một mẫu câu bên dưới hoặc đính kèm câu hỏi / hình ảnh bài làm để trao đổi trực tiếp.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderUid === actor.uid;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-2xs ${
                            isMine
                              ? 'bg-[#0B2242] text-white rounded-br-md'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-bl-md'
                          }`}
                        >
                          {!isMine && (
                            <p className="text-[10.5px] font-bold text-sky-700 mb-1">
                              {msg.senderName}
                            </p>
                          )}

                          {msg.attachedQuestionId && (
                            <QuestionAttachmentBubbleCard
                              questionId={msg.attachedQuestionId}
                              isMine={isMine}
                              onInspect={(qId) => setInspectQuestionId(qId)}
                            />
                          )}

                          {msg.mediaType === 'image' && msg.mediaDataUrl && (
                            <button
                              type="button"
                              onClick={() => setZoomedImageUrl(msg.mediaDataUrl!)}
                              className="block mb-2 rounded-xl overflow-hidden border border-white/20 cursor-zoom-in"
                              title="Bấm để phóng to ảnh"
                            >
                              <img
                                src={msg.mediaDataUrl}
                                alt={msg.mediaFileName || 'Ảnh đính kèm'}
                                className="max-h-56 w-auto object-contain bg-slate-900/5"
                              />
                            </button>
                          )}

                          {msg.text && (
                            <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                          )}

                          <p
                            className={`mt-1 text-[10px] font-mono tabular-nums text-right ${
                              isMine ? 'text-sky-200/80' : 'text-slate-400'
                            }`}
                          >
                            {formatShortTime(msg.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Replies + Composer */}
              <div className="bg-white border-t border-slate-200 p-3 space-y-2.5">
                {/* Role-Specific Quick Reply Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {quickReplies.map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setDraftText(tpl)}
                      className="shrink-0 rounded-full border border-slate-200 bg-slate-50 hover:border-sky-300 hover:bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors cursor-pointer"
                    >
                      {tpl}
                    </button>
                  ))}
                </div>

                {/* Draft Attachment Previews */}
                {(draftMedia || draftQuestion) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {draftQuestion && (
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-900">
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{draftQuestion.label}</span>
                        <button
                          type="button"
                          onClick={() => setDraftQuestion(null)}
                          aria-label="Gỡ câu hỏi đính kèm"
                          className="ml-0.5 rounded-full p-0.5 hover:bg-sky-200 cursor-pointer"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </span>
                    )}
                    {draftMedia?.mediaType === 'image' && (
                      <div className="relative inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 pr-7">
                        <img
                          src={draftMedia.mediaDataUrl}
                          alt="Xem trước ảnh"
                          className="h-10 w-10 rounded-lg object-cover"
                        />
                        <span className="text-[11px] font-semibold text-slate-700 max-w-[140px] truncate">
                          {draftMedia.mediaFileName || 'Ảnh đính kèm'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDraftMedia(null)}
                          aria-label="Gỡ ảnh đính kèm"
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-500 hover:bg-slate-200 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {sendError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                  >
                    {sendError}
                  </p>
                )}

                {/* Input Row */}
                <div className="flex items-end gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handlePickImage}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Đính kèm ảnh chụp bài làm"
                    aria-label="Đính kèm ảnh"
                    className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-[#0B2242] transition-colors cursor-pointer shrink-0"
                  >
                    <ImagePlus className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    title="Đính kèm câu hỏi HKICO để hỏi bài"
                    aria-label="Đính kèm câu hỏi HKICO"
                    className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-[#0B2242] transition-colors cursor-pointer shrink-0"
                  >
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <textarea
                    rows={1}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSend();
                      }
                    }}
                    placeholder={`Nhắn cho ${activeContact.fullName}... (Enter để gửi)`}
                    aria-label="Nội dung tin nhắn"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none resize-none max-h-28"
                  />

                  <button
                    type="button"
                    disabled={sending || (!draftText.trim() && !draftMedia && !draftQuestion)}
                    onClick={() => void handleSend()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-50 px-4 py-2.5 text-xs font-extrabold text-white transition-colors active:scale-[0.98] cursor-pointer shrink-0"
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">Gửi</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modals for Question Attachment & Zoomable Image */}
      <QuestionPickerModal
        open={pickerOpen}
        allowedSubjects={allowedSubjects}
        studentAttempts={studentAttempts}
        onSelect={(draft) => {
          setDraftQuestion(draft);
          setPickerOpen(false);
        }}
        onInspect={(qId) => setInspectQuestionId(qId)}
        onClose={() => setPickerOpen(false)}
      />

      <QuestionPreviewModal
        questionId={inspectQuestionId}
        role={actor.role}
        completedQuestionIds={completedQuestionIds}
        onClose={() => setInspectQuestionId(null)}
      />

      {zoomedImageUrl && (
        <ZoomableImageLightbox
          src={zoomedImageUrl}
          alt="Ảnh đính kèm trong tin nhắn"
          title="Ảnh đính kèm trong hội thoại"
          onClose={() => setZoomedImageUrl(null)}
        />
      )}
    </section>
  );
};
