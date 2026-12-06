import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Edit3,
  FileText,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CourseSubject,
  OptionLetter,
  SUBJECT_INFO,
  TeacherCustomQuestion,
  TOPIC_LABELS,
  TopicCategory,
} from '../types/exam';
import {
  compressQuestionImageFile,
  deleteTeacherCustomQuestion,
  reviewTeacherCustomQuestion,
  saveTeacherCustomQuestion,
} from '../services/teacherQuestionService';
import { extractPdfStudyContent } from '../utils/pdfDocumentImport';
import { renderOptionCodeToAuthenticImageUrl } from '../utils/authenticBlockImageRenderer';

interface TeacherQuestionBankPanelProps {
  actorUid: string;
  actorName?: string;
  actorRole?: 'superadmin' | 'teacher';
  subject: CourseSubject;
  customQuestions: TeacherCustomQuestion[];
  selectedIds: string[];
  onToggleSelectId: (questionId: string) => void;
  onQuestionsChanged: () => Promise<void> | void;
}

const OPTION_LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D'];

export const TeacherQuestionBankPanel: React.FC<TeacherQuestionBankPanelProps> = ({
  actorUid,
  actorName = 'Quản trị viên',
  actorRole = 'teacher',
  subject,
  customQuestions,
  selectedIds,
  onToggleSelectId,
  onQuestionsChanged,
}) => {
  const [openComposer, setOpenComposer] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [topic, setTopic] = useState<TopicCategory>('loops');
  const [difficulty, setDifficulty] = useState<'basic' | 'intermediate' | 'advanced'>(
    'intermediate'
  );
  const [prompt, setPrompt] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [sourceFileName, setSourceFileName] = useState('');
  const [optTexts, setOptTexts] = useState<Record<OptionLetter, string>>({
    A: '',
    B: '',
    C: '',
    D: '',
    E: '',
  });
  const [correctAnswer, setCorrectAnswer] = useState<OptionLetter>('A');
  const [explanationVi, setExplanationVi] = useState('');
  const [commonMistakeVi, setCommonMistakeVi] = useState('');
  const [pdfExcerpt, setPdfExcerpt] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  const subjectQuestions = useMemo(
    () => customQuestions.filter((q) => q.subject === subject),
    [customQuestions, subject]
  );

  const resetComposer = () => {
    setEditingId('');
    setTopic('loops');
    setDifficulty('intermediate');
    setPrompt('');
    setCodeSnippet('');
    setImageDataUrl('');
    setSourceFileName('');
    setOptTexts({ A: '', B: '', C: '', D: '', E: '' });
    setCorrectAnswer('A');
    setExplanationVi('');
    setCommonMistakeVi('');
    setPdfExcerpt('');
  };

  const handleStartEdit = (q: TeacherCustomQuestion) => {
    setEditingId(q.id);
    setTopic(q.topic);
    setDifficulty(q.difficulty);
    setPrompt(q.prompt);
    setCodeSnippet(
      q.visual?.kind === 'code' || q.visual?.kind === 'blocks_and_code'
        ? q.visual.code
        : ''
    );
    setImageDataUrl(q.figureUrls?.[0] ?? '');
    setSourceFileName(q.sourceFileName ?? '');
    const nextOpts: Record<OptionLetter, string> = { A: '', B: '', C: '', D: '', E: '' };
    for (const o of q.options) {
      nextOpts[o.letter] = o.text ?? '';
    }
    setOptTexts(nextOpts);
    setCorrectAnswer(q.correctAnswer);
    setExplanationVi(q.explanationVi);
    setCommonMistakeVi(q.commonMistakeVi);
    setOpenComposer(true);
    setMsg(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setMsg(null);
    try {
      const compressed = await compressQuestionImageFile(file);
      setImageDataUrl(compressed);
      setSourceFileName(file.name);
      setMsg({ type: 'success', text: `Đã nén và đính kèm ảnh "${file.name}".` });
    } catch (err) {
      setMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không đọc được ảnh tải lên.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await extractPdfStudyContent(file, 4500);
      setSourceFileName(file.name);
      if (res.previewDataUrl && !imageDataUrl) {
        setImageDataUrl(res.previewDataUrl);
      }
      if (res.text) {
        setPdfExcerpt(res.text);
        if (!prompt.trim()) {
          setPrompt(res.text.slice(0, 600));
        }
      }
      setMsg({
        type: 'success',
        text: `Đã đọc ${res.pageCount} trang PDF "${file.name}". Bạn có thể chỉnh lại đề bài & đáp án bên dưới.`,
      });
    } catch (err) {
      setMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không đọc được file PDF.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const options = OPTION_LETTERS.map((letter) => ({
      letter,
      text: optTexts[letter] ?? '',
    })).filter((o) => o.text.trim().length > 0);

    const res = await saveTeacherCustomQuestion({
      id: editingId || undefined,
      actorUid,
      actorRole,
      subject,
      topic,
      difficulty,
      prompt,
      codeSnippet,
      imageDataUrl,
      sourceFileName,
      options,
      correctAnswer,
      explanationVi,
      commonMistakeVi,
    });
    setBusy(false);
    if (!res.ok) {
      setMsg({ type: 'error', text: res.errorVi });
      return;
    }

    if (!editingId && !selectedIds.includes(res.question.id)) {
      onToggleSelectId(res.question.id);
    }
    setMsg({
      type: 'success',
      text: editingId ? 'Đã cập nhật câu hỏi tùy chỉnh.' : 'Đã thêm câu hỏi vào kho của giáo viên!',
    });
    resetComposer();
    setOpenComposer(false);
    await onQuestionsChanged();
  };

  const handleDelete = async (q: TeacherCustomQuestion) => {
    if (!window.confirm('Xóa câu hỏi này khỏi kho của giáo viên?')) return;
    setBusy(true);
    const res = await deleteTeacherCustomQuestion(q.id);
    setBusy(false);
    if (!res.ok) {
      setMsg({ type: 'error', text: res.errorVi });
      return;
    }
    if (selectedIds.includes(q.id)) onToggleSelectId(q.id);
    await onQuestionsChanged();
  };

  return (
    <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/35 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs">
          <span className="font-bold text-indigo-950">
            Kho câu hỏi riêng môn {SUBJECT_INFO[subject].label} ({subjectQuestions.length} câu)
          </span>
          <span className="ml-2 text-indigo-700 font-semibold">
            · Đang chọn trộn: {selectedIds.length} câu
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (openComposer) {
              setOpenComposer(false);
              resetComposer();
            } else {
              resetComposer();
              setOpenComposer(true);
            }
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
        >
          {openComposer ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {openComposer ? 'Đóng soạn câu hỏi' : 'Soạn từ PDF / Ảnh / Code'}
        </button>
      </div>

      {msg && (
        <div
          className={`rounded-lg border px-3 py-2 text-xs font-medium ${
            msg.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {msg.text}
        </div>
      )}

      {openComposer && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-indigo-200 bg-white p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <span className="text-xs font-bold text-slate-900">
              {editingId ? 'Sửa câu hỏi riêng' : 'Thêm câu hỏi mới từ Ảnh / PDF / Python'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => imageInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5 text-blue-600" />
                Tải ảnh khối/đề
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => pdfInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 text-emerald-600" />
                Trích từ PDF
              </button>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <input
                ref={pdfInputRef}
                type="file"
                accept=".pdf"
                onChange={handlePdfUpload}
                className="hidden"
              />
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <label className="text-xs space-y-1 block">
              <span className="font-semibold text-slate-700">Chuyên đề</span>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value as TopicCategory)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              >
                {Object.entries(TOPIC_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs space-y-1 block">
              <span className="font-semibold text-slate-700">Độ khó</span>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as 'basic' | 'intermediate' | 'advanced')
                }
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              >
                <option value="basic">Dễ (+2đ)</option>
                <option value="intermediate">Trung bình</option>
                <option value="advanced">Khó</option>
              </select>
            </label>
            <label className="text-xs space-y-1 block">
              <span className="font-semibold text-slate-700">Đáp án đúng *</span>
              <select
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value as OptionLetter)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
              >
                {OPTION_LETTERS.map((l) => (
                  <option key={l} value={l}>
                    Đáp án {l}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {pdfExcerpt && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] text-amber-950 space-y-1">
              <div className="flex items-center justify-between font-bold">
                <span className="inline-flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5" />
                  Nội dung trích từ PDF ({sourceFileName})
                </span>
                <button
                  type="button"
                  onClick={() => setPdfExcerpt('')}
                  className="text-amber-700 hover:underline cursor-pointer"
                >
                  Ẩn đoạn trích
                </button>
              </div>
              <pre className="max-h-24 overflow-y-auto whitespace-pre-wrap font-sans text-[11px]">
                {pdfExcerpt}
              </pre>
            </div>
          )}

          <label className="text-xs space-y-1 block">
            <span className="font-semibold text-slate-700">Nội dung câu hỏi *</span>
            <textarea
              rows={3}
              required
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Nhập đề bài hoặc dán đoạn câu hỏi từ PDF..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs space-y-1.5 block">
              <span className="font-semibold text-slate-700 inline-flex items-center gap-1">
                <Code2 className="h-3.5 w-3.5 text-slate-500" />
                Code tự tạo (tự động chuyển thành ảnh đề thi)
              </span>
              <textarea
                rows={4}
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                placeholder={'x = 2\nfor i in range(3):\n    x += i\nprint(x)'}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[11px]"
              />
              {codeSnippet.trim() && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                    Ảnh code hiển thị cho học sinh:
                  </span>
                  <img
                    src={renderOptionCodeToAuthenticImageUrl(
                      codeSnippet.trim(),
                      subject === 'python' ? 'python' : 'javascript'
                    )}
                    alt="Xem trước code dạng ảnh"
                    className="max-h-36 w-auto max-w-full rounded border border-slate-200 bg-white object-contain"
                  />
                </div>
              )}
            </label>

            <div className="text-xs space-y-1">
              <span className="font-semibold text-slate-700 block">
                Ảnh minh họa khối lệnh / đề PDF (tuỳ chọn)
              </span>
              {imageDataUrl ? (
                <div className="relative rounded-lg border border-slate-200 bg-slate-50 p-2 flex items-center justify-center">
                  <img
                    src={imageDataUrl}
                    alt="Xem trước câu hỏi"
                    className="max-h-28 object-contain rounded"
                  />
                  <button
                    type="button"
                    onClick={() => setImageDataUrl('')}
                    className="absolute top-1.5 right-1.5 rounded-md bg-white/90 border border-slate-200 p-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Gỡ ảnh"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="w-full h-24 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-500 hover:border-blue-400 hover:text-blue-700 text-xs flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <ImageIcon className="h-5 w-5" />
                  <span>Chọn ảnh PNG/JPG</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {OPTION_LETTERS.map((l) => (
              <div key={l} className="flex items-center gap-2">
                <span
                  className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                    correctAnswer === l
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {l}
                </span>
                <input
                  type="text"
                  required={l === 'A' || l === 'B'}
                  value={optTexts[l]}
                  onChange={(e) =>
                    setOptTexts((prev) => ({ ...prev, [l]: e.target.value }))
                  }
                  placeholder={`Đáp án ${l}${l === 'A' || l === 'B' ? ' *' : ''}`}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={explanationVi}
              onChange={(e) => setExplanationVi(e.target.value)}
              placeholder="Lời giải thích ngắn gọn (tuỳ chọn)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <input
              type="text"
              value={commonMistakeVi}
              onChange={(e) => setCommonMistakeVi(e.target.value)}
              placeholder="Lưu ý bẫy hay sai (tuỳ chọn)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setOpenComposer(false);
                resetComposer();
              }}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'Đang lưu...' : editingId ? 'Cập nhật câu hỏi' : 'Lưu vào kho câu hỏi'}
            </button>
          </div>
        </form>
      )}

      {subjectQuestions.length > 0 && (
        <div className="max-h-48 overflow-y-auto rounded-lg border border-indigo-200/70 bg-white divide-y divide-slate-100">
          {subjectQuestions.map((q) => {
            const checked = selectedIds.includes(q.id);
            return (
              <div
                key={q.id}
                className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-slate-50"
              >
                <button
                  type="button"
                  onClick={() => onToggleSelectId(q.id)}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <span
                    className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                  <span className="truncate font-medium text-slate-800">{q.prompt}</span>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  {q.approvalStatus === 'pending' && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                      Chờ duyệt
                    </span>
                  )}
                  {q.approvalStatus === 'rejected' && (
                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                      Từ chối
                    </span>
                  )}
                  {actorRole === 'superadmin' && q.approvalStatus === 'pending' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await reviewTeacherCustomQuestion({
                          question: q,
                          approvalStatus: 'approved',
                          actorUid,
                          actorName,
                          actorRole: 'superadmin',
                        });
                        if (r.ok) await onQuestionsChanged();
                      }}
                      className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      Duyệt
                    </button>
                  )}
                  {q.figureUrls?.[0] && (
                    <ImageIcon className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                  )}
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                    ĐA {q.correctAnswer}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleStartEdit(q)}
                    title="Sửa câu hỏi"
                    className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(q)}
                    title="Xóa câu hỏi"
                    className="rounded p-1 text-rose-500 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
