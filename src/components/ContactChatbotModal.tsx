import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  HelpCircle,
  Image as ImageIcon,
  Inbox,
  Lightbulb,
  Lock,
  Mail,
  Maximize2,
  MessageSquare,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Square,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { BotMascot3D } from './BotMascot3D';
import {
  ChatbotQuestionContext,
  ChatbotRuntimeMode,
  sendSupportMessageToCloud,
  streamSupportChatbot,
} from '../services/accountService';
import {
  ClassGroup,
  CourseSubject,
  SUBJECT_INFO,
  SupportChatTurn,
  SupportMessage,
} from '../types/exam';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../utils/accountValidation';
import { GUEST_QUOTAS } from '../utils/monetization';
import {
  buildSupportMailtoHref,
  formatChatTranscript,
  getChatbotQuickPrompts,
} from '../utils/supportChat';

export type ChatbotInitialTab = 'chat' | 'message';

type ModalSectionTab = 'error_review' | 'practice_tips' | 'tech_support';

function mapInitialTab(tab: ChatbotInitialTab): ModalSectionTab {
  return tab === 'message' ? 'tech_support' : 'error_review';
}

export interface PendingChatbotQuestionSeed {
  id: string;
  userPrompt: string;
  questionContext?: ChatbotQuestionContext | null;
}

interface ContactChatbotModalProps {
  isOpen: boolean;
  initialTab?: ChatbotInitialTab;
  onClose: () => void;
  isSignedIn: boolean;
  isAdmin?: boolean;
  isSuperadmin?: boolean;
  adminOpenSupportCount?: number;
  onOpenAdminSupport?: () => void;
  profileId?: string;
  studentName?: string;
  studentCode?: string;
  studentSchool?: string;
  studentGrade?: string;
  studentClassCode?: string;
  studentEmail?: string;
  activeSubject?: CourseSubject;
  allowedSubjects?: CourseSubject[];
  myClass?: ClassGroup | null;
  studyStats?: {
    totalAttempts: number;
    weakTopics: string[];
    recentExamSummary?: string;
  };
  completedQuestionIds?: string[];
  completedAnswersMap?: Record<string, string>;
  pendingQuestionSeed?: PendingChatbotQuestionSeed | null;
  onClearPendingQuestionSeed?: () => void;
  studentMessages?: SupportMessage[];
  unreadReplyCount?: number;
  onMarkSupportRepliesSeen?: () => void;
  onRefreshSupportMessages?: () => void;
  isGuest?: boolean;
  guestRemainingMessages?: number;
  onConsumeGuestMessage?: () => boolean;
  aiProCredits?: number;
  onConsumeAiProCredit?: () => void;
  onOpenStore?: (tab?: 'courses' | 'avatars' | 'topup') => void;
  onRequestSignIn?: () => void;
}

const MAX_CHAT_INPUT_LENGTH = 1200;

function buildWelcomeTurn(params: {
  isSignedIn: boolean;
  studentName: string;
  activeSubject?: CourseSubject;
  allowedSubjects?: CourseSubject[];
  myClass?: ClassGroup | null;
}): SupportChatTurn {
  const subjLabel = SUBJECT_INFO[params.activeSubject ?? 'blockly'].label;
  const isSingleCourse =
    params.isSignedIn &&
    Array.isArray(params.allowedSubjects) &&
    params.allowedSubjects.length === 1;

  const text = params.isSignedIn
    ? `Xin chào${params.studentName ? ` ${params.studentName}` : ''}! Mình là Trợ lý Học tập HKICO Arena (${subjLabel}${
        params.myClass ? ` · Lớp ${params.myClass.classCode}` : ''
      }). Mình đã học toàn bộ câu hỏi ${
        isSingleCourse ? `môn ${subjLabel}` : 'Scratch / Blockly / Python'
      } — em có thể hỏi trực tiếp bất kỳ câu nào **em đã làm xong** (ví dụ: **“Giải thích Câu 5 Đề số 1”**) hoặc bấm **“Hỏi Chatbot: Vì sao em sai?”** để mình giảng từng bước nhé (lưu ý: mình sẽ không trả lời các câu em chưa làm)!`
    : `Xin chào! Mình là Trợ lý Học tập HKICO Arena, kết nối trực tiếp với Giáo viên Quản trị (${BOOTSTRAPPED_ADMIN_EMAIL}). Em hoặc phụ huynh cần hỏi về mã học sinh, reset mật khẩu, cách tính điểm hay muốn gửi tin nhắn trực tiếp cho Thầy/Cô? (Để xem giải thích chi tiết từng câu hỏi HKICO, em hãy đăng nhập và làm bài trước nhé!)`;

  return {
    id: 'welcome_bot',
    role: 'assistant',
    text,
    createdAt: new Date().toISOString(),
  };
}

function getStorageKey(isSignedIn: boolean, studentCode: string, profileId?: string): string {
  const safeCode = studentCode ? studentCode.trim().toUpperCase() : '';
  const safeProfile = profileId ? profileId.trim() : '';
  const safe = isSignedIn ? safeCode || safeProfile || 'member' : 'guest';
  return `hkico_chat_history_v1_${safe}`;
}

function loadStoredTurns(key: string): SupportChatTurn[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (t): t is SupportChatTurn =>
          Boolean(t) &&
          typeof t.id === 'string' &&
          t.id !== 'welcome_bot' &&
          (t.role === 'user' || t.role === 'assistant') &&
          typeof t.text === 'string' &&
          t.text.trim().length > 0
      )
      .slice(-20);
  } catch {
    return [];
  }
}

function saveStoredTurns(key: string, turns: SupportChatTurn[]): void {
  try {
    const clean = turns
      .filter((t) => t.id !== 'welcome_bot' && t.text.trim().length > 0)
      .slice(-20);
    if (clean.length === 0) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function renderInlineFormatting(line: string): React.ReactNode[] {
  const normalized = line.replace(/^\s*[-*]\s+/, '• ');
  const tokens = normalized.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-slate-900"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function renderAssistantMarkdown(text: string): React.ReactNode {
  const segments = text.split(/(```[\s\S]*?```)/g);
  return segments.map((segment, segIdx) => {
    if (segment.startsWith('```') && segment.endsWith('```')) {
      const inner = segment.slice(3, -3);
      const firstNewline = inner.indexOf('\n');
      const codeBody =
        firstNewline >= 0 && firstNewline < 20
          ? inner.slice(firstNewline + 1).trimEnd()
          : inner.trim();
      return (
        <pre
          key={segIdx}
          className="my-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5 font-mono text-xs text-slate-100 overflow-x-auto"
        >
          <code>{codeBody}</code>
        </pre>
      );
    }

    const lines = segment.split('\n');
    return (
      <div key={segIdx} className="space-y-1">
        {lines.map((line, lineIdx) => {
          if (!line.trim()) {
            return <div key={lineIdx} className="h-1" />;
          }
          return (
            <div key={lineIdx} className="leading-relaxed">
              {renderInlineFormatting(line)}
            </div>
          );
        })}
      </div>
    );
  });
}

export const ContactChatbotModal: React.FC<ContactChatbotModalProps> = ({
  isOpen,
  initialTab = 'chat',
  onClose,
  isSignedIn,
  isAdmin = false,
  isSuperadmin = false,
  adminOpenSupportCount = 0,
  onOpenAdminSupport,
  profileId,
  studentName = '',
  studentCode = '',
  studentSchool = '',
  studentGrade = '',
  studentClassCode = '',
  studentEmail = '',
  activeSubject = 'blockly',
  allowedSubjects,
  myClass = null,
  studyStats,
  completedQuestionIds = [],
  completedAnswersMap = {},
  pendingQuestionSeed = null,
  onClearPendingQuestionSeed,
  studentMessages = [],
  unreadReplyCount,
  onMarkSupportRepliesSeen,
  onRefreshSupportMessages,
  isGuest = false,
  guestRemainingMessages = GUEST_QUOTAS.MAX_AI_MESSAGES,
  onConsumeGuestMessage,
  aiProCredits,
  onConsumeAiProCredit,
  onOpenStore,
  onRequestSignIn,
}) => {
  const storageKey = getStorageKey(isSignedIn, studentCode, profileId);
  const [expanded, setExpanded] = useState(false);

  const [activeTab, setActiveTab] = useState<ModalSectionTab>(() =>
    mapInitialTab(initialTab)
  );
  const [chatTurns, setChatTurns] = useState<SupportChatTurn[]>(() => {
    const welcome = buildWelcomeTurn({
      isSignedIn,
      studentName,
      activeSubject,
      allowedSubjects,
      myClass,
    });
    return [welcome, ...loadStoredTurns(storageKey)];
  });
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState(false);
  const [copiedTurnId, setCopiedTurnId] = useState<string | null>(null);
  const [chatbotMode, setChatbotMode] = useState<ChatbotRuntimeMode | null>(null);
  const [activeQuestionContext, setActiveQuestionContext] =
    useState<ChatbotQuestionContext | null>(null);

  // Direct message / email compose state
  const [senderName, setSenderName] = useState(studentName);
  const [senderCode, setSenderCode] = useState(studentCode);
  const [contactEmail, setContactEmail] = useState(studentEmail);
  const [subject, setSubject] = useState('Hỗ trợ tài khoản & Ôn thi HKICO Arena');
  const [directMessage, setDirectMessage] = useState('');
  const [includeTranscript, setIncludeTranscript] = useState(true);
  const [sendingDirect, setSendingDirect] = useState(false);
  const [directError, setDirectError] = useState<string | null>(null);
  const [directSentNotice, setDirectSentNotice] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const handledSeedIdRef = useRef<string | null>(null);

  // Reload chat bucket whenever account identity switches
  useEffect(() => {
    const welcome = buildWelcomeTurn({
      isSignedIn,
      studentName,
      activeSubject,
      allowedSubjects,
      myClass,
    });
    const stored = loadStoredTurns(storageKey);
    setChatTurns([welcome, ...stored]);
    setSenderName(studentName);
    setSenderCode(studentCode);
    setContactEmail(studentEmail);
    setChatError(null);
    setResetNotice(false);
    setActiveQuestionContext(null);
  }, [storageKey, isSignedIn]); // eslint-disable-line react-hooks/exhaustive-deps

  // Save chat history whenever completed turns update
  useEffect(() => {
    if (!chatLoading) {
      saveStoredTurns(storageKey, chatTurns);
    }
  }, [chatTurns, chatLoading, storageKey]);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(mapInitialTab(initialTab));
      if (studentName) setSenderName(studentName);
      if (studentCode) setSenderCode(studentCode);
      if (studentEmail) setContactEmail(studentEmail);
    } else if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setChatLoading(false);
    }
  }, [isOpen, initialTab, studentName, studentCode, studentEmail]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatTurns, chatLoading, activeTab, isOpen]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'tech_support' || !isSignedIn) return;
    if (studentMessages.some((m) => m.status === 'replied')) {
      onMarkSupportRepliesSeen?.();
    }
  }, [isOpen, activeTab, isSignedIn, studentMessages, onMarkSupportRepliesSeen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const sendChatPrompt = useCallback(
    async (promptText: string, explicitQuestionContext?: ChatbotQuestionContext | null) => {
      const trimmed = promptText.trim().slice(0, MAX_CHAT_INPUT_LENGTH);
      if (!trimmed || chatLoading) return;

      if (isGuest && !isSignedIn && onConsumeGuestMessage) {
        const allowed = onConsumeGuestMessage();
        if (!allowed) {
          setChatError(
            `Bạn đã sử dụng hết ${GUEST_QUOTAS.MAX_AI_MESSAGES} lượt hỏi thử AI Bot ở chế độ Khách. Vui lòng đăng nhập bằng Mã học sinh hoặc tài khoản Giáo viên để hỏi không giới hạn!`
          );
          return;
        }
      }

      const effectiveQuestionCtx =
        explicitQuestionContext !== undefined
          ? explicitQuestionContext
          : activeQuestionContext;

      const userTurn: SupportChatTurn = {
        id: `u_${Date.now()}`,
        role: 'user',
        text: trimmed,
        createdAt: new Date().toISOString(),
      };
      const streamingAssistantId = `a_${Date.now() + 1}`;
      const historyForApi = [...chatTurns, userTurn]
        .filter((t) => t.id !== 'welcome_bot')
        .map((t) => ({ role: t.role, text: t.text }));

      setChatTurns((prev) => [
        ...prev,
        userTurn,
        {
          id: streamingAssistantId,
          role: 'assistant',
          text: '',
          createdAt: new Date().toISOString(),
        },
      ]);
      setChatInput('');
      setChatError(null);
      setResetNotice(false);
      setChatLoading(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const res = await streamSupportChatbot({
          messages: historyForApi,
          signal: controller.signal,
          studentContext: {
            name: studentName || senderName,
            studentCode: studentCode || senderCode,
            school: studentSchool,
            grade: studentGrade,
            classCode: myClass?.classCode ?? studentClassCode,
            className: myClass?.className,
            teacherName: myClass?.teacherName,
            classSchedule: myClass?.schedule,
            activeSubject,
            allowedSubjects,
            isAdmin,
            isGuestTrial: Boolean(isGuest && !isSignedIn),
            totalAttempts: studyStats?.totalAttempts,
            weakTopics: studyStats?.weakTopics,
            recentExamSummary: studyStats?.recentExamSummary,
            questionContext: effectiveQuestionCtx,
            completedQuestionIds,
            completedAnswersMap,
            isSignedIn,
          },
          onModeDetected: (mode) => {
            setChatbotMode(mode);
          },
          onChunk: (accumulatedText) => {
            setChatTurns((prev) =>
              prev.map((turn) =>
                turn.id === streamingAssistantId
                  ? { ...turn, text: accumulatedText }
                  : turn
              )
            );
          },
        });

        if (!res.ok) {
          setChatTurns((prev) =>
            prev.filter(
              (t) => t.id !== streamingAssistantId || t.text.trim().length > 0
            )
          );
          if (res.errorVi !== 'Đã dừng câu trả lời.') {
            setChatError(res.errorVi);
          }
          return;
        }

        setChatTurns((prev) =>
          prev.map((turn) =>
            turn.id === streamingAssistantId
              ? { ...turn, text: res.reply }
              : turn
          )
        );
        if (res.mode === 'ai' && isSignedIn && !isAdmin) {
          onConsumeAiProCredit?.();
        }
      } finally {
        abortControllerRef.current = null;
        setChatLoading(false);
      }
    },
    [
      chatLoading,
      isGuest,
      onConsumeGuestMessage,
      onConsumeAiProCredit,
      activeQuestionContext,
      chatTurns,
      studentName,
      senderName,
      studentCode,
      senderCode,
      studentSchool,
      studentGrade,
      myClass,
      studentClassCode,
      activeSubject,
      allowedSubjects,
      isAdmin,
      studyStats,
      completedQuestionIds,
      completedAnswersMap,
      isSignedIn,
    ]
  );

  // Consume pending question seed triggered from ExamWorkspace / ResultAnalysisView / HistoryView
  useEffect(() => {
    if (
      isOpen &&
      pendingQuestionSeed &&
      handledSeedIdRef.current !== pendingQuestionSeed.id &&
      !chatLoading
    ) {
      handledSeedIdRef.current = pendingQuestionSeed.id;
      setActiveTab('error_review');
      const nextCtx = pendingQuestionSeed.questionContext ?? null;
      setActiveQuestionContext(nextCtx);
      void sendChatPrompt(pendingQuestionSeed.userPrompt, nextCtx);
      onClearPendingQuestionSeed?.();
    }
  }, [
    isOpen,
    pendingQuestionSeed,
    chatLoading,
    sendChatPrompt,
    onClearPendingQuestionSeed,
  ]);

  const quickPrompts = useMemo(() => {
    const subjLabel = SUBJECT_INFO[activeSubject].label;
    if (activeTab === 'practice_tips') {
      const hasWeak = Boolean(studyStats?.weakTopics && studyStats.weakTopics.length > 0);
      const topWeak = studyStats?.weakTopics?.[0];
      if (!isSignedIn) {
        return [
          {
            id: 'tips_overview',
            label: 'Lộ trình ôn thi HKICO',
            prompt:
              'Lộ trình ôn tập và luyện thi HKICO hiệu quả cho học sinh Scratch, Blockly, Python nên bắt đầu như thế nào?',
          },
          {
            id: 'tips_scoring',
            label: 'Chiến thuật tránh trừ điểm -1',
            prompt:
              'Cách tính điểm đúng, sai, bỏ trống và chiến thuật làm bài thi thử HKICO để tránh bị trừ điểm như thế nào?',
          },
          {
            id: 'tips_mock',
            label: 'Mẹo thi thử 60 phút',
            prompt:
              'Chia sẻ giúp em chiến thuật phân bổ thời gian khi thi thử áp lực 60 phút đạt điểm cao nhé!',
          },
        ];
      }
      return [
        {
          id: 'tips_weak_topic',
          label: hasWeak && topWeak ? `Ôn chuyên đề: ${topWeak}` : `Gợi ý bài tập ${subjLabel}`,
          prompt:
            hasWeak && topWeak
              ? `Em đang yếu chuyên đề "${topWeak}" môn ${subjLabel}. Gợi ý cho em cách ôn tập và 1 bài tập ví dụ ngắn để luyện ngay nhé!`
              : `Gợi ý cho em lộ trình luyện đề và các chuyên đề trọng tâm môn ${subjLabel} để đạt Huy chương Vàng HKICO!`,
        },
        {
          id: 'tips_similar',
          label: 'Cho 1 ví dụ tương tự',
          prompt: activeQuestionContext?.prompt
            ? `Cho em 1 ví dụ ngắn tương tự Câu ${activeQuestionContext.questionNumber ?? ''} kèm gợi ý tự giải để em luyện chắc dạng này nhé!`
            : `Cho em 1 câu ví dụ ngắn đặc trưng của môn ${subjLabel} (kèm giải thích từng bước) để em tự luyện tư duy nhé!`,
        },
        {
          id: 'tips_plan',
          label: 'Lộ trình ôn 7 ngày',
          prompt: `Lập giúp em kế hoạch ôn luyện môn ${subjLabel} 20 phút mỗi ngày trong 7 ngày tới nhé!`,
        },
        {
          id: 'tips_scoring_strategy',
          label: 'Mẹo đạt điểm cao HKICO',
          prompt:
            'Cách tính điểm đúng, sai, bỏ trống và chiến thuật làm bài thi thử áp lực để tối ưu điểm số HKICO như thế nào?',
        },
      ];
    }

    return getChatbotQuickPrompts({
      isSignedIn,
      activeSubject,
      allowedSubjects,
      hasWeakTopics: Boolean(studyStats?.weakTopics && studyStats.weakTopics.length > 0),
      hasClass: Boolean(myClass || studentClassCode),
      activeQuestion: activeQuestionContext?.prompt
        ? {
            questionNumber: activeQuestionContext.questionNumber,
            selectedOption: activeQuestionContext.selectedOption,
            correctOption: activeQuestionContext.correctOption,
          }
        : null,
    });
  }, [
    activeTab,
    isSignedIn,
    activeSubject,
    allowedSubjects,
    studyStats,
    myClass,
    studentClassCode,
    activeQuestionContext,
  ]);

  const techQuickActions = [
    {
      id: 'tech_reset_pw',
      label: 'Quên mật khẩu / Reset',
      prompt: 'Em quên mật khẩu hoặc cần reset tài khoản mã học sinh thì làm thế nào?',
    },
    {
      id: 'tech_reset_features',
      label: 'Cách làm mới / Hủy bài dở',
      prompt: 'Các tính năng làm mới hội thoại, làm lại bài thi và hủy bài đang làm dở hoạt động ra sao?',
    },
    {
      id: 'tech_class_grade',
      label: 'Mã lớp & Quy định khối lớp',
      prompt: 'Làm sao để xem lớp học, giáo viên phụ trách và vì sao học sinh không tự sửa khối lớp được?',
    },
  ];

  const isChatMode = activeTab === 'error_review' || activeTab === 'practice_tips';

  if (!isOpen) return null;

  const transcriptText = includeTranscript
    ? formatChatTranscript(chatTurns.filter((t) => t.id !== 'welcome_bot'))
    : '';

  const mailtoHref = buildSupportMailtoHref({
    adminEmail: BOOTSTRAPPED_ADMIN_EMAIL,
    studentName: senderName || studentName,
    studentCode: senderCode || studentCode,
    contactEmail,
    subject,
    message:
      directMessage.trim() ||
      chatTurns
        .filter((t) => t.role === 'user')
        .map((t) => t.text)
        .join('\n') ||
      'Kính nhờ Thầy/Cô hỗ trợ giúp em về tài khoản và luyện thi HKICO.',
    chatTranscript: transcriptText,
  });

  const handleResetConversation = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setChatLoading(false);
    setChatError(null);
    setActiveQuestionContext(null);
    setCopiedTurnId(null);
    const welcome = buildWelcomeTurn({
      isSignedIn,
      studentName,
      activeSubject,
      allowedSubjects,
      myClass,
    });
    setChatTurns([welcome]);
    saveStoredTurns(storageKey, []);
    setResetNotice(true);
  };

  const handleStopGenerating = () => {
    abortControllerRef.current?.abort();
  };

  const handleCopyAssistantTurn = async (turn: SupportChatTurn) => {
    try {
      await navigator.clipboard.writeText(turn.text);
      setCopiedTurnId(turn.id);
      window.setTimeout(() => {
        setCopiedTurnId((curr) => (curr === turn.id ? null : curr));
      }, 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const handleAskSimplerExplanation = () => {
    if (chatLoading) return;
    void sendChatPrompt(
      'Em vẫn còn hơi băn khoăn, trợ lý giải thích lại câu trả lời vừa rồi theo cách ngắn gọn và dễ hiểu hơn bằng ví dụ cụ thể giúp em nhé!'
    );
  };

  const handleSwitchToDirectWithDraft = () => {
    const lastUserMessage = [...chatTurns]
      .reverse()
      .find((t) => t.role === 'user')?.text;
    if (lastUserMessage && !directMessage.trim()) {
      setDirectMessage(lastUserMessage);
    }
    setActiveTab('tech_support');
  };

  const handleSubmitDirectMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn || !profileId) return;

    setDirectError(null);
    setDirectSentNotice(false);
    setSendingDirect(true);
    try {
      const res = await sendSupportMessageToCloud({
        profileId,
        studentCode: studentCode || senderCode || 'STUDENT',
        studentName: studentName || senderName || 'Thí sinh HKICO',
        contactEmail,
        subject,
        message: directMessage,
        chatTranscript: transcriptText,
      });
      if (!res.ok) {
        setDirectError(res.errorVi);
        return;
      }
      setDirectMessage('');
      setDirectSentNotice(true);
      onRefreshSupportMessages?.();
    } finally {
      setSendingDirect(false);
    }
  };

  const repliedCount = studentMessages.filter((m) => m.status === 'replied').length;
  const unreadTechBadgeCount =
    typeof unreadReplyCount === 'number' ? unreadReplyCount : 0;
  const lastAssistantId = [...chatTurns]
    .reverse()
    .find((t) => t.role === 'assistant' && t.id !== 'welcome_bot')?.id;
  const canResetChat = chatTurns.length > 1 || Boolean(activeQuestionContext);

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="contact-chatbot-title"
      className="fixed inset-x-2 bottom-2 sm:inset-x-auto sm:bottom-5 sm:right-5 z-50 flex justify-end pointer-events-none"
    >
      <div
        className={`pointer-events-auto w-full ${
          expanded
            ? 'sm:w-[620px] max-w-[96vw] h-[86vh]'
            : 'sm:w-[440px] max-h-[82vh]'
        } flex flex-col rounded-2xl border border-sky-200/90 bg-white shadow-[0_24px_60px_-15px_rgba(11,34,66,0.28)] overflow-hidden transition-all`}
      >
        {/* Header */}
        <header className="border-b border-slate-200/85 bg-white px-4 sm:px-5 pt-4 pb-3.5 space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="shrink-0">
                <BotMascot3D
                  size="sm"
                  mood={
                    chatLoading
                      ? 'thinking'
                      : isGuest && !isSignedIn && guestRemainingMessages <= 0
                        ? 'locked'
                        : 'idle'
                  }
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="contact-chatbot-title"
                    className="text-base sm:text-lg font-extrabold text-slate-900 truncate tracking-tight"
                  >
                    Chatbot Gia sư 3D &amp; Hỗ trợ HKICO
                  </h2>
                  {isSignedIn && isSuperadmin && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-amber-400 to-amber-300 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      Superadmin · Không giới hạn AI
                    </span>
                  )}
                  {isSignedIn && isSuperadmin && adminOpenSupportCount > 0 && onOpenAdminSupport && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAdminSupport();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-extrabold text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      <Inbox className="h-3 w-3" aria-hidden="true" />
                      {adminOpenSupportCount} tin nhắn HS chờ trả lời →
                    </button>
                  )}
                  {isGuest && !isSignedIn && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${
                        guestRemainingMessages > 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      Khách thử · Còn {guestRemainingMessages}/{GUEST_QUOTAS.MAX_AI_MESSAGES} lượt
                    </span>
                  )}
                  {isSignedIn && !isAdmin && typeof aiProCredits === 'number' && (
                    <button
                      type="button"
                      onClick={() => onOpenStore?.('topup')}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold text-sky-800 hover:bg-sky-100 transition-colors cursor-pointer"
                    >
                      AI Pro: {aiProCredits} lượt
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-500 truncate">
                  {isSignedIn
                    ? `${SUBJECT_INFO[activeSubject].shortTitle}${
                        myClass ? ` · Lớp ${myClass.classCode} (GV ${myClass.teacherName})` : ''
                      }${chatbotMode === 'builtin_tutor' ? ' · Gia sư HKICO tích hợp' : ''}`
                    : isGuest
                    ? `Chế độ Khách Try-Free · Có khả năng đọc ảnh đề thi HKICO`
                    : `Kết nối trực tiếp tới Admin (${BOOTSTRAPPED_ADMIN_EMAIL})${
                        chatbotMode === 'builtin_tutor' ? ' · Gia sư HKICO tích hợp' : ''
                      }`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isChatMode && (
                <button
                  type="button"
                  onClick={handleResetConversation}
                  disabled={!canResetChat && !resetNotice}
                  title="Đặt lại lịch sử trò chuyện và bắt đầu hội thoại mới"
                  aria-label="Làm mới cuộc trò chuyện"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Làm mới</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                title={expanded ? 'Thu gọn khung Chatbot' : 'Mở rộng khung Chatbot'}
                aria-label={expanded ? 'Thu gọn khung Chatbot' : 'Mở rộng khung Chatbot'}
                className="hidden sm:inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
              >
                {expanded ? (
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng cửa sổ chatbot liên hệ"
                className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Modern 3-Tab Icon Switcher */}
          <div
            role="tablist"
            aria-label="Chức năng Chatbot hỗ trợ"
            className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100/90 p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'error_review'}
              onClick={() => setActiveTab('error_review')}
              className={`group flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5 rounded-xl px-1.5 sm:px-3 py-2 text-center sm:text-left transition-all cursor-pointer ${
                activeTab === 'error_review'
                  ? 'bg-white text-blue-700 shadow-xs ring-1 ring-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  activeTab === 'error_review'
                    ? 'bg-blue-50 text-blue-700'
                    : 'bg-white/80 text-slate-500 group-hover:text-blue-700'
                }`}
              >
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 w-full sm:w-auto">
                <span className="block text-[11px] sm:text-xs font-bold leading-tight sm:truncate">
                  Hỏi lỗi sai
                </span>
                <span className="hidden sm:block text-[10.5px] font-medium text-slate-500 truncate mt-0.5">
                  Chữa từng bước
                </span>
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'practice_tips'}
              onClick={() => setActiveTab('practice_tips')}
              className={`group flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5 rounded-xl px-1.5 sm:px-3 py-2 text-center sm:text-left transition-all cursor-pointer ${
                activeTab === 'practice_tips'
                  ? 'bg-white text-emerald-700 shadow-xs ring-1 ring-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  activeTab === 'practice_tips'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-white/80 text-slate-500 group-hover:text-emerald-700'
                }`}
              >
                <Lightbulb className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 w-full sm:w-auto">
                <span className="block text-[11px] sm:text-xs font-bold leading-tight sm:truncate">
                  Gợi ý bài tập
                </span>
                <span className="hidden sm:block text-[10.5px] font-medium text-slate-500 truncate mt-0.5">
                  Ôn chuyên đề yếu
                </span>
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tech_support'}
              onClick={() => setActiveTab('tech_support')}
              className={`group flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5 rounded-xl px-1.5 sm:px-3 py-2 text-center sm:text-left transition-all cursor-pointer ${
                activeTab === 'tech_support'
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <span
                className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  activeTab === 'tech_support'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white/80 text-slate-500 group-hover:text-slate-900'
                }`}
              >
                <Wrench className="h-4 w-4" aria-hidden="true" />
                {unreadTechBadgeCount > 0 && (
                  <span
                    className="sm:hidden absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 font-mono text-[9px] font-bold text-white tabular-nums"
                    aria-label={`${unreadTechBadgeCount} phản hồi mới`}
                  >
                    {unreadTechBadgeCount}
                  </span>
                )}
              </span>
              <span className="min-w-0 w-full sm:w-auto">
                <span className="flex items-center justify-center sm:justify-start gap-1 text-[11px] sm:text-xs font-bold leading-tight">
                  <span className="sm:truncate">Hỗ trợ kỹ thuật</span>
                  {unreadTechBadgeCount > 0 && (
                    <span className="hidden sm:inline font-mono text-[10px] font-bold text-emerald-700 tabular-nums shrink-0">
                      ({unreadTechBadgeCount})
                    </span>
                  )}
                </span>
                <span className="hidden sm:block text-[10.5px] font-medium text-slate-500 truncate mt-0.5">
                  Reset & Nhắn Admin
                </span>
              </span>
            </button>
          </div>
        </header>

        {/* Tabs 1 & 2: Interactive Error-Review & Practice-Tips Chatbot */}
        {isChatMode && (
          <div className="flex-1 flex flex-col min-h-0 animate-view-fade-in">
            {activeQuestionContext?.prompt && (
              <div className="border-b border-blue-200 bg-blue-50/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-950">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">
                      Đang chữa Câu {activeQuestionContext.questionNumber ?? '?'}
                    </span>
                    <span className="text-blue-800 truncate">
                      ({activeQuestionContext.examTitle ?? 'Bài thi HKICO'})
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-blue-900">
                    <span>
                      Em chọn:{' '}
                      <strong className="font-mono">
                        {activeQuestionContext.selectedOption ?? 'Bỏ trống'}
                      </strong>
                    </span>
                    {activeQuestionContext.correctOption && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          Đáp án đúng:{' '}
                          <strong className="font-mono text-emerald-800">
                            {activeQuestionContext.correctOption}
                          </strong>
                        </span>
                      </>
                    )}
                    {activeQuestionContext.figureUrls &&
                      activeQuestionContext.figureUrls.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            <ImageIcon className="h-3 w-3" aria-hidden="true" />
                            AI đang xem {activeQuestionContext.figureUrls.length} ảnh đề thật
                          </span>
                        </>
                      )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveQuestionContext(null)}
                  aria-label="Gỡ câu hỏi đang đính kèm"
                  className="rounded-md border border-blue-200 bg-white px-2.5 py-1 text-blue-700 hover:bg-blue-100 font-semibold shrink-0 cursor-pointer"
                >
                  Gỡ câu hỏi
                </button>
              </div>
            )}

            {resetNotice && (
              <div
                role="status"
                className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-900 flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                  Đã làm mới hội thoại Chatbot (kết quả thi và điểm số của em vẫn được giữ nguyên).
                </span>
                <button
                  type="button"
                  onClick={() => setResetNotice(false)}
                  aria-label="Ẩn thông báo làm mới"
                  className="text-emerald-800 hover:underline font-semibold shrink-0 cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            )}

            <div
              ref={chatScrollRef}
              className={`flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#F6F8FB] min-h-[260px] ${
                expanded ? '' : 'max-h-[430px]'
              }`}
            >
              {chatTurns.map((turn) => {
                const isUser = turn.role === 'user';
                const isStreamingEmpty = !isUser && chatLoading && turn.text === '';
                const isCompleteAssistant =
                  !isUser &&
                  turn.id !== 'welcome_bot' &&
                  turn.text.trim().length > 0 &&
                  !(chatLoading && turn.id === lastAssistantId);

                return (
                  <div
                    key={turn.id}
                    className={`flex items-start gap-2.5 ${
                      isUser ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-lg shrink-0 mt-0.5 ${
                        isUser
                          ? 'bg-slate-900 text-white'
                          : 'bg-blue-100/90 text-blue-700'
                      }`}
                    >
                      {isUser ? (
                        <User className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="max-w-[85%] space-y-1.5">
                      <div
                        className={`rounded-2xl px-4 py-3 text-sm ${
                          isUser
                            ? 'bg-blue-700 text-white whitespace-pre-wrap leading-relaxed shadow-xs'
                            : 'border border-slate-200/85 bg-white text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                        }`}
                      >
                        {isUser ? (
                          turn.text
                        ) : isStreamingEmpty ? (
                          <span className="text-xs text-slate-500">
                            Trợ lý đang phân tích và soạn lời giải từng bước...
                          </span>
                        ) : (
                          renderAssistantMarkdown(turn.text)
                        )}
                      </div>

                      {isCompleteAssistant && (
                        <div className="flex flex-wrap items-center gap-2 pl-1 text-[11px] text-slate-500">
                          <button
                            type="button"
                            onClick={() => void handleCopyAssistantTurn(turn)}
                            className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                          >
                            {copiedTurnId === turn.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                                <span className="text-emerald-700 font-medium">Đã sao chép</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" aria-hidden="true" />
                                <span>Sao chép</span>
                              </>
                            )}
                          </button>

                          {turn.id === lastAssistantId && (
                            <button
                              type="button"
                              disabled={chatLoading}
                              onClick={handleAskSimplerExplanation}
                              className="inline-flex items-center gap-1 hover:text-blue-700 disabled:opacity-40 cursor-pointer"
                            >
                              <RefreshCw className="h-3 w-3" aria-hidden="true" />
                              <span>Giảng lại dễ hiểu hơn</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {chatError && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-2"
                >
                  <p>{chatError}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSwitchToDirectWithDraft}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      Nhắn Admin / Gửi Email ngay
                    </button>
                    <a
                      href={mailtoHref}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      Mở Email ({BOOTSTRAPPED_ADMIN_EMAIL})
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Quick question buttons & chat form */}
            <div className="border-t border-slate-200 bg-white p-4 space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                  {activeTab === 'practice_tips' ? (
                    <>
                      <Lightbulb className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Gợi ý bài tập & lộ trình luyện nhanh</span>
                    </>
                  ) : (
                    <>
                      <HelpCircle className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                      <span>Gợi ý hỏi lỗi sai & giải thích từng bước</span>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quickPrompts.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      disabled={chatLoading}
                      onClick={() => void sendChatPrompt(q.prompt)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer ${
                        activeTab === 'practice_tips'
                          ? 'border-emerald-200/80 bg-emerald-50/50 text-emerald-900 hover:bg-emerald-100/70 hover:border-emerald-300'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-800'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendChatPrompt(chatInput);
                }}
                className="flex items-end gap-2"
              >
                {isGuest && !isSignedIn && guestRemainingMessages <= 0 ? (
                  <div className="flex-1 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Lock className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
                      Hết {GUEST_QUOTAS.MAX_AI_MESSAGES}/{GUEST_QUOTAS.MAX_AI_MESSAGES} lượt hỏi thử miễn phí chế độ Khách.
                    </span>
                    {onRequestSignIn && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onRequestSignIn();
                        }}
                        className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
                      >
                        Đăng nhập mở khóa không giới hạn
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                <label htmlFor="chatbot-message-input" className="sr-only">
                  Nhập câu hỏi cho trợ lý chatbot
                </label>
                <div className="flex-1 relative">
                  <textarea
                    id="chatbot-message-input"
                    rows={2}
                    maxLength={MAX_CHAT_INPUT_LENGTH}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void sendChatPrompt(chatInput);
                      }
                    }}
                    placeholder={
                      activeTab === 'practice_tips'
                        ? isSignedIn
                          ? `Nhờ gợi ý bài tập ${SUBJECT_INFO[activeSubject].label}, chuyên đề yếu hoặc xin ví dụ tương tự...`
                          : 'Hỏi về lộ trình ôn tập, mẹo thi thử hoặc gợi ý bài tập HKICO...'
                        : activeQuestionContext?.prompt
                        ? `Hỏi tiếp về Câu ${activeQuestionContext.questionNumber ?? ''} (Enter để gửi, Shift+Enter xuống dòng)...`
                        : isSignedIn
                        ? `Hỏi câu đã làm (VD: "Giải thích Câu 5 Đề số 1") hoặc vì sao sai bài ${SUBJECT_INFO[activeSubject].label}...`
                        : 'Hỏi về mã học sinh, cách tính điểm hoặc nhắn trực tiếp giáo viên...'
                    }
                    className="w-full resize-none rounded-xl border border-slate-300/90 bg-slate-50/40 px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 focus:outline-none leading-snug"
                  />
                  {chatInput.length > 800 && (
                    <span className="absolute bottom-1.5 right-2.5 font-mono text-[10px] text-slate-400 tabular-nums">
                      {chatInput.length}/{MAX_CHAT_INPUT_LENGTH}
                    </span>
                  )}
                </div>
                {chatLoading ? (
                  <button
                    type="button"
                    onClick={handleStopGenerating}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    Dừng
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!chatInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Gửi
                  </button>
                )}
                  </>
                )}
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  Chỉ giải thích câu hỏi em đã làm; không trả lời câu chưa làm, thông số kỹ thuật hay tệp tài liệu gốc.
                </span>
                <button
                  type="button"
                  onClick={handleSwitchToDirectWithDraft}
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Nhắn Admin / Gửi Email
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Technical Support + Direct Admin Messaging & Email */}
        {activeTab === 'tech_support' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 animate-view-fade-in">
            {isSuperadmin && onOpenAdminSupport && (
              <div className="rounded-2xl border border-amber-300/90 bg-gradient-to-r from-amber-50 via-white to-blue-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/20 text-amber-800 shrink-0">
                    <Inbox className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                      Trung tâm Hộp thư Chatbot Superadmin
                    </p>
                    <p className="text-xs text-slate-600">
                      {adminOpenSupportCount > 0
                        ? `Hiện có ${adminOpenSupportCount} tin nhắn học sinh/phụ huynh đang chờ bạn phản hồi.`
                        : 'Toàn bộ tin nhắn hỗ trợ đều đã được xử lý. Mở Hộp thư để xem lịch sử & tìm kiếm.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdminSupport();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-blue-800 transition-colors shrink-0 cursor-pointer"
                >
                  <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
                  Mở Hộp thư Chatbot →
                </button>
              </div>
            )}

            {/* Instant Technical Self-Help Quick Actions */}
            <div className="rounded-xl border border-slate-200/90 bg-slate-50/80 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <Wrench className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                <span>Hỏi nhanh trợ lý về kỹ thuật & tài khoản</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {techQuickActions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab('error_review');
                      void sendChatPrompt(item.prompt);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmitDirectMessage} className="space-y-4">
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 text-xs text-blue-950 space-y-1">
                <p className="font-semibold">
                  Gửi tin nhắn trực tiếp hoặc mở Email tới {BOOTSTRAPPED_ADMIN_EMAIL}
                </p>
                <p className="text-blue-900/80">
                  {isSignedIn
                    ? 'Tin nhắn gửi tại đây được chuyển thẳng vào Hộp thư Quản trị viên để thầy/cô phản hồi ngay trên Chatbot, hoặc bạn có thể mở ứng dụng Email có sẵn nội dung.'
                    : `Trên màn hình đăng nhập, bạn có thể gửi ngay nội dung này qua ứng dụng Email tới ${BOOTSTRAPPED_ADMIN_EMAIL}.`}
                </p>
              </div>

              {directError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800"
                >
                  {directError}
                </p>
              )}

              {directSentNotice && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 flex items-center justify-between gap-3 text-xs text-emerald-950">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    <span>
                      Đã gửi tin nhắn tới Quản trị viên ({BOOTSTRAPPED_ADMIN_EMAIL})!
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="support-sender-name" className="text-xs font-semibold text-slate-700 block">
                    Họ tên HS / Phụ huynh
                  </label>
                  <input
                    id="support-sender-name"
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Nguyễn Minh Khang"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="support-sender-code" className="text-xs font-semibold text-slate-700 block">
                    Mã học sinh (nếu có)
                  </label>
                  <input
                    id="support-sender-code"
                    type="text"
                    value={senderCode}
                    onChange={(e) => setSenderCode(e.target.value.toUpperCase())}
                    placeholder="Nhập Mã học sinh..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="support-contact-email" className="text-xs font-semibold text-slate-700 block">
                    Email nhận phản hồi
                  </label>
                  <input
                    id="support-contact-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="phuhuynh@gmail.com"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="support-subject" className="text-xs font-semibold text-slate-700 block">
                  Chủ đề liên hệ
                </label>
                <input
                  id="support-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="support-direct-message" className="text-xs font-semibold text-slate-700 block">
                  Nội dung gửi thầy/cô *
                </label>
                <textarea
                  id="support-direct-message"
                  rows={3}
                  value={directMessage}
                  onChange={(e) => setDirectMessage(e.target.value)}
                  placeholder="Ví dụ: Em quên mật khẩu tài khoản, hoặc nhờ thầy hỗ trợ xếp lớp..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              {chatTurns.length > 1 && (
                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeTranscript}
                    onChange={(e) => setIncludeTranscript(e.target.checked)}
                    className="rounded border-slate-300 text-blue-700"
                  />
                  Đính kèm đoạn hội thoại Chatbot phía trên để thầy/cô nắm nhanh ngữ cảnh
                </label>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {isSignedIn && profileId && (
                  <button
                    type="submit"
                    disabled={sendingDirect}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    {sendingDirect ? 'Đang gửi tới Admin...' : 'Gửi tin nhắn tới Admin'}
                  </button>
                )}

                <a
                  href={mailtoHref}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 ${
                    isSignedIn
                      ? 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                      : 'bg-blue-700 text-white hover:bg-blue-800'
                  }`}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Gửi qua Email ({BOOTSTRAPPED_ADMIN_EMAIL})
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </form>

            {/* Student Sent Messages & Admin Replies */}
            {isSignedIn && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Lịch sử tin nhắn đã gửi tới Admin ({studentMessages.length})
                  </h3>
                  {repliedCount > 0 && (
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-800">
                      {repliedCount} phản hồi · Đã đánh dấu đã xem
                    </span>
                  )}
                </div>
                {studentMessages.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Chưa có tin nhắn trực tiếp nào. Khi bạn gửi tin nhắn bên trên, phản hồi của thầy/cô sẽ hiển thị ngay tại đây.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {studentMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">{msg.subject}</span>
                          <span
                            className={`font-semibold ${
                              msg.status === 'replied'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {msg.status === 'replied' ? 'Admin đã phản hồi' : 'Đang chờ phản hồi'}
                          </span>
                        </div>
                        <p className="text-slate-700 whitespace-pre-wrap">{msg.message}</p>
                        {msg.adminReply && (
                          <div className="rounded-lg border border-emerald-200 bg-white p-2.5 text-slate-800 space-y-1">
                            <p className="font-semibold text-emerald-800">
                              Phản hồi từ {msg.repliedByEmail || BOOTSTRAPPED_ADMIN_EMAIL}:
                            </p>
                            <p className="whitespace-pre-wrap">{msg.adminReply}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
