import type {
  CourseSubject,
  ExamMode,
  ExamRoundType,
  OptionLetter,
  Question,
} from '../types/exam';

export type DocQuizScope = 'subject' | 'class';
export type DocQuizTopic = Question['topic'];

export interface DocQuizQuestionItem {
  id: string;
  number: number;
  prompt: string;
  options: Array<{ letter: 'A' | 'B' | 'C' | 'D'; text: string }>;
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  topic: DocQuizTopic;
  difficulty: 'foundation' | 'intermediate' | 'olympiad';
  explanationVi: string;
  commonMistakeVi: string;
}

export interface DocQuizRecord {
  id: string;
  title: string;
  subject: CourseSubject;
  sourceResourceId: string;
  sourceResourceTitle: string;
  scope: DocQuizScope;
  classId: string;
  classCode: string;
  durationMinutes: number;
  questions: DocQuizQuestionItem[];
  authorUid: string;
  authorName: string;
  authorRole: 'superadmin' | 'teacher';
  createdAt: string;
  updatedAt: string;
}

export interface DocQuizSaveInput {
  id?: string;
  title: string;
  subject: CourseSubject;
  sourceResourceId?: string;
  sourceResourceTitle?: string;
  scope: DocQuizScope;
  classId?: string;
  classCode?: string;
  durationMinutes: number;
  questions: DocQuizQuestionItem[];
}

const VALID_TOPICS: DocQuizTopic[] = [
  'loops',
  'lists',
  'text',
  'logic',
  'math',
  'variables',
  'functions',
  'colour_turtle',
  'blockly_core',
];

const VALID_LETTERS: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];

export function sanitizeDocQuizQuestions(
  rawList: unknown,
  subject: CourseSubject,
  maxQuestions = 20
): DocQuizQuestionItem[] {
  if (!Array.isArray(rawList)) return [];
  const out: DocQuizQuestionItem[] = [];
  const defaultTopic: DocQuizTopic =
    subject === 'scratch' ? 'colour_turtle' : subject === 'python' ? 'lists' : 'loops';

  for (let i = 0; i < rawList.length && out.length < maxQuestions; i += 1) {
    const raw = rawList[i] as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object') continue;

    const prompt = String(raw.prompt ?? '').trim().slice(0, 600);
    if (prompt.length < 6) continue;

    const rawOpts = Array.isArray(raw.options) ? raw.options : [];
    const optMap = new Map<'A' | 'B' | 'C' | 'D', string>();

    rawOpts.forEach((opt, idx) => {
      if (typeof opt === 'string') {
        const letter = VALID_LETTERS[idx];
        if (letter && opt.trim()) optMap.set(letter, opt.trim().slice(0, 260));
      } else if (opt && typeof opt === 'object') {
        const rec = opt as Record<string, unknown>;
        const rawLetter = String(rec.letter ?? VALID_LETTERS[idx] ?? '').toUpperCase() as
          | 'A'
          | 'B'
          | 'C'
          | 'D';
        const text = String(rec.text ?? '').trim().slice(0, 260);
        if (VALID_LETTERS.includes(rawLetter) && text) {
          optMap.set(rawLetter, text);
        }
      }
    });

    if (optMap.size < 4) continue;
    const options = VALID_LETTERS.map((letter) => ({
      letter,
      text: optMap.get(letter) ?? '',
    }));

    const rawAns = String(raw.correctAnswer ?? 'A').trim().toUpperCase() as
      | 'A'
      | 'B'
      | 'C'
      | 'D';
    const correctAnswer = VALID_LETTERS.includes(rawAns) ? rawAns : 'A';

    const rawTopic = String(raw.topic ?? '') as DocQuizTopic;
    const topic = VALID_TOPICS.includes(rawTopic) ? rawTopic : defaultTopic;

    const rawDiff = String(raw.difficulty ?? '');
    const difficulty: 'foundation' | 'intermediate' | 'olympiad' =
      rawDiff === 'foundation' || rawDiff === 'intermediate' || rawDiff === 'olympiad'
        ? rawDiff
        : 'intermediate';

    const explanationVi =
      String(raw.explanationVi ?? '').trim().slice(0, 600) ||
      `Đáp án đúng là ${correctAnswer} theo nội dung trọng tâm của tài liệu.`;
    const commonMistakeVi =
      String(raw.commonMistakeVi ?? '').trim().slice(0, 320) ||
      'Đọc kỹ điều kiện biên và thứ tự thực thi lệnh trước khi chọn đáp án.';

    const number = out.length + 1;
    out.push({
      id: String(raw.id ?? `dq-${Date.now().toString(36)}-${number}`).slice(0, 64),
      number,
      prompt,
      options,
      correctAnswer,
      topic,
      difficulty,
      explanationVi,
      commonMistakeVi,
    });
  }

  return out;
}

/**
 * Deterministic educational quiz fallback when Gemini is unavailable or returns fewer questions.
 * Extracts real sentences/terms from the uploaded document so teachers still get editable drafts.
 */
export function buildFallbackQuizFromDocumentText(params: {
  title: string;
  subject: CourseSubject;
  contentText: string;
  count: number;
  difficulty?: 'foundation' | 'intermediate' | 'olympiad';
}): DocQuizQuestionItem[] {
  const count = Math.max(1, Math.min(20, Math.floor(params.count || 5)));
  const subjectLabel =
    params.subject === 'scratch'
      ? 'Scratch'
      : params.subject === 'python'
      ? 'Python'
      : 'Blockly';
  const defaultTopic: DocQuizTopic =
    params.subject === 'scratch'
      ? 'colour_turtle'
      : params.subject === 'python'
      ? 'lists'
      : 'loops';
  const diff = params.difficulty ?? 'intermediate';

  const cleanSentences = params.contentText
    .replace(/\[Trang\s+\d+\]/gi, ' ')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 24 && s.length <= 220);

  const templates: Array<{
    prompt: string;
    options: [string, string, string, string];
    correctAnswer: 'A' | 'B' | 'C' | 'D';
    topic: DocQuizTopic;
    explanationVi: string;
    commonMistakeVi: string;
  }> = [
    {
      prompt: `Theo nội dung tài liệu "${params.title}" (${subjectLabel}), nhận định nào sau đây mô tả ĐÚNG trọng tâm kiến thức được trình bày?`,
      options: [
        cleanSentences[0]?.slice(0, 150) ||
          `Phân tích tuần tự từng bước lệnh và kiểm tra giá trị biến sau mỗi vòng lặp trong ${subjectLabel}.`,
        'Bỏ qua giá trị khởi tạo của biến vì chương trình luôn tự gán bằng 1.',
        'Các lệnh điều kiện luôn chạy đồng thời cả nhánh Đúng và nhánh Sai.',
        'Thứ tự đặt khối lệnh không ảnh hưởng đến kết quả đầu ra.',
      ],
      correctAnswer: 'A',
      topic: defaultTopic,
      explanationVi: `Nội dung gốc trong tài liệu "${params.title}" nhấn mạnh đúng ý A.`,
      commonMistakeVi: 'Nhầm lẫn giữa thứ tự chạy tuần tự và điều kiện rẽ nhánh.',
    },
    {
      prompt: `Trong chuyên đề "${params.title}" (${subjectLabel}), khi gặp vòng lặp lồng nhau 3 lần bên ngoài và 4 lần bên trong, lệnh nằm trong cùng được thực thi tổng cộng bao nhiêu lần?`,
      options: ['7 lần', '12 lần', '34 lần', '4 lần'],
      correctAnswer: 'B',
      topic: 'loops',
      explanationVi: 'Vòng lặp lồng nhau nhân số lần lặp: 3 × 4 = 12 lần thực thi.',
      commonMistakeVi: 'Cộng 3 + 4 = 7 thay vì nhân số lần lặp của hai vòng.',
    },
    {
      prompt: `Khi kiểm tra điều kiện logic trong bài tập "${params.title}" (${subjectLabel}), biểu thức (A Đúng AND B Sai) cho kết quả gì?`,
      options: ['Đúng (True)', 'Sai (False)', 'Bằng 1', 'Lỗi cú pháp'],
      correctAnswer: 'B',
      topic: 'logic',
      explanationVi: 'Phép AND chỉ trả về Đúng khi tất cả các mệnh đề thành phần đều Đúng.',
      commonMistakeVi: 'Nhầm lẫn phép AND (VÀ) với phép OR (HOẶC).',
    },
    {
      prompt: `Cho biến S ban đầu bằng 0. Lặp 5 lần thao tác: tăng S thêm 2. Sau khi kết thúc vòng lặp, giá trị của S là bao nhiêu?`,
      options: ['5', '7', '10', '12'],
      correctAnswer: 'C',
      topic: 'variables',
      explanationVi: 'Mỗi vòng lặp S tăng thêm 2, sau 5 vòng S = 0 + 5 × 2 = 10.',
      commonMistakeVi: 'Đếm thiếu hoặc thừa 1 vòng lặp khi không ghi bảng truy vết.',
    },
    {
      prompt: `Khi ôn luyện tài liệu "${params.title}", phương pháp nào giúp tránh sai sót nhất trong đề thi HKICO ${subjectLabel}?`,
      options: [
        'Đoán nhanh kết quả ở dòng cuối mà không theo dõi biến.',
        'Lập bảng truy vết giá trị từng biến sau mỗi bước lặp và kiểm tra điều kiện dừng.',
        'Chỉ đọc câu hỏi mà bỏ qua các khối khởi tạo ban đầu.',
        'Thay đổi ngẫu nhiên thứ tự câu lệnh để thử kết quả.',
      ],
      correctAnswer: 'B',
      topic: 'blockly_core',
      explanationVi: 'Lập bảng truy vết từng bước giúp phát hiện chính xác lỗi biên (off-by-one) và cập nhật biến.',
      commonMistakeVi: 'Bỏ sót giá trị khởi tạo hoặc tính nhẩm dẫn đến sai lệch ở vòng cuối.',
    },
    {
      prompt: `Nếu một chương trình ${subjectLabel} có câu lệnh rẽ nhánh "Nếu x > 10 thì in A, ngược lại in B" với x = 10, kết quả in ra là gì?`,
      options: ['In A', 'In B', 'In cả A và B', 'Không in gì'],
      correctAnswer: 'B',
      topic: 'logic',
      explanationVi: 'Điều kiện là x > 10 (lớn hơn hẳn), nên khi x = 10 điều kiện Sai và chương trình chạy nhánh ngược lại in B.',
      commonMistakeVi: 'Nhầm dấu > (lớn hơn) với >= (lớn hơn hoặc bằng).',
    },
    {
      prompt: `Trong bài toán chia lấy dư của HKICO (${subjectLabel}), giá trị của phép tính 17 mod 5 (17 % 5) bằng bao nhiêu?`,
      options: ['3', '2', '5', '12'],
      correctAnswer: 'B',
      topic: 'math',
      explanationVi: '17 chia 5 được thương 3 và số dư là 2 (vì 5 × 3 + 2 = 17).',
      commonMistakeVi: 'Nhầm giữa thương (3) và số dư (2).',
    },
    {
      prompt: `Mục đích chính của việc tách một đoạn lệnh lặp đi lặp lại thành Hàm (Function / Khối của tôi) trong ${subjectLabel} là gì?`,
      options: [
        'Làm chương trình dài hơn và khó đọc hơn.',
        'Tái sử dụng mã lệnh gọn gàng, dễ kiểm tra và sửa lỗi ở một nơi duy nhất.',
        'Bắt buộc để biến số có thể lưu được số nguyên.',
        'Chỉ dùng khi chương trình không có vòng lặp.',
      ],
      correctAnswer: 'B',
      topic: 'functions',
      explanationVi: 'Hàm giúp gom nhóm logic lặp lại, giảm sai sót và dễ bảo trì.',
      commonMistakeVi: 'Quên gọi hàm sau khi định nghĩa hàm.',
    },
  ];

  const items: DocQuizQuestionItem[] = [];
  for (let i = 0; i < count; i += 1) {
    const tpl = templates[i % templates.length];
    const sentenceHint = cleanSentences[i + 1];
    const prompt =
      i >= templates.length && sentenceHint
        ? `Dựa trên trích đoạn trong "${params.title}": "${sentenceHint.slice(0, 140)}..." — phát biểu nào đúng nhất?`
        : tpl.prompt;

    items.push({
      id: `dq-fb-${i + 1}`,
      number: i + 1,
      prompt,
      options: VALID_LETTERS.map((letter, idx) => ({
        letter,
        text: tpl.options[idx],
      })),
      correctAnswer: tpl.correctAnswer,
      topic: tpl.topic,
      difficulty: diff,
      explanationVi: tpl.explanationVi,
      commonMistakeVi: tpl.commonMistakeVi,
    });
  }

  return items;
}

export function validateDocQuizSaveInput(
  input: DocQuizSaveInput,
  actorRole: 'superadmin' | 'teacher'
): { ok: true; value: DocQuizSaveInput } | { ok: false; errorVi: string } {
  const title = String(input.title ?? '').trim().slice(0, 200);
  if (title.length < 3) {
    return { ok: false, errorVi: 'Tên bộ Quiz cần tối thiểu 3 ký tự.' };
  }

  if (!['scratch', 'blockly', 'python'].includes(input.subject)) {
    return { ok: false, errorVi: 'Môn học không hợp lệ.' };
  }

  const scope: DocQuizScope = actorRole === 'teacher' ? 'class' : input.scope;
  const classId = scope === 'class' ? String(input.classId ?? '').trim().slice(0, 128) : '';
  const classCode = scope === 'class' ? String(input.classCode ?? '').trim().slice(0, 40) : '';

  if (scope === 'class' && !classId) {
    return {
      ok: false,
      errorVi:
        actorRole === 'teacher'
          ? 'Giáo viên vui lòng chọn Lớp phụ trách để xuất bản bộ Quiz này.'
          : 'Vui lòng chọn lớp áp dụng hoặc chuyển phạm vi sang Toàn môn.',
    };
  }

  const durationMinutes = Math.max(5, Math.min(90, Math.round(Number(input.durationMinutes) || 20)));
  const cleanQuestions = sanitizeDocQuizQuestions(input.questions, input.subject, 25);
  if (cleanQuestions.length === 0) {
    return { ok: false, errorVi: 'Bộ Quiz cần ít nhất 1 câu hỏi đầy đủ 4 đáp án A–D.' };
  }

  return {
    ok: true,
    value: {
      id: input.id?.trim().slice(0, 160) || undefined,
      title,
      subject: input.subject,
      sourceResourceId: String(input.sourceResourceId ?? '').trim().slice(0, 160),
      sourceResourceTitle: String(input.sourceResourceTitle ?? '').trim().slice(0, 200),
      scope,
      classId,
      classCode,
      durationMinutes,
      questions: cleanQuestions,
    },
  };
}

/**
 * Converts a saved `DocQuizRecord` into a playable ExamWorkspace launch payload.
 */
export function buildDocQuizLaunchPayload(
  quiz: DocQuizRecord,
  mode: ExamMode = 'practice'
): {
  title: string;
  mode: ExamMode;
  questions: Question[];
  scoringConfig: {
    basePoints: number;
    correctPoints: number;
    wrongPenalty: number;
    roundType: ExamRoundType;
    maxScore: number;
    durationMinutes: number;
  };
} {
  const numericSeed =
    quiz.subject === 'python' ? 9200 : quiz.subject === 'scratch' ? 9100 : 9000;
  const mapDifficulty = (d: DocQuizQuestionItem['difficulty']): Question['difficulty'] =>
    d === 'foundation' ? 'basic' : d === 'olympiad' ? 'advanced' : 'intermediate';

  const questions: Question[] = quiz.questions.map((q, idx) => ({
    id: `${quiz.id}_q${idx + 1}`,
    examId: numericSeed,
    number: idx + 1,
    topic: q.topic,
    difficulty: mapDifficulty(q.difficulty),
    prompt: q.prompt,
    options: q.options.map((o) => ({ letter: o.letter as OptionLetter, text: o.text })),
    correctAnswer: q.correctAnswer as OptionLetter,
    explanationVi: q.explanationVi,
    commonMistakeVi: q.commonMistakeVi,
  }));

  const isHkicoStandard20 = questions.length === 20;

  return {
    title: quiz.title,
    mode,
    questions,
    scoringConfig: isHkicoStandard20
      ? {
          basePoints: 20,
          correctPoints: 4,
          wrongPenalty: 1,
          roundType: 'national_final',
          maxScore: 100,
          durationMinutes: quiz.durationMinutes || 60,
        }
      : {
          basePoints: 0,
          correctPoints: 2,
          wrongPenalty: 0,
          roundType: 'preliminary',
          maxScore: questions.length * 2,
          durationMinutes: quiz.durationMinutes,
        },
  };
}
