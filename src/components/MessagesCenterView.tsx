import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Ban,
  BookOpen,
  Check,
  CheckCheck,
  Clock,
  EyeOff,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  PanelRight,
  Pin,
  PinOff,
  Reply,
  Search,
  Send,
  ShieldCheck,
  Smile,
  Square,
  Trash2,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type { ClassGroup, CourseSubject, ExamAttempt, UserRole } from '../types/exam';
import {
  audioBlobToMediaPayload,
  type ChatMediaPayload,
  compressImageFileToDataUrl,
  formatAudioDuration,
  pickSupportedAudioRecorderMime,
  resolveAttachedQuestionRecord,
} from '../utils/chatMedia';
import {
  type AuthorizedClassRoom,
  type AuthorizedContact,
  buildAuthorizedClassRooms,
  buildAuthorizedContacts,
  buildDirectThreadId,
  type ChatParticipantProfile,
  type ClassChatMessageRecord,
  type ClassChatRoomRecord,
  COMPOSER_EMOJI_SET,
  type DirectMessageRecord,
  type DirectThreadRecord,
  type DisappearingMode,
  evaluateClassChatUnsend,
  evaluateUnsendForEveryone,
  formatMessageDateDivider,
  formatRemainingHoursMinutes,
  getQuickRepliesForRole,
  getRoleMessagingPolicySummary,
  isLastMessageSeenByPeer,
  isMessageExpired,
  isMessageVisibleForUser,
  isRolePairAllowed,
  isThreadUnreadForUser,
  QUICK_REACTION_EMOJIS,
  ROLE_DISPLAY_VI,
} from '../utils/messagingLogic';
import {
  deleteMessageForMeOnly,
  markDirectThreadRead,
  purgeExpiredDirectMessages,
  sendClassChatMessage,
  sendDirectMessage,
  setPinnedClassChatMessage,
  setPinnedMessageInThread,
  setThreadDisappearingMode,
  subscribeClassChatMessages,
  subscribeClassChatRoom,
  subscribeThreadMessages,
  toggleMessageReaction,
  toggleThreadArchive,
  toggleThreadPin,
  unsendClassChatMessage,
  unsendMessageForEveryone,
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

function summarizeMessageForReply(msg: DirectMessageRecord): string {
  if (msg.text.trim()) return msg.text.trim().slice(0, 120);
  if (msg.attachedQuestionId) return '[Câu hỏi HKICO đính kèm]';
  if (msg.mediaType === 'image') return '[Hình ảnh]';
  if (msg.mediaType === 'audio') return '[Tin nhắn thoại]';
  return 'Tin nhắn';
}

export const MessagesCenterView: React.FC<MessagesCenterViewProps> = ({
  actor,
  directoryProfiles,
  classes,
  threads,
  allowedSubjects,
  studentAttempts,
}) => {
  // Left sidebar inbox controls
  const [inboxTab, setInboxTab] = useState<'inbox' | 'archived'>('inbox');
  const [searchText, setSearchText] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'class_group' | UserRole>('all');
  const [selectedPeerUid, setSelectedPeerUid] = useState<string>('');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [mobileShowChat, setMobileShowChat] = useState(false);

  // Class Group Chat state ("Nhóm lớp")
  const [classRoomsMeta, setClassRoomsMeta] = useState<Record<string, ClassChatRoomRecord | null>>(
    {}
  );
  const [classMessages, setClassMessages] = useState<ClassChatMessageRecord[]>([]);
  const [loadingClassMessages, setLoadingClassMessages] = useState(false);

  // Active thread messages & UI controls
  const [messages, setMessages] = useState<DirectMessageRecord[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [showInChatSearch, setShowInChatSearch] = useState(false);
  const [inChatQuery, setInChatQuery] = useState('');
  const [showArchiveDrawer, setShowArchiveDrawer] = useState(false);
  const [archiveTab, setArchiveTab] = useState<'images' | 'questions' | 'audio' | 'pinned'>(
    'images'
  );
  const [reactionPickerMsgId, setReactionPickerMsgId] = useState<string | null>(null);

  // Composer state
  const [draftText, setDraftText] = useState('');
  const [draftMedia, setDraftMedia] = useState<ChatMediaPayload | null>(null);
  const [draftQuestion, setDraftQuestion] = useState<AttachedQuestionDraft | null>(null);
  const [replyTarget, setReplyTarget] = useState<{
    id: string;
    senderName: string;
    preview: string;
  } | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartRef = useRef<number>(0);

  // Modals
  const [pickerOpen, setPickerOpen] = useState(false);
  const [inspectQuestionId, setInspectQuestionId] = useState<string | null>(null);
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);
  const [deleteDialogMsg, setDeleteDialogMsg] = useState<DirectMessageRecord | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // 24h Disappearing mode draft (used before thread exists) + live minute clock
  const [draftDisappearingMode, setDraftDisappearingMode] = useState<DisappearingMode>('off');
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!deleteDialogMsg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleteBusy) setDeleteDialogMsg(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteDialogMsg, deleteBusy]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Clean up audio recording stream/timer on unmount
  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  // Build authorized contacts & authorized Class Group Chat rooms strictly following role logic
  const authorizedContacts = useMemo(
    () => buildAuthorizedContacts(actor, directoryProfiles, classes),
    [actor, directoryProfiles, classes]
  );

  const authorizedClassRooms = useMemo(
    () => buildAuthorizedClassRooms(actor, classes, directoryProfiles),
    [actor, classes, directoryProfiles]
  );

  const authorizedClassIdsKey = useMemo(
    () => authorizedClassRooms.map((r) => r.classId).join('|'),
    [authorizedClassRooms]
  );

  // Subscribe to real-time room metadata (latest message preview & pin) for every authorized class room
  useEffect(() => {
    if (authorizedClassRooms.length === 0) {
      setClassRoomsMeta({});
      return;
    }
    const unsubs = authorizedClassRooms.map((room) =>
      subscribeClassChatRoom(room.classId, (meta) => {
        setClassRoomsMeta((prev) => ({ ...prev, [room.classId]: meta }));
      })
    );
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authorizedClassIdsKey]);

  // Map peerUid -> thread
  const threadByPeerUid = useMemo(() => {
    const map = new Map<string, DirectThreadRecord>();
    for (const t of threads) {
      const peer = t.participantUids.find((u) => u !== actor.uid);
      if (peer) map.set(peer, t);
    }
    return map;
  }, [threads, actor.uid]);

  // Merge authorized contacts + existing thread peers (strictly filtered for students: homeroom teacher ONLY)
  const mergedContacts = useMemo(() => {
    const map = new Map<string, AuthorizedContact>();
    for (const c of authorizedContacts) {
      map.set(c.uid, c);
    }
    if (actor.role !== 'student') {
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
    }

    return Array.from(map.values()).sort((a, b) => {
      const ta = threadByPeerUid.get(a.uid);
      const tb = threadByPeerUid.get(b.uid);
      const pinA = Boolean(ta?.pinnedBy?.[actor.uid]);
      const pinB = Boolean(tb?.pinnedBy?.[actor.uid]);
      if (pinA !== pinB) return pinA ? -1 : 1;

      const timeA = ta?.lastMessageAt || '';
      const timeB = tb?.lastMessageAt || '';
      if (timeA && timeB && timeA !== timeB) return timeB.localeCompare(timeA);
      if (timeA && !timeB) return -1;
      if (!timeA && timeB) return 1;
      if (a.priority !== b.priority) return a.priority - b.priority;
      return a.fullName.localeCompare(b.fullName, 'vi');
    });
  }, [authorizedContacts, threads, actor.uid, actor.role, threadByPeerUid]);

  const archivedCount = useMemo(
    () =>
      mergedContacts.filter((c) => Boolean(threadByPeerUid.get(c.uid)?.archivedBy?.[actor.uid]))
        .length,
    [mergedContacts, threadByPeerUid, actor.uid]
  );

  const availableRoleFilters = useMemo(() => {
    if (actor.role === 'student') return [];
    return (['teacher', 'student', 'parent', 'superadmin'] as UserRole[]).filter((r) =>
      isRolePairAllowed(actor.role, r)
    );
  }, [actor.role]);

  const filteredClassRooms = useMemo(() => {
    if (inboxTab === 'archived') return [];
    if (roleFilter !== 'all' && roleFilter !== 'class_group') return [];
    const q = searchText.trim().toLowerCase();
    return authorizedClassRooms.filter((room) => {
      if (!q) return true;
      const meta = classRoomsMeta[room.classId];
      return (
        room.className.toLowerCase().includes(q) ||
        room.classCode.toLowerCase().includes(q) ||
        room.teacherName.toLowerCase().includes(q) ||
        (meta?.lastMessageText || '').toLowerCase().includes(q)
      );
    });
  }, [authorizedClassRooms, classRoomsMeta, inboxTab, roleFilter, searchText]);

  const filteredContacts = useMemo(() => {
    if (roleFilter === 'class_group') return [];
    const q = searchText.trim().toLowerCase();
    return mergedContacts.filter((c) => {
      const thread = threadByPeerUid.get(c.uid);
      const isArchived = Boolean(thread?.archivedBy?.[actor.uid]);
      if (inboxTab === 'archived' && !isArchived) return false;
      if (inboxTab === 'inbox' && isArchived) return false;
      if (roleFilter !== 'all' && c.role !== roleFilter) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.accountCode.toLowerCase().includes(q) ||
        c.relationLabel.toLowerCase().includes(q) ||
        (thread?.lastMessageText || '').toLowerCase().includes(q)
      );
    });
  }, [mergedContacts, threadByPeerUid, actor.uid, inboxTab, roleFilter, searchText]);

  // Keep a valid conversation selected (Students default to their Class Group or Homeroom Teacher)
  useEffect(() => {
    const hasValidClass =
      Boolean(selectedClassId) &&
      authorizedClassRooms.some((r) => r.classId === selectedClassId);
    const hasValidPeer =
      Boolean(selectedPeerUid) && mergedContacts.some((c) => c.uid === selectedPeerUid);

    if (hasValidClass || hasValidPeer) return;

    if (actor.role === 'student') {
      if (authorizedClassRooms.length > 0) {
        setSelectedClassId(authorizedClassRooms[0].classId);
        setSelectedPeerUid('');
        return;
      }
      if (mergedContacts.length > 0) {
        setSelectedPeerUid(mergedContacts[0].uid);
        setSelectedClassId('');
        return;
      }
    } else {
      if (mergedContacts.length > 0) {
        setSelectedPeerUid(mergedContacts[0].uid);
        setSelectedClassId('');
        return;
      }
      if (authorizedClassRooms.length > 0) {
        setSelectedClassId(authorizedClassRooms[0].classId);
        setSelectedPeerUid('');
        return;
      }
    }
    setSelectedPeerUid('');
    setSelectedClassId('');
  }, [actor.role, authorizedClassRooms, mergedContacts, selectedClassId, selectedPeerUid]);

  const activeClassRoom: AuthorizedClassRoom | null = useMemo(
    () =>
      selectedClassId
        ? authorizedClassRooms.find((r) => r.classId === selectedClassId) ?? null
        : null,
    [authorizedClassRooms, selectedClassId]
  );

  const activeClassRoomMeta: ClassChatRoomRecord | null = activeClassRoom
    ? classRoomsMeta[activeClassRoom.classId] ?? null
    : null;

  const activeContact = useMemo(
    () =>
      !activeClassRoom && selectedPeerUid
        ? mergedContacts.find((c) => c.uid === selectedPeerUid) ?? null
        : null,
    [activeClassRoom, mergedContacts, selectedPeerUid]
  );

  const activeThreadId = useMemo(
    () => (activeContact ? buildDirectThreadId(actor.uid, activeContact.uid) : ''),
    [actor.uid, activeContact]
  );

  const activeThread = activeContact ? threadByPeerUid.get(activeContact.uid) ?? null : null;
  const activeConversationKey = activeClassRoom
    ? `class:${activeClassRoom.classId}`
    : activeThreadId;

  // Reset per-chat ephemeral states when switching conversations
  useEffect(() => {
    setReplyTarget(null);
    setReactionPickerMsgId(null);
    setShowEmojiPicker(false);
    setInChatQuery('');
    setShowInChatSearch(false);
    setSendError(null);
    setDeleteDialogMsg(null);
    setDraftDisappearingMode('off');
  }, [activeConversationKey]);

  // Subscribe to real-time messages for Class Group Chat
  useEffect(() => {
    if (!activeClassRoom) {
      setClassMessages([]);
      setLoadingClassMessages(false);
      return;
    }
    setLoadingClassMessages(true);
    const unsub = subscribeClassChatMessages(activeClassRoom.classId, (list) => {
      setClassMessages(list);
      setLoadingClassMessages(false);
    });
    return () => unsub();
  }, [activeClassRoom?.classId]);

  const effectiveDisappearingMode: DisappearingMode = activeThread
    ? activeThread.disappearingMode === '24h'
      ? '24h'
      : 'off'
    : draftDisappearingMode;

  const handleToggleDisappearing24h = async () => {
    const nextMode: DisappearingMode = effectiveDisappearingMode === '24h' ? 'off' : '24h';
    if (!activeThread) {
      setDraftDisappearingMode(nextMode);
      return;
    }
    const res = await setThreadDisappearingMode(activeThread.id, nextMode);
    if (!res.ok) setSendError(res.errorVi);
  };

  // Subscribe to real-time messages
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

  // Mark active thread as read
  useEffect(() => {
    if (!activeThread) return;
    if (isThreadUnreadForUser(activeThread, actor.uid)) {
      void markDirectThreadRead(activeThread.id, actor.uid);
    }
  }, [activeThread, actor.uid, messages.length]);

  // Smooth scroll on new messages
  useEffect(() => {
    if (!inChatQuery) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, classMessages.length, activeConversationKey, inChatQuery]);

  // Auto-purge expired 24h messages in background (DM threads only)
  useEffect(() => {
    if (!activeThreadId || activeClassRoom || messages.length === 0) return;
    const expiredIds = messages.filter((m) => isMessageExpired(m, nowTick)).map((m) => m.id);
    if (expiredIds.length > 0) {
      void purgeExpiredDirectMessages(activeThreadId, expiredIds);
    }
  }, [activeThreadId, activeClassRoom, messages, nowTick]);

  // Visible messages unified across DM & Class Group Chat
  const activeVisibleMessages: DirectMessageRecord[] = useMemo(() => {
    if (activeClassRoom) {
      return classMessages.map((m) => ({
        id: m.id,
        threadId: m.classId,
        senderUid: m.senderUid,
        senderName: m.senderName,
        senderRole: m.senderRole,
        text: m.text,
        mediaType: m.mediaType,
        mediaDataUrl: m.mediaDataUrl,
        mediaMimeType: m.mediaMimeType,
        mediaFileName: m.mediaFileName,
        mediaDurationSec: m.mediaDurationSec,
        attachedQuestionId: m.attachedQuestionId,
        replyToId: m.replyToId,
        replyToSenderName: m.replyToSenderName,
        replyToPreview: m.replyToPreview,
        unsentForAll: m.unsentForAll,
        unsentAt: m.unsentAt,
        unsentByUid: m.unsentByUid,
        createdAt: m.createdAt,
      }));
    }
    return messages.filter((m) => isMessageVisibleForUser(m, actor.uid, nowTick));
  }, [activeClassRoom, classMessages, messages, actor.uid, nowTick]);

  // Filtered messages for In-Chat Search
  const visibleMessages = useMemo(() => {
    const q = inChatQuery.trim().toLowerCase();
    if (!q) return activeVisibleMessages;
    return activeVisibleMessages.filter(
      (m) =>
        !m.unsentForAll &&
        (m.text.toLowerCase().includes(q) ||
          m.senderName.toLowerCase().includes(q) ||
          (m.mediaFileName || '').toLowerCase().includes(q))
    );
  }, [activeVisibleMessages, inChatQuery]);

  // Archive Drawer Collections (Photos, Questions, Audio — excluding unsent/expired/deleted)
  const archivedImages = useMemo(
    () =>
      activeVisibleMessages
        .filter((m) => !m.unsentForAll && m.mediaType === 'image' && Boolean(m.mediaDataUrl))
        .reverse(),
    [activeVisibleMessages]
  );
  const archivedQuestions = useMemo(
    () =>
      activeVisibleMessages
        .filter((m) => !m.unsentForAll && Boolean(m.attachedQuestionId))
        .reverse(),
    [activeVisibleMessages]
  );
  const archivedAudio = useMemo(
    () =>
      activeVisibleMessages
        .filter((m) => !m.unsentForAll && m.mediaType === 'audio' && Boolean(m.mediaDataUrl))
        .reverse(),
    [activeVisibleMessages]
  );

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
  const lastSeenByPeer = activeContact
    ? isLastMessageSeenByPeer(activeThread, actor.uid, activeContact.uid)
    : false;
  const isThreadPinned = Boolean(activeThread?.pinnedBy?.[actor.uid]);
  const isThreadArchived = Boolean(activeThread?.archivedBy?.[actor.uid]);

  // Image file selection + clipboard paste support
  const processImageFile = async (file: File) => {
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

  const handlePickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processImageFile(file);
  };

  const handlePasteInComposer = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void processImageFile(file);
          return;
        }
      }
    }
  };

  // Voice Note Recording (with compact 24kbps speech bitrate + cross-browser MIME fallback)
  const startVoiceRecording = async () => {
    setSendError(null);
    if (!window.isSecureContext) {
      setSendError('Ghi âm yêu cầu kết nối HTTPS an toàn.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setSendError('Trình duyệt hiện tại chưa hỗ trợ ghi âm trực tiếp.');
      return;
    }
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setSendError(
          'Trình duyệt đang chặn quyền Micro. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ → Cho phép Micro rồi thử lại.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setSendError('Không tìm thấy thiết bị Micro trên máy của bạn.');
      } else {
        setSendError('Không thể mở Micro. Vui lòng kiểm tra quyền Micro của trình duyệt.');
      }
      return;
    }

    try {
      const mimeType = pickSupportedAudioRecorderMime();
      let recorder: MediaRecorder;
      try {
        recorder = mimeType
          ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 24_000 })
          : new MediaRecorder(stream, { audioBitsPerSecond: 24_000 });
      } catch {
        try {
          recorder = mimeType
            ? new MediaRecorder(stream, { mimeType })
            : new MediaRecorder(stream);
        } catch {
          recorder = new MediaRecorder(stream);
        }
      }

      recordChunksRef.current = [];
      recordStartRef.current = Date.now();
      setRecordSeconds(0);
      setIsRecording(true);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };
      recorder.onerror = () => {
        stream?.getTracks().forEach((t) => t.stop());
        if (recordTimerRef.current) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        setIsRecording(false);
        setSendError('Ghi âm gặp sự cố trên trình duyệt. Vui lòng thử lại.');
      };
      recorder.onstop = async () => {
        stream?.getTracks().forEach((t) => t.stop());
        if (recordTimerRef.current) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        setIsRecording(false);
        const durationSec = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000));
        if (recordChunksRef.current.length === 0) return;
        const resolvedMime = (recorder.mimeType || mimeType || 'audio/webm')
          .split(';')[0]
          .trim() || 'audio/webm';
        const blob = new Blob(recordChunksRef.current, { type: resolvedMime });
        const ext = resolvedMime.includes('mp4')
          ? 'm4a'
          : resolvedMime.includes('ogg')
          ? 'ogg'
          : 'webm';
        const res = await audioBlobToMediaPayload({
          blob,
          durationSec,
          fileName: `thoai_${Date.now()}.${ext}`,
        });
        if (!res.ok) {
          setSendError(res.errorVi);
        } else {
          setDraftMedia(res.media);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      recordTimerRef.current = window.setInterval(() => {
        const sec = Math.floor((Date.now() - recordStartRef.current) / 1000);
        setRecordSeconds(sec);
        if (sec >= 60 && mediaRecorderRef.current?.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 300);
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      setIsRecording(false);
      setSendError('Trình duyệt không hỗ trợ định dạng ghi âm hiện tại. Vui lòng thử trình duyệt Chrome/Edge mới nhất.');
    }
  };

  const stopVoiceRecording = (discard = false) => {
    if (discard) recordChunksRef.current = [];
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleSend = async () => {
    if ((!activeContact && !activeClassRoom) || sending) return;
    setSendError(null);
    setSending(true);
    try {
      const res = activeClassRoom
        ? await sendClassChatMessage({
            actor,
            classRoom: activeClassRoom,
            text: draftText,
            media: draftMedia,
            attachedQuestionId: draftQuestion?.id,
            attachedQuestionLabel: draftQuestion?.label,
            replyTo: replyTarget,
          })
        : await sendDirectMessage({
            actor,
            target: activeContact!,
            allProfiles: directoryProfiles,
            classes,
            text: draftText,
            media: draftMedia,
            attachedQuestionId: draftQuestion?.id,
            attachedQuestionLabel: draftQuestion?.label,
            replyTo: replyTarget,
            disappearingMode: effectiveDisappearingMode,
          });
      if (!res.ok) {
        setSendError(res.errorVi);
        return;
      }
      setDraftText('');
      setDraftMedia(null);
      setDraftQuestion(null);
      setReplyTarget(null);
      setShowEmojiPicker(false);
      textareaRef.current?.focus();
    } finally {
      setSending(false);
    }
  };

  const handleJumpToMessage = (messageId: string) => {
    const el = document.getElementById(`msg-bubble-${messageId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <section
      aria-label="Trung tâm tin nhắn Messenger"
      className="mx-auto max-w-7xl space-y-2.5"
    >
      {/* Slim Policy & Role Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0B2242] text-white shrink-0">
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
          </span>
          <h1 className="text-sm sm:text-base font-extrabold text-[#0B2242] shrink-0">
            Tin nhắn
          </h1>
          <span className="hidden md:inline-flex items-center gap-1 text-xs text-slate-500 truncate">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
            <span className="truncate">{getRoleMessagingPolicySummary(actor.role)}</span>
          </span>
        </div>
        <span
          className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-bold shrink-0 ${ROLE_PILL_STYLE[actor.role]}`}
        >
          {ROLE_DISPLAY_VI[actor.role]} · {actor.accountCode}
        </span>
      </div>

      {/* FULL-HEIGHT 3-PANE MESSENGER SHELL (STRICTLY CONSTRAINED SO COMPOSER IS ALWAYS VISIBLE) */}
      <div className="h-[calc(100vh-132px)] min-h-[500px] max-h-[840px] rounded-2xl border border-slate-200 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.06)] overflow-hidden flex">
        {/* ================= PANE 1: LEFT INBOX & CONTACTS ================= */}
        <aside
          aria-label="Danh sách hội thoại"
          className={`w-full lg:w-[300px] xl:w-[320px] shrink-0 h-full min-h-0 border-r border-slate-200 flex-col bg-white ${
            mobileShowChat ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Inbox / Archived Switcher + Search */}
          <div className="shrink-0 p-3 border-b border-slate-100 space-y-2.5 bg-slate-50/70">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setInboxTab('inbox')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    inboxTab === 'inbox'
                      ? 'bg-[#0B2242] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Hộp thư
                </button>
                <button
                  type="button"
                  onClick={() => setInboxTab('archived')}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    inboxTab === 'archived'
                      ? 'bg-[#0B2242] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Archive className="w-3 h-3" aria-hidden="true" />
                  Lưu trữ
                  {archivedCount > 0 && (
                    <span className="font-mono text-[10px] opacity-80">({archivedCount})</span>
                  )}
                </button>
              </div>
              <span className="text-[11px] font-mono font-bold text-slate-500 tabular-nums">
                {filteredClassRooms.length + filteredContacts.length} hội thoại
              </span>
            </div>

            {actor.role !== 'student' && (
              <>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Tìm lớp, tên, mã HS/GV/PH, tin nhắn..."
                    aria-label="Tìm kiếm hội thoại"
                    className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-8.5 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => setRoleFilter('all')}
                    className={`shrink-0 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      roleFilter === 'all'
                        ? 'bg-[#0B2242] text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Tất cả
                  </button>
                  {authorizedClassRooms.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setRoleFilter('class_group')}
                      className={`shrink-0 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        roleFilter === 'class_group'
                          ? 'bg-[#0B2242] text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Nhóm lớp ({authorizedClassRooms.length})
                    </button>
                  )}
                  {availableRoleFilters.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRoleFilter(r)}
                      className={`shrink-0 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        roleFilter === r
                          ? 'bg-[#0B2242] text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {ROLE_DISPLAY_VI[r]}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Independently Scrollable Contact & Class Group List */}
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
            {filteredClassRooms.length === 0 && filteredContacts.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <MessageSquare className="w-7 h-7 text-slate-300 mx-auto" aria-hidden="true" />
                <p className="text-xs font-bold text-slate-700">
                  {actor.role === 'student'
                    ? 'Chưa có Nhóm lớp hoặc Giáo viên chủ nhiệm'
                    : inboxTab === 'archived'
                    ? 'Chưa có hội thoại nào được lưu trữ'
                    : 'Không tìm thấy liên hệ phù hợp'}
                </p>
                {actor.role === 'student' && (
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Tài khoản của bạn đang chờ xếp lớp. Sau khi được xếp lớp, Nhóm lớp và Giáo viên chủ nhiệm sẽ tự động hiển thị tại đây.
                  </p>
                )}
              </div>
            ) : (
              <>
                {/* Class Group Chat Rooms ("Nhóm lớp") */}
                {filteredClassRooms.map((room) => {
                  const meta = classRoomsMeta[room.classId];
                  const isSelected = activeClassRoom?.classId === room.classId;
                  return (
                    <button
                      key={`class-${room.classId}`}
                      type="button"
                      onClick={() => {
                        setSelectedClassId(room.classId);
                        setSelectedPeerUid('');
                        setMobileShowChat(true);
                      }}
                      className={`w-full px-3 py-2.5 text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-sky-50/95 border-l-3 border-l-[#0284C7]'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <span className="inline-flex h-9 w-9 shrink-0 mt-0.5 items-center justify-center rounded-xl bg-[#0B2242] text-sky-300">
                        <Users className="w-4.5 h-4.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs sm:text-[13px] font-extrabold text-[#0B2242] truncate">
                            {room.className}
                          </span>
                          {meta?.lastMessageAt && (
                            <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0">
                              {formatShortTime(meta.lastMessageAt)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="inline-flex rounded px-1.5 py-0 text-[10px] font-bold border bg-indigo-50 text-indigo-800 border-indigo-200 shrink-0">
                            Nhóm lớp
                          </span>
                          <span className="text-[10.5px] text-slate-500 truncate">
                            {room.classCode ? `${room.classCode} · ` : ''}
                            {room.memberCount} thành viên
                          </span>
                        </div>
                        <p className="text-[11.5px] text-slate-500 truncate">
                          {meta?.lastMessageText
                            ? `${
                                meta.lastMessageSenderUid === actor.uid
                                  ? 'Bạn'
                                  : meta.lastMessageSenderName || 'Thành viên'
                              }: ${meta.lastMessageText}`
                            : `Nhóm lớp do ${room.teacherName} phụ trách`}
                        </p>
                      </div>
                    </button>
                  );
                })}

                {/* Direct 1-to-1 Contacts */}
                {filteredContacts.map((contact) => {
                  const thread = threadByPeerUid.get(contact.uid);
                  const unread = thread ? isThreadUnreadForUser(thread, actor.uid) : false;
                  const pinned = Boolean(thread?.pinnedBy?.[actor.uid]);
                  const isSelected = !activeClassRoom && contact.uid === selectedPeerUid;
                  return (
                    <button
                      key={contact.uid}
                      type="button"
                      onClick={() => {
                        setSelectedPeerUid(contact.uid);
                        setSelectedClassId('');
                        setMobileShowChat(true);
                      }}
                      className={`w-full px-3 py-2.5 text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-sky-50/95 border-l-3 border-l-[#0284C7]'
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
                            aria-label="Tin chưa đọc"
                            className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-sky-600 ring-2 ring-white"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className={`text-xs sm:text-[13px] truncate ${
                              unread
                                ? 'font-extrabold text-[#0B2242]'
                                : 'font-bold text-slate-900'
                            }`}
                          >
                            {contact.fullName}
                          </span>
                          <span className="inline-flex items-center gap-1 shrink-0">
                            {pinned && (
                              <Pin className="w-3 h-3 text-amber-600" aria-label="Đã ghim" />
                            )}
                            {thread?.lastMessageAt && (
                              <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                                {formatShortTime(thread.lastMessageAt)}
                              </span>
                            )}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <span
                            className={`inline-flex rounded px-1.5 py-0 text-[10px] font-bold border shrink-0 ${ROLE_PILL_STYLE[contact.role]}`}
                          >
                            {actor.role === 'student' && contact.role === 'teacher'
                              ? 'GV chủ nhiệm'
                              : ROLE_DISPLAY_VI[contact.role]}
                          </span>
                          <span className="text-[10.5px] text-slate-500 truncate">
                            {contact.relationLabel}
                          </span>
                        </div>

                        <p
                          className={`text-[11.5px] truncate ${
                            unread ? 'font-semibold text-slate-900' : 'text-slate-500'
                          }`}
                        >
                          {thread?.lastMessageText
                            ? thread.lastMessageSenderUid === actor.uid
                              ? `Bạn: ${thread.lastMessageText}`
                              : thread.lastMessageText
                            : `Mở trò chuyện (${contact.accountCode})`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </>
            )}
          </div>
        </aside>

        {/* ================= PANE 2: CENTER LIVE CHAT + STICKY COMPOSER ================= */}
        <div
          className={`flex-1 min-w-0 h-full min-h-0 flex-col bg-[#F6F8FB] ${
            mobileShowChat ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!activeContact && !activeClassRoom ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2 max-w-md mx-auto">
              <MessageSquare className="w-10 h-10 text-slate-300" aria-hidden="true" />
              <p className="text-sm font-extrabold text-[#0B2242]">
                {actor.role === 'student'
                  ? 'Bạn chưa được xếp vào lớp học nào'
                  : 'Chọn một hội thoại bên trái để bắt đầu nhắn tin'}
              </p>
              {actor.role === 'student' && (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Học sinh chỉ trao đổi trong Nhóm lớp và nhắn riêng với Giáo viên chủ nhiệm. Sau khi được xếp lớp, hội thoại sẽ hiển thị ngay tại đây.
                </p>
              )}
            </div>
          ) : (
            <>
              {/* 2A. Sticky Chat Header */}
              <div className="shrink-0 px-3.5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    aria-label="Quay lại danh sách"
                    className="lg:hidden p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  {activeClassRoom ? (
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B2242] text-sky-300">
                      <Users className="w-4.5 h-4.5" aria-hidden="true" />
                    </span>
                  ) : (
                    <StudentAvatar
                      avatarId={activeContact!.avatarId}
                      role={activeContact!.role}
                      size="sm"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="text-sm font-extrabold text-[#0B2242] truncate">
                        {activeClassRoom ? activeClassRoom.className : activeContact!.fullName}
                      </h2>
                      {activeClassRoom ? (
                        <span className="inline-flex rounded border px-1.5 py-0 text-[10px] font-bold shrink-0 bg-indigo-50 text-indigo-800 border-indigo-200">
                          Nhóm lớp
                        </span>
                      ) : (
                        <span
                          className={`inline-flex rounded border px-1.5 py-0 text-[10px] font-bold shrink-0 ${ROLE_PILL_STYLE[activeContact!.role]}`}
                        >
                          {actor.role === 'student' && activeContact!.role === 'teacher'
                            ? 'GV chủ nhiệm'
                            : ROLE_DISPLAY_VI[activeContact!.role]}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {activeClassRoom
                        ? `${activeClassRoom.classCode ? `${activeClassRoom.classCode} · ` : ''}${activeClassRoom.memberCount} thành viên · GVCN: ${activeClassRoom.teacherName}`
                        : `${activeContact!.relationLabel}${activeContact!.accountCode ? ` · ${activeContact!.accountCode}` : ''}`}
                    </p>
                  </div>
                </div>

                {/* Right Chat Header Controls */}
                <div className="flex items-center gap-1 shrink-0">
                  {!activeClassRoom && (
                    <button
                      type="button"
                      onClick={() => void handleToggleDisappearing24h()}
                      title={
                        effectiveDisappearingMode === '24h'
                          ? 'Đang bật tự xóa sau 24h — bấm để tắt'
                          : 'Bật chế độ tự xóa tin nhắn sau 24 giờ'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                        effectiveDisappearingMode === '24h'
                          ? 'border-amber-300 bg-amber-50 text-amber-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0B2242]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden md:inline">
                        {effectiveDisappearingMode === '24h' ? 'Tự xóa 24h: Bật' : 'Tự xóa 24h'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setShowInChatSearch((v) => !v);
                      setInChatQuery('');
                    }}
                    title="Tìm kiếm trong hội thoại"
                    aria-label="Tìm kiếm trong hội thoại"
                    className={`p-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                      showInChatSearch
                        ? 'border-sky-300 bg-sky-50 text-sky-700'
                        : 'border-transparent text-slate-500 hover:bg-slate-100 hover:text-[#0B2242]'
                    }`}
                  >
                    <Search className="w-4 h-4" aria-hidden="true" />
                  </button>

                  {activeThread && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void toggleThreadPin(activeThread.id, actor.uid, !isThreadPinned)
                        }
                        title={isThreadPinned ? 'Bỏ ghim hội thoại' : 'Ghim hội thoại lên đầu'}
                        aria-label={isThreadPinned ? 'Bỏ ghim hội thoại' : 'Ghim hội thoại'}
                        className={`p-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                          isThreadPinned
                            ? 'border-amber-200 bg-amber-50 text-amber-700'
                            : 'border-transparent text-slate-500 hover:bg-slate-100 hover:text-[#0B2242]'
                        }`}
                      >
                        {isThreadPinned ? (
                          <PinOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Pin className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void toggleThreadArchive(activeThread.id, actor.uid, !isThreadArchived)
                        }
                        title={
                          isThreadArchived
                            ? 'Đưa lại vào Hộp thư'
                            : 'Lưu trữ hội thoại này'
                        }
                        aria-label={isThreadArchived ? 'Bỏ lưu trữ' : 'Lưu trữ hội thoại'}
                        className={`p-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                          isThreadArchived
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-transparent text-slate-500 hover:bg-slate-100 hover:text-[#0B2242]'
                        }`}
                      >
                        {isThreadArchived ? (
                          <ArchiveRestore className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Archive className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowArchiveDrawer((v) => !v)}
                    title="Mở kho lưu trữ Ảnh · Câu hỏi · Thoại"
                    aria-label="Mở kho lưu trữ hội thoại"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                      showArchiveDrawer
                        ? 'border-sky-300 bg-sky-50 text-sky-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <PanelRight className="w-4 h-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Kho lưu trữ</span>
                  </button>
                </div>
              </div>

              {/* 2B. Optional In-Chat Search Bar */}
              {showInChatSearch && (
                <div className="shrink-0 px-3.5 py-2 bg-sky-50/80 border-b border-sky-200 flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-sky-700 shrink-0" aria-hidden="true" />
                  <input
                    type="text"
                    value={inChatQuery}
                    onChange={(e) => setInChatQuery(e.target.value)}
                    placeholder="Tìm nội dung tin nhắn trong cuộc trò chuyện này..."
                    autoFocus
                    className="flex-1 min-w-0 bg-white rounded-lg border border-sky-200 px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:border-sky-500"
                  />
                  {inChatQuery && (
                    <span className="text-[11px] font-mono font-bold text-sky-800 tabular-nums shrink-0">
                      {visibleMessages.length} kết quả
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowInChatSearch(false);
                      setInChatQuery('');
                    }}
                    aria-label="Đóng tìm kiếm"
                    className="p-1 rounded-lg hover:bg-sky-200/60 text-sky-900 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* 2B-bis. Active 24h Disappearing Mode Strip (DM only) */}
              {!activeClassRoom && effectiveDisappearingMode === '24h' && (
                <div className="shrink-0 px-3.5 py-1.5 bg-amber-50/90 border-b border-amber-200 flex items-center justify-between gap-2 text-[11px] text-amber-950">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                    Chế độ tự xóa 24h đang bật — tin nhắn mới sẽ tự biến mất sau 24 giờ. Tin quá 24h không thể thu hồi với tất cả.
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleToggleDisappearing24h()}
                    className="font-extrabold text-amber-800 hover:underline shrink-0 cursor-pointer"
                  >
                    Tắt
                  </button>
                </div>
              )}

              {/* 2C. Optional Pinned Message Strip (DM or Class Group) */}
              {(() => {
                const pinnedId = activeClassRoom
                  ? activeClassRoomMeta?.pinnedMessageId
                  : activeThread?.pinnedMessageId;
                const pinnedText = activeClassRoom
                  ? activeClassRoomMeta?.pinnedMessageText
                  : activeThread?.pinnedMessageText;
                const pinnedSender = activeClassRoom
                  ? activeClassRoomMeta?.pinnedMessageSenderName
                  : activeThread?.pinnedMessageSenderName;
                const canUnpin = activeClassRoom
                  ? activeClassRoom.canModerate
                  : Boolean(activeThread);
                if (!pinnedId || !pinnedText) return null;
                return (
                  <div className="shrink-0 px-3.5 py-2 bg-amber-50/90 border-b border-amber-200 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleJumpToMessage(pinnedId)}
                      className="flex items-center gap-2 min-w-0 text-left cursor-pointer hover:opacity-85"
                    >
                      <Pin className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <span className="text-[10.5px] font-extrabold text-amber-900 mr-1.5">
                          {activeClassRoom ? 'Thông báo ghim' : 'Tin đã ghim'} (
                          {pinnedSender || 'Hội thoại'}):
                        </span>
                        <span className="text-xs text-amber-950 truncate">{pinnedText}</span>
                      </div>
                    </button>
                    {canUnpin && (
                      <button
                        type="button"
                        onClick={() =>
                          activeClassRoom
                            ? void setPinnedClassChatMessage(activeClassRoom.classId, null)
                            : activeThread && void setPinnedMessageInThread(activeThread.id, null)
                        }
                        title="Bỏ ghim tin nhắn này"
                        aria-label="Bỏ ghim tin nhắn"
                        className="p-1 rounded-lg text-amber-700 hover:bg-amber-200/70 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* 2D. Independently Scrollable Message Feed */}
              <div className="flex-1 min-h-0 overflow-y-auto px-3.5 sm:px-5 py-4 space-y-3">
                {(activeClassRoom ? loadingClassMessages : loadingMessages) ? (
                  <div className="flex items-center justify-center py-12 text-xs text-slate-500 gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-sky-600" aria-hidden="true" />
                    Đang tải lịch sử tin nhắn...
                  </div>
                ) : visibleMessages.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center space-y-2 max-w-md mx-auto my-6">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 border border-sky-200 text-sky-700 mx-auto">
                      {activeClassRoom ? (
                        <Users className="w-4.5 h-4.5" aria-hidden="true" />
                      ) : (
                        <MessageSquare className="w-4.5 h-4.5" aria-hidden="true" />
                      )}
                    </span>
                    <p className="text-xs font-extrabold text-[#0B2242]">
                      {inChatQuery
                        ? `Không tìm thấy tin nhắn nào khớp "${inChatQuery}"`
                        : activeClassRoom
                        ? `Bắt đầu trao đổi trong Nhóm lớp ${activeClassRoom.className}`
                        : `Bắt đầu cuộc trò chuyện với ${activeContact!.fullName}`}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Gõ tin nhắn ở khung bên dưới, dán ảnh chụp màn hình (Ctrl+V), ghi âm thoại hoặc đính kèm câu hỏi HKICO.
                    </p>
                  </div>
                ) : (
                  visibleMessages.map((msg, idx) => {
                    const isMine = msg.senderUid === actor.uid;
                    const dateLabel = formatMessageDateDivider(msg.createdAt);
                    const prevDateLabel =
                      idx > 0 ? formatMessageDateDivider(visibleMessages[idx - 1].createdAt) : '';
                    const showDateDivider = dateLabel && dateLabel !== prevDateLabel;
                    const reactionEntries = Object.entries(msg.reactions ?? {}).filter(
                      ([, emo]) => Boolean(emo)
                    );
                    const isLastOwnMsg =
                      isMine &&
                      idx === visibleMessages.length - 1 &&
                      !inChatQuery;

                    return (
                      <React.Fragment key={msg.id}>
                        {showDateDivider && (
                          <div className="flex items-center justify-center py-1">
                            <span className="rounded-full bg-slate-200/80 px-3 py-0.5 text-[10.5px] font-bold text-slate-600">
                              {dateLabel}
                            </span>
                          </div>
                        )}

                        <div
                          id={`msg-bubble-${msg.id}`}
                          className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`flex items-end gap-1.5 max-w-[90%] sm:max-w-[78%] ${
                              isMine ? 'flex-row-reverse' : 'flex-row'
                            }`}
                          >
                            {/* Message Bubble */}
                            {msg.unsentForAll ? (
                              <div
                                className={`rounded-2xl px-3.5 py-2 text-xs italic flex items-center gap-1.5 border ${
                                  isMine
                                    ? 'bg-slate-100 border-slate-200 text-slate-500 rounded-br-md'
                                    : 'bg-white border-slate-200 text-slate-500 rounded-bl-md'
                                }`}
                              >
                                <Ban className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                                <span>
                                  {isMine
                                    ? 'Bạn đã thu hồi một tin nhắn'
                                    : `${msg.senderName} đã thu hồi một tin nhắn`}
                                </span>
                              </div>
                            ) : (
                              <div
                                className={`rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-2xs ${
                                  isMine
                                    ? 'bg-[#0B2242] text-white rounded-br-md'
                                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-md'
                                }`}
                              >
                                {!isMine && (
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <span className="text-[10.5px] font-bold text-sky-700">
                                      {msg.senderName}
                                    </span>
                                    {activeClassRoom && (
                                      <span
                                        className={`inline-flex rounded px-1.5 py-0 text-[9.5px] font-bold border ${ROLE_PILL_STYLE[msg.senderRole]}`}
                                      >
                                        {msg.senderRole === 'teacher'
                                          ? 'GVCN'
                                          : ROLE_DISPLAY_VI[msg.senderRole]}
                                      </span>
                                    )}
                                  </div>
                                )}

                                {/* Reply Quote Box */}
                                {msg.replyToId && msg.replyToPreview && (
                                  <button
                                    type="button"
                                    onClick={() => handleJumpToMessage(msg.replyToId!)}
                                    className={`mb-2 w-full text-left rounded-xl px-2.5 py-1.5 border-l-2 text-[11px] cursor-pointer ${
                                      isMine
                                        ? 'bg-white/10 border-sky-300 text-sky-100'
                                        : 'bg-slate-50 border-sky-500 text-slate-600'
                                    }`}
                                  >
                                    <span className="block font-bold">
                                      Trả lời {msg.replyToSenderName || 'tin nhắn'}
                                    </span>
                                    <span className="block truncate opacity-85">
                                      {msg.replyToPreview}
                                    </span>
                                  </button>
                                )}

                                {/* HKICO Question Card */}
                                {msg.attachedQuestionId && (
                                  <QuestionAttachmentBubbleCard
                                    questionId={msg.attachedQuestionId}
                                    isMine={isMine}
                                    onInspect={(qId) => setInspectQuestionId(qId)}
                                  />
                                )}

                                {/* Image Attachment */}
                                {msg.mediaType === 'image' && msg.mediaDataUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setZoomedImageUrl(msg.mediaDataUrl!)}
                                    className="block mb-2 rounded-xl overflow-hidden border border-white/15 cursor-zoom-in"
                                    title="Bấm để phóng to ảnh"
                                  >
                                    <img
                                      src={msg.mediaDataUrl}
                                      alt={msg.mediaFileName || 'Ảnh đính kèm'}
                                      className="max-h-60 w-auto object-contain bg-slate-900/5"
                                    />
                                  </button>
                                )}

                                {/* Audio Voice Attachment */}
                                {msg.mediaType === 'audio' && msg.mediaDataUrl && (
                                  <div
                                    className={`mb-2 rounded-xl p-2 flex items-center gap-2 ${
                                      isMine ? 'bg-white/10' : 'bg-slate-100'
                                    }`}
                                  >
                                    <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <audio
                                      controls
                                      src={msg.mediaDataUrl}
                                      className="h-8 max-w-[210px]"
                                    />
                                    {typeof msg.mediaDurationSec === 'number' &&
                                      msg.mediaDurationSec > 0 && (
                                        <span className="text-[10px] font-mono tabular-nums opacity-80">
                                          {formatAudioDuration(msg.mediaDurationSec)}
                                        </span>
                                      )}
                                  </div>
                                )}

                                {msg.text && (
                                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                                )}

                                <div
                                  className={`mt-1 flex flex-wrap items-center justify-end gap-1.5 text-[10px] font-mono tabular-nums ${
                                    isMine ? 'text-sky-200/80' : 'text-slate-400'
                                  }`}
                                >
                                  {msg.expiresAt && (
                                    <span
                                      title="Tin nhắn tự hủy sau 24 giờ"
                                      className={`inline-flex items-center gap-0.5 rounded px-1 py-0 ${
                                        isMine
                                          ? 'bg-amber-400/20 text-amber-200'
                                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                                      }`}
                                    >
                                      <Clock className="w-2.5 h-2.5" aria-hidden="true" />
                                      {formatRemainingHoursMinutes(
                                        Math.max(0, Date.parse(msg.expiresAt) - nowTick)
                                      )}
                                    </span>
                                  )}
                                  <span>{formatShortTime(msg.createdAt)}</span>
                                  {isLastOwnMsg &&
                                    (lastSeenByPeer ? (
                                      <span className="inline-flex items-center gap-0.5 text-sky-300">
                                        <CheckCheck className="w-3 h-3" aria-hidden="true" />
                                        Đã xem
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-0.5">
                                        <Check className="w-3 h-3" aria-hidden="true" />
                                        Đã gửi
                                      </span>
                                    ))}
                                </div>
                              </div>
                            )}

                            {/* Hover Message Quick Actions (Reply, React, Pin, Delete/Unsend) */}
                            <div className="relative flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                              {!msg.unsentForAll && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReplyTarget({
                                        id: msg.id,
                                        senderName: msg.senderName,
                                        preview: summarizeMessageForReply(msg),
                                      });
                                      textareaRef.current?.focus();
                                    }}
                                    title="Trả lời tin nhắn này"
                                    aria-label="Trả lời"
                                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-sky-700 hover:border-sky-200 cursor-pointer shadow-2xs"
                                  >
                                    <Reply className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>

                                  {!activeClassRoom && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setReactionPickerMsgId((prev) =>
                                          prev === msg.id ? null : msg.id
                                        )
                                      }
                                      title="Thả cảm xúc"
                                      aria-label="Thả cảm xúc"
                                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-amber-600 hover:border-amber-200 cursor-pointer shadow-2xs"
                                    >
                                      <Smile className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  )}

                                  {activeClassRoom && activeClassRoom.canModerate ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void setPinnedClassChatMessage(activeClassRoom.classId, {
                                          ...msg,
                                          classId: activeClassRoom.classId,
                                        })
                                      }
                                      title="Ghim thông báo lên đầu Nhóm lớp"
                                      aria-label="Ghim thông báo"
                                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-amber-700 hover:border-amber-200 cursor-pointer shadow-2xs"
                                    >
                                      <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  ) : activeThread ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void setPinnedMessageInThread(activeThread.id, msg)
                                      }
                                      title="Ghim tin nhắn lên đầu hội thoại"
                                      aria-label="Ghim tin nhắn"
                                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-amber-700 hover:border-amber-200 cursor-pointer shadow-2xs"
                                    >
                                      <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  ) : null}
                                </>
                              )}

                              {(activeThread ||
                                (activeClassRoom &&
                                  !msg.unsentForAll &&
                                  (msg.senderUid === actor.uid || activeClassRoom.canModerate))) && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteDialogMsg(msg)}
                                  title={
                                    activeClassRoom
                                      ? 'Thu hồi tin nhắn trong nhóm lớp'
                                      : 'Xóa ở phía bạn / Thu hồi tin nhắn'
                                  }
                                  aria-label="Xóa hoặc thu hồi tin nhắn"
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 cursor-pointer shadow-2xs"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}

                              {reactionPickerMsgId === msg.id && activeThread && (
                                <div
                                  className={`absolute bottom-9 ${
                                    isMine ? 'right-0' : 'left-0'
                                  } z-30 flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 shadow-lg`}
                                >
                                  {QUICK_REACTION_EMOJIS.map((emo) => (
                                    <button
                                      key={emo}
                                      type="button"
                                      onClick={() => {
                                        setReactionPickerMsgId(null);
                                        void toggleMessageReaction(
                                          activeThread.id,
                                          msg.id,
                                          actor.uid,
                                          emo,
                                          msg.reactions
                                        );
                                      }}
                                      className="h-7 w-7 rounded-full hover:bg-slate-100 text-base flex items-center justify-center cursor-pointer transition-transform hover:scale-125"
                                    >
                                      {emo}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Reaction Badges */}
                          {reactionEntries.length > 0 && activeThread && (
                            <div className="mt-1 flex items-center gap-1 px-1">
                              {reactionEntries.map(([uid, emo]) => (
                                <button
                                  key={`${msg.id}-r-${uid}`}
                                  type="button"
                                  onClick={() =>
                                    void toggleMessageReaction(
                                      activeThread.id,
                                      msg.id,
                                      actor.uid,
                                      emo,
                                      msg.reactions
                                    )
                                  }
                                  className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-xs shadow-2xs cursor-pointer ${
                                    uid === actor.uid
                                      ? 'border-sky-300 bg-sky-50'
                                      : 'border-slate-200 bg-white'
                                  }`}
                                >
                                  {emo}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </React.Fragment>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* 2E. ALWAYS-VISIBLE STICKY BOTTOM COMPOSER */}
              <div className="shrink-0 bg-white border-t border-slate-200 p-2.5 sm:p-3 space-y-2 relative">
                {/* Emoji Picker Popover */}
                {showEmojiPicker && (
                  <div className="absolute bottom-full left-3 mb-2 z-30 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xl grid grid-cols-8 gap-1">
                    {COMPOSER_EMOJI_SET.map((emo) => (
                      <button
                        key={emo}
                        type="button"
                        onClick={() => {
                          setDraftText((prev) => `${prev}${emo}`);
                          setShowEmojiPicker(false);
                          textareaRef.current?.focus();
                        }}
                        className="h-8 w-8 rounded-lg hover:bg-slate-100 text-lg flex items-center justify-center cursor-pointer"
                      >
                        {emo}
                      </button>
                    ))}
                  </div>
                )}

                {/* Reply Target Banner */}
                {replyTarget && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/80 px-3 py-1.5 text-xs">
                    <div className="min-w-0">
                      <span className="font-bold text-sky-900">
                        Đang trả lời {replyTarget.senderName}:{' '}
                      </span>
                      <span className="text-sky-800 truncate">{replyTarget.preview}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyTarget(null)}
                      aria-label="Hủy trả lời"
                      className="p-0.5 rounded hover:bg-sky-200 text-sky-800 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {/* Collapsible Quick Reply Chips */}
                {showQuickReplies && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {quickReplies.map((tpl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setDraftText(tpl);
                          setShowQuickReplies(false);
                          textareaRef.current?.focus();
                        }}
                        className="shrink-0 rounded-full border border-slate-200 bg-slate-50 hover:border-sky-300 hover:bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors cursor-pointer"
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                )}

                {/* Live Voice Recording Banner */}
                {isRecording && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs">
                    <span className="inline-flex items-center gap-2 font-bold text-rose-800 tabular-nums">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-pulse" />
                      Đang ghi âm thoại: {formatAudioDuration(recordSeconds)} / 1:00
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => stopVoiceRecording(true)}
                        className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => stopVoiceRecording(false)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1 text-xs font-extrabold text-white cursor-pointer"
                      >
                        <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                        Dừng &amp; Đính kèm
                      </button>
                    </div>
                  </div>
                )}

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
                          aria-label="Gỡ câu hỏi"
                          className="rounded-full p-0.5 hover:bg-sky-200 cursor-pointer"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </span>
                    )}
                    {draftMedia?.mediaType === 'image' && (
                      <div className="relative inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 pr-7">
                        <img
                          src={draftMedia.mediaDataUrl}
                          alt="Xem trước"
                          className="h-9 w-9 rounded-lg object-cover"
                        />
                        <span className="text-[11px] font-semibold text-slate-700 max-w-[130px] truncate">
                          {draftMedia.mediaFileName || 'Ảnh đính kèm'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDraftMedia(null)}
                          aria-label="Gỡ ảnh"
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-500 hover:bg-slate-200 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                    {draftMedia?.mediaType === 'audio' && (
                      <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-900">
                        <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <audio controls src={draftMedia.mediaDataUrl} className="h-7 w-40" />
                        <span className="font-mono text-[11px] tabular-nums">
                          {formatAudioDuration(draftMedia.mediaDurationSec)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDraftMedia(null)}
                          aria-label="Gỡ thoại"
                          className="rounded-full p-0.5 hover:bg-emerald-200 cursor-pointer"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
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

                {/* Main Composer Input Row */}
                <div className="flex items-end gap-1.5">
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
                    title="Gửi ảnh (hoặc dán Ctrl+V)"
                    aria-label="Đính kèm ảnh"
                    className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-[#0B2242] transition-colors cursor-pointer shrink-0"
                  >
                    <ImagePlus className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      isRecording ? stopVoiceRecording(false) : void startVoiceRecording()
                    }
                    title={isRecording ? 'Dừng ghi âm' : 'Ghi âm tin nhắn thoại'}
                    aria-label="Ghi âm thoại"
                    className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                      isRecording
                        ? 'border-rose-300 bg-rose-100 text-rose-700'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-[#0B2242]'
                    }`}
                  >
                    <Mic className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    title="Đính kèm câu hỏi HKICO"
                    aria-label="Đính kèm câu hỏi HKICO"
                    className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-[#0B2242] transition-colors cursor-pointer shrink-0"
                  >
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker((v) => !v)}
                    title="Chèn biểu cảm"
                    aria-label="Chèn biểu cảm"
                    className={`hidden sm:inline-flex p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                      showEmojiPicker
                        ? 'border-amber-300 bg-amber-50 text-amber-700'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-[#0B2242]'
                    }`}
                  >
                    <Smile className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowQuickReplies((v) => !v)}
                    title="Mẫu câu trả lời nhanh"
                    aria-label="Mẫu câu nhanh"
                    className={`hidden sm:inline-flex p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                      showQuickReplies
                        ? 'border-sky-300 bg-sky-50 text-sky-700'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-[#0B2242]'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    onPaste={handlePasteInComposer}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSend();
                      }
                    }}
                    placeholder={
                      activeClassRoom
                        ? `Nhắn vào Nhóm lớp ${activeClassRoom.className}... (Enter gửi, Ctrl+V dán ảnh)`
                        : `Nhắn cho ${activeContact?.fullName ?? 'liên hệ'}... (Enter gửi, Ctrl+V dán ảnh)`
                    }
                    aria-label="Nhập nội dung tin nhắn"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none resize-none max-h-24"
                  />

                  <button
                    type="button"
                    disabled={sending || (!draftText.trim() && !draftMedia && !draftQuestion)}
                    onClick={() => void handleSend()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-45 px-3.5 py-2 text-xs font-extrabold text-white transition-colors active:scale-[0.98] cursor-pointer shrink-0"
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

        {/* ================= PANE 3: RIGHT INFO & ARCHIVE STORAGE DRAWER ================= */}
        {showArchiveDrawer && (activeContact || activeClassRoom) && (
          <aside
            aria-label="Kho lưu trữ hội thoại"
            className="w-72 shrink-0 h-full min-h-0 border-l border-slate-200 bg-white flex flex-col"
          >
            <div className="shrink-0 p-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Kho lưu trữ hội thoại
              </h3>
              <button
                type="button"
                onClick={() => setShowArchiveDrawer(false)}
                aria-label="Đóng kho lưu trữ"
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Profile Card */}
            <div className="shrink-0 p-4 border-b border-slate-100 text-center space-y-1.5">
              <div className="flex justify-center">
                {activeClassRoom ? (
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B2242] text-sky-300">
                    <Users className="w-6 h-6" aria-hidden="true" />
                  </span>
                ) : (
                  <StudentAvatar
                    avatarId={activeContact!.avatarId}
                    role={activeContact!.role}
                    size="md"
                  />
                )}
              </div>
              <p className="text-sm font-extrabold text-[#0B2242]">
                {activeClassRoom ? activeClassRoom.className : activeContact!.fullName}
              </p>
              <p className="text-[11px] text-slate-500">
                {activeClassRoom
                  ? `Nhóm lớp · ${activeClassRoom.memberCount} thành viên · GVCN: ${activeClassRoom.teacherName}`
                  : `${activeContact!.relationLabel} · ${activeContact!.accountCode}`}
              </p>
              <div className="pt-1 flex items-center justify-center gap-3 text-[11px] font-mono text-slate-500 tabular-nums">
                <span>{activeVisibleMessages.length} tin</span>
                <span>·</span>
                <span>{archivedImages.length} ảnh</span>
                <span>·</span>
                <span>{archivedQuestions.length} câu hỏi</span>
              </div>
              {!activeClassRoom && (
                <button
                  type="button"
                  onClick={() => void handleToggleDisappearing24h()}
                  className={`mt-2 w-full inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    effectiveDisappearingMode === '24h'
                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {effectiveDisappearingMode === '24h'
                    ? 'Tin nhắn tự xóa sau 24h: ĐANG BẬT'
                    : 'Bật tin nhắn tự xóa sau 24h'}
                </button>
              )}
            </div>

            {/* Archive Category Tabs */}
            <div className="shrink-0 grid grid-cols-4 border-b border-slate-200 bg-slate-50 text-[11px] font-bold">
              {(
                [
                  { id: 'images', label: `Ảnh (${archivedImages.length})` },
                  { id: 'questions', label: `Đề (${archivedQuestions.length})` },
                  { id: 'audio', label: `Thoại (${archivedAudio.length})` },
                  { id: 'pinned', label: 'Ghim' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setArchiveTab(tab.id)}
                  className={`py-2 px-1 text-center border-b-2 transition-colors cursor-pointer truncate ${
                    archiveTab === tab.id
                      ? 'border-[#0284C7] text-[#0B2242] bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Archive Tab Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
              {archiveTab === 'images' &&
                (archivedImages.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    Chưa có hình ảnh nào được lưu trong hội thoại này.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {archivedImages.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setZoomedImageUrl(m.mediaDataUrl!)}
                        className="group relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-50 cursor-zoom-in"
                      >
                        <img
                          src={m.mediaDataUrl}
                          alt={m.mediaFileName || 'Ảnh đã lưu'}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="absolute bottom-1 right-1 rounded bg-slate-900/70 px-1 py-0 text-[9px] font-mono text-white">
                          {formatShortTime(m.createdAt)}
                        </span>
                      </button>
                    ))}
                  </div>
                ))}

              {archiveTab === 'questions' &&
                (archivedQuestions.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    Chưa có câu hỏi HKICO nào được chia sẻ.
                  </p>
                ) : (
                  archivedQuestions.map((m) => {
                    const rec = m.attachedQuestionId
                      ? resolveAttachedQuestionRecord(m.attachedQuestionId)
                      : null;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setInspectQuestionId(m.attachedQuestionId!)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-200 p-2.5 text-left space-y-1 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-sky-900 truncate">
                            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            {rec?.shortLabel || m.attachedQuestionId}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                            {formatShortTime(m.createdAt)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-2">
                          {rec?.question.prompt || m.text || 'Bấm để mở xem chi tiết câu hỏi'}
                        </p>
                      </button>
                    );
                  })
                ))}

              {archiveTab === 'audio' &&
                (archivedAudio.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    Chưa có tin nhắn thoại nào được gửi.
                  </p>
                ) : (
                  archivedAudio.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-800 truncate">{m.senderName}</span>
                        <span className="font-mono text-slate-400">
                          {formatShortTime(m.createdAt)}
                        </span>
                      </div>
                      <audio controls src={m.mediaDataUrl} className="w-full h-8" />
                    </div>
                  ))
                ))}

              {archiveTab === 'pinned' && (() => {
                const pinnedId = activeClassRoom
                  ? activeClassRoomMeta?.pinnedMessageId
                  : activeThread?.pinnedMessageId;
                const pinnedText = activeClassRoom
                  ? activeClassRoomMeta?.pinnedMessageText
                  : activeThread?.pinnedMessageText;
                const pinnedSender = activeClassRoom
                  ? activeClassRoomMeta?.pinnedMessageSenderName
                  : activeThread?.pinnedMessageSenderName;
                const canUnpin = activeClassRoom ? activeClassRoom.canModerate : Boolean(activeThread);
                return pinnedId && pinnedText ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-900">
                        <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                        {pinnedSender || 'Tin đã ghim'}
                      </span>
                      {canUnpin && (
                        <button
                          type="button"
                          onClick={() =>
                            activeClassRoom
                              ? void setPinnedClassChatMessage(activeClassRoom.classId, null)
                              : activeThread && void setPinnedMessageInThread(activeThread.id, null)
                          }
                          className="text-[11px] font-bold text-amber-800 hover:underline cursor-pointer"
                        >
                          Bỏ ghim
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-amber-950 leading-relaxed">{pinnedText}</p>
                    <button
                      type="button"
                      onClick={() => handleJumpToMessage(pinnedId)}
                      className="text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
                    >
                      Đi tới tin nhắn →
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 text-center py-6">
                    Chưa có tin nhắn nào được ghim.
                  </p>
                );
              })()}
            </div>
          </aside>
        )}
      </div>

      {/* Delete / Unsend Choice Modal (DM & Class Group Chat) */}
      {deleteDialogMsg && (activeThread || activeClassRoom) && (() => {
        const isGroup = Boolean(activeClassRoom);
        const isSenderOrModerator = isGroup
          ? deleteDialogMsg.senderUid === actor.uid || Boolean(activeClassRoom?.canModerate)
          : deleteDialogMsg.senderUid === actor.uid || actor.role === 'superadmin';
        const unsendEval = isGroup
          ? evaluateClassChatUnsend(
              { ...deleteDialogMsg, classId: activeClassRoom!.classId },
              actor.uid,
              actor.role,
              Boolean(activeClassRoom?.canModerate),
              nowTick
            )
          : evaluateUnsendForEveryone(deleteDialogMsg, actor.uid, actor.role, nowTick);
        const isLatest =
          activeVisibleMessages[activeVisibleMessages.length - 1]?.id === deleteDialogMsg.id;
        const isPinned = isGroup
          ? activeClassRoomMeta?.pinnedMessageId === deleteDialogMsg.id
          : activeThread?.pinnedMessageId === deleteDialogMsg.id;

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-msg-dialog-title"
            className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => !deleteBusy && setDeleteDialogMsg(null)}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3
                    id="delete-msg-dialog-title"
                    className="text-base font-extrabold text-[#0B2242]"
                  >
                    {isGroup
                      ? 'Thu hồi tin nhắn trong Nhóm lớp?'
                      : 'Bạn muốn xóa tin nhắn này ở đâu?'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isGroup
                      ? 'Học sinh có thể thu hồi tin nhắn của mình trong 24 giờ; Giáo viên chủ nhiệm có quyền thu hồi mọi lúc.'
                      : 'Hệ thống chỉ cho phép thu hồi với tất cả trong vòng 24 giờ sau khi gửi.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={deleteBusy}
                  onClick={() => setDeleteDialogMsg(null)}
                  aria-label="Đóng hộp thoại xóa tin nhắn"
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2.5">
                {/* Option 1 (DM only): Delete for me only ("Chỉ mình bạn") */}
                {!isGroup && activeThread && (
                  <button
                    type="button"
                    disabled={deleteBusy}
                    onClick={async () => {
                      setDeleteBusy(true);
                      try {
                        const res = await deleteMessageForMeOnly(
                          activeThread.id,
                          deleteDialogMsg.id,
                          actor.uid,
                          deleteDialogMsg.deletedFor
                        );
                        if (!res.ok) setSendError(res.errorVi);
                        setDeleteDialogMsg(null);
                      } finally {
                        setDeleteBusy(false);
                      }
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/50 p-3.5 text-left flex items-start gap-3 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 shrink-0">
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-[#0B2242]">
                        Xóa ở phía bạn (Chỉ mình bạn)
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        Tin nhắn sẽ bị ẩn khỏi màn hình và kho lưu trữ của riêng bạn. Người kia vẫn giữ bản sao tin nhắn này.
                      </p>
                    </div>
                  </button>
                )}

                {/* Option 2: Unsend for everyone ("Tất cả") */}
                {isSenderOrModerator && !deleteDialogMsg.unsentForAll && (
                  <button
                    type="button"
                    disabled={deleteBusy || !unsendEval.allowed}
                    onClick={async () => {
                      setDeleteBusy(true);
                      try {
                        const res = isGroup
                          ? await unsendClassChatMessage({
                              classId: activeClassRoom!.classId,
                              message: { ...deleteDialogMsg, classId: activeClassRoom!.classId },
                              myUid: actor.uid,
                              myRole: actor.role,
                              canModerate: Boolean(activeClassRoom?.canModerate),
                              isLatestMessage: isLatest,
                              isPinnedMessage: isPinned,
                            })
                          : await unsendMessageForEveryone({
                              threadId: activeThread!.id,
                              message: deleteDialogMsg,
                              myUid: actor.uid,
                              myRole: actor.role,
                              isLatestMessage: isLatest,
                              isPinnedMessage: isPinned,
                            });
                        if (!res.ok) setSendError(res.errorVi);
                        setDeleteDialogMsg(null);
                      } finally {
                        setDeleteBusy(false);
                      }
                    }}
                    className={`w-full rounded-xl border p-3.5 text-left flex items-start gap-3 transition-colors ${
                      unsendEval.allowed
                        ? 'border-rose-200 bg-rose-50/50 hover:bg-rose-50 hover:border-rose-300 cursor-pointer'
                        : 'border-slate-200 bg-slate-50 opacity-75 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl shrink-0 ${
                        unsendEval.allowed
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {unsendEval.allowed ? (
                        <Users className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Lock className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p
                          className={`text-sm font-extrabold ${
                            unsendEval.allowed ? 'text-rose-800' : 'text-slate-600'
                          }`}
                        >
                          {isGroup
                            ? 'Thu hồi trong Nhóm lớp (Tất cả)'
                            : 'Thu hồi với tất cả mọi người (Tất cả)'}
                        </p>
                        {unsendEval.allowed && !(isGroup && activeClassRoom?.canModerate) && (
                          <span className="rounded-md bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-800 tabular-nums">
                            Còn {formatRemainingHoursMinutes(unsendEval.remainingMs)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {unsendEval.allowed
                          ? 'Xóa nội dung, ảnh, thoại và câu hỏi đính kèm với mọi thành viên.'
                          : unsendEval.reasonVi}
                      </p>
                    </div>
                  </button>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  disabled={deleteBusy}
                  onClick={() => setDeleteDialogMsg(null)}
                  className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modals */}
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
          title="Ảnh trong kho lưu trữ hội thoại"
          onClose={() => setZoomedImageUrl(null)}
        />
      )}

      {/* Hidden icon reference for tree-shake cleanliness */}
      <span className="sr-only">
        <ImageIcon className="w-0 h-0" aria-hidden="true" />
      </span>
    </section>
  );
};
