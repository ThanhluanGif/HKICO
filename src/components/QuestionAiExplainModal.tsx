import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Bot, CheckCircle2, Send, Sparkles, X } from 'lucide-react';
import { CourseSubject, Question } from '../types/exam';

export interface QuestionExplainContext {
  question: Question;
  examTitle: string;
  selectedOption: string | null;
  subject: CourseSubject;
  initialPrompt: string;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface QuestionAiExplainModalProps {
  isOpen: boolean;
  onClose: () => void;
  context: QuestionExplainContext | null;
  studentName?: string;
  studentCode?: string;
  studentGrade?: string;
  allowedSubjects?: CourseSubject[];
  isAdmin?: boolean;
  completedQuestionIds?: string[];
  completedAnswersMap?: Record<string, string>;
  onReportAiExplanation?: (payload: {
    question: Question;
    examTitle: string;
    subject: CourseSubject;
    reason: string;
  }) => Promise<{ ok: boolean; errorVi?: string }>;
}

export const QuestionAiExplainModal: React.FC<QuestionAiExplainModalProps> = ({
  isOpen,
  onClose,
  context,
  studentName,
  studentCode,
  studentGrade,
  allowedSubjects,
  isAdmin = false,
  completedQuestionIds = [],
  completedAnswersMap = {},
  onReportAiExplanation,
}) => {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [reportingAi, setReportingAi] = useState(false);
  const [reportAiMsg, setReportAiMsg] = useState<string | null>(null);
  const lastSeedRef = useRef<string>('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, loading]);

  const sendMessage = async (text: string, currentTurns: ChatTurn[]) => {
    if (!context || !text.trim() || loading) return;
    const userTurn: ChatTurn = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: text.trim(),
    };
    const nextTurns = [...currentTurns, userTurn];
    setTurns(nextTurns);
    setLoading(true);

    const assistantId = `a_${Date.now()}`;
    setTurns((prev) => [...prev, { id: assistantId, role: 'assistant', text: '' }]);

    const q = context.question;
    const payload = {
      messages: nextTurns.map((t) => ({ role: t.role, text: t.text })),
      studentContext: {
        isSignedIn: true,
        isAdmin,
        name: studentName,
        studentCode,
        grade: studentGrade,
        activeSubject: context.subject,
        allowedSubjects,
        completedQuestionIds,
        completedAnswersMap,
        questionContext: {
          examTitle: context.examTitle,
          questionNumber: q.number,
          topicLabel: q.topic,
          prompt: q.prompt,
          visualSummary: q.visual
            ? 'code' in q.visual
              ? q.visual.code
              : q.visual.caption || ''
            : '',
          optionsSummary: q.options.map((o) => `${o.letter}. ${o.text || ''}`),
          selectedOption: context.selectedOption,
          correctOption: q.correctAnswer,
          explanationVi: q.explanationVi || '',
          commonMistakeVi: q.commonMistakeVi || '',
          figureUrls: q.figureUrls || [],
        },
      },
    };

    try {
      const resp = await fetch('/api/support-chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!resp.ok || !resp.body) {
        throw new Error('stream_unavailable');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let acc = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const parsed = JSON.parse(line.slice(6)) as {
              chunk?: string;
              replace?: string;
              error?: string;
            };
            if (parsed.replace) {
              acc = parsed.replace;
            } else if (parsed.chunk) {
              acc += parsed.chunk;
            } else if (parsed.error) {
              acc = parsed.error;
            }
            setTurns((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, text: acc } : m))
            );
          } catch {
            // Ignore malformed SSE chunk
          }
        }
      }
    } catch {
      try {
        const fallbackResp = await fetch('/api/support-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = (await fallbackResp.json()) as { reply?: string; error?: string };
        const reply = data.reply || data.error || 'Chưa nhận được phản hồi từ AI.';
        setTurns((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, text: reply } : m))
        );
      } catch {
        setTurns((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, text: 'Không thể kết nối Trợ lý AI lúc này.' }
              : m
          )
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !context) return;
    const seedKey = `${context.question.id}:${context.selectedOption ?? 'none'}:${context.initialPrompt}`;
    if (lastSeedRef.current !== seedKey) {
      lastSeedRef.current = seedKey;
      setTurns([]);
      setReportAiMsg(null);
      void sendMessage(context.initialPrompt, []);
    }
  }, [isOpen, context]);

  if (!isOpen || !context) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Giải thích Câu {context.question.number}
              </h3>
              <p className="text-xs text-slate-500">
                {context.examTitle} · Đáp án đúng: {context.question.correctAnswer}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5 text-sm">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 leading-relaxed ${
                  turn.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                {turn.role === 'assistant' && (
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    <Bot className="h-3 w-3" />
                    Do AI viết — hãy đối chiếu lại với đáp án chuẩn
                  </div>
                )}
                {turn.text || (loading ? 'Đang phân tích câu hỏi...' : '')}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-slate-200 bg-white px-4 py-3 space-y-2.5">
          {onReportAiExplanation && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>Giải thích bởi AI mang tính gợi ý tham khảo.</span>
              {reportAiMsg ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {reportAiMsg}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={loading || reportingAi || turns.length === 0}
                  onClick={async () => {
                    const lastAssistant = [...turns]
                      .reverse()
                      .find((t) => t.role === 'assistant' && t.text.trim());
                    setReportingAi(true);
                    const res = await onReportAiExplanation({
                      question: context.question,
                      examTitle: context.examTitle,
                      subject: context.subject,
                      reason: `Báo giải thích AI chưa chính xác${
                        lastAssistant
                          ? `: "${lastAssistant.text.trim().slice(0, 180)}..."`
                          : ''
                      }`,
                    });
                    setReportingAi(false);
                    setReportAiMsg(
                      res.ok
                        ? 'Đã gửi báo lỗi AI cho Giáo viên kiểm tra.'
                        : res.errorVi || 'Không gửi được báo lỗi.'
                    );
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline disabled:opacity-40 cursor-pointer"
                >
                  <AlertTriangle className="h-3 w-3" />
                  {reportingAi ? 'Đang gửi...' : 'Báo giải thích AI sai'}
                </button>
              )}
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            {[
              'Giải thích từng bước đáp án đúng',
              'Vì sao đáp án của em bị sai?',
              'Cho 1 ví dụ ngắn tương tự',
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => void sendMessage(prompt, turns)}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="h-3 w-3" />
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim()) return;
              const msg = input;
              setInput('');
              void sendMessage(msg, turns);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi thêm về câu này..."
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              Gửi
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
