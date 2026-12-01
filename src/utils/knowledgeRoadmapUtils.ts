import {
  AiLearningRoadmapWeek,
  CourseSubject,
  ExamAttempt,
  getTopicLabelForSubject,
  KnowledgeResourceCategory,
  KnowledgeResourceScope,
  RoadmapTargetType,
  TopicCategory,
} from '../types/exam';
import { analyzeTopicPerformance, filterAttemptsBySubject } from './scoring';

export const VALID_RESOURCE_CATEGORIES: KnowledgeResourceCategory[] = [
  'lesson_note',
  'exam_tip',
  'worked_example',
  'practice_sheet',
  'reference_doc',
];

export const RESOURCE_CATEGORY_LABELS: Record<KnowledgeResourceCategory, string> = {
  lesson_note: 'Bài giảng / Giáo án',
  exam_tip: 'Mẹo giải & Bẫy đề thi',
  worked_example: 'Ví dụ phân tích chi tiết',
  practice_sheet: 'Phiếu bài tập luyện tập',
  reference_doc: 'Tài liệu tham khảo',
};

export const RESOURCE_SCOPE_LABELS: Record<KnowledgeResourceScope, string> = {
  subject: 'Toàn bộ môn học',
  class: 'Riêng 1 lớp học',
  student: 'Riêng 1 học sinh',
};

const VALID_TOPICS: TopicCategory[] = [
  'math',
  'variables',
  'logic',
  'loops',
  'functions',
  'text',
  'lists',
  'colour_turtle',
  'blockly_core',
];

const VALID_SUBJECTS: CourseSubject[] = ['scratch', 'blockly', 'python'];

export const MAX_RESOURCE_IMAGE_DATA_URL_LENGTH = 400_000;

export const ALLOWED_RESOURCE_IMAGE_REGEX =
  /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]{4,}$/i;

export interface KnowledgeResourceInput {
  id?: string;
  title: string;
  subject: CourseSubject;
  category: KnowledgeResourceCategory;
  summary?: string;
  contentText: string;
  diagramDataUrl?: string;
  topics?: TopicCategory[];
  scope: KnowledgeResourceScope;
  classId?: string;
  classCode?: string;
  studentAccountId?: string;
  studentName?: string;
}

export interface ValidatedKnowledgeResourceInput {
  title: string;
  subject: CourseSubject;
  category: KnowledgeResourceCategory;
  summary: string;
  contentText: string;
  diagramDataUrl: string;
  topics: TopicCategory[];
  scope: KnowledgeResourceScope;
  classId: string;
  classCode: string;
  studentAccountId: string;
  studentName: string;
}

export function validateKnowledgeResourceInput(
  input: KnowledgeResourceInput
):
  | { ok: true; value: ValidatedKnowledgeResourceInput }
  | { ok: false; errorVi: string } {
  const title = String(input.title ?? '').trim();
  if (title.length < 2) {
    return { ok: false, errorVi: 'Vui lòng nhập tiêu đề tài liệu (ít nhất 2 ký tự).' };
  }
  if (title.length > 160) {
    return { ok: false, errorVi: 'Tiêu đề tài liệu không được vượt quá 160 ký tự.' };
  }

  const subject = input.subject;
  if (!VALID_SUBJECTS.includes(subject)) {
    return { ok: false, errorVi: 'Môn học không hợp lệ.' };
  }

  const category = VALID_RESOURCE_CATEGORIES.includes(input.category)
    ? input.category
    : 'lesson_note';

  const contentText = String(input.contentText ?? '').trim();
  if (contentText.length < 10) {
    return {
      ok: false,
      errorVi: 'Nội dung kiến thức quá ngắn (cần ít nhất 10 ký tự để AI và học sinh hiểu rõ).',
    };
  }
  if (contentText.length > 12_000) {
    return {
      ok: false,
      errorVi: 'Nội dung kiến thức vượt quá giới hạn 12.000 ký tự. Hãy tách thành 2 tài liệu ngắn hơn.',
    };
  }

  const rawSummary = String(input.summary ?? '').trim();
  const summary = (
    rawSummary || contentText.replace(/\s+/g, ' ').slice(0, 220)
  ).slice(0, 400);

  const diagramDataUrl = String(input.diagramDataUrl ?? '').trim();
  if (diagramDataUrl) {
    if (diagramDataUrl.length > MAX_RESOURCE_IMAGE_DATA_URL_LENGTH) {
      return {
        ok: false,
        errorVi: 'Hình minh họa quá dung lượng cho phép (~290KB). Vui lòng chọn ảnh nhỏ hơn.',
      };
    }
    if (!ALLOWED_RESOURCE_IMAGE_REGEX.test(diagramDataUrl)) {
      return {
        ok: false,
        errorVi: 'Hình minh họa chỉ hỗ trợ định dạng JPG, PNG, WebP hoặc GIF.',
      };
    }
  }

  const topics = Array.from(
    new Set(
      (Array.isArray(input.topics) ? input.topics : []).filter((t): t is TopicCategory =>
        VALID_TOPICS.includes(t)
      )
    )
  ).slice(0, 12);

  const scope: KnowledgeResourceScope =
    input.scope === 'class' || input.scope === 'student' ? input.scope : 'subject';

  const classId = scope === 'class' ? String(input.classId ?? '').trim().toUpperCase() : '';
  const classCode = scope === 'class' ? String(input.classCode ?? classId).trim().toUpperCase() : '';
  const studentAccountId =
    scope === 'student' ? String(input.studentAccountId ?? '').trim() : '';
  const studentName =
    scope === 'student' ? String(input.studentName ?? '').trim().slice(0, 120) : '';

  if (scope === 'class' && !classId) {
    return { ok: false, errorVi: 'Vui lòng chọn lớp học áp dụng cho tài liệu này.' };
  }
  if (scope === 'student' && !studentAccountId) {
    return { ok: false, errorVi: 'Vui lòng chọn học sinh áp dụng cho tài liệu này.' };
  }

  return {
    ok: true,
    value: {
      title,
      subject,
      category,
      summary,
      contentText,
      diagramDataUrl,
      topics,
      scope,
      classId,
      classCode,
      studentAccountId,
      studentName,
    },
  };
}

export interface RoadmapTelemetrySummary {
  totalAttempts: number;
  studentCountAnalyzed: number;
  averageAccuracyPercent: number;
  averageScorePercent: number;
  weakTopics: TopicCategory[];
  weakTopicDetails: Array<{
    topic: TopicCategory;
    label: string;
    accuracyPercent: number;
    attempted: number;
    wrong: number;
  }>;
  strongTopicDetails: Array<{
    topic: TopicCategory;
    label: string;
    accuracyPercent: number;
    attempted: number;
  }>;
  recentAttemptsBrief: string[];
}

export function buildTelemetrySummaryForRoadmap(params: {
  subject: CourseSubject;
  attempts: ExamAttempt[];
  studentCountAnalyzed?: number;
}): RoadmapTelemetrySummary {
  const subjectAttempts = filterAttemptsBySubject(params.attempts, params.subject);
  const totalAttempts = subjectAttempts.length;

  if (totalAttempts === 0) {
    return {
      totalAttempts: 0,
      studentCountAnalyzed: params.studentCountAnalyzed ?? 0,
      averageAccuracyPercent: 0,
      averageScorePercent: 0,
      weakTopics: [],
      weakTopicDetails: [],
      strongTopicDetails: [],
      recentAttemptsBrief: [],
    };
  }

  const accSum = subjectAttempts.reduce((acc, a) => acc + (a.score.accuracyPercent ?? 0), 0);
  const scorePctSum = subjectAttempts.reduce((acc, a) => {
    const pct = a.score.maxScore > 0 ? (a.score.finalScore / a.score.maxScore) * 100 : 0;
    return acc + pct;
  }, 0);

  const topicPerf = analyzeTopicPerformance(subjectAttempts).filter(
    (t) => t.totalAttempted > 0
  );

  const weakTopicDetails = topicPerf
    .filter((t) => t.accuracyPercent < 80 || t.wrongCount > 0)
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent || b.wrongCount - a.wrongCount)
    .slice(0, 5)
    .map((t) => ({
      topic: t.topic,
      label: getTopicLabelForSubject(t.topic, params.subject),
      accuracyPercent: t.accuracyPercent,
      attempted: t.totalAttempted,
      wrong: t.wrongCount,
    }));

  const strongTopicDetails = topicPerf
    .filter((t) => t.accuracyPercent >= 80 && t.totalAttempted >= 2)
    .sort((a, b) => b.accuracyPercent - a.accuracyPercent)
    .slice(0, 4)
    .map((t) => ({
      topic: t.topic,
      label: getTopicLabelForSubject(t.topic, params.subject),
      accuracyPercent: t.accuracyPercent,
      attempted: t.totalAttempted,
    }));

  const recentAttemptsBrief = [...subjectAttempts]
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, 6)
    .map(
      (a) =>
        `${a.studentName || 'HS'} · ${a.examTitle}: ${a.score.finalScore}/${a.score.maxScore}đ (${a.score.accuracyPercent}%)`
    );

  return {
    totalAttempts,
    studentCountAnalyzed: params.studentCountAnalyzed ?? 1,
    averageAccuracyPercent: Math.round(accSum / totalAttempts),
    averageScorePercent: Math.round(scorePctSum / totalAttempts),
    weakTopics: weakTopicDetails.map((w) => w.topic),
    weakTopicDetails,
    strongTopicDetails,
    recentAttemptsBrief,
  };
}

export interface GeneratedRoadmapDraft {
  title: string;
  summaryVi: string;
  strengthsVi: string[];
  focusGapsVi: string[];
  weakTopics: TopicCategory[];
  weeks: AiLearningRoadmapWeek[];
  generatedByModel: string;
}

function normalizeBlueprintId(
  raw: unknown
): 'preliminary' | 'national_final' | 'quick_reflex' {
  if (raw === 'preliminary' || raw === 'national_final' || raw === 'quick_reflex') {
    return raw;
  }
  return 'quick_reflex';
}

function normalizeDifficultyPreset(
  raw: unknown
): 'standard' | 'final_boost' | 'hardcore' {
  if (raw === 'standard' || raw === 'final_boost' || raw === 'hardcore') {
    return raw;
  }
  return 'standard';
}

function normalizeTopicsList(raw: unknown): TopicCategory[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw.filter(
        (item): item is TopicCategory =>
          typeof item === 'string' && (VALID_TOPICS as string[]).includes(item)
      )
    )
  ).slice(0, 6);
}

/** Sanitizes and bounds AI-generated roadmap JSON so it strictly satisfies firestore.rules. */
export function sanitizeRoadmapDraft(
  raw: unknown,
  fallbackMeta: {
    targetLabel: string;
    subject: CourseSubject;
    durationWeeks: number;
    fallbackWeakTopics?: TopicCategory[];
    modelName?: string;
  }
): GeneratedRoadmapDraft {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const clampedWeeks = Math.max(1, Math.min(12, Math.round(fallbackMeta.durationWeeks || 4)));

  const title =
    String(obj.title ?? '').trim().slice(0, 180) ||
    `Lộ trình ôn thi HKICO (${fallbackMeta.targetLabel})`;
  const summaryVi =
    String(obj.summaryVi ?? '').trim().slice(0, 2000) ||
    `Lộ trình cá nhân hóa ${clampedWeeks} tuần dành cho ${fallbackMeta.targetLabel}.`;

  const strengthsVi = Array.isArray(obj.strengthsVi)
    ? obj.strengthsVi
        .map((s) => String(s ?? '').trim().slice(0, 240))
        .filter(Boolean)
        .slice(0, 8)
    : [];

  const focusGapsVi = Array.isArray(obj.focusGapsVi)
    ? obj.focusGapsVi
        .map((s) => String(s ?? '').trim().slice(0, 240))
        .filter(Boolean)
        .slice(0, 8)
    : [];

  const weakTopics = normalizeTopicsList(obj.weakTopics);
  const effectiveWeakTopics =
    weakTopics.length > 0
      ? weakTopics
      : (fallbackMeta.fallbackWeakTopics ?? []).slice(0, 6);

  const rawWeeks = Array.isArray(obj.weeks) ? obj.weeks : [];
  const weeks: AiLearningRoadmapWeek[] = rawWeeks
    .slice(0, 12)
    .map((item, idx) => {
      const w = (item ?? {}) as Record<string, unknown>;
      const drill = (w.practiceDrill ?? {}) as Record<string, unknown>;
      const focusTopics = normalizeTopicsList(w.focusTopics);
      const drillTopics = normalizeTopicsList(drill.topics);
      return {
        weekNumber:
          typeof w.weekNumber === 'number' && Number.isFinite(w.weekNumber)
            ? Math.max(1, Math.min(12, Math.round(w.weekNumber)))
            : idx + 1,
        title:
          String(w.title ?? '').trim().slice(0, 140) ||
          `Tuần ${idx + 1}: Ôn luyện trọng tâm`,
        objective:
          String(w.objective ?? '').trim().slice(0, 400) ||
          'Củng cố kiến thức nền và tăng tốc phản xạ giải đề chuẩn HKICO.',
        focusTopics: focusTopics.length > 0 ? focusTopics : effectiveWeakTopics.slice(0, 2),
        recommendedResources: Array.isArray(w.recommendedResources)
          ? w.recommendedResources
              .map((r) => String(r ?? '').trim().slice(0, 180))
              .filter(Boolean)
              .slice(0, 6)
          : [],
        practiceDrill: {
          blueprintId: normalizeBlueprintId(drill.blueprintId),
          difficultyPreset: normalizeDifficultyPreset(drill.difficultyPreset),
          topics:
            drillTopics.length > 0
              ? drillTopics
              : focusTopics.length > 0
              ? focusTopics
              : effectiveWeakTopics.slice(0, 2),
          note:
            String(drill.note ?? '').trim().slice(0, 260) ||
            'Luyện đề phản xạ theo cấu trúc chuẩn HKICO và xem lại giải thích các câu sai.',
        },
        teacherActionNote: String(w.teacherActionNote ?? '').trim().slice(0, 320),
      };
    });

  if (weeks.length === 0) {
    weeks.push({
      weekNumber: 1,
      title: 'Tuần 1: Củng cố nền tảng & Chữa lỗi trọng tâm',
      objective: 'Hoàn thành kiểm tra phản xạ đầu vào và rà soát các chuyên đề dễ nhầm.',
      focusTopics: effectiveWeakTopics.slice(0, 2),
      recommendedResources: [],
      practiceDrill: {
        blueprintId: 'quick_reflex',
        difficultyPreset: 'standard',
        topics: effectiveWeakTopics.slice(0, 2),
        note: 'Bắt đầu bằng 1 đề phản xạ 10 câu để xác định tốc độ xử lý.',
      },
      teacherActionNote: 'Kiểm tra vở ghi chú và chữa trực tiếp 3 câu sai tiêu biểu.',
    });
  }

  return {
    title,
    summaryVi,
    strengthsVi,
    focusGapsVi,
    weakTopics: effectiveWeakTopics,
    weeks,
    generatedByModel:
      String(obj.generatedByModel ?? fallbackMeta.modelName ?? 'gemini-4-hydrogen')
        .trim()
        .slice(0, 80),
  };
}

export function validateSaveRoadmapMeta(params: {
  targetType: RoadmapTargetType;
  classId: string;
  studentAccountId: string;
  subject: CourseSubject;
  title: string;
  weeks: AiLearningRoadmapWeek[];
}): { ok: true } | { ok: false; errorVi: string } {
  if (!VALID_SUBJECTS.includes(params.subject)) {
    return { ok: false, errorVi: 'Môn học không hợp lệ.' };
  }
  if (!params.title.trim()) {
    return { ok: false, errorVi: 'Vui lòng nhập tiêu đề lộ trình.' };
  }
  if (params.targetType === 'class' && !params.classId.trim()) {
    return { ok: false, errorVi: 'Vui lòng chọn lớp học nhận lộ trình.' };
  }
  if (params.targetType === 'student' && !params.studentAccountId.trim()) {
    return { ok: false, errorVi: 'Vui lòng chọn học sinh nhận lộ trình.' };
  }
  if (!Array.isArray(params.weeks) || params.weeks.length === 0) {
    return { ok: false, errorVi: 'Lộ trình phải có ít nhất 1 tuần học.' };
  }
  return { ok: true };
}

export interface FallbackRoadmapParams {
  subject: CourseSubject;
  targetType: RoadmapTargetType;
  targetName: string;
  goal: string;
  durationWeeks: number;
  customInstructions?: string;
  telemetry: RoadmapTelemetrySummary;
  selectedResources: Array<{
    id?: string;
    title: string;
    category?: string;
    topics?: string[];
    summary?: string;
    contentText?: string;
  }>;
}

/**
 * Deterministic, pedagogy-aware HKICO roadmap synthesizer used when GEMINI_API_KEY
 * is not configured or the upstream LLM API is temporarily unavailable / static hosting.
 */
export function buildDeterministicFallbackRoadmap(
  params: FallbackRoadmapParams
): GeneratedRoadmapDraft {
  const weeksCount = Math.max(1, Math.min(8, Math.round(params.durationWeeks || 4)));
  const subjectNames: Record<CourseSubject, string> = {
    scratch: 'Scratch',
    blockly: 'Blockly',
    python: 'Python',
  };
  const subjLabel = subjectNames[params.subject] ?? 'HKICO';

  const weakDetails = params.telemetry.weakTopicDetails ?? [];
  const strongDetails = params.telemetry.strongTopicDetails ?? [];
  const weakTopics: TopicCategory[] =
    weakDetails.length > 0
      ? weakDetails.map((w) => w.topic)
      : params.subject === 'python'
      ? ['variables', 'loops', 'text', 'lists']
      : params.subject === 'scratch'
      ? ['variables', 'loops', 'logic', 'text']
      : ['blockly_core', 'loops', 'logic', 'colour_turtle'];

  const strengthsVi =
    strongDetails.length > 0
      ? strongDetails.map(
          (s) => `${s.label}: đạt ${s.accuracyPercent}% qua ${s.attempted} lượt câu hỏi.`
        )
      : [
          params.telemetry.totalAttempts > 0
            ? `Đã tích lũy ${params.telemetry.totalAttempts} lượt luyện tập ${subjLabel} (độ chính xác TB ${params.telemetry.averageAccuracyPercent}%).`
            : `Khởi tạo lộ trình chuẩn HKICO ${subjLabel} từ nền tảng đến phản xạ thi đấu.`,
        ];

  const focusGapsVi =
    weakDetails.length > 0
      ? weakDetails.map(
          (w) =>
            `${w.label}: mới đạt ${w.accuracyPercent}% (${w.wrong}/${w.attempted} câu sai) — cần luyện bổ sung theo tài liệu.`
        )
      : [
          `Củng cố kỹ năng đọc hiểu hình khối/mã nguồn nhanh và tránh mất điểm (-1đ) với các câu bẫy ${subjLabel}.`,
        ];

  const resources = params.selectedResources ?? [];
  const weeks: AiLearningRoadmapWeek[] = [];

  for (let i = 0; i < weeksCount; i += 1) {
    const wNum = i + 1;
    const isLast = wNum === weeksCount;
    const isMid = wNum >= Math.ceil(weeksCount / 2) && !isLast;
    const topicSlice: TopicCategory[] = [
      weakTopics[i % weakTopics.length],
      weakTopics[(i + 1) % weakTopics.length],
    ].filter((t, idx, arr) => Boolean(t) && arr.indexOf(t) === idx);

    const matchedRes =
      resources.length > 0
        ? [
            resources[i % resources.length],
            ...(resources.length > 1 && isLast ? [resources[(i + 1) % resources.length]] : []),
          ]
        : [];
    const resTitles = matchedRes.map((r) => r.title);
    const primaryTopicLabel = getTopicLabelForSubject(topicSlice[0] ?? 'logic', params.subject);

    const blueprintId: 'quick_reflex' | 'preliminary' | 'national_final' =
      wNum === 1
        ? 'quick_reflex'
        : isLast
        ? 'national_final'
        : isMid
        ? 'preliminary'
        : 'quick_reflex';

    const difficultyPreset: 'standard' | 'final_boost' | 'hardcore' =
      wNum === 1 ? 'standard' : isLast ? 'hardcore' : 'final_boost';

    const resSnippet =
      matchedRes[0]?.summary ||
      matchedRes[0]?.contentText?.slice(0, 140).replace(/\s+/g, ' ') ||
      '';

    const title =
      wNum === 1
        ? `Tuần ${wNum}: Củng cố nền tảng & ${primaryTopicLabel}`
        : isLast
        ? `Tuần ${wNum}: Tổng duyệt & Thi thử chuẩn Chung kết Quốc gia`
        : `Tuần ${wNum}: Bứt phá chuyên đề ${primaryTopicLabel}`;

    const objective = [
      `Trọng tâm ${primaryTopicLabel} hướng tới mục tiêu "${params.goal.slice(0, 90)}".`,
      resTitles.length > 0
        ? `Nghiên cứu kỹ tài liệu "${resTitles[0]}"${resSnippet ? ` (${resSnippet})` : ''}.`
        : `Hoàn thành trọn bộ đề ảnh cắt PDF chuẩn HKICO ${subjLabel} cho chuyên đề tuần này.`,
      params.customInstructions
        ? `Lưu ý GV: ${params.customInstructions.slice(0, 120)}.`
        : '',
    ]
      .filter(Boolean)
      .join(' ');

    weeks.push({
      weekNumber: wNum,
      title,
      objective: objective.slice(0, 390),
      focusTopics: topicSlice,
      recommendedResources: resTitles,
      practiceDrill: {
        blueprintId,
        difficultyPreset,
        topics: topicSlice,
        note:
          wNum === 1
            ? `Luyện 1–2 gói phản xạ nhanh 10 câu (100% ảnh đề thật) để làm quen nhịp thi.`
            : isLast
            ? `Thi thử 1 đề 20 câu chế độ Hardcore bấm giờ nghiêm ngặt, ưu tiên chiến thuật bỏ câu chưa chắc chắn.`
            : `Làm 1 đề 16 câu chuẩn Vòng loại tập trung vào ${primaryTopicLabel} và rà soát giải thích chi tiết từng câu sai.`,
      },
      teacherActionNote:
        resTitles.length > 0
          ? `Giao học sinh đọc trước "${resTitles[0]}" và kiểm tra lại 3 câu dễ nhầm nhất sau buổi luyện.`
          : `Theo dõi tỷ lệ chính xác chuyên đề ${primaryTopicLabel} sau bài luyện tuần ${wNum}.`,
    });
  }

  return sanitizeRoadmapDraft(
    {
      title: `Lộ trình ${subjLabel} ${weeksCount} tuần · ${params.targetName}`,
      summaryVi: `Lộ trình cá nhân hóa ${weeksCount} tuần cho ${
        params.targetType === 'class' ? 'lớp' : 'học sinh'
      } ${params.targetName}${
        resources.length > 0
          ? `, lồng ghép ${resources.length} tài liệu riêng Thầy/Cô đã xây dựng (${resources
              .slice(0, 3)
              .map((r) => r.title)
              .join(', ')})`
          : ''
      }.`,
      strengthsVi,
      focusGapsVi,
      weakTopics,
      weeks,
      generatedByModel: 'hkico-resource-synthesizer',
    },
    {
      targetLabel: params.targetName,
      subject: params.subject,
      durationWeeks: weeksCount,
      fallbackWeakTopics: weakTopics,
      modelName: 'hkico-resource-synthesizer',
    }
  );
}
