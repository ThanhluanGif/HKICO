import React, { useEffect, useMemo, useState } from 'react';
import { Check, RefreshCw, Send, Trash2, X } from 'lucide-react';
import {
  ClassGroup,
  CourseSubject,
  ExamPaper,
  Question,
  SUBJECT_INFO,
  TeacherCustomQuestion,
  TOPIC_LABELS,
  UserAccountDoc,
} from '../types/exam';

interface WeeklyQuestPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: UserAccountDoc | null;
  classGroup: ClassGroup | null;
  subject: CourseSubject;
  weakTopicLabel: string;
  initialQuestions: Question[];
  exams: ExamPaper[];
  customQuestions?: TeacherCustomQuestion[];
  excludedQuestionIds?: Set<string>;
  onConfirmAssign: (params: {
    title: string;
    instructions: string;
    questionIds: string[];
    customQuestionsIncluded: Question[];
  }) => Promise<void>;
  busy?: boolean;
}

export const WeeklyQuestPreviewModal: React.FC<WeeklyQuestPreviewModalProps> = ({
  isOpen,
  onClose,
  student,
  classGroup,
  subject,
  weakTopicLabel,
  initialQuestions,
  exams,
  customQuestions = [],
  excludedQuestionIds,
  onConfirmAssign,
  busy = false,
}) => {
  const [selectedQuestions, setSelectedQuestions] = useState<Question[]>(initialQuestions);
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [swapSearch, setSwapSearch] = useState('');

  useEffect(() => {
    if (!isOpen || !student) return;
    setSelectedQuestions(initialQuestions);
    setTitle(`Nhiệm vụ tuần · ${weakTopicLabel} · ${student.displayName}`);
    setInstructions(
      `Gói ${initialQuestions.length} câu củng cố chuyên đề ${weakTopicLabel} dành riêng cho ${student.displayName}.`
    );
    setSwapSearch('');
  }, [isOpen, student, initialQuestions, weakTopicLabel]);

  const replacementPool = useMemo(() => {
    const chosenIds = new Set(selectedQuestions.map((q) => q.id));
    const examPool = exams
      .filter((e) => e.subject === subject)
      .flatMap((e) => e.questions);
    const customPool = customQuestions.filter((q) => q.subject === subject);
    const qLower = swapSearch.trim().toLowerCase();
    return [...examPool, ...customPool]
      .filter((q) => {
        if (chosenIds.has(q.id)) return false;
        if (excludedQuestionIds?.has(q.id)) return false;
        if (!qLower) return true;
        return (
          q.prompt.toLowerCase().includes(qLower) ||
          (TOPIC_LABELS[q.topic] || '').toLowerCase().includes(qLower)
        );
      })
      .slice(0, 12);
  }, [selectedQuestions, exams, customQuestions, subject, excludedQuestionIds, swapSearch]);

  if (!isOpen || !student || !classGroup) return null;

  const customIncluded = selectedQuestions.filter((q) => q.examId >= 9000);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl bg-white shadow-xl flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Duyệt Nhiệm vụ tuần ({selectedQuestions.length} câu) · {student.displayName}
            </h3>
            <p className="text-xs text-slate-500">
              Lớp {classGroup.classCode} · Môn {SUBJECT_INFO[subject].label} · Giáo viên xem &amp; đổi câu trước khi giao.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tiêu đề bài giao</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Lời nhắn cho học sinh</label>
              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-slate-800">
              Danh sách câu hỏi đã chọn ({selectedQuestions.length} câu):
            </div>
            {selectedQuestions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-slate-500">
                Chưa còn câu nào — hãy thêm câu từ kho bên dưới.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 max-h-56 overflow-y-auto">
                {selectedQuestions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-slate-500">#{idx + 1}</span>
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                          {TOPIC_LABELS[q.topic] || q.topic}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {q.difficulty === 'basic'
                            ? 'Dễ'
                            : q.difficulty === 'intermediate'
                            ? 'Vừa'
                            : 'Khó'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-800 truncate">{q.prompt}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedQuestions((prev) => prev.filter((item) => item.id !== q.id))
                      }
                      title="Bỏ câu này"
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Swap / Add Replacement Pool */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-800 flex items-center gap-1">
                <RefreshCw className="h-3.5 w-3.5 text-indigo-600" />
                Đổi / Thêm câu từ kho ({SUBJECT_INFO[subject].label})
              </span>
              <input
                type="text"
                value={swapSearch}
                onChange={(e) => setSwapSearch(e.target.value)}
                placeholder="Lọc theo từ khóa hoặc chủ đề..."
                className="w-56 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
              />
            </div>

            <div className="max-h-36 overflow-y-auto space-y-1">
              {replacementPool.map((q) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                >
                  <div className="min-w-0 truncate text-slate-700">
                    <span className="font-semibold text-indigo-700 mr-1.5">
                      [{TOPIC_LABELS[q.topic] || q.topic}]
                    </span>
                    {q.prompt}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedQuestions((prev) => [...prev, q])}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer shrink-0"
                  >
                    <Check className="h-3 w-3" />
                    Thêm
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3 bg-slate-50 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={busy || selectedQuestions.length === 0 || !title.trim()}
            onClick={() =>
              void onConfirmAssign({
                title: title.trim(),
                instructions: instructions.trim(),
                questionIds: selectedQuestions.map((q) => q.id),
                customQuestionsIncluded: customIncluded,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            {busy ? 'Đang giao...' : `Xác nhận giao (${selectedQuestions.length} câu)`}
          </button>
        </div>
      </div>
    </div>
  );
};
