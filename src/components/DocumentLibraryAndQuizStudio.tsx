import React, { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  FileText,
  FileUp,
  Layers,
  Loader2,
  Lock,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ClassGroup,
  CourseSubject,
  ExamMode,
  KnowledgeResourceCategory,
  TeacherKnowledgeResource,
  UserRole,
} from '../types/exam';
import { SUBJECT_INFO } from '../types/exam';
import {
  deleteKnowledgeResource,
  loadStoredPdfBytes,
  saveKnowledgeResource,
  uploadPdfBinaryForResource,
} from '../services/knowledgeResourceService';
import {
  deleteDocQuiz,
  generateQuizDraftFromDocument,
  saveDocQuiz,
} from '../services/docQuizService';
import {
  computeExamSplitPlan,
  getRecommendedDurationMinutes,
  HKICO_STANDARD_QUESTIONS_PER_EXAM,
  sliceExtractedTextForPart,
} from '../utils/docQuizBatchPlan';
import {
  buildDocQuizLaunchPayload,
  type DocQuizQuestionItem,
  type DocQuizRecord,
  type DocQuizScope,
} from '../utils/docQuizUtils';
import {
  buildFirestorePdfRef,
  MAX_STORED_PDF_BYTES,
  PDF_CHUNK_RAW_BYTES,
} from '../utils/pdfBinaryStorage';
import { extractPdfRangeForQuiz, extractPdfStudyContent } from '../utils/pdfDocumentImport';
import type { CustomExamLaunchPayload } from './KnowledgeTrainingView';

interface StaticStudyPdfItem {
  label: string;
  url: string;
  badge?: string;
}

interface DocumentLibraryAndQuizStudioProps {
  role: UserRole;
  currentUid: string;
  actorId: string;
  actorName: string;
  selectedSubject: CourseSubject;
  studyPdfs: StaticStudyPdfItem[];
  knowledgeResources: TeacherKnowledgeResource[];
  docQuizzes: DocQuizRecord[];
  classes: ClassGroup[];
  onOpenStudyDoc?: (url: string, title: string, page?: number, subject?: CourseSubject) => void;
  onStartCustomExam: (payload: CustomExamLaunchPayload) => void;
  onRefreshData?: () => void;
  onDocQuizzesChanged?: (next: DocQuizRecord[]) => void;
}

const CATEGORY_LABELS: Record<KnowledgeResourceCategory, string> = {
  lesson_note: 'Bài giảng / Ghi chú',
  practice_sheet: 'Đề ôn / Phiếu bài tập',
  worked_example: 'Bài mẫu giải chi tiết',
  exam_tip: 'Mẹo làm bài HKICO',
  reference_doc: 'Tài liệu tham khảo',
};

export const DocumentLibraryAndQuizStudio: React.FC<DocumentLibraryAndQuizStudioProps> = ({
  role,
  currentUid,
  actorId,
  actorName,
  selectedSubject,
  studyPdfs,
  knowledgeResources,
  docQuizzes,
  classes,
  onOpenStudyDoc,
  onStartCustomExam,
  onRefreshData,
  onDocQuizzesChanged,
}) => {
  const isAdmin = role === 'superadmin';
  const isTeacher = role === 'teacher';
  const canAuthor = isAdmin || isTeacher;
  const subjectMeta = SUBJECT_INFO[selectedSubject];

  // Classes the current actor is authorized to publish into
  const selectableClasses = useMemo(() => {
    if (isAdmin) return classes.filter((c) => c.status !== 'archived');
    if (isTeacher) {
      return classes.filter(
        (c) =>
          c.status !== 'archived' &&
          (c.teacherUid === currentUid ||
            c.teacherId === currentUid ||
            c.createdByUid === currentUid)
      );
    }
    return [];
  }, [classes, currentUid, isAdmin, isTeacher]);

  const subjectResources = useMemo(
    () =>
      knowledgeResources
        .filter((r) => r.subject === selectedSubject)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [knowledgeResources, selectedSubject]
  );

  const subjectQuizzes = useMemo(
    () =>
      docQuizzes
        .filter((q) => q.subject === selectedSubject)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [docQuizzes, selectedSubject]
  );

  const quizBySourceId = useMemo(() => {
    const map = new Map<string, DocQuizRecord>();
    for (const q of subjectQuizzes) {
      if (q.sourceResourceId && !map.has(q.sourceResourceId)) {
        map.set(q.sourceResourceId, q);
      }
    }
    return map;
  }, [subjectQuizzes]);

  // Reader modal state for uploaded Firestore documents
  const [readingResource, setReadingResource] = useState<TeacherKnowledgeResource | null>(null);

  // Add Document Modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<KnowledgeResourceCategory>('practice_sheet');
  const [docScope, setDocScope] = useState<DocQuizScope>(isAdmin ? 'subject' : 'class');
  const [docClassId, setDocClassId] = useState<string>('');
  const [docSummary, setDocSummary] = useState('');
  const [docContentText, setDocContentText] = useState('');
  const [docPreviewImg, setDocPreviewImg] = useState('');
  const [docPdfPages, setDocPdfPages] = useState<number | null>(null);
  const [docPdfBytes, setDocPdfBytes] = useState<Uint8Array | null>(null);
  const [docPdfFileName, setDocPdfFileName] = useState('');
  const [docSamplePageImages, setDocSamplePageImages] = useState<string[]>([]);
  const [uploadProgressText, setUploadProgressText] = useState<string | null>(null);
  const [autoGenerateQuiz, setAutoGenerateQuiz] = useState(true);
  const [extractingPdf, setExtractingPdf] = useState(false);
  const [savingDoc, setSavingDoc] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  // AI Quiz Studio Modal state
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [quizStudioMode, setQuizStudioMode] = useState<'single' | 'batch'>('single');
  const [quizSourceId, setQuizSourceId] = useState('');
  const [quizSourceTitle, setQuizSourceTitle] = useState('');
  const [quizSourceText, setQuizSourceText] = useState('');
  const [quizPageImages, setQuizPageImages] = useState<string[]>([]);
  const [quizPdfBytes, setQuizPdfBytes] = useState<Uint8Array | null>(null);
  const [quizSourceHasStoredPdf, setQuizSourceHasStoredPdf] = useState(false);
  const [quizTotalPages, setQuizTotalPages] = useState(1);
  const [quizStartPage, setQuizStartPage] = useState(1);
  const [quizEndPage, setQuizEndPage] = useState(1);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizScope, setQuizScope] = useState<DocQuizScope>(isAdmin ? 'subject' : 'class');
  const [quizClassId, setQuizClassId] = useState('');
  const [quizQuestionCount, setQuizQuestionCount] = useState(8);
  const [quizDuration, setQuizDuration] = useState(20);
  const [quizDifficulty, setQuizDifficulty] = useState<'foundation' | 'intermediate' | 'olympiad'>(
    'intermediate'
  );
  // Batch split controls (50 / 100 / 200 questions -> N x 20-question HKICO exams)
  const [batchTotalQuestions, setBatchTotalQuestions] = useState(100);
  const [batchPerExam, setBatchPerExam] = useState(HKICO_STANDARD_QUESTIONS_PER_EXAM);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    done: number;
    total: number;
    currentLabel: string;
    publishedTitles: string[];
  } | null>(null);
  const batchAbortRef = useRef(false);
  const [loadingStaticPdfUrl, setLoadingStaticPdfUrl] = useState<string | null>(null);

  const [quizDraftQuestions, setQuizDraftQuestions] = useState<DocQuizQuestionItem[]>([]);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [quizSourceEngine, setQuizSourceEngine] = useState<'gemini' | 'fallback' | null>(null);
  const [publishingQuiz, setPublishingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const batchSplitPlan = useMemo(
    () =>
      computeExamSplitPlan({
        baseTitle: quizSourceTitle || quizTitle,
        totalTargetQuestions: batchTotalQuestions,
        questionsPerExam: batchPerExam,
        startPage: quizStartPage,
        endPage: quizEndPage,
        totalPages: quizTotalPages,
      }),
    [quizSourceTitle, quizTitle, batchTotalQuestions, batchPerExam, quizStartPage, quizEndPage, quizTotalPages]
  );

  const openAddModal = () => {
    setDocTitle('');
    setDocCategory('practice_sheet');
    setDocScope(isAdmin ? 'subject' : 'class');
    setDocClassId(selectableClasses[0]?.id ?? '');
    setDocSummary('');
    setDocContentText('');
    setDocPreviewImg('');
    setDocPdfPages(null);
    setDocPdfBytes(null);
    setDocPdfFileName('');
    setDocSamplePageImages([]);
    setUploadProgressText(null);
    setAutoGenerateQuiz(true);
    setDocError(null);
    setAddModalOpen(true);
  };

  const handleUploadPdfFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setDocError('Vui lòng chọn tệp định dạng PDF (.pdf).');
      return;
    }
    if (file.size > MAX_STORED_PDF_BYTES) {
      setDocError('Tệp PDF vượt quá giới hạn lưu trữ trực tiếp 10MB. Vui lòng nén PDF nhỏ hơn rồi thử lại.');
      return;
    }
    setDocError(null);
    setExtractingPdf(true);
    try {
      const [rawBuf, extracted] = await Promise.all([
        file.arrayBuffer(),
        extractPdfStudyContent(file, 11_800),
      ]);
      const rawBytes = new Uint8Array(rawBuf);
      if (!docTitle.trim()) {
        setDocTitle(file.name.replace(/\.pdf$/i, '').slice(0, 140));
      }
      setDocPdfBytes(rawBytes);
      setDocPdfFileName(file.name);
      setDocContentText(extracted.text);
      setDocPdfPages(extracted.pageCount);
      setDocSamplePageImages(extracted.samplePageImages);
      if (extracted.previewDataUrl) {
        setDocPreviewImg(extracted.previewDataUrl);
      }
    } catch {
      setDocPdfBytes(null);
      setDocPdfFileName('');
      setDocSamplePageImages([]);
      setDocError('Không thể đọc tệp PDF này. Vui lòng thử tệp khác hoặc dán nội dung văn bản.');
    } finally {
      setExtractingPdf(false);
    }
  };

  const resolveActivePdfBytes = async (
    explicitBytes?: Uint8Array | null,
    resourceId?: string,
    hasStoredPdf?: boolean
  ): Promise<Uint8Array | null> => {
    if (explicitBytes && explicitBytes.byteLength > 0) return explicitBytes;
    if (quizPdfBytes && quizPdfBytes.byteLength > 0) return quizPdfBytes;
    if ((hasStoredPdf ?? quizSourceHasStoredPdf) && (resourceId || quizSourceId)) {
      const loaded = await loadStoredPdfBytes(resourceId || quizSourceId);
      if (loaded.ok) {
        setQuizPdfBytes(loaded.bytes);
        return loaded.bytes;
      }
    }
    return null;
  };

  const triggerAiQuizGeneration = async (params: {
    sourceId: string;
    sourceTitle: string;
    sourceText: string;
    pageImages?: string[];
    pdfBytes?: Uint8Array | null;
    hasStoredPdf?: boolean;
    totalPages?: number;
    startPage?: number;
    endPage?: number;
    initialMode?: 'single' | 'batch';
    suggestedTotalBatchQuestions?: number;
    scope: DocQuizScope;
    classId: string;
    count: number;
    difficulty: 'foundation' | 'intermediate' | 'olympiad';
    skipInitialGenerate?: boolean;
  }) => {
    const safeTotalPages = Math.max(1, Math.round(params.totalPages ?? 1));
    const safeStart = Math.max(
      1,
      Math.min(safeTotalPages, Math.round(params.startPage ?? (safeTotalPages >= 3 ? 2 : 1)))
    );
    const safeEnd = Math.max(safeStart, Math.min(safeTotalPages, Math.round(params.endPage ?? safeTotalPages)));

    setQuizStudioMode(params.initialMode ?? 'single');
    setQuizSourceId(params.sourceId);
    setQuizSourceTitle(params.sourceTitle);
    setQuizSourceText(params.sourceText);
    setQuizPageImages(params.pageImages ?? []);
    if (params.pdfBytes !== undefined) {
      setQuizPdfBytes(params.pdfBytes);
    }
    if (params.hasStoredPdf !== undefined) {
      setQuizSourceHasStoredPdf(params.hasStoredPdf);
    }
    setQuizTotalPages(safeTotalPages);
    setQuizStartPage(safeStart);
    setQuizEndPage(safeEnd);
    setQuizScope(isAdmin ? params.scope : 'class');
    setQuizClassId(params.classId || selectableClasses[0]?.id || '');
    setQuizQuestionCount(params.count);
    setQuizDuration(getRecommendedDurationMinutes(params.count));
    setQuizDifficulty(params.difficulty);
    if (params.suggestedTotalBatchQuestions) {
      setBatchTotalQuestions(params.suggestedTotalBatchQuestions);
    }
    setBatchProgress(null);
    setQuizError(null);
    setQuizModalOpen(true);

    if (params.skipInitialGenerate) {
      setQuizTitle(`Quiz · ${params.sourceTitle}`.slice(0, 180));
      setQuizDraftQuestions([]);
      setQuizSourceEngine(null);
      return;
    }

    setGeneratingQuiz(true);
    try {
      let effectiveText = params.sourceText;
      let effectiveImages = params.pageImages ?? [];
      let partContext = '';

      if (safeTotalPages > 1) {
        partContext = `Trang ${safeStart}–${safeEnd} (tổng ${safeTotalPages} trang)`;
        const pdfBytes = await resolveActivePdfBytes(
          params.pdfBytes,
          params.sourceId,
          params.hasStoredPdf
        );
        if (pdfBytes) {
          const rangeRes = await extractPdfRangeForQuiz({
            pdfBytes,
            startPage: safeStart,
            endPage: safeEnd,
          });
          if (rangeRes.text) effectiveText = rangeRes.text;
          if (rangeRes.samplePageImages.length > 0) effectiveImages = rangeRes.samplePageImages;
        } else {
          effectiveText = sliceExtractedTextForPart({
            fullText: params.sourceText,
            partIndex: 1,
            totalParts: 1,
            startPage: safeStart,
            endPage: safeEnd,
          });
        }
      }

      const res = await generateQuizDraftFromDocument({
        title: params.sourceTitle,
        subject: selectedSubject,
        contentText: effectiveText,
        questionCount: params.count,
        difficulty: params.difficulty,
        pageImages: effectiveImages,
        partContext: partContext || undefined,
      });
      setQuizTitle(
        safeTotalPages > 1
          ? `${params.sourceTitle} (Trang ${safeStart}–${safeEnd})`.slice(0, 180)
          : res.suggestedTitle
      );
      setQuizDuration(res.durationMinutes);
      setQuizDraftQuestions(res.questions);
      setQuizSourceEngine(res.source);
    } catch {
      setQuizError('Không thể sinh câu hỏi lúc này. Vui lòng thử lại.');
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const handleOpenBatchFromStaticPdf = async (pdf: StaticStudyPdfItem) => {
    if (!isAdmin || loadingStaticPdfUrl) return;
    setLoadingStaticPdfUrl(pdf.url);
    try {
      const resp = await fetch(pdf.url);
      if (!resp.ok) {
        setStatusBanner('Không thể tải tệp PDF gốc để tách bộ đề lúc này.');
        return;
      }
      const bytes = new Uint8Array(await resp.arrayBuffer());
      const [pdfjsLib, workerMod] = await Promise.all([
        import('pdfjs-dist'),
        import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
      ]);
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
      }
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(bytes) });
      const pdfDoc = await loadingTask.promise;
      const totalPages = pdfDoc.numPages || 1;
      await loadingTask.destroy().catch(() => undefined);

      // Smart default total question count based on title (50 / 100 / 200)
      const labelLower = pdf.label.toLowerCase();
      const suggestedTotal = labelLower.includes('200')
        ? 200
        : labelLower.includes('100') && !labelLower.includes('51–100') && !labelLower.includes('101–150')
        ? 100
        : labelLower.includes('q01–q50') || labelLower.includes('q51–q100') || labelLower.includes('q101–q150')
        ? 50
        : 60;

      const cleanLabel = pdf.label.replace(/\s*\(PDF\)\s*$/i, '').trim();
      void triggerAiQuizGeneration({
        sourceId: `static_${pdf.url.split('/').pop()?.replace(/\.pdf$/i, '') ?? 'doc'}`,
        sourceTitle: cleanLabel,
        sourceText: `Giáo trình chuẩn HKICO ${cleanLabel} (${totalPages} trang).`,
        pdfBytes: bytes,
        hasStoredPdf: false,
        totalPages,
        startPage: totalPages >= 3 ? 2 : 1,
        endPage: totalPages,
        initialMode: 'batch',
        suggestedTotalBatchQuestions: suggestedTotal,
        scope: 'subject',
        classId: '',
        count: HKICO_STANDARD_QUESTIONS_PER_EXAM,
        difficulty: 'intermediate',
        skipInitialGenerate: true,
      });
    } catch {
      setStatusBanner('Không thể mở tệp PDF này để tách đề. Vui lòng thử lại.');
    } finally {
      setLoadingStaticPdfUrl(null);
    }
  };

  const handleRunBatchSplitPublish = async () => {
    if (batchRunning || !canAuthor) return;
    setQuizError(null);

    const effectiveScope: DocQuizScope = isAdmin ? quizScope : 'class';
    const chosenClass = selectableClasses.find((c) => c.id === quizClassId);
    if (effectiveScope === 'class' && !chosenClass) {
      setQuizError('Vui lòng chọn lớp phụ trách trước khi tách bộ đề.');
      return;
    }

    if (batchSplitPlan.length === 0) {
      setQuizError('Kế hoạch tách đề không hợp lệ. Vui lòng kiểm tra lại số câu và khoảng trang.');
      return;
    }

    batchAbortRef.current = false;
    setBatchRunning(true);
    const createdQuizzes: DocQuizRecord[] = [];
    const publishedTitles: string[] = [];

    try {
      const pdfBytes = await resolveActivePdfBytes();

      for (let i = 0; i < batchSplitPlan.length; i += 1) {
        if (batchAbortRef.current) break;
        const part = batchSplitPlan[i];
        setBatchProgress({
          done: i,
          total: batchSplitPlan.length,
          currentLabel: `Đang soạn ${part.suggestedTitle} (${part.questionCount} câu · ${part.durationMinutes} phút)...`,
          publishedTitles: [...publishedTitles],
        });

        let sliceText = '';
        let sliceImages: string[] = [];

        if (pdfBytes) {
          const rangeRes = await extractPdfRangeForQuiz({
            pdfBytes,
            startPage: part.startPage,
            endPage: part.endPage,
          });
          sliceText = rangeRes.text || quizSourceText;
          sliceImages = rangeRes.samplePageImages;
        } else {
          sliceText = sliceExtractedTextForPart({
            fullText: quizSourceText,
            partIndex: part.partIndex,
            totalParts: part.totalParts,
            startPage: part.startPage,
            endPage: part.endPage,
          });
          sliceImages = quizPageImages;
        }

        const draftRes = await generateQuizDraftFromDocument({
          title: part.suggestedTitle,
          subject: selectedSubject,
          contentText: sliceText,
          questionCount: part.questionCount,
          difficulty: quizDifficulty,
          pageImages: sliceImages,
          partContext: `Đề ${part.partIndex}/${part.totalParts} · ${part.questionRangeLabel}${
            quizTotalPages > 1 ? ` · Trang ${part.startPage}–${part.endPage}` : ''
          }`,
        });

        if (batchAbortRef.current) break;

        const saveRes = await saveDocQuiz({
          input: {
            title: part.suggestedTitle,
            subject: selectedSubject,
            sourceResourceId: quizSourceId,
            sourceResourceTitle: quizSourceTitle,
            scope: effectiveScope,
            classId: effectiveScope === 'class' ? chosenClass?.id ?? '' : '',
            classCode: effectiveScope === 'class' ? chosenClass?.classCode ?? '' : '',
            durationMinutes: part.durationMinutes,
            questions: draftRes.questions,
          },
          authorUid: currentUid,
          authorName: actorName,
          authorRole: isAdmin ? 'superadmin' : 'teacher',
        });

        if (!saveRes.ok) {
          setQuizError(`Dừng tại Đề ${part.partIndex}/${part.totalParts}: ${saveRes.errorVi}`);
          break;
        }

        createdQuizzes.push(saveRes.quiz);
        publishedTitles.push(saveRes.quiz.title);
        setBatchProgress({
          done: i + 1,
          total: batchSplitPlan.length,
          currentLabel: `Đã xuất bản ${i + 1}/${batchSplitPlan.length} đề`,
          publishedTitles: [...publishedTitles],
        });
      }

      if (createdQuizzes.length > 0) {
        const createdIds = new Set(createdQuizzes.map((q) => q.id));
        const nextList = [
          ...createdQuizzes.reverse(),
          ...docQuizzes.filter((q) => !createdIds.has(q.id)),
        ];
        onDocQuizzesChanged?.(nextList);
        onRefreshData?.();
        setStatusBanner(
          `Đã tách và xuất bản thành công ${createdQuizzes.length}/${batchSplitPlan.length} đề (${createdQuizzes.reduce(
            (s, q) => s + q.questions.length,
            0
          )} câu) từ "${quizSourceTitle}" vào Kho đề!`
        );
        if (!batchAbortRef.current && createdQuizzes.length === batchSplitPlan.length) {
          setQuizModalOpen(false);
        }
      }
    } catch {
      setQuizError('Có lỗi kết nối trong quá trình tách bộ đề. Các đề đã tạo trước đó vẫn được lưu an toàn.');
    } finally {
      setBatchRunning(false);
    }
  };

  const handleSaveDocument = async () => {
    if (savingDoc || !canAuthor) return;
    setDocError(null);

    const effectiveScope = isAdmin ? docScope : 'class';
    const chosenClass = selectableClasses.find((c) => c.id === docClassId);
    if (effectiveScope === 'class' && !chosenClass) {
      setDocError(
        isTeacher
          ? 'Bạn chưa có lớp phụ trách nào. Vui lòng tạo lớp hoặc nhờ Quản trị viên gán lớp trước.'
          : 'Vui lòng chọn lớp áp dụng hoặc chuyển phạm vi sang Toàn môn.'
      );
      return;
    }

    const cleanTitle = docTitle.trim();
    const hasAttachedPdf = Boolean(docPdfBytes && docPdfBytes.byteLength > 0);
    const fallbackPdfNote = hasAttachedPdf
      ? `Tài liệu PDF gốc bảo vệ "${cleanTitle}" (${docPdfPages ?? 1} trang, ${(
          (docPdfBytes?.byteLength ?? 0) /
          (1024 * 1024)
        ).toFixed(2)} MB) — mở đọc trực tiếp trong trình xem có watermark.`
      : '';
    const cleanText = docContentText.trim() || docSummary.trim() || fallbackPdfNote;

    if (cleanTitle.length < 3) {
      setDocError('Vui lòng nhập tiêu đề tài liệu (tối thiểu 3 ký tự).');
      return;
    }
    if (!hasAttachedPdf && cleanText.length < 15) {
      setDocError('Vui lòng tải tệp PDF hoặc nhập nội dung tài liệu (tối thiểu 15 ký tự).');
      return;
    }

    setSavingDoc(true);
    setUploadProgressText(hasAttachedPdf ? 'Đang khởi tạo hồ sơ tài liệu...' : null);
    try {
      const expectedChunks = hasAttachedPdf && docPdfBytes
        ? Math.max(1, Math.ceil(docPdfBytes.byteLength / PDF_CHUNK_RAW_BYTES))
        : 0;

      const res = await saveKnowledgeResource({
        input: {
          title: cleanTitle,
          subject: selectedSubject,
          category: docCategory,
          summary: docSummary.trim() || fallbackPdfNote || cleanText.slice(0, 220),
          contentText: cleanText,
          diagramDataUrl: docPreviewImg,
          topics: [],
          scope: effectiveScope,
          classId: effectiveScope === 'class' ? chosenClass?.id ?? '' : '',
          classCode: effectiveScope === 'class' ? chosenClass?.classCode ?? '' : '',
        },
        authorId: actorId || currentUid,
        authorName: actorName,
        authorRole: isAdmin ? 'superadmin' : 'teacher',
        createdByUid: currentUid,
        pdfMeta:
          hasAttachedPdf && docPdfBytes
            ? {
                hasPdfFile: true,
                pdfFileName: docPdfFileName || `${cleanTitle}.pdf`,
                pdfPageCount: docPdfPages ?? 1,
                pdfChunkCount: expectedChunks,
                pdfSizeBytes: docPdfBytes.byteLength,
              }
            : undefined,
      });

      if (!res.ok) {
        setDocError(res.errorVi);
        return;
      }

      if (hasAttachedPdf && docPdfBytes) {
        setUploadProgressText(`Đang tải file PDF gốc lên kho bảo vệ (0/${expectedChunks})...`);
        const uploadRes = await uploadPdfBinaryForResource({
          resourceId: res.id,
          bytes: docPdfBytes,
          onProgress: (done, total) => {
            setUploadProgressText(`Đang tải file PDF gốc lên kho bảo vệ (${done}/${total})...`);
          },
        });
        if (!uploadRes.ok) {
          // Clean up parent metadata doc so we never leave a broken PDF entry
          await deleteKnowledgeResource(res.id).catch(() => undefined);
          setDocError(uploadRes.errorVi);
          return;
        }
      }

      onRefreshData?.();
      setAddModalOpen(false);
      setStatusBanner(
        `Đã thêm ${hasAttachedPdf ? `PDF gốc bảo vệ (${docPdfPages ?? 1} trang) ` : 'tài liệu '}"${cleanTitle}" vào thư viện ${
          effectiveScope === 'subject'
            ? `Kho chung toàn môn ${subjectMeta.label}`
            : `lớp ${chosenClass?.classCode || chosenClass?.className}`
        }.`
      );

      if (autoGenerateQuiz) {
        const isBigPdf = (docPdfPages ?? 1) >= 12;
        void triggerAiQuizGeneration({
          sourceId: res.id,
          sourceTitle: cleanTitle,
          sourceText: cleanText,
          pageImages: docSamplePageImages.length > 0 ? docSamplePageImages : docPreviewImg ? [docPreviewImg] : [],
          pdfBytes: docPdfBytes,
          hasStoredPdf: hasAttachedPdf,
          totalPages: docPdfPages ?? 1,
          initialMode: isBigPdf ? 'batch' : 'single',
          suggestedTotalBatchQuestions: (docPdfPages ?? 1) >= 40 ? 100 : 60,
          scope: effectiveScope,
          classId: effectiveScope === 'class' ? chosenClass?.id ?? '' : '',
          count: isBigPdf ? HKICO_STANDARD_QUESTIONS_PER_EXAM : 8,
          difficulty: 'intermediate',
          skipInitialGenerate: isBigPdf,
        });
      }
    } finally {
      setSavingDoc(false);
      setUploadProgressText(null);
    }
  };

  const handlePublishQuiz = async () => {
    if (publishingQuiz || !canAuthor) return;
    setQuizError(null);

    const effectiveScope: DocQuizScope = isAdmin ? quizScope : 'class';
    const chosenClass = selectableClasses.find((c) => c.id === quizClassId);
    if (effectiveScope === 'class' && !chosenClass) {
      setQuizError('Vui lòng chọn lớp phụ trách để xuất bản bộ đề Quiz.');
      return;
    }

    setPublishingQuiz(true);
    try {
      const res = await saveDocQuiz({
        input: {
          title: quizTitle,
          subject: selectedSubject,
          sourceResourceId: quizSourceId,
          sourceResourceTitle: quizSourceTitle,
          scope: effectiveScope,
          classId: effectiveScope === 'class' ? chosenClass?.id ?? '' : '',
          classCode: effectiveScope === 'class' ? chosenClass?.classCode ?? '' : '',
          durationMinutes: quizDuration,
          questions: quizDraftQuestions,
        },
        authorUid: currentUid,
        authorName: actorName,
        authorRole: isAdmin ? 'superadmin' : 'teacher',
      });

      if (!res.ok) {
        setQuizError(res.errorVi);
        return;
      }

      const nextList = [res.quiz, ...docQuizzes.filter((q) => q.id !== res.quiz.id)];
      onDocQuizzesChanged?.(nextList);
      onRefreshData?.();
      setQuizModalOpen(false);
      setStatusBanner(
        `Đã xuất bản đề Quiz "${res.quiz.title}" (${res.quiz.questions.length} câu) — học sinh có thể làm ngay tại mục Tài liệu và Kho đề!`
      );
    } finally {
      setPublishingQuiz(false);
    }
  };

  const handleLaunchQuiz = (quiz: DocQuizRecord, mode: ExamMode) => {
    const payload = buildDocQuizLaunchPayload(quiz, mode);
    onStartCustomExam(payload);
  };

  const handleDeleteResource = async (resItem: TeacherKnowledgeResource) => {
    if (!window.confirm(`Xóa tài liệu "${resItem.title}" khỏi thư viện?`)) return;
    const result = await deleteKnowledgeResource(resItem.id);
    if (result.ok) {
      onRefreshData?.();
      setStatusBanner(`Đã xóa tài liệu "${resItem.title}".`);
    }
  };

  const handleDeleteQuiz = async (quiz: DocQuizRecord) => {
    if (!window.confirm(`Xóa bộ Quiz "${quiz.title}" khỏi Kho đề?`)) return;
    const result = await deleteDocQuiz(quiz.id);
    if (result.ok) {
      onDocQuizzesChanged?.(docQuizzes.filter((q) => q.id !== quiz.id));
      setStatusBanner(`Đã xóa bộ Quiz "${quiz.title}".`);
    }
  };

  const updateDraftQuestion = (
    idx: number,
    updater: (prev: DocQuizQuestionItem) => DocQuizQuestionItem
  ) => {
    setQuizDraftQuestions((prev) => prev.map((q, i) => (i === idx ? updater(q) : q)));
  };

  const totalDocsCount = studyPdfs.length + subjectResources.length;

  return (
    <div className="space-y-5">
      {statusBanner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-900 flex items-center justify-between gap-2">
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            aria-label="Đóng thông báo"
            className="p-1 rounded-lg hover:bg-emerald-100 text-emerald-800 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* MAIN LIBRARY CONTAINER */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-0.5">
            <h2 className="text-base font-extrabold text-[#0B2242] flex items-center gap-2">
              <ShieldCheck className="h-4.5 w-4.5 text-blue-700" aria-hidden="true" />
              Thư viện Tài liệu Bảo vệ {subjectMeta.label} ({totalDocsCount} tài liệu)
            </h2>
            <p className="text-xs text-slate-500">
              {canAuthor
                ? isAdmin
                  ? 'Admin có thể tải tài liệu vào Kho chung toàn môn và tự động sinh đề Quiz bằng AI.'
                  : 'Giáo viên có thể tải tài liệu cho lớp phụ trách và tự động sinh đề Quiz ngay trong 1 phút.'
                : 'Ấn vào tài liệu để đọc trực tiếp hoặc làm ngay bộ Quiz đi kèm.'}
            </p>
          </div>

          {canAuthor && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] hover:bg-[#13427A] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Thêm tài liệu &amp; Tạo Quiz
            </button>
          )}
        </div>

        {/* 1. Core Protected PDFs */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Giáo trình chuẩn hệ thống ({studyPdfs.length})
            </h3>
            <span className="text-[11px] text-slate-400">Ấn vào tài liệu để mở đọc trực tiếp</span>
          </div>

          {studyPdfs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
              Chưa có tài liệu gốc cho môn {subjectMeta.label}.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {studyPdfs.map((pdf) => (
                <div
                  key={pdf.url}
                  className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm font-semibold text-slate-800 hover:border-blue-400 hover:bg-blue-50/40 transition-colors shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => onOpenStudyDoc?.(pdf.url, pdf.label, undefined, selectedSubject)}
                    className="flex items-start justify-between gap-2.5 text-left cursor-pointer"
                  >
                    <span className="flex items-start gap-2 min-w-0">
                      <FileText className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="leading-snug">{pdf.label}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0 mt-0.5">
                      {pdf.badge && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                            pdf.badge === 'Mới thêm'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {pdf.badge}
                        </span>
                      )}
                      <Lock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                    </span>
                  </button>
                  {isAdmin && (
                    <div className="flex items-center justify-end border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        disabled={loadingStaticPdfUrl !== null}
                        onClick={() => void handleOpenBatchFromStaticPdf(pdf)}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-900 cursor-pointer disabled:opacity-60"
                      >
                        {loadingStaticPdfUrl === pdf.url ? (
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <Layers className="h-3 w-3" aria-hidden="true" />
                        )}
                        {loadingStaticPdfUrl === pdf.url ? 'Đang nạp PDF...' : 'Tách bộ đề 20 câu'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 2. Uploaded Teacher / Admin Study Documents */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Tài liệu bổ sung &amp; Phiếu bài tập ({subjectResources.length})
            </h3>
            {canAuthor && (
              <button
                type="button"
                onClick={openAddModal}
                className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
              >
                + Tải thêm PDF / Ghi chú
              </button>
            )}
          </div>

          {subjectResources.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center space-y-2">
              <p className="text-xs font-semibold text-slate-600">
                Chưa có tài liệu bổ sung nào cho môn {subjectMeta.label}.
              </p>
              {canAuthor && (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:border-sky-400 px-3 py-1.5 text-xs font-bold text-[#0B2242] cursor-pointer"
                >
                  <FileUp className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                  Tải tài liệu đầu tiên &amp; sinh Quiz AI
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {subjectResources.map((resItem) => {
                const linkedQuiz = quizBySourceId.get(resItem.id);
                const canDelete = isAdmin || resItem.createdByUid === currentUid;

                return (
                  <article
                    key={resItem.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                            {CATEGORY_LABELS[resItem.category] ?? 'Tài liệu'}
                          </span>
                          {resItem.hasPdfFile && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                              PDF gốc · {resItem.pdfPageCount || 1} trang
                            </span>
                          )}
                        </div>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                            resItem.scope === 'subject'
                              ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {resItem.scope === 'subject'
                            ? 'Kho chung toàn môn'
                            : `Lớp ${resItem.classCode || 'phụ trách'}`}
                        </span>
                      </div>

                      <h4 className="text-sm font-extrabold text-[#0B2242] leading-snug">
                        {resItem.title}
                      </h4>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {resItem.summary || resItem.contentText}
                      </p>
                      <div className="text-[11px] text-slate-400">
                        Đăng bởi: <strong className="text-slate-600">{resItem.authorName || 'Giáo viên'}</strong>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                      {resItem.hasPdfFile && onOpenStudyDoc ? (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenStudyDoc(
                              buildFirestorePdfRef(resItem.id),
                              resItem.title,
                              1,
                              selectedSubject
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0B2242] hover:bg-[#13427A] px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                          Đọc PDF bảo vệ
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setReadingResource(resItem)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                          Đọc
                        </button>
                      )}

                      {resItem.hasPdfFile && (
                        <button
                          type="button"
                          onClick={() => setReadingResource(resItem)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                          Tóm tắt
                        </button>
                      )}

                      {linkedQuiz && (
                        <button
                          type="button"
                          onClick={() => handleLaunchQuiz(linkedQuiz, 'practice')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                          Làm Quiz ({linkedQuiz.questions.length} câu)
                        </button>
                      )}

                      {canAuthor && (
                        <button
                          type="button"
                          onClick={() =>
                            void triggerAiQuizGeneration({
                              sourceId: resItem.id,
                              sourceTitle: resItem.title,
                              sourceText: resItem.contentText || resItem.summary,
                              pageImages: resItem.diagramDataUrl ? [resItem.diagramDataUrl] : [],
                              pdfBytes: null,
                              hasStoredPdf: Boolean(resItem.hasPdfFile),
                              totalPages: resItem.pdfPageCount || 1,
                              initialMode: (resItem.pdfPageCount || 1) >= 12 ? 'batch' : 'single',
                              suggestedTotalBatchQuestions:
                                (resItem.pdfPageCount || 1) >= 40 ? 100 : 60,
                              scope: resItem.scope === 'subject' && isAdmin ? 'subject' : 'class',
                              classId: resItem.classId || selectableClasses[0]?.id || '',
                              count:
                                (resItem.pdfPageCount || 1) >= 12
                                  ? HKICO_STANDARD_QUESTIONS_PER_EXAM
                                  : 8,
                              difficulty: 'intermediate',
                              skipInitialGenerate: (resItem.pdfPageCount || 1) >= 12,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 px-2.5 py-1.5 text-xs font-bold text-sky-900 cursor-pointer"
                        >
                          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                          {linkedQuiz ? 'Tạo thêm / Tách đề' : 'Tạo Quiz AI'}
                        </button>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteResource(resItem)}
                          title="Xóa tài liệu"
                          aria-label={`Xóa tài liệu ${resItem.title}`}
                          className="ml-auto p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Published Document Quizzes List */}
        {subjectQuizzes.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Bộ Đề Quiz đã tạo từ Tài liệu ({subjectQuizzes.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {subjectQuizzes.map((quiz) => {
                const canDeleteQuiz = isAdmin || quiz.authorUid === currentUid;
                return (
                  <div
                    key={quiz.id}
                    className="rounded-xl border border-slate-200 bg-[#F6F8FB]/70 p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-[#0B2242] px-2 py-0.5 text-[10px] font-bold text-sky-200">
                          {quiz.questions.length === 20 ? 'Đề Chuẩn HKICO' : 'Quiz Tài liệu'}
                        </span>
                        <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          {quiz.scope === 'subject'
                            ? 'Toàn môn'
                            : `Lớp ${quiz.classCode || 'phụ trách'}`}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-slate-500 tabular-nums">
                          {quiz.questions.length} câu · {quiz.durationMinutes} phút
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-[#0B2242] leading-snug">
                        {quiz.title}
                      </div>
                      {quiz.sourceResourceTitle && (
                        <div className="text-[11px] text-slate-500 truncate">
                          Nguồn: {quiz.sourceResourceTitle}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLaunchQuiz(quiz, 'practice')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0B2242] hover:bg-[#13427A] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                        Luyện tập
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLaunchQuiz(quiz, 'mock')}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        <Clock className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                        Thi giờ
                      </button>
                      {canDeleteQuiz && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteQuiz(quiz)}
                          aria-label={`Xóa Quiz ${quiz.title}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* MODAL A: READER FOR UPLOADED RESOURCE */}
      {readingResource && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="read-res-title"
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReadingResource(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[86vh] rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-sky-700">
                  {CATEGORY_LABELS[readingResource.category]} · {subjectMeta.label}
                </span>
                <h3 id="read-res-title" className="text-base font-extrabold text-[#0B2242] truncate">
                  {readingResource.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReadingResource(null)}
                aria-label="Đóng tài liệu"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {readingResource.diagramDataUrl && (
                <img
                  src={readingResource.diagramDataUrl}
                  alt={`Trang bìa ${readingResource.title}`}
                  className="max-h-72 mx-auto rounded-xl border border-slate-200 object-contain"
                />
              )}
              <div className="whitespace-pre-wrap text-sm text-slate-800 leading-relaxed max-w-3xl">
                {readingResource.contentText || readingResource.summary}
              </div>
            </div>
            <div className="shrink-0 px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500">
                Tác giả: <strong>{readingResource.authorName}</strong>
              </span>
              <div className="flex items-center gap-2">
                {readingResource.hasPdfFile && onOpenStudyDoc && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = readingResource;
                      setReadingResource(null);
                      onOpenStudyDoc(
                        buildFirestorePdfRef(target.id),
                        target.title,
                        1,
                        selectedSubject
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] hover:bg-[#13427A] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                    Mở PDF gốc bảo vệ ({readingResource.pdfPageCount || 1} trang)
                  </button>
                )}
                {quizBySourceId.get(readingResource.id) && (
                  <button
                    type="button"
                    onClick={() => {
                      const q = quizBySourceId.get(readingResource.id)!;
                      setReadingResource(null);
                      handleLaunchQuiz(q, 'practice');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    Làm Quiz từ tài liệu này
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReadingResource(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL B: ADD DOCUMENT (PDF UPLOAD OR TEXT) */}
      {addModalOpen && canAuthor && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-doc-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl max-h-[88vh] rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden">
            <div className="shrink-0 px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 id="add-doc-modal-title" className="text-base font-extrabold text-[#0B2242]">
                  Thêm tài liệu mới · Môn {subjectMeta.label}
                </h3>
                <p className="text-xs text-slate-500">
                  {isAdmin
                    ? 'Quản trị viên có thể xuất bản cho Toàn môn hoặc 1 Lớp cụ thể.'
                    : 'Giáo viên tải tài liệu bổ trợ cho Lớp phụ trách và tự động tạo Quiz.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Đóng hộp thoại thêm tài liệu"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Quick PDF Upload */}
              <div className="rounded-xl border border-dashed border-sky-300 bg-sky-50/50 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-[#0B2242]">
                    Tải file PDF gốc nhiều trang (giữ nguyên hình khối Scratch/Blockly &amp; bảo vệ watermark)
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {docPdfPages && docPdfBytes
                      ? `Đã nạp file gốc ${docPdfFileName} · ${docPdfPages} trang (${(
                          docPdfBytes.byteLength /
                          (1024 * 1024)
                        ).toFixed(2)} MB) · ${docSamplePageImages.length} ảnh trang mẫu cho AI Vision.`
                      : 'Hỗ trợ PDF sách bài tập nhiều hình khối, giáo án, đề cương HKICO (tối đa 10MB).'}
                  </p>
                </div>
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={handleUploadPdfFile}
                />
                <button
                  type="button"
                  disabled={extractingPdf}
                  onClick={() => pdfInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-sky-300 hover:bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-900 cursor-pointer disabled:opacity-60"
                >
                  {extractingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {extractingPdf ? 'Đang trích xuất...' : 'Chọn file PDF'}
                </button>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="doc-title-input"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    Tiêu đề tài liệu <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="doc-title-input"
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Ví dụ: Phiếu ôn tập Vòng lặp & Biến số Tuần 4"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="doc-cat-select"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    Phân loại
                  </label>
                  <select
                    id="doc-cat-select"
                    value={docCategory}
                    onChange={(e) => setDocCategory(e.target.value as KnowledgeResourceCategory)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="doc-scope-select"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    Phạm vi áp dụng
                  </label>
                  {isAdmin ? (
                    <select
                      id="doc-scope-select"
                      value={docScope}
                      onChange={(e) => setDocScope(e.target.value as DocQuizScope)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                    >
                      <option value="subject">Toàn môn {subjectMeta.label} (Kho chung)</option>
                      <option value="class">Riêng 1 lớp học</option>
                    </select>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                      Riêng Lớp phụ trách (Giáo viên)
                    </div>
                  )}
                </div>

                {(docScope === 'class' || isTeacher) && (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="doc-class-select"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      Chọn lớp học <span className="text-rose-600">*</span>
                    </label>
                    <select
                      id="doc-class-select"
                      value={docClassId}
                      onChange={(e) => setDocClassId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                    >
                      <option value="">-- Chọn lớp --</option>
                      {selectableClasses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.className} ({c.classCode})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label
                    htmlFor="doc-content-textarea"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    Nội dung tóm tắt / văn bản trích xuất{' '}
                    {docPdfBytes ? (
                      <span className="font-normal text-slate-500">(tùy chọn — đã đính kèm file PDF gốc)</span>
                    ) : (
                      <span className="text-rose-600">*</span>
                    )}
                  </label>
                  <textarea
                    id="doc-content-textarea"
                    rows={5}
                    value={docContentText}
                    onChange={(e) => setDocContentText(e.target.value)}
                    placeholder="Nội dung tự động điền khi tải PDF, hoặc bạn dán thêm ghi chú trọng tâm để AI sinh Quiz sát hơn..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoGenerateQuiz}
                  onChange={(e) => setAutoGenerateQuiz(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-emerald-400 text-[#0B2242]"
                />
                <span className="text-xs text-emerald-950 leading-relaxed">
                  <strong>Tự động tạo bộ Quiz trắc nghiệm bằng AI ngay sau khi lưu</strong> — hệ thống sinh nháp 8 câu hỏi chuẩn HKICO để bạn xem trước, chỉnh nhanh và đẩy thẳng vào Kho đề.
                </span>
              </label>

              {uploadProgressText && (
                <div className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-900 flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                  <span>{uploadProgressText}</span>
                </div>
              )}

              {docError && (
                <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800">
                  {docError}
                </div>
              )}
            </div>

            <div className="shrink-0 px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={savingDoc}
                onClick={() => setAddModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={savingDoc || extractingPdf}
                onClick={() => void handleSaveDocument()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] hover:bg-[#13427A] disabled:opacity-60 px-4 py-2 text-xs font-extrabold text-white cursor-pointer"
              >
                {savingDoc && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                {savingDoc
                  ? uploadProgressText
                    ? 'Đang tải PDF...'
                    : 'Đang lưu...'
                  : autoGenerateQuiz
                  ? 'Lưu tài liệu & Tạo Quiz AI'
                  : 'Lưu tài liệu'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL C: AI QUIZ GENERATOR, PREVIEW & EDITOR */}
      {quizModalOpen && canAuthor && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quiz-studio-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-4xl max-h-[90vh] rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden">
            <div className="shrink-0 px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 id="quiz-studio-modal-title" className="text-base font-extrabold text-[#0B2242]">
                  Studio Tạo Đề &amp; Tách Bộ Đề HKICO từ Tài liệu
                </h3>
                <p className="text-xs text-slate-500 truncate">
                  Nguồn: <strong>{quizSourceTitle}</strong>
                  {quizTotalPages > 1 ? ` · ${quizTotalPages} trang PDF` : ''}
                  {quizSourceEngine === 'gemini'
                    ? ' · Sinh bằng Gemini AI'
                    : quizSourceEngine === 'fallback'
                    ? ' · Bộ nháp tiêu chuẩn (có thể sửa trực tiếp)'
                    : ''}
                </p>
              </div>
              <button
                type="button"
                disabled={publishingQuiz || batchRunning}
                onClick={() => setQuizModalOpen(false)}
                aria-label="Đóng trình tạo Quiz"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Mode Switcher Tabs: Single Exam vs Multi-Exam Batch Split (20 Qs/exam) */}
            <div className="shrink-0 px-5 pt-3 pb-2 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
              <div role="tablist" aria-label="Chế độ tạo đề" className="inline-flex rounded-xl border border-slate-200 bg-white p-1 gap-1">
                <button
                  type="button"
                  role="tab"
                  aria-selected={quizStudioMode === 'single'}
                  disabled={batchRunning}
                  onClick={() => setQuizStudioMode('single')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                    quizStudioMode === 'single'
                      ? 'bg-[#0B2242] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  1 Đề đơn (5–20 câu)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={quizStudioMode === 'batch'}
                  disabled={batchRunning}
                  onClick={() => setQuizStudioMode('batch')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                    quizStudioMode === 'batch'
                      ? 'bg-[#0B2242] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Tách bộ nhiều đề (Chuẩn 20 câu/đề)
                </button>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                Chuẩn hệ thống HKICO: <strong className="text-[#0B2242]">20 câu · 60 phút · thang 100 điểm</strong>
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {quizStudioMode === 'batch' ? (
                <div className="space-y-4">
                  {/* Presets for 50 / 100 / 200 questions */}
                  <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#0B2242]">
                          Chọn nhanh quy mô tài liệu để tự động tách theo chuẩn 20 câu / đề
                        </p>
                        <p className="text-[11px] text-slate-600">
                          Hệ thống tự chia đều khoảng trang PDF cho từng đề để không bị cắt cụt hay trùng lặp câu hỏi.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[
                          { label: '50 câu → 3 đề', total: 50 },
                          { label: '100 câu → 5 đề × 20', total: 100 },
                          { label: '200 câu → 10 đề × 20', total: 200 },
                        ].map((preset) => (
                          <button
                            key={preset.total}
                            type="button"
                            disabled={batchRunning}
                            onClick={() => {
                              setBatchTotalQuestions(preset.total);
                              setBatchPerExam(HKICO_STANDARD_QUESTIONS_PER_EXAM);
                            }}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                              batchTotalQuestions === preset.total &&
                              batchPerExam === HKICO_STANDARD_QUESTIONS_PER_EXAM
                                ? 'border-[#0B2242] bg-[#0B2242] text-white'
                                : 'border-sky-200 bg-white text-sky-900 hover:bg-sky-100'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-1">
                      <div>
                        <label htmlFor="batch-total-input" className="block text-[11px] font-bold text-slate-700 mb-1">
                          Tổng số câu mục tiêu
                        </label>
                        <input
                          id="batch-total-input"
                          type="number"
                          min={20}
                          max={200}
                          step={10}
                          disabled={batchRunning}
                          value={batchTotalQuestions}
                          onChange={(e) =>
                            setBatchTotalQuestions(Math.max(20, Math.min(200, Number(e.target.value) || 20)))
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-sm font-bold text-slate-900 tabular-nums"
                        />
                      </div>

                      <div>
                        <label htmlFor="batch-per-exam-select" className="block text-[11px] font-bold text-slate-700 mb-1">
                          Số câu mỗi đề
                        </label>
                        <select
                          id="batch-per-exam-select"
                          disabled={batchRunning}
                          value={batchPerExam}
                          onChange={(e) => setBatchPerExam(Number(e.target.value))}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900"
                        >
                          <option value={20}>20 câu · 60 phút (Chuẩn HKICO)</option>
                          <option value={15}>15 câu · 30 phút</option>
                          <option value={10}>10 câu · 20 phút</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="batch-diff-select" className="block text-[11px] font-bold text-slate-700 mb-1">
                          Độ khó bộ đề
                        </label>
                        <select
                          id="batch-diff-select"
                          disabled={batchRunning}
                          value={quizDifficulty}
                          onChange={(e) =>
                            setQuizDifficulty(e.target.value as 'foundation' | 'intermediate' | 'olympiad')
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                        >
                          <option value="foundation">Cơ bản</option>
                          <option value="intermediate">Trung bình</option>
                          <option value="olympiad">Nâng cao HKICO</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="batch-scope-select" className="block text-[11px] font-bold text-slate-700 mb-1">
                          Phạm vi xuất bản
                        </label>
                        {isAdmin ? (
                          <select
                            id="batch-scope-select"
                            disabled={batchRunning}
                            value={quizScope}
                            onChange={(e) => setQuizScope(e.target.value as DocQuizScope)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                          >
                            <option value="subject">Kho chung Toàn môn</option>
                            <option value="class">Riêng 1 lớp</option>
                          </select>
                        ) : (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900">
                            Lớp phụ trách
                          </div>
                        )}
                      </div>

                      {(quizScope === 'class' || isTeacher) && (
                        <div className="sm:col-span-2">
                          <label htmlFor="batch-class-select" className="block text-[11px] font-bold text-slate-700 mb-1">
                            Lớp nhận bộ đề
                          </label>
                          <select
                            id="batch-class-select"
                            disabled={batchRunning}
                            value={quizClassId}
                            onChange={(e) => setQuizClassId(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                          >
                            <option value="">-- Chọn lớp --</option>
                            {selectableClasses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.className} ({c.classCode})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {quizTotalPages > 1 && (
                        <>
                          <div>
                            <label htmlFor="batch-start-page" className="block text-[11px] font-bold text-slate-700 mb-1">
                              Từ trang PDF (1–{quizTotalPages})
                            </label>
                            <input
                              id="batch-start-page"
                              type="number"
                              min={1}
                              max={quizTotalPages}
                              disabled={batchRunning}
                              value={quizStartPage}
                              onChange={(e) => {
                                const v = Math.max(1, Math.min(quizTotalPages, Number(e.target.value) || 1));
                                setQuizStartPage(v);
                                if (v > quizEndPage) setQuizEndPage(v);
                              }}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-sm font-bold text-slate-900 tabular-nums"
                            />
                          </div>
                          <div>
                            <label htmlFor="batch-end-page" className="block text-[11px] font-bold text-slate-700 mb-1">
                              Đến trang PDF (1–{quizTotalPages})
                            </label>
                            <input
                              id="batch-end-page"
                              type="number"
                              min={quizStartPage}
                              max={quizTotalPages}
                              disabled={batchRunning}
                              value={quizEndPage}
                              onChange={(e) => {
                                const v = Math.max(quizStartPage, Math.min(quizTotalPages, Number(e.target.value) || quizTotalPages));
                                setQuizEndPage(v);
                              }}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-sm font-bold text-slate-900 tabular-nums"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Live Batch Progress */}
                  {batchProgress && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-emerald-950">
                        <span className="inline-flex items-center gap-2">
                          {batchRunning && <Loader2 className="h-4 w-4 animate-spin text-emerald-700" aria-hidden="true" />}
                          {batchProgress.currentLabel}
                        </span>
                        <span className="font-mono tabular-nums">
                          {batchProgress.done}/{batchProgress.total} đề
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-emerald-200/80 overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 transition-[width] duration-300"
                          style={{
                            width: `${Math.round((batchProgress.done / Math.max(1, batchProgress.total)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Preview Table of Split Plan */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Lộ trình tách thành {batchSplitPlan.length} đề (Tổng {batchSplitPlan.reduce((s, p) => s + p.questionCount, 0)} câu)
                      </h4>
                      <span className="text-[11px] text-slate-500">
                        Mỗi đề 20 câu tự áp dụng thang chấm HKICO (+4 / -1 / +20 nền)
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {batchSplitPlan.map((part) => {
                        const isDone = batchProgress && part.partIndex <= batchProgress.done;
                        return (
                          <div
                            key={part.partIndex}
                            className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                              isDone
                                ? 'border-emerald-300 bg-emerald-50/70'
                                : 'border-slate-200 bg-white'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#0B2242] leading-snug">
                                {part.suggestedTitle}
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                                {part.questionCount} câu · {part.durationMinutes} phút
                                {quizTotalPages > 1 ? ` · Trang ${part.startPage}–${part.endPage}` : ''}
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                isDone
                                  ? 'bg-emerald-600 text-white'
                                  : part.questionCount === 20
                                  ? 'bg-[#0B2242] text-sky-200'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {isDone ? 'Đã xuất bản' : part.questionCount === 20 ? 'Chuẩn HKICO' : 'Đề ngắn'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Quiz Meta Controls (Single Exam Mode) */}
                  <div className="rounded-xl border border-slate-200 bg-[#F6F8FB] p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="sm:col-span-2">
                      <label htmlFor="quiz-title-input" className="block text-[11px] font-bold text-slate-700 mb-1">
                        Tên Đề Quiz hiển thị trong Kho đề
                      </label>
                      <input
                        id="quiz-title-input"
                        type="text"
                        value={quizTitle}
                        onChange={(e) => setQuizTitle(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-sky-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="quiz-count-select" className="block text-[11px] font-bold text-slate-700 mb-1">
                        Số câu hỏi
                      </label>
                      <select
                        id="quiz-count-select"
                        value={quizQuestionCount}
                        onChange={(e) => {
                          const nextCount = Number(e.target.value);
                          setQuizQuestionCount(nextCount);
                          setQuizDuration(getRecommendedDurationMinutes(nextCount));
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                      >
                        {[5, 8, 10, 15, 20].map((n) => (
                          <option key={n} value={n}>
                            {n === 20 ? '20 câu (Chuẩn HKICO)' : `${n} câu`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="quiz-dur-select" className="block text-[11px] font-bold text-slate-700 mb-1">
                        Thời lượng
                      </label>
                      <select
                        id="quiz-dur-select"
                        value={quizDuration}
                        onChange={(e) => setQuizDuration(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                      >
                        {[10, 15, 20, 30, 45, 60].map((m) => (
                          <option key={m} value={m}>
                            {m === 60 ? '60 phút (Chuẩn HKICO)' : `${m} phút`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="quiz-diff-select" className="block text-[11px] font-bold text-slate-700 mb-1">
                        Độ khó
                      </label>
                      <select
                        id="quiz-diff-select"
                        value={quizDifficulty}
                        onChange={(e) =>
                          setQuizDifficulty(e.target.value as 'foundation' | 'intermediate' | 'olympiad')
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                      >
                        <option value="foundation">Cơ bản</option>
                        <option value="intermediate">Trung bình</option>
                        <option value="olympiad">Nâng cao HKICO</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="quiz-scope-select" className="block text-[11px] font-bold text-slate-700 mb-1">
                        Phạm vi xuất bản
                      </label>
                      {isAdmin ? (
                        <select
                          id="quiz-scope-select"
                          value={quizScope}
                          onChange={(e) => setQuizScope(e.target.value as DocQuizScope)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                        >
                          <option value="subject">Kho chung Toàn môn</option>
                          <option value="class">Riêng 1 lớp</option>
                        </select>
                      ) : (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900">
                          Lớp phụ trách
                        </div>
                      )}
                    </div>

                    {(quizScope === 'class' || isTeacher) && (
                      <div>
                        <label htmlFor="quiz-class-select" className="block text-[11px] font-bold text-slate-700 mb-1">
                          Lớp nhận đề
                        </label>
                        <select
                          id="quiz-class-select"
                          value={quizClassId}
                          onChange={(e) => setQuizClassId(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                        >
                          <option value="">-- Chọn lớp --</option>
                          {selectableClasses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.className} ({c.classCode})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {quizTotalPages > 1 && (
                      <>
                        <div>
                          <label htmlFor="single-start-page" className="block text-[11px] font-bold text-slate-700 mb-1">
                            Từ trang PDF (1–{quizTotalPages})
                          </label>
                          <input
                            id="single-start-page"
                            type="number"
                            min={1}
                            max={quizTotalPages}
                            value={quizStartPage}
                            onChange={(e) => {
                              const v = Math.max(1, Math.min(quizTotalPages, Number(e.target.value) || 1));
                              setQuizStartPage(v);
                              if (v > quizEndPage) setQuizEndPage(v);
                            }}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-sm font-bold text-slate-900 tabular-nums"
                          />
                        </div>
                        <div>
                          <label htmlFor="single-end-page" className="block text-[11px] font-bold text-slate-700 mb-1">
                            Đến trang PDF (1–{quizTotalPages})
                          </label>
                          <input
                            id="single-end-page"
                            type="number"
                            min={quizStartPage}
                            max={quizTotalPages}
                            value={quizEndPage}
                            onChange={(e) => {
                              const v = Math.max(quizStartPage, Math.min(quizTotalPages, Number(e.target.value) || quizTotalPages));
                              setQuizEndPage(v);
                            }}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-sm font-bold text-slate-900 tabular-nums"
                          />
                        </div>
                      </>
                    )}

                    <div className="flex items-end">
                      <button
                        type="button"
                        disabled={generatingQuiz}
                        onClick={() =>
                          void triggerAiQuizGeneration({
                            sourceId: quizSourceId,
                            sourceTitle: quizSourceTitle,
                            sourceText: quizSourceText,
                            pageImages: quizPageImages,
                            totalPages: quizTotalPages,
                            startPage: quizStartPage,
                            endPage: quizEndPage,
                            initialMode: 'single',
                            scope: quizScope,
                            classId: quizClassId,
                            count: quizQuestionCount,
                            difficulty: quizDifficulty,
                          })
                        }
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 text-xs font-extrabold text-sky-900 cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${generatingQuiz ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        {generatingQuiz
                          ? 'Đang sinh câu hỏi...'
                          : quizDraftQuestions.length === 0
                          ? `Sinh ${quizQuestionCount} câu bằng AI`
                          : 'Sinh lại bằng AI'}
                      </button>
                    </div>
                  </div>

                  {/* Editable Questions Draft */}
                  {generatingQuiz ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-2 text-sm text-slate-600">
                      <Loader2 className="h-6 w-6 animate-spin text-sky-600" aria-hidden="true" />
                      <p className="font-bold text-[#0B2242]">
                        AI đang phân tích tài liệu &amp; soạn {quizQuestionCount} câu hỏi trắc nghiệm...
                      </p>
                    </div>
                  ) : quizDraftQuestions.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-10 px-4 text-center space-y-2">
                      <p className="text-xs font-semibold text-slate-600">
                        Chọn số câu (gợi ý <strong>20 câu · 60 phút</strong> chuẩn HKICO) và khoảng trang PDF rồi bấm <strong>Sinh câu hỏi bằng AI</strong>.
                      </p>
                    </div>
                  ) : (
                <div className="space-y-3.5">
                  {quizDraftQuestions.map((q, idx) => (
                    <div
                      key={`${q.id}-${idx}`}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-[#0B2242] px-2.5 py-0.5 font-mono text-xs font-extrabold text-white">
                          Câu {idx + 1}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-slate-500">Đáp án đúng:</span>
                          {(['A', 'B', 'C', 'D'] as const).map((ltr) => (
                            <button
                              key={ltr}
                              type="button"
                              onClick={() =>
                                updateDraftQuestion(idx, (prev) => ({
                                  ...prev,
                                  correctAnswer: ltr,
                                }))
                              }
                              className={`h-7 w-7 rounded-lg font-mono text-xs font-extrabold border transition-colors cursor-pointer ${
                                q.correctAnswer === ltr
                                  ? 'border-emerald-600 bg-emerald-600 text-white'
                                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                              }`}
                            >
                              {ltr}
                            </button>
                          ))}
                          {quizDraftQuestions.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setQuizDraftQuestions((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label={`Xóa câu ${idx + 1}`}
                              className="p-1 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        value={q.prompt}
                        onChange={(e) =>
                          updateDraftQuestion(idx, (prev) => ({ ...prev, prompt: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 focus:border-sky-500 focus:outline-none"
                      />

                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => (
                          <div
                            key={opt.letter}
                            className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${
                              q.correctAnswer === opt.letter
                                ? 'border-emerald-300 bg-emerald-50/50'
                                : 'border-slate-200 bg-slate-50/50'
                            }`}
                          >
                            <span className="font-mono text-xs font-extrabold text-[#0B2242] shrink-0">
                              {opt.letter}.
                            </span>
                            <input
                              type="text"
                              value={opt.text}
                              onChange={(e) =>
                                updateDraftQuestion(idx, (prev) => ({
                                  ...prev,
                                  options: prev.options.map((o, j) =>
                                    j === optIdx ? { ...o, text: e.target.value } : o
                                  ),
                                }))
                              }
                              className="min-w-0 flex-1 bg-transparent text-xs text-slate-800 focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>

                      <input
                        type="text"
                        value={q.explanationVi}
                        onChange={(e) =>
                          updateDraftQuestion(idx, (prev) => ({
                            ...prev,
                            explanationVi: e.target.value,
                          }))
                        }
                        placeholder="Giải thích đáp án ngắn gọn..."
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-sky-500 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
                  )}
                </>
              )}

              {quizError && (
                <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800">
                  {quizError}
                </div>
              )}
            </div>

            <div className="shrink-0 px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              {quizStudioMode === 'batch' ? (
                <>
                  <span className="text-xs font-semibold text-slate-600 tabular-nums">
                    Sẽ tạo <strong>{batchSplitPlan.length} đề</strong> ({batchSplitPlan.reduce((s, p) => s + p.questionCount, 0)} câu) vào mục Tài liệu &amp; Kho đề
                  </span>
                  <div className="flex items-center gap-2">
                    {batchRunning ? (
                      <button
                        type="button"
                        onClick={() => {
                          batchAbortRef.current = true;
                        }}
                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100 cursor-pointer"
                      >
                        Dừng sau đề hiện tại
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setQuizModalOpen(false)}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Đóng
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={batchRunning || batchSplitPlan.length === 0}
                      onClick={() => void handleRunBatchSplitPublish()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-4 py-2 text-xs font-extrabold text-white cursor-pointer"
                    >
                      {batchRunning ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {batchRunning
                        ? `Đang tách bộ đề (${batchProgress?.done ?? 0}/${batchSplitPlan.length})...`
                        : `Tự động tạo & xuất bản bộ ${batchSplitPlan.length} đề`}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-xs font-semibold text-slate-600 tabular-nums">
                    Đang có <strong>{quizDraftQuestions.length} câu</strong>
                    {quizDraftQuestions.length === 20 ? ' (Chuẩn HKICO · 100 điểm)' : ''} · Xuất bản ngay vào mục Tài liệu &amp; Kho đề
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={publishingQuiz}
                      onClick={() => setQuizModalOpen(false)}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Đóng
                    </button>
                    <button
                      type="button"
                      disabled={publishingQuiz || generatingQuiz || quizDraftQuestions.length === 0}
                      onClick={() => void handlePublishQuiz()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-4 py-2 text-xs font-extrabold text-white cursor-pointer"
                    >
                      {publishingQuiz ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {publishingQuiz ? 'Đang xuất bản...' : 'Xuất bản thành Đề Quiz'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
