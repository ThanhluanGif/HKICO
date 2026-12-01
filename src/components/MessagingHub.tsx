import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Lock,
  MessageSquare,
  Plus,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Unlock,
  Users,
  XCircle,
} from 'lucide-react';
import {
  ChatConversation,
  ChatMessage,
  ClassGroup,
  CourseSubject,
  ExamAttempt,
  PermissionRequestCategory,
  ProvisionedStudentAccount,
  SUBJECT_INFO,
  TeacherAccount,
  UserRole,
} from '../types/exam';
import { teacherSetClassChatEnabled } from '../services/accountService';
import {
  ensureClassGroupConversation,
  ensureDirectConversation,
  ensureTeachersLoungeConversation,
  formatMessagingError,
  isConversationUnread,
  markConversationRead,
  sendChatMessage,
  subscribeConversationMessages,
  superadminUpdatePermissionRequestStatus,
} from '../services/messagingService';
import { SUPERADMIN_ACTOR_ID } from '../utils/accountValidation';

export interface MessagingLaunchTarget {
  nonce: number;
  kind: 'teacher_superadmin' | 'student_teacher' | 'teacher_teacher' | 'class_group';
  peerId?: string;
  peerLabel?: string;
  classId?: string;
  requestCategory?: PermissionRequestCategory;
  prefillText?: string;
}

interface MessagingHubProps {
  actorId: string;
  actorName: string;
  role: UserRole;
  conversations: ChatConversation[];
  classes: ClassGroup[];
  myClass: ClassGroup | null;
  teachers: TeacherAccount[];
  students: ProvisionedStudentAccount[];
  studentAttempts?: ExamAttempt[];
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
  conversations,
  classes,
  myClass,
  teachers,
  students,
  studentAttempts = [],
  launchTarget,
  onClearLaunchTarget,
}) => {
  const [filterType, setFilterType] = useState<'all' | ChatConversation['type']>('all');
  const [selectedConvId, setSelectedConvId] = useState<string>('');
  const [openedConvCache, setOpenedConvCache] = useState<ChatConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Student question attachment
  const [attachedQuestion, setAttachedQuestion] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [showQuestionPicker, setShowQuestionPicker] = useState(false);

  // Quick-start modals
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [reqCategory, setReqCategory] =
    useState<Exclude<PermissionRequestCategory, ''>>('subject_access');
  const [reqText, setReqText] = useState('');
  const [showDirectoryPicker, setShowDirectoryPicker] = useState<
    null | 'teacher' | 'student'
  >(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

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
            const conv = await ensureDirectConversation({
              type: 'teacher_superadmin',
              actorId,
              actorLabel: actorName,
              peerId: SUPERADMIN_ACTOR_ID,
              peerLabel: 'Superadmin HKICO',
              title: `Yêu cầu & Trao đổi · ${actorName}`,
              requestCategory: launchTarget.requestCategory ?? 'general',
            });
            if (!cancelled) {
              setOpenedConvCache(conv);
              setSelectedConvId(conv.id);
              if (launchTarget.prefillText) setDraftText(launchTarget.prefillText);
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
            }
          }
        }
      } catch (err) {
        if (!cancelled) setActionError(formatMessagingError(err));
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

  const activeConv = useMemo(
    () => displayedConversations.find((c) => c.id === selectedConvId) ?? null,
    [displayedConversations, selectedConvId]
  );

  useEffect(() => {
    if (!activeConv) {
      setMessages([]);
      return;
    }
    setSendError(null);
    const unsub = subscribeConversationMessages(
      activeConv.id,
      setMessages,
      (errVi) => setSendError(errVi)
    );
    if (isConversationUnread(activeConv, actorId)) {
      void markConversationRead(activeConv.id, actorId);
    }
    return () => unsub();
  }, [activeConv, actorId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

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

  const recentQuestions = useMemo(() => {
    const items: Array<{ id: string; label: string }> = [];
    const seen = new Set<string>();
    for (const att of studentAttempts.slice(0, 6)) {
      for (const ans of att.answers) {
        if (seen.has(ans.questionId)) continue;
        seen.add(ans.questionId);
        items.push({
          id: ans.questionId,
          label: `${att.examTitle} · Câu ${ans.questionNumber}${
            !ans.isCorrect ? ' (Chưa đúng)' : ''
          }`,
        });
        if (items.length >= 16) return items;
      }
    }
    return items;
  }, [studentAttempts]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeConv || sending || isClassChatLockedForStudent) return;
    setSendError(null);
    setSending(true);
    try {
      const res = await sendChatMessage({
        conversationId: activeConv.id,
        senderId: actorId,
        senderRole: role,
        senderName: actorName,
        text: draftText,
        attachmentType: attachedQuestion ? 'question' : '',
        attachmentLabel: attachedQuestion?.label ?? '',
        attachmentQuestionId: attachedQuestion?.id ?? '',
      });
      if (!res.ok) {
        setSendError(res.errorVi);
        return;
      }
      setDraftText('');
      setAttachedQuestion(null);
      setShowQuestionPicker(false);
    } catch (err) {
      setSendError(formatMessagingError(err));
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
      setActionError(formatMessagingError(err));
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
      setActionError(formatMessagingError(err));
    }
  };

  const handleOpenTeachersLounge = async () => {
    setActionError(null);
    try {
      const conv = await ensureTeachersLoungeConversation(actorId);
      openAndSelectConversation(conv);
    } catch (err) {
      setActionError(formatMessagingError(err));
    }
  };

  const handleSubmitPermissionRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqText.trim()) return;
    setActionError(null);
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
      });
      if (!sent.ok) {
        setActionError(sent.errorVi);
        return;
      }
      setReqText('');
      setShowRequestModal(false);
      openAndSelectConversation(conv);
    } catch (err) {
      setActionError(formatMessagingError(err));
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
      setActionError(formatMessagingError(err));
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
      setActionError(formatMessagingError(err));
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
                onClick={() => setShowRequestModal(true)}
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
                        {conv.requestStatus === 'pending' && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            Chờ duyệt
                          </span>
                        )}
                        {conv.requestStatus === 'approved' && (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            Đã duyệt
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
                  <h2 className="text-sm font-bold text-slate-900">
                    {activeConv.title}
                  </h2>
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
                        onClick={() =>
                          void teacherSetClassChatEnabled(
                            activeClassGroup.id,
                            activeClassGroup.chatEnabled === false
                          )
                        }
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

                  {/* Superadmin Permission Request Decision Buttons */}
                  {role === 'superadmin' &&
                    activeConv.type === 'teacher_superadmin' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void superadminUpdatePermissionRequestStatus({
                              conversationId: activeConv.id,
                              requestStatus: 'approved',
                              superadminName: actorName,
                              note: 'Superadmin đã duyệt yêu cầu cấp quyền này.',
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Duyệt yêu cầu
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void superadminUpdatePermissionRequestStatus({
                              conversationId: activeConv.id,
                              requestStatus: 'rejected',
                              superadminName: actorName,
                              note: 'Yêu cầu chưa phù hợp ở thời điểm hiện tại. Vui lòng trao đổi thêm.',
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Từ chối
                        </button>
                      </div>
                    )}
                </div>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 max-h-[420px] bg-slate-50/30">
                {messages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    Chưa có tin nhắn nào trong cuộc trò chuyện này. Hãy gửi lời chào đầu tiên!
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMine = m.senderId === actorId;
                    const badge = ROLE_BADGE_MAP[m.senderRole];
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${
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
                        <div
                          className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm whitespace-pre-wrap break-words shadow-2xs ${
                            isMine
                              ? 'bg-blue-700 text-white rounded-tr-xs'
                              : 'bg-white border border-slate-200 text-slate-900 rounded-tl-xs'
                          }`}
                        >
                          {m.attachmentLabel && (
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
                          )}
                          <div>{m.text}</div>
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
                className="p-3.5 border-t border-slate-200 bg-white space-y-2"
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
                    {sendError && (
                      <p className="text-xs font-semibold text-red-700">{sendError}</p>
                    )}

                    {attachedQuestion && (
                      <div className="inline-flex items-center gap-2 rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-semibold text-blue-800">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Đính kèm: {attachedQuestion.label}</span>
                        <button
                          type="button"
                          onClick={() => setAttachedQuestion(null)}
                          className="text-blue-600 hover:text-blue-900 cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    )}

                    {showQuestionPicker && recentQuestions.length > 0 && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 max-h-36 overflow-y-auto space-y-1">
                        <div className="text-[11px] font-bold text-slate-600 mb-1">
                          Chọn câu hỏi đã làm để hỏi thầy/cô:
                        </div>
                        {recentQuestions.map((q) => (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => {
                              setAttachedQuestion(q);
                              setShowQuestionPicker(false);
                            }}
                            className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs text-slate-800 hover:bg-blue-100 cursor-pointer"
                          >
                            {q.label}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex items-end gap-2">
                      {role === 'student' &&
                        activeConv.type === 'student_teacher' &&
                        recentQuestions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowQuestionPicker((v) => !v)}
                            title="Đính kèm câu hỏi HKICO đã làm"
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 shrink-0 cursor-pointer"
                          >
                            <BookOpen className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      <textarea
                        rows={2}
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            void handleSendMessage();
                          }
                        }}
                        placeholder="Nhập tin nhắn... (Enter để gửi, Shift+Enter xuống dòng)"
                        className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 resize-none focus:border-blue-600 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sending || !draftText.trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 shrink-0 cursor-pointer"
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                        Gửi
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
                                setActionError(formatMessagingError(err));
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
    </div>
  );
};
