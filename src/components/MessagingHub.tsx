import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  Forward,
  Image as ImageIcon,
  Lock,
  Maximize2,
  MessageSquare,
  Mic,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Unlock,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  ChatConversation,
  ChatMessage,
  ClassGroup,
  CourseSubject,
  ExamAttempt,
  PermissionRequestCategory,
  PermissionRequestStatus,
  ProvisionedStudentAccount,
  SUBJECT_INFO,
  SUBJECT_ORDER,
  TeacherAccount,
  UserRole,
} from '../types/exam';
import {
  superadminApproveClassGroup,
  superadminGrantTeacherClassCapability,
  teacherSetClassChatEnabled,
} from '../services/accountService';
import {
  deleteChatMessageForMe,
  ensureClassGroupConversation,
  ensureDirectConversation,
  ensureTeachersLoungeConversation,
  formatMessagingError,
  isConversationUnread,
  markConversationRead,
  recallChatMessageForEveryone,
  sendChatMessage,
  shareChatMessageToConversations,
  subscribeConversationMessages,
  superadminUpdatePermissionRequestStatus,
  TEACHERS_LOUNGE_CONVERSATION_ID,
} from '../services/messagingService';
import { SUPERADMIN_ACTOR_ID } from '../utils/accountValidation';
import {
  audioBlobToMediaPayload,
  CHAT_MEDIA_LIMITS,
  ChatMediaPayload,
  compressImageFileToDataUrl,
  formatAudioDuration,
  pickSupportedAudioRecorderMime,
} from '../utils/chatMedia';
import {
  canShareMessage,
  filterVisibleMessagesForActor,
} from '../utils/chatMessageActions';
import {
  AttachedQuestionDraft,
  QuestionAttachmentBubbleCard,
  QuestionPickerModal,
  QuestionPreviewModal,
} from './QuestionAttachmentPreview';
import {
  DeleteMessageModal,
  ShareMessageModal,
} from './MessageActionModals';

export interface MessagingLaunchTarget {
  nonce: number;
  kind: 'teacher_superadmin' | 'student_teacher' | 'teacher_teacher' | 'class_group';
  peerId?: string;
  peerLabel?: string;
  classId?: string;
  requestCategory?: PermissionRequestCategory;
  prefillText?: string;
  attachedQuestion?: AttachedQuestionDraft;
}

interface MessagingHubProps {
  actorId: string;
  actorName: string;
  role: UserRole;
  superadminUid?: string;
  conversations: ChatConversation[];
  classes: ClassGroup[];
  myClass: ClassGroup | null;
  teachers: TeacherAccount[];
  students: ProvisionedStudentAccount[];
  studentAttempts?: ExamAttempt[];
  allowedSubjects?: CourseSubject[];
  completedQuestionIds?: readonly string[];
  launchTarget?: MessagingLaunchTarget | null;
  onClearLaunchTarget?: () => void;
}

const ROLE_BADGE_MAP: Record<UserRole, { label: string; cls: string }> = {
  superadmin: {
    label: 'Superadmin',
    cls: 'bg-purple-100 text-purple-800 border-purple-200',
  },
  teacher: {
    label: 'Giáo viên',
    cls: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  student: {
    label: 'Học sinh',
    cls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  parent: {
    label: 'Phụ huynh',
    cls: 'bg-amber-100 text-amber-800 border-amber-200',
  },
};

const REQUEST_CATEGORY_LABELS: Record<Exclude<PermissionRequestCategory, ''>, string> = {
  subject_access: 'Xin mở thêm môn giảng dạy',
  class_approval: 'Xin duyệt lớp học',
  student_quota: 'Xin hỗ trợ tài khoản / sĩ số',
  general: 'Trao đổi vận hành với Superadmin',
};

export const MessagingHub: React.FC<MessagingHubProps> = ({
  actorId,
  actorName,
  role,
  superadminUid,
  conversations,
  classes,
  myClass,
  teachers,
  students,
  studentAttempts = [],
  allowedSubjects = ['scratch', 'blockly', 'python'],
  completedQuestionIds = [],
  launchTarget,
  onClearLaunchTarget,
}) => {
  const [filterType, setFilterType] = useState<'all' | ChatConversation['type']>('all');
  const [selectedConvId, setSelectedConvId] = useState<string>('');
  const [openedConvCache, setOpenedConvCache] = useState<ChatConversation | null>(null);
  const [approvingClassOrPermId, setApprovingClassOrPermId] = useState<string | null>(null);
  const [pendingPermDecision, setPendingPermDecision] = useState<'approved' | 'rejected' | null>(null);
  const [handledRequestIds, setHandledRequestIds] = useState<
    Record<string, PermissionRequestStatus | undefined>
  >({});
  const [handledClassIds, setHandledClassIds] = useState<string[]>([]);
  const [grantedTeacherCaps, setGrantedTeacherCaps] = useState<
    Record<
      string,
      {
        allowedSubjects?: CourseSubject[];
        canCreateClasses?: boolean;
        canAutoApproveClasses?: boolean;
        canManageStudents?: boolean;
      }
    >
  >({});
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Question attachment & interactive preview modal
  const [attachedQuestion, setAttachedQuestion] =
    useState<AttachedQuestionDraft | null>(null);
  const [showQuestionPicker, setShowQuestionPicker] = useState(false);
  const [inspectedQuestionId, setInspectedQuestionId] = useState<string | null>(null);

  // Image & voice media attachments
  const [pendingMedia, setPendingMedia] = useState<ChatMediaPayload | null>(null);
  const [processingMedia, setProcessingMedia] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [micFallbackAvailable, setMicFallbackAvailable] = useState(false);
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);

  // Per-message actions: delete for me, recall (<=24h), and share/forward
  const [deleteModalMessage, setDeleteModalMessage] = useState<ChatMessage | null>(null);
  const [shareModalMessage, setShareModalMessage] = useState<ChatMessage | null>(null);
  const [messageActionBusy, setMessageActionBusy] = useState(false);
  const [messageActionError, setMessageActionError] = useState<string | null>(null);
  const [shareSuccessBanner, setShareSuccessBanner] = useState<string | null>(null);

  // Quick-start modals
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [reqCategory, setReqCategory] =
    useState<Exclude<PermissionRequestCategory, ''>>('subject_access');
  const [reqText, setReqText] = useState('');
  const [reqModalError, setReqModalError] = useState<string | null>(null);
  const [pendingRequestCategory, setPendingRequestCategory] = useState<
    '' | Exclude<PermissionRequestCategory, ''>
  >('');
  const [showDirectoryPicker, setShowDirectoryPicker] = useState<
    null | 'teacher' | 'student'
  >(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartedAtRef = useRef<number>(0);
  const discardRecordingRef = useRef<boolean>(false);

  const classesById = useMemo(() => {
    const map = new Map<string, ClassGroup>();
    for (const c of classes) map.set(c.id, c);
    if (myClass) map.set(myClass.id, myClass);
    return map;
  }, [classes, myClass]);

  const activeClasses = useMemo(
    () => classes.filter((c) => c.status === 'active'),
    [classes]
  );

  // Handle external launch intent (e.g. "Nhắn học sinh", "Xin cấp quyền Superadmin", "Nhắn GV")
  useEffect(() => {
    if (!launchTarget) return;
    let cancelled = false;

    const openTarget = async () => {
      try {
        if (launchTarget.kind === 'teacher_superadmin') {
          if (role === 'teacher') {
            const targetCategory = launchTarget.requestCategory ?? 'general';
            const conv = await ensureDirectConversation({
              type: 'teacher_superadmin',
              actorId,
              actorLabel: actorName,
              peerId: SUPERADMIN_ACTOR_ID,
              peerLabel: 'Superadmin HKICO',
              title: `Yêu cầu & Trao đổi · ${actorName}`,
              requestCategory: targetCategory,
            });
            if (!cancelled) {
              setFilterType('all');
              setOpenedConvCache(conv);
              setSelectedConvId(conv.id);
              setPendingRequestCategory(targetCategory);
              if (launchTarget.prefillText) setDraftText(launchTarget.prefillText);
              if (launchTarget.attachedQuestion) {
                setAttachedQuestion(launchTarget.attachedQuestion);
              }
            }
          } else if (role === 'superadmin' && launchTarget.peerId) {
            const conv = await ensureDirectConversation({
              type: 'teacher_superadmin',
              actorId: SUPERADMIN_ACTOR_ID,
              actorLabel: 'Superadmin HKICO',
              peerId: launchTarget.peerId,
              peerLabel: launchTarget.peerLabel || 'Giáo viên',
              title: `Yêu cầu & Trao đổi · ${launchTarget.peerLabel || 'Giáo viên'}`,
            });
            if (!cancelled) {
              setFilterType('all');
              setOpenedConvCache(conv);
              setSelectedConvId(conv.id);
            }
          }
        } else if (launchTarget.kind === 'student_teacher' && launchTarget.peerId) {
          const conv = await ensureDirectConversation({
            type: 'student_teacher',
            actorId,
            actorLabel: actorName,
            peerId: launchTarget.peerId,
            peerLabel: launchTarget.peerLabel || 'Thành viên',
            title:
              role === 'student'
                ? `Hỏi bài · ${launchTarget.peerLabel || 'Giáo viên'}`
                : `Trao đổi HS · ${launchTarget.peerLabel || 'Học sinh'}`,
            classId: launchTarget.classId ?? '',
          });
          if (!cancelled) {
            setOpenedConvCache(conv);
            setSelectedConvId(conv.id);
            if (launchTarget.prefillText) setDraftText(launchTarget.prefillText);
            if (launchTarget.attachedQuestion) {
              setAttachedQuestion(launchTarget.attachedQuestion);
            }
          }
        } else if (launchTarget.kind === 'teacher_teacher' && launchTarget.peerId) {
          const conv = await ensureDirectConversation({
            type: 'teacher_teacher',
            actorId,
            actorLabel: actorName,
            peerId: launchTarget.peerId,
            peerLabel: launchTarget.peerLabel || 'Giáo viên',
            title: `Trao đổi GV · ${launchTarget.peerLabel || 'Giáo viên'}`,
          });
          if (!cancelled) {
            setOpenedConvCache(conv);
            setSelectedConvId(conv.id);
            if (launchTarget.prefillText) setDraftText(launchTarget.prefillText);
            if (launchTarget.attachedQuestion) {
              setAttachedQuestion(launchTarget.attachedQuestion);
            }
          }
        } else if (launchTarget.kind === 'class_group' && launchTarget.classId) {
          const cls = classesById.get(launchTarget.classId);
          if (cls) {
            const conv = await ensureClassGroupConversation({
              classGroup: cls,
              actorId,
            });
            if (!cancelled) {
              setOpenedConvCache(conv);
              setSelectedConvId(conv.id);
              if (launchTarget.prefillText) setDraftText(launchTarget.prefillText);
              if (launchTarget.attachedQuestion) {
                setAttachedQuestion(launchTarget.attachedQuestion);
              }
            }
          }
        }
      } catch (err) {
        if (!cancelled) setActionError(formatMessagingError(err, 'mở cuộc trò chuyện'));
      } finally {
        if (!cancelled) onClearLaunchTarget?.();
      }
    };

    void openTarget();
    return () => {
      cancelled = true;
    };
  }, [launchTarget, actorId, actorName, role, classesById, onClearLaunchTarget]);

  const displayedConversations = useMemo(() => {
    if (
      openedConvCache &&
      !conversations.some((c) => c.id === openedConvCache.id)
    ) {
      return [openedConvCache, ...conversations];
    }
    return conversations;
  }, [conversations, openedConvCache]);

  const filteredConversations = useMemo(() => {
    if (filterType === 'all') return displayedConversations;
    return displayedConversations.filter((c) => c.type === filterType);
  }, [displayedConversations, filterType]);

  useEffect(() => {
    if (
      selectedConvId &&
      displayedConversations.some((c) => c.id === selectedConvId)
    ) {
      return;
    }
    if (filteredConversations.length > 0) {
      setSelectedConvId(filteredConversations[0].id);
    } else if (displayedConversations.length > 0) {
      setSelectedConvId(displayedConversations[0].id);
    } else {
      setSelectedConvId('');
    }
  }, [displayedConversations, filteredConversations, selectedConvId]);

  useEffect(() => {
    setOpenedConvCache(null);
    setSelectedConvId('');
    setMessages([]);
    setSendError(null);
  }, [actorId]);

  const activeConv = useMemo(
    () => displayedConversations.find((c) => c.id === selectedConvId) ?? null,
    [displayedConversations, selectedConvId]
  );

  const activeConvId = activeConv?.id ?? '';

  const threadTeacherId = useMemo(() => {
    if (!activeConv || activeConv.type !== 'teacher_superadmin') return '';
    return activeConv.participantIds.find((id) => id !== SUPERADMIN_ACTOR_ID) ?? '';
  }, [activeConv]);

  const threadTeacher = useMemo(() => {
    if (!threadTeacherId) return null;
    const base = teachers.find((t) => t.id === threadTeacherId) ?? null;
    if (!base) return null;
    const override = grantedTeacherCaps[base.id];
    return override ? { ...base, ...override } : base;
  }, [teachers, threadTeacherId, grantedTeacherCaps]);

  const threadPendingClasses = useMemo(() => {
    if (!threadTeacherId) return [];
    const teacherEmail = threadTeacher?.email?.trim().toLowerCase() ?? '';
    return classes.filter(
      (c) =>
        c.status === 'pending_approval' &&
        !handledClassIds.includes(c.id) &&
        (c.teacherId === threadTeacherId ||
          (teacherEmail && c.teacherEmail.trim().toLowerCase() === teacherEmail))
    );
  }, [classes, threadTeacherId, threadTeacher?.email, handledClassIds]);

  const effectiveActiveRequestStatus: PermissionRequestStatus = activeConv
    ? handledRequestIds[activeConv.id] ?? activeConv.requestStatus
    : '';

  useEffect(() => {
    setPendingPermDecision(null);
  }, [activeConvId]);

  const threadMissingSubjects = useMemo<CourseSubject[]>(() => {
    if (!threadTeacher) return [];
    return SUBJECT_ORDER.filter((s) => !threadTeacher.allowedSubjects.includes(s));
  }, [threadTeacher]);

  useEffect(() => {
    if (!activeConvId || !actorId) {
      setMessages([]);
      return;
    }
    setSendError(null);
    let cancelled = false;
    const unsub = subscribeConversationMessages(
      activeConvId,
      setMessages,
      (errVi) => {
        if (!cancelled) setSendError(errVi);
      },
      {
        actorId,
        onMissingConversation: (missingId) => {
          if (cancelled) return;
          if (
            missingId === TEACHERS_LOUNGE_CONVERSATION_ID &&
            (role === 'teacher' || role === 'superadmin')
          ) {
            void ensureTeachersLoungeConversation(actorId)
              .then((conv) => {
                if (!cancelled) {
                  setOpenedConvCache(conv);
                  setSendError(null);
                }
              })
              .catch((err) => {
                if (!cancelled) {
                  setSendError(
                    formatMessagingError(err, 'khởi tạo Phòng chung Giáo viên', {
                      conversationId: missingId,
                      actorId,
                    })
                  );
                }
              });
            return;
          }

          if (missingId.startsWith('CLASS_')) {
            const clsCode = missingId.slice('CLASS_'.length);
            const matchedClass = classesById.get(clsCode);
            if (matchedClass && matchedClass.status === 'active') {
              void ensureClassGroupConversation({
                classGroup: matchedClass,
                actorId,
              })
                .then((conv) => {
                  if (!cancelled) {
                    setOpenedConvCache(conv);
                    setSendError(null);
                  }
                })
                .catch((err) => {
                  if (!cancelled) {
                    setSendError(
                      formatMessagingError(err, `mở nhóm lớp ${matchedClass.classCode}`, {
                        conversationId: missingId,
                        actorId,
                      })
                    );
                  }
                });
              return;
            }
          }

          setMessages([]);
          setOpenedConvCache((prev) => (prev?.id === missingId ? null : prev));
          setSelectedConvId((prev) => (prev === missingId ? '' : prev));
          setActionError(
            'Cuộc trò chuyện này không còn tồn tại trên máy chủ (hoặc vừa được làm mới). Vui lòng chọn lại cuộc trò chuyện từ danh sách.'
          );
        },
      }
    );
    return () => {
      cancelled = true;
      unsub();
    };
  }, [activeConvId, actorId, role, classesById]);

  const prevConvIdRef = useRef<string>('');
  useEffect(() => {
    if (prevConvIdRef.current && prevConvIdRef.current !== activeConvId) {
      setDraftText('');
      setAttachedQuestion(null);
      setPendingMedia(null);
      setPendingRequestCategory('');
    }
    prevConvIdRef.current = activeConvId;
  }, [activeConvId]);

  useEffect(() => {
    if (!activeConv || !actorId) return;
    if (isConversationUnread(activeConv, actorId)) {
      void markConversationRead(activeConv.id, actorId);
    }
  }, [activeConv, actorId]);

  const visibleMessages = useMemo(
    () => filterVisibleMessagesForActor(messages, actorId),
    [messages, actorId]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleMessages.length]);

  const handleRecallForEveryone = async (targetMsg: ChatMessage) => {
    if (!activeConv) return;
    setMessageActionBusy(true);
    setMessageActionError(null);
    try {
      const isLatestMessage =
        messages.length > 0 && messages[messages.length - 1].id === targetMsg.id;
      const res = await recallChatMessageForEveryone({
        conversationId: activeConv.id,
        message: targetMsg,
        actorId,
        actorName,
        isLatestMessage,
      });
      if (!res.ok) {
        setMessageActionError(res.errorVi);
        return;
      }
      setDeleteModalMessage(null);
    } finally {
      setMessageActionBusy(false);
    }
  };

  const handleDeleteForMe = async (targetMsg: ChatMessage) => {
    if (!activeConv) return;
    setMessageActionBusy(true);
    setMessageActionError(null);
    try {
      const res = await deleteChatMessageForMe({
        conversationId: activeConv.id,
        messageId: targetMsg.id,
        actorId,
      });
      if (!res.ok) {
        setMessageActionError(res.errorVi);
        return;
      }
      setDeleteModalMessage(null);
    } finally {
      setMessageActionBusy(false);
    }
  };

  const handleConfirmShareMessage = async (params: {
    message: ChatMessage;
    targetConversationIds: string[];
    note: string;
  }) => {
    setMessageActionBusy(true);
    setMessageActionError(null);
    try {
      const res = await shareChatMessageToConversations({
        message: params.message,
        targetConversationIds: params.targetConversationIds,
        senderId: actorId,
        senderRole: role,
        senderName: actorName,
        note: params.note,
      });
      if (!res.ok) {
        setMessageActionError(res.errorVi);
        return;
      }
      setShareModalMessage(null);
      setShareSuccessBanner(
        res.failedCount > 0
          ? `Đã chia sẻ tin nhắn tới ${res.sentCount} cuộc trò chuyện (${res.failedCount} hội thoại không thể gửi).`
          : `Đã chia sẻ tin nhắn tới ${res.sentCount} cuộc trò chuyện.`
      );
      window.setTimeout(() => setShareSuccessBanner(null), 4000);
    } finally {
      setMessageActionBusy(false);
    }
  };

  const activeClassGroup = useMemo(() => {
    if (!activeConv || activeConv.type !== 'class_group' || !activeConv.classId) {
      return null;
    }
    return classesById.get(activeConv.classId) ?? null;
  }, [activeConv, classesById]);

  const isClassChatLockedForStudent =
    role === 'student' &&
    activeConv?.type === 'class_group' &&
    activeClassGroup?.chatEnabled === false;

  const cleanupRecordingHandles = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  };

  useEffect(() => {
    return () => {
      discardRecordingRef.current = true;
      cleanupRecordingHandles();
    };
  }, []);

  useEffect(() => {
    if (!zoomedImageUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomedImageUrl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomedImageUrl]);

  const handleImageFileSelected = async (file: File | null | undefined) => {
    if (!file) return;
    setSendError(null);
    setProcessingMedia(true);
    try {
      const res = await compressImageFileToDataUrl(file);
      if (!res.ok) {
        setSendError(res.errorVi);
        return;
      }
      setPendingMedia(res.media);
    } catch {
      setSendError('Không thể đọc hoặc nén ảnh đã chọn. Vui lòng thử ảnh khác.');
    } finally {
      setProcessingMedia(false);
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  const handleAudioFileSelected = async (file: File | null | undefined) => {
    if (!file) return;
    setSendError(null);
    setProcessingMedia(true);
    try {
      const res = await audioBlobToMediaPayload({
        blob: file,
        durationSec: 0,
        fileName: file.name,
      });
      if (!res.ok) {
        setSendError(res.errorVi);
        return;
      }
      setPendingMedia(res.media);
      setMicFallbackAvailable(false);
    } catch {
      setSendError('Không thể đọc tệp âm thanh. Vui lòng chọn tệp ngắn dưới 320KB.');
    } finally {
      setProcessingMedia(false);
      if (audioInputRef.current) audioInputRef.current.value = '';
    }
  };

  const handleStartVoiceRecording = async () => {
    setSendError(null);
    setMicFallbackAvailable(false);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicFallbackAvailable(true);
      setSendError(
        'Trình duyệt hiện chưa hỗ trợ ghi âm trực tiếp. Bạn có thể bấm "Tải file ghi âm" để gửi tin nhắn thoại.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      recordedChunksRef.current = [];
      discardRecordingRef.current = false;

      const mimeType = pickSupportedAudioRecorderMime();
      const recorderOptions: MediaRecorderOptions = {
        audioBitsPerSecond: 24000,
        ...(mimeType ? { mimeType } : {}),
      };
      const recorder = new MediaRecorder(stream, recorderOptions);
      mediaRecorderRef.current = recorder;
      recordStartedAtRef.current = Date.now();
      setRecordingSec(0);
      setIsRecording(true);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const shouldDiscard = discardRecordingRef.current;
        const elapsedSec = Math.max(
          1,
          Math.round((Date.now() - recordStartedAtRef.current) / 1000)
        );
        const chunks = [...recordedChunksRef.current];
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        recordedChunksRef.current = [];
        cleanupRecordingHandles();
        setIsRecording(false);

        if (shouldDiscard || chunks.length === 0) return;

        setProcessingMedia(true);
        try {
          const blob = new Blob(chunks, { type: finalMime });
          const res = await audioBlobToMediaPayload({
            blob,
            durationSec: Math.min(elapsedSec, CHAT_MEDIA_LIMITS.maxVoiceDurationSec),
            fileName: `voice-${Date.now()}.webm`,
          });
          if (!res.ok) {
            setSendError(res.errorVi);
            return;
          }
          setPendingMedia(res.media);
        } catch {
          setSendError('Không thể hoàn tất bản ghi âm. Vui lòng thử lại.');
        } finally {
          setProcessingMedia(false);
        }
      };

      recorder.start(250);
      recordTimerRef.current = window.setInterval(() => {
        const sec = Math.floor((Date.now() - recordStartedAtRef.current) / 1000);
        setRecordingSec(sec);
        if (sec >= CHAT_MEDIA_LIMITS.maxVoiceDurationSec) {
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
        }
      }, 300);
    } catch {
      cleanupRecordingHandles();
      setIsRecording(false);
      setMicFallbackAvailable(true);
      setSendError(
        'Không thể truy cập micro (chưa cấp quyền hoặc không có micro). Bạn có thể cấp quyền micro trên trình duyệt hoặc bấm "Tải file ghi âm".'
      );
    }
  };

  const handleStopVoiceRecording = (discard = false) => {
    discardRecordingRef.current = discard;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecordingHandles();
      setIsRecording(false);
    }
  };

  const handlePasteMedia = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void handleImageFileSelected(file);
          return;
        }
      }
    }
  };

  const canSendCurrentDraft = Boolean(
    activeConv &&
      !sending &&
      !processingMedia &&
      !isRecording &&
      !isClassChatLockedForStudent &&
      (draftText.trim().length > 0 || Boolean(pendingMedia) || Boolean(attachedQuestion))
  );

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeConv || !canSendCurrentDraft) return;
    setSendError(null);
    setSending(true);
    const isTeacherPermissionSend =
      role === 'teacher' &&
      activeConv.type === 'teacher_superadmin' &&
      Boolean(pendingRequestCategory);
    try {
      const res = await sendChatMessage({
        conversationId: activeConv.id,
        senderId: actorId,
        senderRole: role,
        senderName: actorName,
        text: draftText,
        attachmentType: attachedQuestion
          ? 'question'
          : isTeacherPermissionSend
          ? 'permission_request'
          : '',
        attachmentLabel: attachedQuestion
          ? attachedQuestion.label
          : isTeacherPermissionSend && pendingRequestCategory
          ? REQUEST_CATEGORY_LABELS[pendingRequestCategory]
          : '',
        attachmentQuestionId: attachedQuestion?.id ?? '',
        media: pendingMedia,
        ...(isTeacherPermissionSend && pendingRequestCategory
          ? {
              requestCategory: pendingRequestCategory,
              requestStatus: 'pending' as PermissionRequestStatus,
            }
          : {}),
      });
      if (!res.ok) {
        setSendError(res.errorVi);
        return;
      }
      if (isTeacherPermissionSend && pendingRequestCategory) {
        const appliedCategory = pendingRequestCategory;
        setOpenedConvCache((prev) =>
          prev && prev.id === activeConv.id
            ? { ...prev, requestCategory: appliedCategory, requestStatus: 'pending' }
            : prev
        );
        setPendingRequestCategory('');
      }
      setDraftText('');
      setAttachedQuestion(null);
      setPendingMedia(null);
      setShowQuestionPicker(false);
    } catch (err) {
      setSendError(formatMessagingError(err, 'gửi tin nhắn'));
    } finally {
      setSending(false);
    }
  };

  const openAndSelectConversation = (conv: ChatConversation) => {
    setActionError(null);
    setOpenedConvCache(conv);
    setFilterType('all');
    setSelectedConvId(conv.id);
  };

  const handleOpenMyTeacherChat = async () => {
    setActionError(null);
    const peerId = myClass?.teacherId || SUPERADMIN_ACTOR_ID;
    const peerLabel =
      myClass?.teacherName || 'Giáo viên / Quản trị viên HKICO';
    try {
      const conv = await ensureDirectConversation({
        type: 'student_teacher',
        actorId,
        actorLabel: actorName,
        peerId,
        peerLabel,
        title: `Hỏi bài · ${peerLabel}`,
        classId: myClass?.id ?? '',
        subject: myClass?.subject ?? '',
      });
      openAndSelectConversation(conv);
    } catch (err) {
      setActionError(formatMessagingError(err, 'mở hội thoại với Giáo viên'));
    }
  };

  const handleOpenClassGroup = async (cls: ClassGroup) => {
    setActionError(null);
    try {
      const conv = await ensureClassGroupConversation({
        classGroup: cls,
        actorId,
      });
      openAndSelectConversation(conv);
    } catch (err) {
      setActionError(formatMessagingError(err, `mở nhóm lớp ${cls.classCode}`));
    }
  };

  const handleOpenTeachersLounge = async () => {
    setActionError(null);
    try {
      const conv = await ensureTeachersLoungeConversation(actorId);
      openAndSelectConversation(conv);
    } catch (err) {
      setActionError(formatMessagingError(err, 'mở Phòng chung Giáo viên'));
    }
  };

  const handleSubmitPermissionRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqText.trim()) return;
    setActionError(null);
    setReqModalError(null);
    setSending(true);
    try {
      const conv = await ensureDirectConversation({
        type: 'teacher_superadmin',
        actorId,
        actorLabel: actorName,
        peerId: SUPERADMIN_ACTOR_ID,
        peerLabel: 'Superadmin HKICO',
        title: `Yêu cầu & Trao đổi · ${actorName}`,
        requestCategory: reqCategory,
      });
      const sent = await sendChatMessage({
        conversationId: conv.id,
        senderId: actorId,
        senderRole: role,
        senderName: actorName,
        text: reqText,
        attachmentType: 'permission_request',
        attachmentLabel: REQUEST_CATEGORY_LABELS[reqCategory],
        requestCategory: reqCategory,
        requestStatus: 'pending',
      });
      if (!sent.ok) {
        setReqModalError(sent.errorVi);
        return;
      }
      setReqText('');
      setReqModalError(null);
      setPendingRequestCategory('');
      setShowRequestModal(false);
      openAndSelectConversation({
        ...conv,
        requestCategory: reqCategory,
        requestStatus: 'pending',
      });
      setShareSuccessBanner('Đã gửi yêu cầu cấp quyền tới Superadmin (trạng thái: Chờ duyệt).');
    } catch (err) {
      setReqModalError(formatMessagingError(err, 'gửi yêu cầu cấp quyền'));
    } finally {
      setSending(false);
    }
  };

  const handleStartTeacherPeerChat = async (peer: TeacherAccount) => {
    setActionError(null);
    try {
      const conv = await ensureDirectConversation({
        type: 'teacher_teacher',
        actorId,
        actorLabel: actorName,
        peerId: peer.id,
        peerLabel: peer.fullName,
        title: `${actorName} ↔ ${peer.fullName}`,
      });
      setShowDirectoryPicker(null);
      openAndSelectConversation(conv);
    } catch (err) {
      setActionError(formatMessagingError(err, `mở hội thoại với ${peer.fullName}`));
    }
  };

  const handleStartTeacherStudentChat = async (student: ProvisionedStudentAccount) => {
    setActionError(null);
    try {
      const conv = await ensureDirectConversation({
        type: 'student_teacher',
        actorId,
        actorLabel: actorName,
        peerId: student.id,
        peerLabel: student.fullName,
        title: `Hỏi bài · ${student.fullName} (${student.studentCode})`,
        classId: student.classId ?? '',
        subject: (student.preferredSubject ?? '') as '' | CourseSubject,
      });
      setShowDirectoryPicker(null);
      openAndSelectConversation(conv);
    } catch (err) {
      setActionError(formatMessagingError(err, `mở hội thoại với ${student.fullName}`));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-blue-700" aria-hidden="true" />
            Trung tâm Tin nhắn & Trao đổi Học tập
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {role === 'student'
              ? 'Hỏi đáp chuyên môn trực tiếp với Giáo viên phụ trách và thảo luận cùng Nhóm lớp.'
              : role === 'teacher'
              ? 'Trả lời học sinh, điều phối nhóm lớp, trao đổi chuyên môn với đồng nghiệp và gửi yêu cầu cấp quyền tới Superadmin.'
              : 'Xử lý yêu cầu cấp quyền từ Giáo viên, theo dõi phòng Giáo viên và hỗ trợ hệ thống.'}
          </p>
        </div>

        {/* Role-based Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {role === 'student' && (
            <>
              <button
                type="button"
                onClick={() => void handleOpenMyTeacherChat()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Nhắn Giáo viên phụ trách
              </button>
              {myClass && myClass.status === 'active' && (
                <button
                  type="button"
                  onClick={() => void handleOpenClassGroup(myClass)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <Users className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  Nhóm lớp {myClass.classCode}
                </button>
              )}
            </>
          )}

          {role === 'teacher' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setReqModalError(null);
                  setShowRequestModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-purple-800 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Xin cấp quyền Superadmin
              </button>
              <button
                type="button"
                onClick={() => setShowDirectoryPicker('student')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                Nhắn Học sinh
              </button>
              <button
                type="button"
                onClick={() => setShowDirectoryPicker('teacher')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Users className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                Nhắn Giáo viên
              </button>
              <button
                type="button"
                onClick={() => void handleOpenTeachersLounge()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Phòng chung GV
              </button>
            </>
          )}

          {role === 'superadmin' && (
            <>
              <button
                type="button"
                onClick={() => setShowDirectoryPicker('teacher')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Nhắn Giáo viên
              </button>
              <button
                type="button"
                onClick={() => setShowDirectoryPicker('student')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Nhắn Học sinh
              </button>
              <button
                type="button"
                onClick={() => void handleOpenTeachersLounge()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Phòng chung GV
              </button>
            </>
          )}
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          aria-live="polite"
          className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-red-700 hover:text-red-900 font-bold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Main Split Inbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden min-h-[580px]">
        {/* Left Conversation Sidebar */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col bg-slate-50/40">
          <div className="p-3 border-b border-slate-200 flex flex-wrap gap-1.5 bg-white">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'student_teacher', label: 'Hỏi bài 1-1' },
                { id: 'class_group', label: 'Nhóm lớp' },
                ...(role !== 'student'
                  ? [
                      { id: 'teacher_superadmin' as const, label: 'Cấp quyền' },
                      { id: 'teacher_teacher' as const, label: 'GV ↔ GV' },
                    ]
                  : []),
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  filterType === tab.id
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Staff Quick Class Group Shortcuts */}
          {(role === 'teacher' || role === 'superadmin') && activeClasses.length > 0 && (
            <div className="px-3 py-2 border-b border-slate-200/80 bg-blue-50/40">
              <div className="text-[11px] font-bold text-slate-600 mb-1.5">
                Mở nhanh nhóm lớp hoạt động
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeClasses.map((cls) => (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => void handleOpenClassGroup(cls)}
                    className="rounded-md border border-blue-200 bg-white px-2 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-50 cursor-pointer"
                  >
                    #{cls.classCode}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[520px]">
            {filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 space-y-2">
                <p>Chưa có cuộc trò chuyện nào ở mục này.</p>
                <p className="text-[11px] text-slate-400">
                  Hãy bấm các nút thao tác nhanh phía trên để bắt đầu trao đổi.
                </p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const unread = isConversationUnread(conv, actorId);
                const selected = conv.id === activeConv?.id;
                const otherLabel =
                  conv.type === 'student_teacher' ||
                  conv.type === 'teacher_teacher' ||
                  conv.type === 'teacher_superadmin'
                    ? Object.entries(conv.participantLabels).find(
                        ([pid]) => pid !== actorId
                      )?.[1] || conv.title
                    : conv.title;

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setSelectedConvId(conv.id)}
                    className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-blue-50/90 border-l-4 border-l-blue-700'
                        : 'hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-xs text-slate-900 truncate">
                        {otherLabel}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {unread && (
                          <span className="h-2 w-2 rounded-full bg-blue-600" />
                        )}
                        {(handledRequestIds[conv.id] ?? conv.requestStatus) === 'pending' && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            Chờ duyệt
                          </span>
                        )}
                        {(handledRequestIds[conv.id] ?? conv.requestStatus) === 'approved' && (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            Đã duyệt
                          </span>
                        )}
                        {(handledRequestIds[conv.id] ?? conv.requestStatus) === 'rejected' && (
                          <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-800">
                            Đã từ chối
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500">
                      <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-semibold text-slate-700">
                        {conv.type === 'class_group'
                          ? 'Nhóm lớp'
                          : conv.type === 'teacher_superadmin'
                          ? 'Cấp quyền'
                          : conv.type === 'teacher_teacher'
                          ? 'GV ↔ GV'
                          : conv.type === 'teacher_lounge'
                          ? 'Phòng GV'
                          : 'Hỏi bài'}
                      </span>
                      {conv.subject && (
                        <span>{SUBJECT_INFO[conv.subject].label}</span>
                      )}
                    </div>

                    <p className="mt-1.5 text-xs text-slate-600 truncate">
                      {conv.lastMessageText
                        ? `${conv.lastSenderName}: ${conv.lastMessageText}`
                        : 'Chưa có tin nhắn — nhấn để bắt đầu'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Conversation View */}
        <section className="lg:col-span-8 flex flex-col bg-white">
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500 space-y-2">
              <MessageSquare className="h-10 w-10 text-slate-300" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-700">
                Chọn một cuộc trò chuyện để bắt đầu
              </p>
              <p className="text-xs max-w-md">
                Học sinh có thể hỏi bài trực tiếp Giáo viên; Giáo viên có thể điều phối nhóm lớp, trao đổi với đồng nghiệp hoặc nhắn xin cấp quyền Superadmin.
              </p>
            </div>
          ) : (
            <>
              {/* Conversation Header */}
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900">
                      {activeConv.title}
                    </h2>
                    {activeConv.type === 'teacher_superadmin' && effectiveActiveRequestStatus && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          effectiveActiveRequestStatus === 'pending'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : effectiveActiveRequestStatus === 'approved'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : effectiveActiveRequestStatus === 'rejected'
                            ? 'bg-red-100 text-red-800 border border-red-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {effectiveActiveRequestStatus === 'pending'
                          ? 'Chờ Superadmin duyệt'
                          : effectiveActiveRequestStatus === 'approved'
                          ? 'Đã duyệt'
                          : effectiveActiveRequestStatus === 'rejected'
                          ? 'Đã từ chối'
                          : 'Đã xử lý'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {activeConv.type === 'class_group' && activeClassGroup
                      ? `${activeClassGroup.classCode} · GV ${activeClassGroup.teacherName} · ${SUBJECT_INFO[activeClassGroup.subject].label}`
                      : activeConv.requestCategory
                      ? `Danh mục: ${REQUEST_CATEGORY_LABELS[activeConv.requestCategory]}`
                      : 'Tin nhắn đồng bộ thời gian thực'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Teacher / Superadmin Class Chat Toggle */}
                  {activeConv.type === 'class_group' &&
                    activeClassGroup &&
                    (role === 'teacher' || role === 'superadmin') && (
                      <button
                        type="button"
                        onClick={async () => {
                          setActionError(null);
                          try {
                            await teacherSetClassChatEnabled(
                              activeClassGroup.id,
                              activeClassGroup.chatEnabled === false
                            );
                          } catch (err) {
                            setActionError(
                              err instanceof Error
                                ? err.message
                                : 'Không thể thay đổi trạng thái chat nhóm lớp.'
                            );
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                          activeClassGroup.chatEnabled === false
                            ? 'border-amber-300 bg-amber-50 text-amber-800'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        {activeClassGroup.chatEnabled === false ? (
                          <>
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            Đang khóa chat HS (Bấm để mở)
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                            HS đang được nhắn (Khóa chat)
                          </>
                        )}
                      </button>
                    )}

                  {/* Teacher Quick Request Trigger inside teacher_superadmin thread */}
                  {role === 'teacher' && activeConv.type === 'teacher_superadmin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setReqModalError(null);
                        if (activeConv.requestCategory) {
                          setReqCategory(activeConv.requestCategory);
                        }
                        setShowRequestModal(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-100 cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Gửi yêu cầu mới
                    </button>
                  )}

                  {/* Superadmin Permission Request Decision Buttons (only shown while pending; auto-hidden after confirmation) */}
                  {role === 'superadmin' &&
                    activeConv.type === 'teacher_superadmin' &&
                    effectiveActiveRequestStatus === 'pending' && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {pendingPermDecision ? (
                          <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs">
                            <span className="font-semibold text-amber-950">
                              {pendingPermDecision === 'approved'
                                ? 'Xác nhận duyệt yêu cầu này?'
                                : 'Xác nhận từ chối yêu cầu này?'}
                            </span>
                            <button
                              type="button"
                              disabled={approvingClassOrPermId !== null}
                              onClick={async () => {
                                const decision = pendingPermDecision;
                                setApprovingClassOrPermId(
                                  decision === 'approved' ? 'perm_approve' : 'perm_reject'
                                );
                                setActionError(null);
                                try {
                                  if (decision === 'approved') {
                                    if (
                                      activeConv.requestCategory === 'class_approval' &&
                                      threadTeacherId &&
                                      !threadTeacher?.canCreateClasses
                                    ) {
                                      await superadminGrantTeacherClassCapability(threadTeacherId, {
                                        canCreateClasses: true,
                                      });
                                      setGrantedTeacherCaps((prev) => ({
                                        ...prev,
                                        [threadTeacherId]: {
                                          ...prev[threadTeacherId],
                                          canCreateClasses: true,
                                        },
                                      }));
                                    } else if (
                                      activeConv.requestCategory === 'student_quota' &&
                                      threadTeacherId &&
                                      !threadTeacher?.canManageStudents
                                    ) {
                                      await superadminGrantTeacherClassCapability(threadTeacherId, {
                                        canManageStudents: true,
                                      });
                                      setGrantedTeacherCaps((prev) => ({
                                        ...prev,
                                        [threadTeacherId]: {
                                          ...prev[threadTeacherId],
                                          canManageStudents: true,
                                        },
                                      }));
                                    }
                                    await superadminUpdatePermissionRequestStatus({
                                      conversationId: activeConv.id,
                                      requestStatus: 'approved',
                                      superadminName: actorName,
                                      note: 'Superadmin đã duyệt yêu cầu cấp quyền này.',
                                    });
                                  } else {
                                    await superadminUpdatePermissionRequestStatus({
                                      conversationId: activeConv.id,
                                      requestStatus: 'rejected',
                                      superadminName: actorName,
                                      note: 'Yêu cầu chưa phù hợp ở thời điểm hiện tại. Vui lòng trao đổi thêm.',
                                    });
                                  }
                                  setHandledRequestIds((prev) => ({
                                    ...prev,
                                    [activeConv.id]: decision,
                                  }));
                                  setOpenedConvCache((prev) =>
                                    prev && prev.id === activeConv.id
                                      ? { ...prev, requestStatus: decision }
                                      : prev
                                  );
                                  setPendingPermDecision(null);
                                  setShareSuccessBanner(
                                    decision === 'approved'
                                      ? `Đã xác nhận duyệt yêu cầu cho ${threadTeacher?.fullName ?? 'giáo viên'} và cập nhật trạng thái.`
                                      : 'Đã xác nhận từ chối yêu cầu cấp quyền.'
                                  );
                                } catch (err) {
                                  setActionError(
                                    err instanceof Error
                                      ? err.message
                                      : 'Không thể xử lý yêu cầu.'
                                  );
                                } finally {
                                  setApprovingClassOrPermId(null);
                                }
                              }}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-50 cursor-pointer ${
                                pendingPermDecision === 'approved'
                                  ? 'bg-emerald-600 hover:bg-emerald-700'
                                  : 'bg-red-600 hover:bg-red-700'
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              {approvingClassOrPermId !== null ? 'Đang lưu...' : 'Xác nhận'}
                            </button>
                            <button
                              type="button"
                              disabled={approvingClassOrPermId !== null}
                              onClick={() => setPendingPermDecision(null)}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={approvingClassOrPermId !== null}
                              onClick={() => setPendingPermDecision('approved')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Duyệt yêu cầu
                            </button>
                            <button
                              type="button"
                              disabled={approvingClassOrPermId !== null}
                              onClick={() => setPendingPermDecision('rejected')}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              Từ chối
                            </button>
                          </>
                        )}
                      </div>
                    )}
                </div>
              </div>

              {/* Superadmin 1-click Teacher Class Approval & Capability Quick Bar */}
              {role === 'superadmin' &&
                activeConv.type === 'teacher_superadmin' &&
                (threadPendingClasses.length > 0 ||
                  (threadTeacher &&
                    (!threadTeacher.canCreateClasses ||
                      !threadTeacher.canAutoApproveClasses ||
                      !threadTeacher.canManageStudents ||
                      threadMissingSubjects.length > 0))) && (
                  <div className="px-5 py-2.5 border-b border-amber-200 bg-amber-50/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-amber-950 font-semibold">
                      <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
                      <span>
                        {threadPendingClasses.length > 0
                          ? `Giáo viên đang có ${threadPendingClasses.length} lớp chờ duyệt mở:`
                          : `Cấp nhanh quyền lớp học, môn học & học sinh cho ${threadTeacher?.fullName ?? 'giáo viên'}:`}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {threadTeacher &&
                        threadMissingSubjects.map((subj) => (
                          <button
                            key={subj}
                            type="button"
                            disabled={approvingClassOrPermId !== null}
                            onClick={async () => {
                              const busyKey = `grant_subj_${subj}`;
                              setApprovingClassOrPermId(busyKey);
                              setActionError(null);
                              try {
                                const nextSubjects = Array.from(
                                  new Set([...threadTeacher.allowedSubjects, subj])
                                );
                                await superadminGrantTeacherClassCapability(threadTeacher.id, {
                                  allowedSubjects: nextSubjects,
                                });
                                setGrantedTeacherCaps((prev) => ({
                                  ...prev,
                                  [threadTeacher.id]: {
                                    ...prev[threadTeacher.id],
                                    allowedSubjects: nextSubjects,
                                  },
                                }));
                                setShareSuccessBanner(
                                  `Đã mở thêm môn ${SUBJECT_INFO[subj].label} cho giáo viên ${threadTeacher.fullName}.`
                                );
                              } catch (err) {
                                setActionError(
                                  err instanceof Error
                                    ? err.message
                                    : `Không thể mở thêm môn ${SUBJECT_INFO[subj].label}.`
                                );
                              } finally {
                                setApprovingClassOrPermId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-800 disabled:opacity-50 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            {approvingClassOrPermId === `grant_subj_${subj}`
                              ? 'Đang mở...'
                              : `Mở môn ${SUBJECT_INFO[subj].label}`}
                          </button>
                        ))}
                      {threadTeacher && !threadTeacher.canCreateClasses && (
                        <button
                          type="button"
                          disabled={approvingClassOrPermId !== null}
                          onClick={async () => {
                            setApprovingClassOrPermId('grant_create');
                            setActionError(null);
                            try {
                              await superadminGrantTeacherClassCapability(threadTeacher.id, {
                                canCreateClasses: true,
                              });
                              setGrantedTeacherCaps((prev) => ({
                                ...prev,
                                [threadTeacher.id]: {
                                  ...prev[threadTeacher.id],
                                  canCreateClasses: true,
                                },
                              }));
                              setShareSuccessBanner(
                                `Đã bật quyền Tạo lớp mới cho giáo viên ${threadTeacher.fullName}.`
                              );
                            } catch (err) {
                              setActionError(
                                err instanceof Error
                                  ? err.message
                                  : 'Không thể bật quyền Tạo lớp cho giáo viên.'
                              );
                            } finally {
                              setApprovingClassOrPermId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-purple-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-purple-800 disabled:opacity-50 cursor-pointer"
                        >
                          <Unlock className="h-3 w-3" aria-hidden="true" />
                          Bật quyền Tạo lớp
                        </button>
                      )}
                      {threadTeacher && !threadTeacher.canAutoApproveClasses && (
                        <button
                          type="button"
                          disabled={approvingClassOrPermId !== null}
                          onClick={async () => {
                            setApprovingClassOrPermId('grant_auto_open');
                            setActionError(null);
                            try {
                              await superadminGrantTeacherClassCapability(threadTeacher.id, {
                                canCreateClasses: true,
                                canAutoApproveClasses: true,
                              });
                              setGrantedTeacherCaps((prev) => ({
                                ...prev,
                                [threadTeacher.id]: {
                                  ...prev[threadTeacher.id],
                                  canCreateClasses: true,
                                  canAutoApproveClasses: true,
                                },
                              }));
                              setShareSuccessBanner(
                                `Đã bật quyền Mở lớp trực tiếp cho giáo viên ${threadTeacher.fullName}.`
                              );
                            } catch (err) {
                              setActionError(
                                err instanceof Error
                                  ? err.message
                                  : 'Không thể bật quyền Mở lớp trực tiếp cho giáo viên.'
                              );
                            } finally {
                              setApprovingClassOrPermId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                        >
                          <Unlock className="h-3 w-3" aria-hidden="true" />
                          Bật quyền Mở lớp trực tiếp
                        </button>
                      )}
                      {threadTeacher && !threadTeacher.canManageStudents && (
                        <button
                          type="button"
                          disabled={approvingClassOrPermId !== null}
                          onClick={async () => {
                            setApprovingClassOrPermId('grant_students');
                            setActionError(null);
                            try {
                              await superadminGrantTeacherClassCapability(threadTeacher.id, {
                                canManageStudents: true,
                              });
                              setGrantedTeacherCaps((prev) => ({
                                ...prev,
                                [threadTeacher.id]: {
                                  ...prev[threadTeacher.id],
                                  canManageStudents: true,
                                },
                              }));
                              setShareSuccessBanner(
                                `Đã bật quyền Cấp TK & Quản lý HS cho giáo viên ${threadTeacher.fullName}.`
                              );
                            } catch (err) {
                              setActionError(
                                err instanceof Error
                                  ? err.message
                                  : 'Không thể bật quyền Cấp TK học sinh.'
                              );
                            } finally {
                              setApprovingClassOrPermId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                        >
                          <Unlock className="h-3 w-3" aria-hidden="true" />
                          Bật quyền Cấp TK HS
                        </button>
                      )}
                      {superadminUid &&
                        threadPendingClasses.map((cls) => (
                          <button
                            key={cls.id}
                            type="button"
                            disabled={approvingClassOrPermId !== null}
                            onClick={async () => {
                              setApprovingClassOrPermId(cls.id);
                              setActionError(null);
                              try {
                                await superadminApproveClassGroup(superadminUid, cls.id);
                                setHandledClassIds((prev) =>
                                  prev.includes(cls.id) ? prev : [...prev, cls.id]
                                );
                                await sendChatMessage({
                                  conversationId: activeConv.id,
                                  senderId: SUPERADMIN_ACTOR_ID,
                                  senderRole: 'superadmin',
                                  senderName: actorName,
                                  text: `Superadmin đã duyệt mở lớp ${cls.classCode} (${cls.className}). Giáo viên có thể thêm học sinh và mở nhóm chat ngay.`,
                                  attachmentType: 'permission_request',
                                  attachmentLabel: `Đã mở lớp ${cls.classCode}`,
                                });
                                setShareSuccessBanner(
                                  `Đã duyệt mở lớp ${cls.classCode} (${cls.className}) và ẩn khỏi hàng chờ.`
                                );
                              } catch (err) {
                                setActionError(
                                  err instanceof Error
                                    ? err.message
                                    : `Không thể duyệt lớp ${cls.classCode}.`
                                );
                              } finally {
                                setApprovingClassOrPermId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            {approvingClassOrPermId === cls.id
                              ? 'Đang duyệt...'
                              : `Duyệt mở lớp ${cls.classCode}`}
                          </button>
                        ))}
                    </div>
                  </div>
                )}

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 max-h-[420px] bg-slate-50/30">
                {shareSuccessBanner && (
                  <div className="sticky top-0 z-10 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 shadow-2xs">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                      {shareSuccessBanner}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShareSuccessBanner(null)}
                      aria-label="Đóng thông báo chia sẻ"
                      className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {visibleMessages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    Chưa có tin nhắn nào trong cuộc trò chuyện này. Hãy gửi lời chào đầu tiên!
                  </div>
                ) : (
                  visibleMessages.map((m) => {
                    const isMine = m.senderId === actorId;
                    const badge = ROLE_BADGE_MAP[m.senderRole];
                    const shareable = canShareMessage(m);
                    return (
                      <div
                        key={m.id}
                        className={`group flex flex-col ${
                          isMine ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1 text-[11px]">
                          <span className="font-semibold text-slate-700">
                            {m.senderName}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(m.createdAt).toLocaleTimeString('vi-VN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        {m.isRecalled ? (
                          <div
                            className={`max-w-[85%] sm:max-w-[75%] rounded-2xl border border-dashed px-3.5 py-2 text-xs italic flex items-center gap-1.5 ${
                              isMine
                                ? 'border-slate-300 bg-slate-100 text-slate-500 rounded-tr-xs'
                                : 'border-slate-200 bg-white text-slate-500 rounded-tl-xs'
                            }`}
                          >
                            <RotateCcw className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                            <span>
                              {isMine
                                ? 'Bạn đã thu hồi một tin nhắn'
                                : 'Tin nhắn đã được thu hồi'}
                            </span>
                          </div>
                        ) : (
                          <div
                            className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm whitespace-pre-wrap break-words shadow-2xs ${
                              isMine
                                ? 'bg-blue-700 text-white rounded-tr-xs'
                                : 'bg-white border border-slate-200 text-slate-900 rounded-tl-xs'
                            }`}
                          >
                            {/* Forwarded / Shared Attribution */}
                            {m.forwardedFromName && (
                              <div
                                className={`mb-1.5 inline-flex items-center gap-1 text-[11px] font-medium ${
                                  isMine ? 'text-blue-200' : 'text-slate-500'
                                }`}
                              >
                                <Forward className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span>Đã chia sẻ từ {m.forwardedFromName}</span>
                              </div>
                            )}

                            {/* Interactive Attached Question Card (viewable by BOTH sender & receiver) */}
                            {m.attachmentType === 'question' && m.attachmentQuestionId ? (
                              <QuestionAttachmentBubbleCard
                                questionId={m.attachmentQuestionId}
                                fallbackLabel={m.attachmentLabel}
                                isMine={isMine}
                                onInspect={(qId) => setInspectedQuestionId(qId)}
                              />
                            ) : m.attachmentLabel ? (
                              <div
                                className={`mb-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                  isMine
                                    ? 'bg-blue-600 text-blue-50'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                <BookOpen className="h-3 w-3" aria-hidden="true" />
                                {m.attachmentLabel}
                              </div>
                            ) : null}

                            {/* Image Attachment */}
                            {m.mediaType === 'image' && m.mediaDataUrl && (
                              <div className="mb-2 relative">
                                <button
                                  type="button"
                                  onClick={() => setZoomedImageUrl(m.mediaDataUrl ?? null)}
                                  aria-label="Phóng to ảnh đính kèm"
                                  className="block w-full overflow-hidden rounded-xl border border-black/10 bg-white/90 cursor-zoom-in"
                                >
                                  <img
                                    src={m.mediaDataUrl}
                                    alt={m.mediaFileName || 'Hình ảnh đính kèm trong tin nhắn'}
                                    referrerPolicy="no-referrer"
                                    className="max-h-72 w-auto max-w-full mx-auto object-contain"
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setZoomedImageUrl(m.mediaDataUrl ?? null)}
                                  aria-label="Xem ảnh kích thước đầy đủ"
                                  className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2 py-1 text-[10px] font-semibold text-white opacity-90 hover:bg-slate-900 cursor-pointer"
                                >
                                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                                  Phóng to
                                </button>
                              </div>
                            )}

                            {/* Voice Audio Attachment */}
                            {m.mediaType === 'audio' && m.mediaDataUrl && (
                              <div
                                className={`mb-2 rounded-xl px-2.5 py-2 space-y-1.5 ${
                                  isMine
                                    ? 'bg-blue-800/70 border border-blue-500/40'
                                    : 'bg-slate-50 border border-slate-200'
                                }`}
                              >
                                <div
                                  className={`flex items-center justify-between gap-2 text-[11px] font-semibold ${
                                    isMine ? 'text-blue-100' : 'text-slate-700'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                                    Tin nhắn thoại
                                  </span>
                                  {typeof m.mediaDurationSec === 'number' &&
                                    m.mediaDurationSec > 0 && (
                                      <span className="font-mono tabular-nums">
                                        {formatAudioDuration(m.mediaDurationSec)}
                                      </span>
                                    )}
                                </div>
                                <audio
                                  controls
                                  preload="metadata"
                                  src={m.mediaDataUrl}
                                  className="h-9 w-full min-w-[220px] max-w-[300px]"
                                />
                              </div>
                            )}

                            {m.text && <div>{m.text}</div>}
                          </div>
                        )}

                        {/* Per-message Action Bar: Share + Delete / Recall */}
                        <div className="mt-1 flex items-center gap-1.5 opacity-85 sm:opacity-60 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                          {shareable && (
                            <button
                              type="button"
                              onClick={() => {
                                setMessageActionError(null);
                                setShareModalMessage(m);
                              }}
                              aria-label={`Chia sẻ tin nhắn của ${m.senderName}`}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                            >
                              <Forward className="h-3 w-3" aria-hidden="true" />
                              Chia sẻ
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setMessageActionError(null);
                              setDeleteModalMessage(m);
                            }}
                            aria-label={
                              isMine && !m.isRecalled
                                ? `Xóa hoặc thu hồi tin nhắn của ${m.senderName}`
                                : `Xóa tin nhắn của ${m.senderName} ở phía tôi`
                            }
                            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            {isMine && !m.isRecalled ? 'Thu hồi / Xóa' : 'Xóa'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSendMessage}
                className="p-3.5 border-t border-slate-200 bg-white space-y-2.5"
              >
                {isClassChatLockedForStudent ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900 flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                    <span>
                      Giáo viên đang tạm khóa quyền gửi tin của học sinh trong nhóm lớp. Nếu cần hỏi bài, hãy bấm <strong>Nhắn Giáo viên phụ trách</strong>.
                    </span>
                  </div>
                ) : (
                  <>
                    {/* Hidden File Inputs */}
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => void handleImageFileSelected(e.target.files?.[0])}
                    />
                    <input
                      ref={audioInputRef}
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => void handleAudioFileSelected(e.target.files?.[0])}
                    />

                    {pendingRequestCategory &&
                      role === 'teacher' &&
                      activeConv.type === 'teacher_superadmin' && (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-purple-200 bg-purple-50 px-3 py-1.5 text-[11px] font-semibold text-purple-900">
                          <span className="inline-flex items-center gap-1.5">
                            <ShieldCheck className="h-3.5 w-3.5 text-purple-700 shrink-0" aria-hidden="true" />
                            Đang soạn yêu cầu cấp quyền: {REQUEST_CATEGORY_LABELS[pendingRequestCategory]} (gửi tin nhắn để chuyển Superadmin duyệt)
                          </span>
                          <button
                            type="button"
                            onClick={() => setPendingRequestCategory('')}
                            aria-label="Hủy gắn thẻ yêu cầu cấp quyền"
                            className="text-purple-700 hover:text-purple-950 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      )}

                    {sendError && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                        <span>{sendError}</span>
                        {micFallbackAvailable && (
                          <button
                            type="button"
                            onClick={() => audioInputRef.current?.click()}
                            className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
                          >
                            <Upload className="h-3 w-3" aria-hidden="true" />
                            Tải file ghi âm
                          </button>
                        )}
                      </div>
                    )}

                    {/* Live Voice Recording Banner */}
                    {isRecording && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-rose-800">
                          <span className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-pulse" />
                          <span>Đang ghi âm tin nhắn thoại...</span>
                          <span className="font-mono tabular-nums text-rose-900">
                            {formatAudioDuration(recordingSec)} /{' '}
                            {formatAudioDuration(CHAT_MEDIA_LIMITS.maxVoiceDurationSec)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStopVoiceRecording(true)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Hủy
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStopVoiceRecording(false)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                          >
                            <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                            Dừng & Nghe thử
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Pending Draft Attachments Bar (Question + Image/Voice) */}
                    {(attachedQuestion || pendingMedia || processingMedia) && (
                      <div className="flex flex-wrap items-center gap-2">
                        {processingMedia && (
                          <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-800">
                            Đang xử lý tệp đính kèm...
                          </div>
                        )}

                        {attachedQuestion && (
                          <div className="inline-flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-900">
                            <BookOpen className="h-3.5 w-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                            <span className="max-w-[240px] truncate">
                              Câu hỏi: {attachedQuestion.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => setInspectedQuestionId(attachedQuestion.id)}
                              className="inline-flex items-center gap-1 rounded-md bg-white border border-blue-200 px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                            >
                              <Eye className="h-3 w-3" aria-hidden="true" />
                              Xem
                            </button>
                            <button
                              type="button"
                              onClick={() => setAttachedQuestion(null)}
                              aria-label="Gỡ câu hỏi đính kèm"
                              className="text-blue-600 hover:text-blue-900 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}

                        {pendingMedia?.mediaType === 'image' && (
                          <div className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-1.5 pr-3">
                            <img
                              src={pendingMedia.mediaDataUrl}
                              alt="Ảnh chuẩn bị gửi"
                              className="h-12 w-12 rounded-lg object-cover border border-slate-200 bg-white"
                            />
                            <div className="text-xs">
                              <div className="font-semibold text-slate-800 max-w-[160px] truncate">
                                {pendingMedia.mediaFileName || 'Hình ảnh đính kèm'}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Đã nén gọn · Sẵn sàng gửi
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setPendingMedia(null)}
                              aria-label="Xóa ảnh đính kèm"
                              className="rounded-md p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}

                        {pendingMedia?.mediaType === 'audio' && (
                          <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5">
                            <Mic className="h-3.5 w-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                            <span className="text-xs font-semibold text-emerald-900">
                              Tin nhắn thoại
                              {pendingMedia.mediaDurationSec > 0
                                ? ` (${formatAudioDuration(pendingMedia.mediaDurationSec)})`
                                : ''}
                            </span>
                            <audio
                              controls
                              src={pendingMedia.mediaDataUrl}
                              className="h-8 max-w-[220px]"
                            />
                            <button
                              type="button"
                              onClick={() => setPendingMedia(null)}
                              aria-label="Xóa tin nhắn thoại"
                              className="rounded-md p-1 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Attachment Action Bar + Textarea + Send */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setShowQuestionPicker(true)}
                          disabled={isRecording}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          Đính kèm câu hỏi
                        </button>
                        <button
                          type="button"
                          onClick={() => imageInputRef.current?.click()}
                          disabled={isRecording || processingMedia}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          Gửi ảnh
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            isRecording
                              ? handleStopVoiceRecording(false)
                              : void handleStartVoiceRecording()
                          }
                          disabled={processingMedia}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            isRecording
                              ? 'border-rose-300 bg-rose-100 text-rose-800 hover:bg-rose-200'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700'
                          }`}
                        >
                          <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                          {isRecording ? 'Dừng ghi âm' : 'Ghi âm'}
                        </button>
                      </div>
                      <span className="text-[11px] text-slate-400 hidden sm:inline">
                        Có thể dán ảnh (Ctrl+V) trực tiếp vào ô nhập
                      </span>
                    </div>

                    <div className="flex items-end gap-2">
                      <textarea
                        rows={2}
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        onPaste={handlePasteMedia}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            void handleSendMessage();
                          }
                        }}
                        placeholder="Nhập tin nhắn hoặc lời chú thích... (Enter để gửi, Shift+Enter xuống dòng)"
                        className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 resize-none focus:border-blue-600 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!canSendCurrentDraft}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 shrink-0 cursor-pointer"
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                        {sending ? 'Đang gửi...' : 'Gửi'}
                      </button>
                    </div>
                  </>
                )}
              </form>
            </>
          )}
        </section>
      </div>

      {/* Teacher -> Superadmin Permission Request Modal */}
      {showRequestModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onSubmit={handleSubmitPermissionRequest}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-purple-700" aria-hidden="true" />
              Gửi yêu cầu cấp quyền tới Superadmin
            </h3>
            {reqModalError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
              >
                {reqModalError}
              </div>
            )}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">
                Loại yêu cầu
              </label>
              <select
                value={reqCategory}
                onChange={(e) =>
                  setReqCategory(
                    e.target.value as Exclude<PermissionRequestCategory, ''>
                  )
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {Object.entries(REQUEST_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">
                Nội dung chi tiết
              </label>
              <textarea
                rows={4}
                required
                value={reqText}
                onChange={(e) => setReqText(e.target.value)}
                placeholder="Ví dụ: Em xin phép được mở thêm quyền giảng dạy môn Python và duyệt lớp PY-2026A..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={sending}
                className="rounded-lg bg-purple-700 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-800 cursor-pointer"
              >
                {sending ? 'Đang gửi...' : 'Gửi Superadmin'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Directory Picker Modal for starting 1-1 chats */}
      {showDirectoryPicker && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900">
                {showDirectoryPicker === 'teacher'
                  ? 'Chọn Giáo viên để nhắn tin'
                  : 'Chọn Học sinh để nhắn tin'}
              </h3>
              <button
                type="button"
                onClick={() => setShowDirectoryPicker(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {showDirectoryPicker === 'teacher' ? (
                teachers.filter((t) => t.id !== actorId && t.status === 'active').length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    Chưa có giáo viên nào khác đang hoạt động.
                  </p>
                ) : (
                  teachers
                    .filter((t) => t.id !== actorId && t.status === 'active')
                    .map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          if (role === 'superadmin') {
                            void ensureDirectConversation({
                              type: 'teacher_superadmin',
                              actorId: SUPERADMIN_ACTOR_ID,
                              actorLabel: 'Superadmin HKICO',
                              peerId: t.id,
                              peerLabel: t.fullName,
                              title: `Yêu cầu & Trao đổi · ${t.fullName}`,
                            })
                              .then((c) => {
                                setShowDirectoryPicker(null);
                                openAndSelectConversation(c);
                              })
                              .catch((err) => {
                                setShowDirectoryPicker(null);
                                setActionError(
                                  formatMessagingError(err, `mở hội thoại với ${t.fullName}`)
                                );
                              });
                          } else {
                            void handleStartTeacherPeerChat(t);
                          }
                        }}
                        className="w-full text-left py-2.5 px-2 hover:bg-blue-50 rounded-lg flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {t.fullName} ({t.teacherCode})
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {t.email} · {t.allowedSubjects.map((s) => SUBJECT_INFO[s].label).join(', ')}
                          </div>
                        </div>
                        <MessageSquare className="h-4 w-4 text-blue-600" aria-hidden="true" />
                      </button>
                    ))
                )
              ) : students.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Chưa có học sinh nào trong các lớp của bạn.
                </p>
              ) : (
                students.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => void handleStartTeacherStudentChat(st)}
                    className="w-full text-left py-2.5 px-2 hover:bg-blue-50 rounded-lg flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {st.fullName} ({st.studentCode})
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {st.classCode ? `Lớp ${st.classCode}` : 'Chưa xếp lớp'} · {st.school}
                      </div>
                    </div>
                    <MessageSquare className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Question Picker Modal */}
      <QuestionPickerModal
        open={showQuestionPicker}
        allowedSubjects={allowedSubjects}
        studentAttempts={studentAttempts}
        onSelect={(draft) => setAttachedQuestion(draft)}
        onInspect={(qId) => setInspectedQuestionId(qId)}
        onClose={() => setShowQuestionPicker(false)}
      />

      {/* Interactive Question Preview Modal (for BOTH Sender and Receiver) */}
      <QuestionPreviewModal
        questionId={inspectedQuestionId}
        role={role}
        completedQuestionIds={completedQuestionIds}
        onClose={() => setInspectedQuestionId(null)}
      />

      {/* Delete / Recall (<= 24h) Modal */}
      <DeleteMessageModal
        message={deleteModalMessage}
        actorId={actorId}
        busy={messageActionBusy}
        errorVi={messageActionError}
        onClose={() => {
          setDeleteModalMessage(null);
          setMessageActionError(null);
        }}
        onRecallForEveryone={handleRecallForEveryone}
        onDeleteForMe={handleDeleteForMe}
      />

      {/* Share / Forward Message Modal */}
      <ShareMessageModal
        message={shareModalMessage}
        currentConversationId={activeConv?.id ?? ''}
        conversations={displayedConversations}
        role={role}
        classesById={classesById}
        busy={messageActionBusy}
        errorVi={messageActionError}
        onClose={() => {
          setShareModalMessage(null);
          setMessageActionError(null);
        }}
        onConfirmShare={handleConfirmShareMessage}
      />

      {/* Fullscreen Image Lightbox */}
      {zoomedImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Phóng to hình ảnh tin nhắn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setZoomedImageUrl(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-4 sm:p-8"
        >
          <div className="relative max-w-5xl max-h-[90vh] w-full flex flex-col items-center">
            <button
              type="button"
              onClick={() => setZoomedImageUrl(null)}
              aria-label="Đóng ảnh phóng to"
              className="self-end mb-3 inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Đóng (Esc)
            </button>
            <div className="overflow-auto rounded-2xl bg-white p-3 sm:p-5 shadow-2xl max-h-[82vh] w-full flex items-center justify-center">
              <img
                src={zoomedImageUrl}
                alt="Hình ảnh tin nhắn phóng to"
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
