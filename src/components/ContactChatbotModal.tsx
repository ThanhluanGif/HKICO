import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MessageSquare,
  Send,
  User,
  X,
} from 'lucide-react';
import {
  askSupportChatbot,
  sendSupportMessageToCloud,
} from '../services/accountService';
import { SupportChatTurn, SupportMessage } from '../types/exam';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../utils/accountValidation';
import {
  buildSupportMailtoHref,
  CHATBOT_QUICK_PROMPTS,
  formatChatTranscript,
} from '../utils/supportChat';

export type ChatbotInitialTab = 'chat' | 'message';

interface ContactChatbotModalProps {
  isOpen: boolean;
  initialTab?: ChatbotInitialTab;
  onClose: () => void;
  isSignedIn: boolean;
  profileId?: string;
  studentName?: string;
  studentCode?: string;
  studentSchool?: string;
  studentGrade?: string;
  studentEmail?: string;
  studentMessages?: SupportMessage[];
}

export const ContactChatbotModal: React.FC<ContactChatbotModalProps> = ({
  isOpen,
  initialTab = 'chat',
  onClose,
  isSignedIn,
  profileId,
  studentName = '',
  studentCode = '',
  studentSchool = '',
  studentGrade = '',
  studentEmail = '',
  studentMessages = [],
}) => {
  const [activeTab, setActiveTab] = useState<ChatbotInitialTab>(initialTab);
  const [chatTurns, setChatTurns] = useState<SupportChatTurn[]>([
    {
      id: 'welcome_bot',
      role: 'assistant',
      text: `Xin chào! Mình là Trợ lý Chatbot của HKICO Blockly Arena, kết nối trực tiếp với Admin (${BOOTSTRAPPED_ADMIN_EMAIL}). Em hoặc phụ huynh cần hỏi về mã học sinh, mật khẩu, cách làm bài hay muốn gửi tin nhắn cho thầy/cô?`,
      createdAt: new Date().toISOString(),
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Direct message / email compose state
  const [senderName, setSenderName] = useState(studentName);
  const [senderCode, setSenderCode] = useState(studentCode);
  const [contactEmail, setContactEmail] = useState(studentEmail);
  const [subject, setSubject] = useState('Hỗ trợ tài khoản & Ôn thi HKICO Blockly');
  const [directMessage, setDirectMessage] = useState('');
  const [includeTranscript, setIncludeTranscript] = useState(true);
  const [sendingDirect, setSendingDirect] = useState(false);
  const [directError, setDirectError] = useState<string | null>(null);
  const [directSentNotice, setDirectSentNotice] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setSenderName((prev) => studentName || prev);
      setSenderCode((prev) => studentCode || prev);
      setContactEmail((prev) => studentEmail || prev);
    }
  }, [isOpen, initialTab, studentName, studentCode, studentEmail]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatTurns, chatLoading, activeTab]);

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
      'Kính nhờ Thầy/Cô hỗ trợ giúp em về tài khoản và luyện thi HKICO Blockly.',
    chatTranscript: transcriptText,
  });

  const handleSendChatPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || chatLoading) return;

    const userTurn: SupportChatTurn = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    const nextTurns = [...chatTurns, userTurn];
    setChatTurns(nextTurns);
    setChatInput('');
    setChatError(null);
    setChatLoading(true);

    try {
      const res = await askSupportChatbot({
        messages: nextTurns
          .filter((t) => t.id !== 'welcome_bot')
          .map((t) => ({ role: t.role, text: t.text })),
        studentContext: {
          name: studentName || senderName,
          studentCode: studentCode || senderCode,
          school: studentSchool,
          grade: studentGrade,
          isSignedIn,
        },
      });
      if (!res.ok) {
        setChatError(res.errorVi);
        return;
      }
      setChatTurns((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleSwitchToDirectWithDraft = () => {
    const lastUserMessage = [...chatTurns]
      .reverse()
      .find((t) => t.role === 'user')?.text;
    if (lastUserMessage && !directMessage.trim()) {
      setDirectMessage(lastUserMessage);
    }
    setActiveTab('message');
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
    } finally {
      setSendingDirect(false);
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(BOOTSTRAPPED_ADMIN_EMAIL);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCopyEmailDraft = async () => {
    const lines = [
      `Người nhận: ${BOOTSTRAPPED_ADMIN_EMAIL}`,
      `Tiêu đề: ${subject}`,
      senderName ? `Học sinh / Phụ huynh: ${senderName}` : '',
      senderCode ? `Mã học sinh: ${senderCode}` : '',
      contactEmail ? `Email liên hệ lại: ${contactEmail}` : '',
      '',
      `Nội dung: ${directMessage.trim() || '(Chưa nhập nội dung)'}`,
      transcriptText ? `\n--- Trích đoạn Chatbot ---\n${transcriptText}` : '',
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedDraft(true);
      window.setTimeout(() => setCopiedDraft(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-chatbot-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
        {/* Header */}
        <header className="border-b border-slate-200 bg-slate-50 px-5 py-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white shrink-0">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="contact-chatbot-title"
                  className="text-base sm:text-lg font-bold text-slate-900"
                >
                  Chatbot Liên hệ & Hỗ trợ HKICO
                </h2>
                <p className="text-xs text-slate-600">
                  Kết nối trực tiếp tới Admin qua{' '}
                  <a
                    href={`mailto:${BOOTSTRAPPED_ADMIN_EMAIL}`}
                    className="font-semibold text-blue-700 hover:underline"
                  >
                    {BOOTSTRAPPED_ADMIN_EMAIL}
                  </a>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                {copiedEmail ? 'Đã sao chép mail' : 'Sao chép mail'}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng cửa sổ chatbot liên hệ"
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Mode switcher */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              Hỏi đáp Chatbot
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('message')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'message'
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              Nhắn trực tiếp Admin & Gửi Email
              {studentMessages.some((m) => m.status === 'replied') && (
                <span className="ml-1 font-mono text-[11px] opacity-90">
                  ({studentMessages.filter((m) => m.status === 'replied').length})
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Tab 1: Interactive AI Chatbot */}
        {activeTab === 'chat' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div
              ref={chatScrollRef}
              className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-slate-50/70 min-h-[260px] max-h-[420px]"
            >
              {chatTurns.map((turn) => {
                const isUser = turn.role === 'user';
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
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {isUser ? (
                        <User className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </div>
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-blue-700 text-white'
                          : 'border border-slate-200 bg-white text-slate-800'
                      }`}
                    >
                      {isUser
                        ? turn.text
                        : turn.text.split('\n').map((line, lineIdx) => {
                            const normalizedLine = line.replace(/^\s*[-*]\s+/, '• ');
                            const parts = normalizedLine.split(/(\*\*[^*]+\*\*)/g);
                            return (
                              <div key={lineIdx} className={lineIdx > 0 ? 'mt-1' : undefined}>
                                {parts.map((part, pIdx) =>
                                  part.startsWith('**') && part.endsWith('**') ? (
                                    <strong key={pIdx} className="font-semibold text-slate-900">
                                      {part.slice(2, -2)}
                                    </strong>
                                  ) : (
                                    <React.Fragment key={pIdx}>{part}</React.Fragment>
                                  )
                                )}
                              </div>
                            );
                          })}
                    </div>
                  </div>
                );
              })}

              {chatLoading && (
                <div className="flex items-start gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-700 shrink-0">
                    <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500">
                    Trợ lý đang soạn câu trả lời...
                  </div>
                </div>
              )}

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
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      Nhắn Admin / Gửi Email ngay
                    </button>
                    <a
                      href={mailtoHref}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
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
              <div className="flex flex-wrap gap-1.5">
                {CHATBOT_QUICK_PROMPTS.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    disabled={chatLoading}
                    onClick={() => void handleSendChatPrompt(q.prompt)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-800 disabled:opacity-50 cursor-pointer"
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSendChatPrompt(chatInput);
                }}
                className="flex gap-2"
              >
                <label htmlFor="chatbot-message-input" className="sr-only">
                  Nhập câu hỏi cho trợ lý chatbot
                </label>
                <input
                  id="chatbot-message-input"
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Nhập câu hỏi cho Chatbot (VD: Cách lấy lại mật khẩu Teky@123)..."
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Hỏi
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                <span>Cần thầy/cô xử lý tài khoản hoặc trao đổi phụ huynh?</span>
                <button
                  type="button"
                  onClick={handleSwitchToDirectWithDraft}
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Chuyển sang nhắn Admin / gửi Email
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Direct Admin Messaging + Email Linkage */}
        {activeTab === 'message' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
            <form onSubmit={handleSubmitDirectMessage} className="space-y-4">
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 text-xs text-blue-950 space-y-1">
                <p className="font-semibold">
                  Gửi tin nhắn trực tiếp hoặc liên kết qua Email tới {BOOTSTRAPPED_ADMIN_EMAIL}
                </p>
                <p className="text-blue-900/80">
                  {isSignedIn
                    ? 'Tin nhắn gửi tại đây được chuyển thẳng vào Hộp thư Quản trị viên để thầy/cô phản hồi ngay trên Chatbot, hoặc bạn có thể mở ứng dụng Email có sẵn nội dung.'
                    : 'Trên màn hình đăng nhập, bạn có thể gửi ngay nội dung này qua ứng dụng Email tới nluan5517@gmail.com (hoặc sao chép để gửi nhanh).'}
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
                    placeholder="TE-013575"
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
                  placeholder="Ví dụ: Em quên mật khẩu tài khoản TE-013575, nhờ thầy reset giúp về Teky@123 ạ..."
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
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    {sendingDirect ? 'Đang gửi tới Admin...' : 'Gửi tin nhắn tới Admin'}
                  </button>
                )}

                <a
                  href={mailtoHref}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap ${
                    isSignedIn
                      ? 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                      : 'bg-blue-700 text-white hover:bg-blue-800'
                  }`}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Gửi qua Email ({BOOTSTRAPPED_ADMIN_EMAIL})
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => void handleCopyEmailDraft()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {copiedDraft ? 'Đã sao chép nội dung' : 'Sao chép nội dung'}
                </button>
              </div>
            </form>

            {/* Student Sent Messages & Admin Replies */}
            {isSignedIn && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Lịch sử tin nhắn đã gửi tới Admin ({studentMessages.length})
                </h3>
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
