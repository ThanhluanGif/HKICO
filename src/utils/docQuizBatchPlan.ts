/**
 * Deterministic exam-splitting planner for large HKICO study documents (50, 100, 200+ questions).
 *
 * Follows the official HKICO standard: 20 questions / exam · 60 minutes · 100-point scale
 * (`+4` right, `-1` wrong, `20` base points) while also supporting shorter quick quizzes (5–15 Qs).
 */

export const HKICO_STANDARD_QUESTIONS_PER_EXAM = 20;
export const HKICO_STANDARD_DURATION_MINUTES = 60;
export const MAX_BATCH_EXAMS = 10; // Up to 200 questions = 10 exams x 20 questions

export interface ExamSplitPlanItem {
  partIndex: number; // 1-based
  totalParts: number;
  suggestedTitle: string;
  questionCount: number;
  durationMinutes: number;
  startPage: number; // 1-based inclusive
  endPage: number; // 1-based inclusive
  questionRangeLabel: string; // e.g. "Câu 1–20"
}

export interface ComputeExamSplitPlanParams {
  baseTitle: string;
  totalTargetQuestions: number;
  questionsPerExam?: number;
  startPage?: number;
  endPage?: number;
  totalPages?: number;
}

export function getRecommendedDurationMinutes(questionCount: number): number {
  const n = Math.max(3, Math.min(20, Math.round(questionCount || 8)));
  if (n === HKICO_STANDARD_QUESTIONS_PER_EXAM) {
    return HKICO_STANDARD_DURATION_MINUTES;
  }
  return Math.max(10, Math.min(45, n * 2));
}

export function computeExamSplitPlan(params: ComputeExamSplitPlanParams): ExamSplitPlanItem[] {
  const cleanTitle = String(params.baseTitle ?? '').trim().slice(0, 120) || 'Tài liệu HKICO';
  const perExam = Math.max(
    5,
    Math.min(
      HKICO_STANDARD_QUESTIONS_PER_EXAM,
      Math.round(params.questionsPerExam || HKICO_STANDARD_QUESTIONS_PER_EXAM)
    )
  );
  const maxTotal = perExam * MAX_BATCH_EXAMS;
  const totalTarget = Math.max(perExam, Math.min(maxTotal, Math.round(params.totalTargetQuestions || perExam)));

  const totalParts = Math.min(MAX_BATCH_EXAMS, Math.ceil(totalTarget / perExam));

  const safeTotalPages = Math.max(1, Math.round(params.totalPages || 1));
  const rawStart = Math.round(params.startPage || (safeTotalPages >= 3 ? 2 : 1));
  const safeStart = Math.max(1, Math.min(safeTotalPages, rawStart));
  const rawEnd = Math.round(params.endPage || safeTotalPages);
  const safeEnd = Math.max(safeStart, Math.min(safeTotalPages, rawEnd));
  const spanPages = safeEnd - safeStart + 1;

  const plan: ExamSplitPlanItem[] = [];
  let remaining = totalTarget;
  let qCursor = 1;

  for (let i = 0; i < totalParts; i += 1) {
    const partIndex = i + 1;
    const questionCount = Math.min(perExam, remaining);
    remaining -= questionCount;

    const qStart = qCursor;
    const qEnd = qCursor + questionCount - 1;
    qCursor = qEnd + 1;

    // Partition [safeStart..safeEnd] evenly across totalParts
    const pStart =
      safeStart + Math.floor((i * spanPages) / totalParts);
    const pEnd =
      partIndex === totalParts
        ? safeEnd
        : Math.max(pStart, safeStart + Math.floor(((i + 1) * spanPages) / totalParts) - 1);

    const pageLabel =
      safeTotalPages > 1
        ? pStart === pEnd
          ? `Trang ${pStart}`
          : `Trang ${pStart}–${pEnd}`
        : '';

    const partSuffix =
      totalParts > 1
        ? ` · Đề ${partIndex}/${totalParts} (Câu ${qStart}–${qEnd}${pageLabel ? ` · ${pageLabel}` : ''})`
        : pageLabel
        ? ` (${pageLabel})`
        : '';

    plan.push({
      partIndex,
      totalParts,
      suggestedTitle: `${cleanTitle}${partSuffix}`.slice(0, 180),
      questionCount,
      durationMinutes: getRecommendedDurationMinutes(questionCount),
      startPage: pStart,
      endPage: pEnd,
      questionRangeLabel: `Câu ${qStart}–${qEnd}`,
    });
  }

  return plan;
}

/**
 * Slices extracted document text cleanly for a given page range / part index.
 * Prefers exact `[Trang N]` markers when present; falls back to proportional text slicing.
 */
export function sliceExtractedTextForPart(params: {
  fullText: string;
  partIndex: number;
  totalParts: number;
  startPage?: number;
  endPage?: number;
  maxChars?: number;
}): string {
  const full = String(params.fullText ?? '').trim();
  const maxChars = Math.max(500, params.maxChars ?? 10_000);
  if (!full) return '';

  const startPage = params.startPage ?? 1;
  const endPage = params.endPage ?? startPage;

  // Match `[Trang N]` sections created by extractPdfStudyContent
  const pageRegex = /\[Trang\s+(\d+)\]/gi;
  const matches: Array<{ page: number; index: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = pageRegex.exec(full)) !== null) {
    matches.push({ page: Number(m[1]), index: m.index });
  }

  if (matches.length > 0) {
    const selectedChunks: string[] = [];
    for (let i = 0; i < matches.length; i += 1) {
      const current = matches[i];
      const nextIndex = i + 1 < matches.length ? matches[i + 1].index : full.length;
      if (current.page >= startPage && current.page <= endPage) {
        selectedChunks.push(full.slice(current.index, nextIndex).trim());
      }
    }
    if (selectedChunks.length > 0) {
      return selectedChunks.join('\n\n').slice(0, maxChars).trim();
    }
  }

  // Fallback: slice evenly by partIndex / totalParts
  const totalParts = Math.max(1, Math.round(params.totalParts || 1));
  if (totalParts === 1) {
    return full.slice(0, maxChars);
  }
  const partIdx0 = Math.max(0, Math.min(totalParts - 1, Math.round(params.partIndex || 1) - 1));
  const chunkLen = Math.ceil(full.length / totalParts);
  const start = partIdx0 * chunkLen;
  const end = Math.min(full.length, start + chunkLen + 200);
  return full.slice(start, end).slice(0, maxChars).trim();
}
