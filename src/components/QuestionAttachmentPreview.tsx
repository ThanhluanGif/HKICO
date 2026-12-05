import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Lock,
  Search,
  X,
} from 'lucide-react';
import { ALL_EXAMS } from '../data/exams';
import { getQuestionPdfFigures } from '../data/examFigureManifest';
import {
  CourseSubject,
  ExamAttempt,
  getTopicLabelForSubject,
  SUBJECT_INFO,
  UserRole,
} from '../types/exam';
import {
  canRevealQuestionAnswer,
  resolveAttachedQuestionRecord,
} from '../utils/chatMedia';
import { BlockNodeView } from './BlockVisual';
import { QuestionFigureGallery } from './QuestionFigureGallery';
import { ResilientImage } from './ResilientImage';

export interface AttachedQuestionDraft {
  id: string;
  label: string;
}

interface QuestionAttachmentBubbleCardProps {
  questionId: string;
  fallbackLabel?: string;
  isMine: boolean;
  onInspect: (questionId: string) => void;
}

export const QuestionAttachmentBubbleCard: React.FC<
  QuestionAttachmentBubbleCardProps
> = ({ questionId, fallbackLabel, isMine, onInspect }) => {
  const record = useMemo(
    () => resolveAttachedQuestionRecord(questionId),
    [questionId]
  );
  const pdfEntry = useMemo(
    () => (questionId ? getQuestionPdfFigures(questionId) : null),
    [questionId]
  );

  if (!record) {
    return (
      <div
        className={`mb-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
          isMine
            ? 'bg-blue-600 text-blue-50'
            : 'bg-amber-50 text-amber-900 border border-amber-200'
        }`}
      >
        <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{fallbackLabel || 'Câu hỏi HKICO đính kèm'}</span>
      </div>
    );
  }

  const hasVisual =
    Boolean(pdfEntry?.figures?.length) || Boolean(record.question.visual);
  const topicLabel = getTopicLabelForSubject(record.question.topic, record.subject);

  return (
    <div
      className={`mb-2 rounded-xl border p-2.5 text-left transition-colors ${
        isMine
          ? 'border-blue-400/50 bg-blue-800/60 text-white'
          : 'border-blue-200/90 bg-blue-50/70 text-slate-900'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div
            className={`text-[11px] font-semibold ${
              isMine ? 'text-blue-100' : 'text-blue-700'
            }`}
          >
            {record.subjectLabel} · {record.exam.title} · Câu{' '}
            {record.question.number}
          </div>
          <div
            className={`mt-0.5 text-[11px] ${
              isMine ? 'text-blue-200/90' : 'text-slate-500'
            }`}
          >
            {topicLabel}
            {hasVisual ? ' · Có hình đề / khối lệnh' : ''}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onInspect(record.question.id)}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            isMine
              ? 'bg-white text-blue-800 hover:bg-blue-50'
              : 'bg-blue-700 text-white hover:bg-blue-800'
          }`}
        >
          <Eye className="h-3 w-3" aria-hidden="true" />
          Xem câu hỏi
        </button>
      </div>

      <p
        className={`mt-1.5 text-xs leading-relaxed line-clamp-2 ${
          isMine ? 'text-blue-50' : 'text-slate-700'
        }`}
      >
        {record.question.prompt}
      </p>
    </div>
  );
};

interface QuestionPreviewModalProps {
  questionId: string | null;
  role: UserRole;
  completedQuestionIds?: ReadonlySet<string> | readonly string[];
  onClose: () => void;
}

export const QuestionPreviewModal: React.FC<QuestionPreviewModalProps> = ({
  questionId,
  role,
  completedQuestionIds,
  onClose,
}) => {
  const [showSolution, setShowSolution] = useState(false);

  const record = useMemo(
    () => (questionId ? resolveAttachedQuestionRecord(questionId) : null),
    [questionId]
  );

  const pdfEntry = useMemo(
    () => (record ? getQuestionPdfFigures(record.question.id) : null),
    [record]
  );

  useEffect(() => {
    setShowSolution(false);
  }, [questionId]);

  useEffect(() => {
    if (!questionId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [questionId, onClose]);

  if (!questionId) return null;

  const canReveal = record
    ? canRevealQuestionAnswer({
        role,
        questionId: record.question.id,
        completedQuestionIds,
      })
    : false;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết câu hỏi HKICO đính kèm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-6"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
              <span className="font-semibold text-blue-700">
                {record ? record.subjectLabel : 'HKICO'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{record ? record.exam.title : 'Câu hỏi đính kèm'}</span>
              {record && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {getTopicLabelForSubject(record.question.topic, record.subject)}
                  </span>
                </>
              )}
            </div>
            <h3 className="mt-1 font-display text-base sm:text-lg font-extrabold text-slate-900">
              {record
                ? `Câu ${record.question.number} — ${record.exam.yearLabel}`
                : 'Không tìm thấy nội dung câu hỏi'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ xem câu hỏi"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!record ? (
            <p className="text-sm text-slate-600">
              Câu hỏi này không còn tồn tại trong ngân hàng đề hiện tại.
            </p>
          ) : (
            <>
              <div className="text-sm sm:text-[15px] leading-relaxed text-slate-900 whitespace-pre-line font-medium">
                {record.question.prompt}
              </div>

              <QuestionFigureGallery
                questionId={record.question.id}
                figureUrls={record.question.figureUrls}
                sourceLabel={record.question.sourceRef}
                fallbackVisual={record.question.visual}
                compact
              />

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-600">
                  Các phương án lựa chọn
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {record.question.options.map((opt) => {
                    const isCorrect =
                      showSolution &&
                      canReveal &&
                      record.question.correctAnswer === opt.letter;
                    const optFigureUrl = opt.imageUrl || pdfEntry?.optionImages?.[opt.letter];
                    return (
                      <div
                        key={opt.letter}
                        className={`rounded-xl border px-3.5 py-2.5 text-sm flex items-start gap-2.5 ${
                          isCorrect
                            ? 'border-emerald-300 bg-emerald-50/90 text-emerald-950'
                            : 'border-slate-200 bg-slate-50/60 text-slate-800'
                        }`}
                      >
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold shrink-0 ${
                            isCorrect
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-700'
                          }`}
                        >
                          {opt.letter}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          {opt.text && (
                            <div className="leading-snug break-words whitespace-pre-line">
                              {opt.text}
                            </div>
                          )}
                          {optFigureUrl && (
                            <ResilientImage
                              src={optFigureUrl}
                              alt={`Hình minh họa phương án ${opt.letter}`}
                              referrerPolicy="no-referrer"
                              loading="eager"
                              decoding="async"
                              className="max-h-32 w-auto rounded-lg border border-slate-200 bg-white p-1 object-contain"
                              fallback={
                                opt.blocks && opt.blocks.length > 0 ? (
                                  <div className="flex flex-col gap-1 pt-0.5">
                                    {opt.blocks.map((block, bi) => (
                                      <BlockNodeView key={bi} node={block} />
                                    ))}
                                  </div>
                                ) : null
                              }
                            />
                          )}
                          {opt.code && (
                            <pre className="rounded-lg bg-slate-900 text-slate-100 p-2 text-xs font-mono overflow-x-auto">
                              <code>{opt.code}</code>
                            </pre>
                          )}
                          {opt.blocks && opt.blocks.length > 0 && !optFigureUrl && (
                            <div className="flex flex-col gap-1 pt-0.5">
                              {opt.blocks.map((block, bi) => (
                                <BlockNodeView key={bi} node={block} />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Answer & Explanation Gate */}
              {canReveal ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowSolution((v) => !v)}
                    className="w-full flex items-center justify-between gap-2 px-4 py-3 text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-100/80 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-600"
                        aria-hidden="true"
                      />
                      {role === 'student'
                        ? 'Xem đáp án & phân tích (Em đã hoàn thành câu này)'
                        : 'Đáp án chuẩn & phân tích dành cho Giáo viên / Superadmin'}
                    </span>
                    {showSolution ? (
                      <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    )}
                  </button>

                  {showSolution && (
                    <div className="border-t border-slate-200 bg-white px-4 py-3.5 space-y-2.5 text-sm">
                      <div className="font-semibold text-emerald-800">
                        Đáp án đúng: Phương án {record.question.correctAnswer}
                      </div>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                        <strong>Phân tích cách giải:</strong>{' '}
                        {record.question.explanationVi}
                      </p>
                      {record.question.commonMistakeVi && (
                        <p className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50/80 rounded-lg p-2.5">
                          <AlertTriangle
                            className="h-4 w-4 text-amber-700 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>
                            <strong>Lỗi sai thường gặp:</strong>{' '}
                            {record.question.commonMistakeVi}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 flex items-start gap-2">
                  <Lock
                    className="h-4 w-4 text-slate-500 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Đáp án câu hỏi được giữ kín cho tới khi em hoàn thành câu này trong phòng luyện thi. Hãy trao đổi cách suy luận cùng Thầy/Cô nhé!
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

interface QuestionPickerModalProps {
  open: boolean;
  allowedSubjects: CourseSubject[];
  studentAttempts: ExamAttempt[];
  onSelect: (draft: AttachedQuestionDraft) => void;
  onInspect: (questionId: string) => void;
  onClose: () => void;
}

export const QuestionPickerModal: React.FC<QuestionPickerModalProps> = ({
  open,
  allowedSubjects,
  studentAttempts,
  onSelect,
  onInspect,
  onClose,
}) => {
  const recentQuestions = useMemo(() => {
    const items: Array<{
      id: string;
      label: string;
      isWrong: boolean;
      prompt: string;
    }> = [];
    const seen = new Set<string>();
    for (const att of studentAttempts.slice(0, 10)) {
      const ordered = [...att.answers].sort((a, b) => {
        const scoreA = !a.isCorrect && !a.isSkipped ? 0 : a.isSkipped ? 1 : 2;
        const scoreB = !b.isCorrect && !b.isSkipped ? 0 : b.isSkipped ? 1 : 2;
        return scoreA - scoreB;
      });
      for (const ans of ordered) {
        if (seen.has(ans.questionId)) continue;
        seen.add(ans.questionId);
        const rec = resolveAttachedQuestionRecord(ans.questionId);
        items.push({
          id: ans.questionId,
          label: `${att.examTitle} · Câu ${ans.questionNumber}${
            !ans.isCorrect && !ans.isSkipped
              ? ' (Chưa đúng)'
              : ans.isSkipped
              ? ' (Bỏ trống)'
              : ''
          }`,
          isWrong: !ans.isCorrect && !ans.isSkipped,
          prompt: rec?.question.prompt ?? '',
        });
        if (items.length >= 30) return items;
      }
    }
    return items;
  }, [studentAttempts]);

  const availableSubjects = useMemo<CourseSubject[]>(
    () =>
      allowedSubjects.length > 0
        ? allowedSubjects
        : ['scratch', 'blockly', 'python'],
    [allowedSubjects]
  );

  const [tab, setTab] = useState<'recent' | 'bank'>(
    recentQuestions.length > 0 ? 'recent' : 'bank'
  );
  const [selectedSubject, setSelectedSubject] = useState<CourseSubject>(
    availableSubjects[0]
  );
  const [selectedExamId, setSelectedExamId] = useState<number>(0);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    if (!open) return;
    setTab(recentQuestions.length > 0 ? 'recent' : 'bank');
    setSearchText('');
  }, [open, recentQuestions.length]);

  useEffect(() => {
    if (!availableSubjects.includes(selectedSubject)) {
      setSelectedSubject(availableSubjects[0]);
    }
  }, [availableSubjects, selectedSubject]);

  const subjectExams = useMemo(
    () => ALL_EXAMS.filter((e) => e.subject === selectedSubject),
    [selectedSubject]
  );

  useEffect(() => {
    if (subjectExams.length === 0) return;
    if (!subjectExams.some((e) => e.id === selectedExamId)) {
      setSelectedExamId(subjectExams[0].id);
    }
  }, [subjectExams, selectedExamId]);

  const activeExam = useMemo(
    () => subjectExams.find((e) => e.id === selectedExamId) ?? subjectExams[0] ?? null,
    [subjectExams, selectedExamId]
  );

  const filteredBankQuestions = useMemo(() => {
    if (!activeExam) return [];
    const q = searchText.trim().toLowerCase();
    if (!q) return activeExam.questions;
    return activeExam.questions.filter(
      (item) =>
        `câu ${item.number}`.includes(q) ||
        String(item.number) === q ||
        item.prompt.toLowerCase().includes(q) ||
        getTopicLabelForSubject(item.topic, activeExam.subject)
          .toLowerCase()
          .includes(q)
    );
  }, [activeExam, searchText]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chọn câu hỏi HKICO để đính kèm vào tin nhắn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6"
    >
      <div className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-blue-700" aria-hidden="true" />
              Đính kèm câu hỏi HKICO vào tin nhắn
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Cả người gửi và người nhận đều có thể bấm vào thẻ câu hỏi để xem đầy đủ đề bài và hình minh họa.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng chọn câu hỏi"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-100 flex flex-wrap items-center gap-2 bg-white">
          {recentQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => setTab('recent')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'recent'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Câu vừa làm ({recentQuestions.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('bank')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'bank'
                ? 'bg-blue-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Chọn từ Kho đề HKICO
          </button>
        </div>

        {tab === 'bank' && (
          <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200/80 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {availableSubjects.length > 1 && (
                <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5">
                  {availableSubjects.map((subj) => (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => setSelectedSubject(subj)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        selectedSubject === subj
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {SUBJECT_INFO[subj].label}
                    </button>
                  ))}
                </div>
              )}

              <select
                aria-label="Chọn đề thi HKICO"
                value={activeExam?.id ?? ''}
                onChange={(e) => setSelectedExamId(Number(e.target.value))}
                className="flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                {subjectExams.map((exam) => (
                  <option key={exam.id} value={exam.id}>
                    {exam.title} · {exam.yearLabel} ({exam.questions.length} câu)
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm theo số câu (vd: 5) hoặc từ khóa đề bài..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
          {tab === 'recent' ? (
            recentQuestions.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-blue-50/70 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900">
                    {item.label}
                  </div>
                  {item.prompt && (
                    <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
                      {item.prompt}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onInspect(item.id)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Xem thử
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect({ id: item.id, label: item.label });
                      onClose();
                    }}
                    className="rounded-lg bg-blue-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    Đính kèm
                  </button>
                </div>
              </div>
            ))
          ) : filteredBankQuestions.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Không tìm thấy câu hỏi phù hợp trong đề này.
            </div>
          ) : (
            filteredBankQuestions.map((q) => {
              const label = activeExam
                ? `${activeExam.title} · Câu ${q.number}`
                : `Câu ${q.number}`;
              return (
                <div
                  key={q.id}
                  className="flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-blue-50/70 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-bold text-slate-900">
                        Câu {q.number}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {activeExam
                          ? getTopicLabelForSubject(q.topic, activeExam.subject)
                          : q.topic}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
                      {q.prompt}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInspect(q.id)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Xem thử
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect({ id: q.id, label });
                        onClose();
                      }}
                      className="rounded-lg bg-blue-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-800 cursor-pointer"
                    >
                      Đính kèm
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
