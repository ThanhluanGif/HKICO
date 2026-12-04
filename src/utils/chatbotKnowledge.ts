import { ALL_EXAMS, ALL_QUESTIONS_MAP } from '../data/exams';
import {
  ALL_EXTRA_CURRICULUM_QUESTIONS,
  SCRATCH_CURRICULUM_EXAM_ID,
} from '../data/curriculumLibrary';
import { BLOCKLY_CURRICULUM_EXAM_ID } from '../data/blocklyCurriculum';
import {
  ActiveExamSession,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  getTopicLabelForSubject,
  OptionLetter,
  Question,
  SUBJECT_INFO,
} from '../types/exam';
import {
  buildQuestionContextPayload,
  SerializedQuestionContext,
  stripVietnameseDiacritics,
  summarizeQuestionVisual,
} from './chatGuardrails';

export interface TrainedQuestionEntry {
  question: Question;
  exam: ExamPaper;
  subject: CourseSubject;
  examNumber: number; // 1..9 within its subject
  normalizedPrompt: string;
  normalizedCode: string;
  searchTokens: Set<string>;
}

export interface CompletedQuestionLookup {
  completedQuestionIds: string[];
  completedAnswersMap: Record<string, OptionLetter>;
}

export interface TrainedKnowledgeStats {
  totalExams: number;
  totalQuestions: number;
  curriculumQuestionsCount?: number;
  bySubject: Record<CourseSubject, number>;
}

export type QuestionKnowledgeResolution =
  | { status: 'none' }
  | {
      status: 'unauthorized_course';
      refusalVi: string;
      targetSubject: CourseSubject;
    }
  | {
      status: 'unattempted_locked';
      refusalVi: string;
      question?: Question;
      exam?: ExamPaper;
    }
  | {
      status: 'ambiguous_exam';
      questionNumber: number;
      completedExams: ExamPaper[];
      promptVi: string;
    }
  | {
      status: 'out_of_range';
      exam: ExamPaper;
      requestedNumber: number;
      messageVi: string;
    }
  | {
      status: 'matched_completed';
      question: Question;
      exam: ExamPaper;
      questionContext: SerializedQuestionContext;
      isTeacherBypass: boolean;
    };

const STOP_WORDS = new Set([
  'the', 'of', 'to', 'in', 'is', 'are', 'a', 'an', 'and', 'or', 'for', 'on', 'with',
  'what', 'which', 'will', 'be', 'following', 'below', 'given', 'this', 'that', 'when',
  'from', 'by', 'at', 'as', 'it', 'if', 'not', 'can', 'do', 'does', 'how', 'many',
  'cau', 'de', 'so', 'bai', 'em', 'cho', 'hoi', 'giai', 'thich', 'dap', 'an', 'dung',
  'sai', 'vi', 'sao', 'la', 'gi', 'cua', 'trong', 'nay', 'giup', 'voi', 'duoc', 'khong',
  'thay', 'co', 'tro', 'ly', 'mon', 'hoc', 'hkico', 'output', 'code', 'script', 'block',
  'blocks', 'program', 'value', 'result', 'expected', 'true', 'false', 'none', 'above',
]);

function normalizeText(text: string): string {
  return stripVietnameseDiacritics(text)
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeMeaningful(text: string): Set<string> {
  const norm = normalizeText(text);
  const tokens = new Set<string>();
  for (const raw of norm.split(' ')) {
    if (raw.length < 3) continue;
    if (STOP_WORDS.has(raw)) continue;
    tokens.add(raw);
  }
  return tokens;
}

function extractExamNumber(exam: ExamPaper): number {
  const m = exam.title.match(/Đề số\s*(\d+)/i);
  if (m) return Number(m[1]);
  if (exam.id >= 201 && exam.id <= 290) return exam.id - 200;
  if (exam.id >= 101 && exam.id <= 190) return exam.id - 100;
  return exam.id;
}

interface TrainedIndex {
  entries: TrainedQuestionEntry[];
  byQuestionId: Map<string, TrainedQuestionEntry>;
  bySubjectExamQuestion: Map<string, TrainedQuestionEntry>;
  bySubjectExam: Map<string, ExamPaper>;
  stats: TrainedKnowledgeStats;
}

let cachedIndex: TrainedIndex | null = null;

function getTrainedIndex(): TrainedIndex {
  if (cachedIndex) return cachedIndex;

  const entries: TrainedQuestionEntry[] = [];
  const byQuestionId = new Map<string, TrainedQuestionEntry>();
  const bySubjectExamQuestion = new Map<string, TrainedQuestionEntry>();
  const bySubjectExam = new Map<string, ExamPaper>();
  const bySubject: Record<CourseSubject, number> = {
    scratch: 0,
    blockly: 0,
    python: 0,
  };

  for (const exam of ALL_EXAMS) {
    const examNumber = extractExamNumber(exam);
    bySubjectExam.set(`${exam.subject}:${examNumber}`, exam);

    for (const question of exam.questions) {
      const visualSummary = summarizeQuestionVisual(question.visual);
      const normalizedPrompt = normalizeText(question.prompt);
      const normalizedCode = normalizeText(visualSummary);
      const searchTokens = tokenizeMeaningful(`${question.prompt} ${visualSummary}`);

      const entry: TrainedQuestionEntry = {
        question,
        exam,
        subject: exam.subject,
        examNumber,
        normalizedPrompt,
        normalizedCode,
        searchTokens,
      };

      entries.push(entry);
      byQuestionId.set(question.id.toLowerCase(), entry);
      bySubjectExamQuestion.set(`${exam.subject}:${examNumber}:${question.number}`, entry);
      bySubject[exam.subject] += 1;
    }
  }

  // Also index curriculum & study-doc questions (Blockly 36 + Scratch 25 = 61 real-image questions)
  const curriculumExams: Record<'scratch' | 'blockly', ExamPaper> = {
    scratch: {
      id: SCRATCH_CURRICULUM_EXAM_ID,
      subject: 'scratch',
      title: 'Tài liệu Ôn luyện Scratch HKICO (Ảnh đề thật)',
      subtitle: 'Kho câu hỏi ôn tập Scratch kèm hình ảnh đề thật HKICO Quốc tế',
      roundType: 'preliminary',
      yearLabel: 'Giáo trình HKICO',
      questionCount: 0,
      durationMinutes: 45,
      correctPoints: 2,
      wrongPenalty: 1,
      basePoints: 16,
      maxScore: 48,
      pdfStartPage: 1,
      questions: [],
    },
    blockly: {
      id: BLOCKLY_CURRICULUM_EXAM_ID,
      subject: 'blockly',
      title: 'Giáo án chuẩn Blockly HKICO (Ảnh đề thật)',
      subtitle: 'Kho câu hỏi 6 chương giáo án chuẩn TEKY kèm hình chụp Blockly thật',
      roundType: 'preliminary',
      yearLabel: 'Giáo trình HKICO',
      questionCount: 0,
      durationMinutes: 45,
      correctPoints: 2,
      wrongPenalty: 1,
      basePoints: 16,
      maxScore: 48,
      pdfStartPage: 1,
      questions: [],
    },
  };

  for (const cq of ALL_EXTRA_CURRICULUM_QUESTIONS) {
    const subj: 'scratch' | 'blockly' =
      cq.id.startsWith('sc-') || cq.examId === SCRATCH_CURRICULUM_EXAM_ID
        ? 'scratch'
        : 'blockly';
    const currExam = curriculumExams[subj];
    currExam.questions.push(cq);
    currExam.questionCount = currExam.questions.length;

    const visualSummary = summarizeQuestionVisual(cq.visual);
    const figNote = cq.figureUrls?.length ? ` hinh anh de ${cq.figureUrls.join(' ')}` : '';
    const entry: TrainedQuestionEntry = {
      question: cq,
      exam: currExam,
      subject: subj,
      examNumber: 0,
      normalizedPrompt: normalizeText(cq.prompt),
      normalizedCode: normalizeText(`${visualSummary}${figNote}`),
      searchTokens: tokenizeMeaningful(`${cq.prompt} ${visualSummary}`),
    };

    entries.push(entry);
    byQuestionId.set(cq.id.toLowerCase(), entry);
  }

  cachedIndex = {
    entries,
    byQuestionId,
    bySubjectExamQuestion,
    bySubjectExam,
    stats: {
      totalExams: ALL_EXAMS.length,
      totalQuestions: ALL_QUESTIONS_MAP.size,
      curriculumQuestionsCount: ALL_EXTRA_CURRICULUM_QUESTIONS.length,
      bySubject,
    },
  };
  return cachedIndex;
}

export function getTrainedKnowledgeStats(): TrainedKnowledgeStats {
  return getTrainedIndex().stats;
}

export function findTrainedQuestionById(questionId: string): TrainedQuestionEntry | undefined {
  if (!questionId) return undefined;
  return getTrainedIndex().byQuestionId.get(questionId.trim().toLowerCase());
}

/**
 * Builds the canonical set of questions a student has actually completed (answered & submitted,
 * or answered & checked in practice mode). Skipped questions (`isSkipped: true` or `selectedOption: null`)
 * are strictly excluded so the Chatbot refuses to reveal answers for unattempted questions.
 */
export function buildCompletedQuestionLookup(
  attempts: ExamAttempt[],
  activeSession?: ActiveExamSession | null
): CompletedQuestionLookup {
  const completedSet = new Set<string>();
  const completedAnswersMap: Record<string, OptionLetter> = {};

  // 1. Checked & answered questions in an active practice / weak_drill session
  if (
    activeSession &&
    (activeSession.mode === 'practice' || activeSession.mode === 'weak_drill')
  ) {
    for (const qId of activeSession.questionIds) {
      const checked = Boolean(activeSession.checkedInPractice?.[qId]);
      const selected = activeSession.answers?.[qId] ?? null;
      if (checked && selected) {
        completedSet.add(qId);
        completedAnswersMap[qId] = selected;
      }
    }
  }

  // 2. Submitted attempts (attempts are typically newest-first; keep the most recent non-skipped answer)
  for (const attempt of attempts) {
    for (const ans of attempt.answers) {
      if (!ans.isSkipped && ans.selectedOption) {
        if (!completedSet.has(ans.questionId)) {
          completedSet.add(ans.questionId);
          completedAnswersMap[ans.questionId] = ans.selectedOption;
        }
      }
    }
  }

  return {
    completedQuestionIds: Array.from(completedSet),
    completedAnswersMap,
  };
}

function detectExplicitSubject(normMessage: string): CourseSubject | null {
  const hasScratch = /\bscratch\b/.test(normMessage);
  const hasBlockly = /\bblockly\b/.test(normMessage);
  const hasPython = /\bpython\b/.test(normMessage);
  const count = Number(hasScratch) + Number(hasBlockly) + Number(hasPython);
  if (count !== 1) return null;
  if (hasScratch) return 'scratch';
  if (hasBlockly) return 'blockly';
  return 'python';
}

function parseExamNumberFromMessage(normMessage: string): number | null {
  // Explicit "đề số 12", "đề 10", "de thi so 2", "exam 14", "paper 11", "test 2"
  const directMatch = normMessage.match(
    /\b(?:de(?:\s+thi|\s+on(?:\s+tap)?|\s+luyen)?(?:\s+so)?|exam|paper|test)\s*#?\s*([1-9]\d?)\b/
  );
  if (directMatch) {
    const parsed = Number(directMatch[1]);
    if (parsed >= 1 && parsed <= 30) return parsed;
  }

  // International Scratch aliases ("quốc tế 1" -> 10, "quốc tế 2" -> 11, "quốc tế 3/4/5" -> 12)
  const intlMatch = normMessage.match(/\bquoc\s*te\s*#?\s*([1-5])\b/);
  if (intlMatch) {
    const idx = Number(intlMatch[1]);
    if (idx === 1) return 10;
    if (idx === 2) return 11;
    return 12;
  }

  // Blockly Practice Book aliases ("luyện tập 1..5" or "practice book 1..5" -> 10..14)
  const practiceMatch = normMessage.match(/\b(?:luyen\s*tap\s*blockly|practice\s*book)\s*#?\s*([1-5])\b/);
  if (practiceMatch) {
    return 9 + Number(practiceMatch[1]);
  }

  // Named round + year references across all 3 subjects (exams 5..9)
  const hasPrelim = /\b(vong\s*loai|preliminary|prelim)\b/.test(normMessage);
  const hasFinal = /\b(chung\s*ket|national\s*final|final)\b/.test(normMessage);
  if (hasPrelim && /\b2021\b/.test(normMessage) && !/\b2020\b/.test(normMessage)) return 5;
  if (hasFinal && /\b2021\b/.test(normMessage) && /\b2022\b/.test(normMessage)) return 6;
  if (hasFinal && /\b2022\b/.test(normMessage)) return 6;
  if (hasPrelim && /\b2020\b/.test(normMessage)) return 7;
  if (hasFinal && /\b2020\b/.test(normMessage) && /\b2021\b/.test(normMessage)) return 8;
  if (hasFinal && /\b2020\b/.test(normMessage) && !/\b2019\b/.test(normMessage)) return 8;
  if (/\b2019\b/.test(normMessage)) return 9;

  return null;
}

function parseQuestionNumberFromMessage(normMessage: string): number | null {
  const m = normMessage.match(
    /\b(?:cau(?:\s+hoi|\s+so)?|question|q)\s*#?\s*(\d{1,2})\b/
  );
  if (!m) return null;
  const num = Number(m[1]);
  return Number.isFinite(num) && num >= 1 && num <= 40 ? num : null;
}

function parseDirectQuestionId(rawMessage: string): TrainedQuestionEntry | null {
  const m = rawMessage.match(
    /\b((?:e|sc|py)\d{1,2}-q\d{1,2}|blk_cur_c\d+_q\d+|sc-cur-\d{1,2}|sc-curr-\d{1,2})\b/i
  );
  if (!m) return null;
  return findTrainedQuestionById(m[1]) ?? null;
}

const PLATFORM_NON_QUESTION_PATTERN =
  /\b(reset\s*mat\s*khau|quen\s*mat\s*khau|doi\s*mat\s*khau|ma\s*hoc\s*sinh|dang\s*nhap|xep\s*lop|tinh\s*diem|huy\s*chuong|lam\s*moi\s*hoi\s*thoai|huy\s*bai|bam\s*o\s*dau|xem\s*o\s*dau|lam\s*lai\s*de)\b/;

const SOLVE_OR_EXPLAIN_INTENT_PATTERN =
  /\b(giai|giai\s*thich|dap\s*an|loi\s*giai|tra\s*loi|vi\s*sao|tai\s*sao|chon\s*(gi|nao|a|b|c|d|e|dap\s*an)|ket\s*qua|cach\s*lam|cach\s*giai|huong\s*dan|giang|phan\s*tich|chi\s*giup|lam\s*giup|lam\s*ho|bay\s*loi|vi\s*du\s*tuong\s*tu|explain|answer|solve|why)\b/;

function buildUnattemptedRefusalForQuestion(params: {
  isSignedIn: boolean;
  question?: Question;
  exam?: ExamPaper;
}): string {
  if (!params.isSignedIn) {
    return [
      'Mình đã được huấn luyện đầy đủ toàn bộ hệ thống câu hỏi ôn thi HKICO, nhưng để giúp em tự rèn tư duy trung thực, mình **không trả lời hay tiết lộ đáp án cho các câu hỏi chưa làm**.',
      '',
      'Em hãy **đăng nhập bằng Mã học sinh**, tự chọn đáp án và nộp bài (hoặc bấm **“Kiểm tra đáp án”** ở chế độ Ôn tập từng câu), sau đó quay lại hỏi mình để được giải thích chi tiết từng bước nhé!',
    ].join('\n');
  }

  if (params.question && params.exam) {
    const subjLabel = SUBJECT_INFO[params.exam.subject].label;
    return [
      `Mình nhận ra em đang hỏi về **Câu ${params.question.number} – ${params.exam.title}** (môn **${subjLabel}**), nhưng theo lịch sử làm bài thì em **chưa làm (hoặc đã bỏ trống)** câu hỏi này.`,
      '',
      'Để giúp em tự rèn tư duy thuật toán hiệu quả nhất, Trợ lý HKICO **không trả lời hay tiết lộ đáp án các câu hỏi chưa làm**. Em hãy làm theo 3 bước sau nhé:',
      `1. Mở **${params.exam.title}** (${subjLabel}) ở chế độ **Ôn tập từng câu** hoặc **Thi thử**.`,
      `2. Tự suy luận và chọn một đáp án cho **Câu ${params.question.number}**, rồi bấm **“Kiểm tra đáp án”** (hoặc **Nộp bài**).`,
      `3. Sau khi hoàn thành, quay lại đây hỏi **“Giải thích Câu ${params.question.number} ${params.exam.title}”** hoặc bấm **“Hỏi Chatbot: Vì sao em sai?”** — mình sẽ phân tích chi tiết từng bước và chỉ ra bẫy lỗi sai ngay lập tức!`,
    ].join('\n');
  }

  if (params.exam) {
    const subjLabel = SUBJECT_INFO[params.exam.subject].label;
    return [
      `Mình không thể giải trước hay cung cấp đáp án cho các câu hỏi **chưa làm** trong **${params.exam.title}** (môn **${subjLabel}**).`,
      '',
      `Em hãy mở **${params.exam.title}**, tự làm bài và nộp bài (hoặc kiểm tra từng câu trong chế độ Ôn tập), sau đó hỏi mình theo cú pháp **“Giải thích Câu X ${params.exam.title}”** đối với những câu em đã làm để mình giảng giải cặn kẽ nhé!`,
    ].join('\n');
  }

  return [
    'Mình chỉ giải thích chi tiết cho những **câu hỏi HKICO mà em đã tự làm và nộp bài** (hoặc đã bấm **Kiểm tra đáp án** ở chế độ Ôn tập từng câu), và **không trả lời các câu hỏi chưa làm**.',
    '',
    'Em hãy thử tự chọn đáp án cho câu hỏi đó trước, rồi quay lại hỏi mình theo dạng **“Giải thích Câu 5 Đề số 1”** hoặc bấm **“Hỏi Chatbot: Vì sao em sai?”** ngay dưới câu hỏi nhé!',
  ].join('\n');
}

function buildUnauthorizedCourseRefusal(enrolledSubject: CourseSubject): string {
  const enrolledLabel = SUBJECT_INFO[enrolledSubject].label;
  return `Tài khoản của em hiện đang thuộc khóa **${enrolledLabel}**, nên mình chỉ hỗ trợ giải thích các câu hỏi đã làm trong môn ${enrolledLabel} và không thể mở nội dung đề thi của môn học khác. Nếu em cần điều chỉnh lớp hoặc môn học, hãy nhắn trực tiếp cho Thầy/Cô ở tab **“Hỗ trợ kỹ thuật”** nhé!`;
}

function buildTrainedQuestionContext(
  entry: TrainedQuestionEntry,
  selectedOption: OptionLetter | null
): SerializedQuestionContext {
  const topicLabel = getTopicLabelForSubject(entry.question.topic, entry.subject);
  return buildQuestionContextPayload({
    question: entry.question,
    examTitle: entry.exam.title,
    topicLabel,
    subject: entry.subject,
    selectedOption,
  });
}

function findBestSnippetMatch(
  rawMessage: string,
  normMessage: string,
  preferredSubjects: CourseSubject[]
): TrainedQuestionEntry | null {
  const index = getTrainedIndex();
  const msgTokens = tokenizeMeaningful(rawMessage);
  if (msgTokens.size < 4 && normMessage.length < 32) {
    return null;
  }

  let bestEntry: TrainedQuestionEntry | null = null;
  let bestScore = 0;

  for (const entry of index.entries) {
    let score = 0;

    // 1. Direct long substring match against question prompt or code block
    if (
      entry.normalizedPrompt.length >= 26 &&
      (normMessage.includes(entry.normalizedPrompt) ||
        (normMessage.length >= 28 && entry.normalizedPrompt.includes(normMessage)))
    ) {
      score += 1.0;
    } else if (
      entry.normalizedCode.length >= 26 &&
      normMessage.includes(entry.normalizedCode)
    ) {
      score += 0.95;
    }

    // 2. Meaningful token overlap score
    if (entry.searchTokens.size >= 3 && msgTokens.size >= 4) {
      let overlap = 0;
      for (const tok of msgTokens) {
        if (entry.searchTokens.has(tok)) overlap += 1;
      }
      const promptCoverage = overlap / entry.searchTokens.size;
      const msgCoverage = overlap / msgTokens.size;

      if (
        (overlap >= 4 && promptCoverage >= 0.55) ||
        (overlap >= 5 && (promptCoverage >= 0.42 || msgCoverage >= 0.6)) ||
        overlap >= 7
      ) {
        score = Math.max(score, promptCoverage * 0.65 + msgCoverage * 0.35 + overlap * 0.02);
      }
    }

    if (score > 0) {
      // Slight tie-breaker preference for student's active/allowed subjects
      if (preferredSubjects.includes(entry.subject)) {
        score += 0.03;
      }
      if (score > bestScore) {
        bestScore = score;
        bestEntry = entry;
      }
    }
  }

  return bestScore >= 0.52 ? bestEntry : null;
}

function resolveEntryFromExplicitContext(
  explicitCtx: SerializedQuestionContext | null | undefined,
  fallbackSubject: CourseSubject
): TrainedQuestionEntry | null {
  if (!explicitCtx) return null;
  const index = getTrainedIndex();

  if (explicitCtx.questionId) {
    const exact = index.byQuestionId.get(explicitCtx.questionId.trim().toLowerCase());
    if (exact) return exact;
  }

  if (explicitCtx.examTitle && explicitCtx.questionNumber) {
    const subj = explicitCtx.subject ?? fallbackSubject;
    const examNum = parseExamNumberFromMessage(normalizeText(explicitCtx.examTitle));
    if (examNum) {
      const hit = index.bySubjectExamQuestion.get(
        `${subj}:${examNum}:${explicitCtx.questionNumber}`
      );
      if (hit) return hit;
    }
  }

  if (explicitCtx.prompt) {
    const normPrompt = normalizeText(explicitCtx.prompt);
    if (normPrompt.length >= 16) {
      const hit = index.entries.find(
        (e) =>
          e.normalizedPrompt === normPrompt &&
          (!explicitCtx.subject || e.subject === explicitCtx.subject)
      );
      if (hit) return hit;
    }
  }

  return null;
}

export interface ResolveQuestionQueryInput {
  userMessage: string;
  activeSubject?: CourseSubject;
  allowedSubjects?: CourseSubject[];
  isAdmin?: boolean;
  isSignedIn?: boolean;
  completedQuestionIds?: string[];
  completedAnswersMap?: Record<string, string>;
  explicitQuestionContext?: SerializedQuestionContext | null;
}

function normalizeSelectedOption(raw: string | null | undefined): OptionLetter | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  if (upper === 'A' || upper === 'B' || upper === 'C' || upper === 'D' || upper === 'E') {
    return upper;
  }
  return null;
}

/**
 * Resolves any user chat message against the full 528-question HKICO knowledge base,
 * enforcing BOTH single-course isolation AND the strict rule:
 * "Explain any completed question thoroughly, NEVER answer or reveal unattempted questions."
 */
export function resolveQuestionQueryFromKnowledgeBase(
  input: ResolveQuestionQueryInput
): QuestionKnowledgeResolution {
  const index = getTrainedIndex();
  const isAdmin = Boolean(input.isAdmin);
  const isSignedIn = input.isSignedIn !== false; // default true only when explicitly signed in or omitted in local tests
  const activeSubject: CourseSubject = input.activeSubject ?? 'blockly';
  const allowedSubjects: CourseSubject[] =
    Array.isArray(input.allowedSubjects) && input.allowedSubjects.length > 0
      ? input.allowedSubjects
      : [activeSubject];

  const hasExplicitCompletedList = Array.isArray(input.completedQuestionIds);
  const completedSet = new Set<string>(
    isSignedIn && hasExplicitCompletedList
      ? input.completedQuestionIds!.map((id) => id.trim().toLowerCase())
      : []
  );
  const completedAnswersMap = input.completedAnswersMap ?? {};

  const normMsg = normalizeText(input.userMessage ?? '');
  if (!normMsg) return { status: 'none' };

  const isPlatformOnlyQuestion =
    PLATFORM_NON_QUESTION_PATTERN.test(normMsg) &&
    !/\bcau\s*\d+/.test(normMsg);
  if (isPlatformOnlyQuestion) {
    return { status: 'none' };
  }

  const checkCourseAndCompletion = (
    entry: TrainedQuestionEntry,
    fallbackSelectedOption?: OptionLetter | null
  ): QuestionKnowledgeResolution => {
    // 1. Single-course isolation for non-admin students
    if (!isAdmin && !allowedSubjects.includes(entry.subject)) {
      return {
        status: 'unauthorized_course',
        targetSubject: entry.subject,
        refusalVi: buildUnauthorizedCourseRefusal(allowedSubjects[0] ?? activeSubject),
      };
    }

    // 2. Completion check (strictly block unattempted/skipped questions for non-admins)
    const entryIdLower = entry.question.id.toLowerCase();
    const isCompleted =
      isAdmin ||
      (isSignedIn && completedSet.has(entryIdLower));

    if (!isCompleted) {
      return {
        status: 'unattempted_locked',
        question: entry.question,
        exam: entry.exam,
        refusalVi: buildUnattemptedRefusalForQuestion({
          isSignedIn,
          question: entry.question,
          exam: entry.exam,
        }),
      };
    }

    const storedChoice =
      normalizeSelectedOption(completedAnswersMap[entry.question.id]) ??
      normalizeSelectedOption(completedAnswersMap[entryIdLower]) ??
      fallbackSelectedOption ??
      null;

    return {
      status: 'matched_completed',
      question: entry.question,
      exam: entry.exam,
      questionContext: buildTrainedQuestionContext(entry, storedChoice),
      isTeacherBypass: isAdmin && !completedSet.has(entryIdLower),
    };
  };

  // Step 1: Direct canonical question ID reference (e.g. "e1-q5", "sc2-q10", "py4-q3")
  const directIdEntry = parseDirectQuestionId(input.userMessage);
  if (directIdEntry) {
    return checkCourseAndCompletion(directIdEntry);
  }

  // Step 2: Explicit Subject + Exam + Question reference (e.g. "Giải thích Câu 5 Đề số 2")
  const mentionedSubject = detectExplicitSubject(normMsg);
  const examNumber = parseExamNumberFromMessage(normMsg);
  const questionNumber = parseQuestionNumberFromMessage(normMsg);

  if (
    mentionedSubject &&
    !isAdmin &&
    !allowedSubjects.includes(mentionedSubject) &&
    (examNumber !== null || questionNumber !== null || SOLVE_OR_EXPLAIN_INTENT_PATTERN.test(normMsg))
  ) {
    return {
      status: 'unauthorized_course',
      targetSubject: mentionedSubject,
      refusalVi: buildUnauthorizedCourseRefusal(allowedSubjects[0] ?? activeSubject),
    };
  }

  const targetSubject: CourseSubject =
    mentionedSubject && (isAdmin || allowedSubjects.includes(mentionedSubject))
      ? mentionedSubject
      : allowedSubjects.includes(activeSubject)
      ? activeSubject
      : allowedSubjects[0] ?? 'blockly';

  // Case 2A: Both Exam number AND Question number specified
  if (examNumber !== null && questionNumber !== null) {
    const exam = index.bySubjectExam.get(`${targetSubject}:${examNumber}`);
    if (exam) {
      const entry = index.bySubjectExamQuestion.get(
        `${targetSubject}:${examNumber}:${questionNumber}`
      );
      if (!entry) {
        return {
          status: 'out_of_range',
          exam,
          requestedNumber: questionNumber,
          messageVi: `**${exam.title}** (${SUBJECT_INFO[targetSubject].label}) chỉ có **${exam.questions.length} câu hỏi** (từ Câu 1 đến Câu ${exam.questions.length}), không có Câu ${questionNumber}. Em kiểm tra lại số câu giúp mình nhé!`,
        };
      }
      return checkCourseAndCompletion(entry);
    }
  }

  // Case 2B: Only Exam number specified with solve/answer intent (e.g., "Giải đề số 3 giúp em", "Cho em đáp án đề 2")
  if (
    examNumber !== null &&
    questionNumber === null &&
    SOLVE_OR_EXPLAIN_INTENT_PATTERN.test(normMsg)
  ) {
    const exam = index.bySubjectExam.get(`${targetSubject}:${examNumber}`);
    if (exam) {
      const completedInExam = exam.questions.filter((q) =>
        completedSet.has(q.id.toLowerCase())
      );
      if (!isAdmin && completedInExam.length < exam.questions.length) {
        const doneNote =
          completedInExam.length > 0
            ? `Hiện em mới hoàn thành **${completedInExam.length}/${exam.questions.length} câu** trong **${exam.title}** (${completedInExam
                .slice(0, 6)
                .map((q) => `Câu ${q.number}`)
                .join(', ')}${completedInExam.length > 6 ? '...' : ''}). Em có thể hỏi giải thích riêng từng câu đã làm (ví dụ: **“Giải thích Câu ${completedInExam[0].number} ${exam.title}”**) nhé!`
            : `Em chưa hoàn thành câu nào trong **${exam.title}** nên mình không thể giải trước hay tiết lộ đáp án. Em hãy làm và nộp bài trước rồi quay lại hỏi từng câu nhé!`;
        return {
          status: 'unattempted_locked',
          exam,
          refusalVi: `Trợ lý HKICO **không trả lời hay giải trước các câu hỏi chưa làm**.\n\n${doneNote}`,
        };
      }
    }
  }

  // Case 2C: Explicit activeQuestionContext attached (user clicked "Hỏi Chatbot vì sao sai" or followed up)
  const explicitEntry = resolveEntryFromExplicitContext(
    input.explicitQuestionContext,
    targetSubject
  );
  if (explicitEntry) {
    // If user didn't name a different question number (or named the same question number)
    if (questionNumber === null || questionNumber === explicitEntry.question.number) {
      // Legacy unit-test compatibility: if caller explicitly passed questionContext WITH a selectedOption
      // and did NOT supply completedQuestionIds array, allow that inline context; otherwise strictly enforce completedSet!
      const legacyInlineAllowed =
        !hasExplicitCompletedList &&
        isSignedIn &&
        Boolean(input.explicitQuestionContext?.selectedOption);
      if (legacyInlineAllowed) {
        if (!isAdmin && !allowedSubjects.includes(explicitEntry.subject)) {
          return {
            status: 'unauthorized_course',
            targetSubject: explicitEntry.subject,
            refusalVi: buildUnauthorizedCourseRefusal(allowedSubjects[0] ?? activeSubject),
          };
        }
        // If caller passed a custom inline explanation without canonical questionId, let caller's context stand
        if (!input.explicitQuestionContext?.questionId && input.explicitQuestionContext?.explanationVi) {
          return { status: 'none' };
        }
        return {
          status: 'matched_completed',
          question: explicitEntry.question,
          exam: explicitEntry.exam,
          questionContext: buildTrainedQuestionContext(
            explicitEntry,
            normalizeSelectedOption(input.explicitQuestionContext?.selectedOption)
          ),
          isTeacherBypass: false,
        };
      }
      return checkCourseAndCompletion(
        explicitEntry,
        normalizeSelectedOption(input.explicitQuestionContext?.selectedOption)
      );
    }
  }

  // Case 2D: Question number mentioned WITHOUT an exam number (e.g. "Giải thích Câu 5")
  if (questionNumber !== null && examNumber === null) {
    const matchingCompletedEntries: TrainedQuestionEntry[] = [];
    for (const exam of ALL_EXAMS) {
      if (exam.subject !== targetSubject) continue;
      const eNum = extractExamNumber(exam);
      const candidate = index.bySubjectExamQuestion.get(
        `${targetSubject}:${eNum}:${questionNumber}`
      );
      if (candidate && (isAdmin || (isSignedIn && completedSet.has(candidate.question.id.toLowerCase())))) {
        matchingCompletedEntries.push(candidate);
      }
    }

    if (matchingCompletedEntries.length === 1) {
      return checkCourseAndCompletion(matchingCompletedEntries[0]);
    }
    if (matchingCompletedEntries.length > 1) {
      const completedExams = matchingCompletedEntries.map((m) => m.exam);
      const examListText = completedExams
        .slice(0, 5)
        .map((e) => `**${e.title}**`)
        .join(', ');
      return {
        status: 'ambiguous_exam',
        questionNumber,
        completedExams,
        promptVi: `Em đã hoàn thành **Câu ${questionNumber}** ở nhiều đề (${examListText}${
          completedExams.length > 5 ? '...' : ''
        }). Em muốn mình giải thích **Câu ${questionNumber}** của **Đề số mấy**? Hãy nhắn rõ ví dụ: **“Giải thích Câu ${questionNumber} ${completedExams[0].title}”** nhé!`,
      };
    }

    // Student has completed ZERO questions with this number in their subject!
    if (SOLVE_OR_EXPLAIN_INTENT_PATTERN.test(normMsg)) {
      return {
        status: 'unattempted_locked',
        refusalVi: buildUnattemptedRefusalForQuestion({ isSignedIn }),
      };
    }
  }

  // Step 3: Prompt / Code snippet matching against ALL 528 official HKICO questions
  // (catches students pasting a question directly from the PDF or exam screen!)
  const snippetEntry = findBestSnippetMatch(
    input.userMessage,
    normMsg,
    isAdmin ? ['scratch', 'blockly', 'python'] : allowedSubjects
  );
  if (snippetEntry) {
    return checkCourseAndCompletion(snippetEntry);
  }

  // Step 4: Explicit custom inline questionContext not found in ALL_QUESTIONS_MAP (e.g. synthetic test fixture)
  if (
    input.explicitQuestionContext &&
    (input.explicitQuestionContext.prompt || input.explicitQuestionContext.explanationVi)
  ) {
    const hasSelected = Boolean(input.explicitQuestionContext.selectedOption);
    if (!isAdmin && (!isSignedIn || !hasSelected)) {
      return {
        status: 'unattempted_locked',
        refusalVi: buildUnattemptedRefusalForQuestion({ isSignedIn }),
      };
    }
    return { status: 'none' };
  }

  // Step 5: Generic request asking for answers to unattempted questions (e.g. "trả lời câu chưa làm giúp em")
  if (
    !isAdmin &&
    /\b(chua\s*lam|chua\s*thi|chua\s*nop|chua\s*chon|bo\s*trong)\b/.test(normMsg) &&
    SOLVE_OR_EXPLAIN_INTENT_PATTERN.test(normMsg)
  ) {
    return {
      status: 'unattempted_locked',
      refusalVi: buildUnattemptedRefusalForQuestion({ isSignedIn }),
    };
  }

  return { status: 'none' };
}

/**
 * Formats a concise, authoritative brief of a matched & verified completed question
 * to inject into the Gemini system instruction on the server.
 */
export function buildTrainedQuestionSystemBrief(matched: {
  question: Question;
  exam: ExamPaper;
  questionContext: SerializedQuestionContext;
  isTeacherBypass: boolean;
}): string {
  const { questionContext: qc, exam, isTeacherBypass } = matched;
  const lines: string[] = [
    '\n\n[KIẾN THỨC HUẤN LUYỆN CHÍNH THỨC — CÂU HỎI ĐÃ ĐƯỢC XÁC MINH HỌC SINH ĐÃ HOÀN THÀNH]',
    `- Môn: ${SUBJECT_INFO[exam.subject].title} · Đề thi: ${exam.title} (${exam.yearLabel})`,
    `- Câu số: ${qc.questionNumber ?? matched.question.number} · Chuyên đề: ${qc.topicLabel ?? ''}`,
    `- Đề bài gốc: ${qc.prompt ?? matched.question.prompt}`,
  ];
  if (qc.visualSummary) {
    lines.push(`- Mã nguồn / Khối lệnh / Sơ đồ:\n${qc.visualSummary}`);
  }
  if (qc.optionsSummary && qc.optionsSummary.length > 0) {
    lines.push(`- Các phương án lựa chọn:\n  ${qc.optionsSummary.join('\n  ')}`);
  }
  if (isTeacherBypass) {
    lines.push('- Trạng thái: Giáo viên Quản trị đang tra cứu lời giải chuẩn.');
  } else {
    lines.push(`- Lựa chọn học sinh đã nộp: ${qc.selectedOption ?? 'Đã hoàn thành'}`);
  }
  lines.push(`- Đáp án chuẩn HKICO: ${qc.correctOption ?? matched.question.correctAnswer}`);
  lines.push(`- Giải thích chuẩn: ${qc.explanationVi ?? matched.question.explanationVi}`);
  lines.push(`- Bẫy lỗi sai thường gặp: ${qc.commonMistakeVi ?? matched.question.commonMistakeVi}`);
  return lines.join('\n');
}

export { ALL_QUESTIONS_MAP };
