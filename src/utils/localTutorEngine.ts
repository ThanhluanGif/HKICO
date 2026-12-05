import { CourseSubject, SUBJECT_INFO } from '../types/exam';
import { BOOTSTRAPPED_ADMIN_EMAIL } from './accountValidation';
import {
  evaluateUserChatGuardrail,
  sanitizeAssistantOutput,
  sanitizeContextString,
  SerializedQuestionContext,
  stripVietnameseDiacritics,
} from './chatGuardrails';
import { resolveQuestionQueryFromKnowledgeBase } from './chatbotKnowledge';

export interface LocalTutorStudentContext {
  name?: string;
  studentCode?: string;
  school?: string;
  grade?: string;
  classCode?: string;
  className?: string;
  teacherName?: string;
  classSchedule?: string;
  activeSubject?: CourseSubject;
  allowedSubjects?: CourseSubject[];
  isAdmin?: boolean;
  totalAttempts?: number;
  weakTopics?: string[];
  recentExamSummary?: string;
  questionContext?: SerializedQuestionContext | null;
  completedQuestionIds?: string[];
  completedAnswersMap?: Record<string, string>;
  isSignedIn?: boolean;
}

export interface LocalTutorInput {
  userMessage: string;
  historyTurns?: Array<{ role: 'user' | 'assistant'; text: string }>;
  studentContext?: LocalTutorStudentContext;
}

const UNKNOWN_PLATFORM_INFO_REPLY =
  'Mình chưa có thông tin này trong nội dung bài học và hướng dẫn của nền tảng SteamLab TL · HKICO Arena nên mình không đoán nhé! Mình có thể giúp em giải thích câu hỏi đã làm trong Scratch/Blockly/Python, hướng dẫn từng bước bài Toán/Khoa học liên quan đến lập trình, hoặc giải đáp cách dùng website (tài khoản, lớp học, cách tính điểm HKICO, XP/huy hiệu).';

function trySolveVerifiedStepByStepMath(rawQuery: string, queryNorm: string): string | null {
  // 1. Polygon exterior angle for Scratch/Blockly/Logo turtle graphics
  const polyMatch = queryNorm.match(
    /(?:da\s*giac(?:\s*deu)?|hinh)\s*(\d{1,2})\s*canh|(\d{1,2})\s*canh.*(?:goc\s*quay|ngoai)/
  );
  if (polyMatch && /\b(goc|quay|pen|rua|turtle|da\s*giac)\b/.test(queryNorm)) {
    const sides = Number(polyMatch[1] || polyMatch[2]);
    if (sides >= 3 && sides <= 36) {
      const extAngle = Number((360 / sides).toFixed(2));
      const checkTotal = Number((extAngle * sides).toFixed(2));
      return [
        `**Giải từng bước bài toán góc quay đa giác đều ${sides} cạnh:**`,
        `• **Bước 1:** Tổng các góc quay ngoài để đi hết một vòng khép kín luôn là \`360°\`.`,
        `• **Bước 2:** Chia đều cho ${sides} cạnh: \`360° / ${sides} = ${extAngle}°\`.`,
        `• **Tự kiểm tra lại kết quả:** Lấy \`${sides} × ${extAngle}° = ${checkTotal}°\` (khớp \`360°\` nên phép tính chính xác!).`,
        `• **Kết luận:** Mỗi góc quay ở mỗi đỉnh là **${extAngle}°**.`,
      ].join('\n');
    }
  }

  // 2. Modulo / division check (common in Blockly & Python HKICO)
  const modMatch = rawQuery.match(/(-?\d+)\s*(?:%|chia\s*lay\s*du|mod)\s*(-?\d+)/i);
  if (modMatch) {
    const a = Number(modMatch[1]);
    const b = Number(modMatch[2]);
    if (Number.isFinite(a) && Number.isFinite(b) && b !== 0 && Math.abs(a) <= 1_000_000) {
      const q = Math.trunc(a / b);
      const rJs = a % b;
      const rPy = ((a % b) + Math.abs(b)) % Math.abs(b);
      const qPy = Math.floor(a / b);
      const verifyPy = qPy * b + rPy;
      return [
        `**Giải từng bước phép chia lấy dư \`${a} % ${b}\`:**`,
        `• **Bước 1:** Tìm thương nguyên \`${a} // ${b} = ${qPy}\`.`,
        `• **Bước 2:** Lấy số bị chia trừ đi tích: \`${a} - (${qPy} × ${b}) = ${rPy}\`.`,
        ...(rJs !== rPy
          ? [`• *(Lưu ý: Nếu dùng số âm, Python ra \`${rPy}\`, một số ngôn ngữ khác tính theo dấu số bị chia là \`${rJs}\`; HKICO đa số dùng số dương).*`]
          : []),
        `• **Tự kiểm tra lại kết quả:** \`${qPy} × ${b} + ${rPy} = ${verifyPy}\` (khớp đúng bằng \`${a}\`, đồng thời \`0 <= ${rPy} < ${Math.abs(b)}\`).`,
        `• **Kết luận:** Kết quả là **${rPy}**${q !== qPy ? '' : ''}.`,
      ].join('\n');
    }
  }

  // 3. Explicit arithmetic question (e.g. "Tính 12 * 8 - 6" or "15 + 27 = ?")
  const mathAsk =
    /\b(tinh|ket\s*qua|bang\s*bao\s*nhieu|gia\s*tri|phep\s*tinh)\b/.test(queryNorm) ||
    /[=]$|=\s*\?/.test(rawQuery);
  const exprMatch = rawQuery.match(/(?:^|\s)(-?\d{1,5})\s*([+\-*/])\s*(-?\d{1,5})(?:\s|$|\?|=)/);
  if (mathAsk && exprMatch && !/\bcau\s*\d+|de\s*so/i.test(queryNorm)) {
    const a = Number(exprMatch[1]);
    const op = exprMatch[2];
    const b = Number(exprMatch[3]);
    if (op === '/' && b === 0) {
      return '• **Lưu ý Toán học:** Phép chia cho `0` không xác định, nên biểu thức này không tính được em nhé!';
    }
    const ans =
      op === '+'
        ? a + b
        : op === '-'
        ? a - b
        : op === '*'
        ? a * b
        : Number((a / b).toFixed(4));
    const checkDesc =
      op === '+'
        ? `${ans} - ${b} = ${a}`
        : op === '-'
        ? `${ans} + ${b} = ${a}`
        : op === '*'
        ? `${ans} / ${b} = ${a}`
        : `${ans} × ${b} = ${Number((ans * b).toFixed(2))}`;
    return [
      `**Giải từng bước phép tính \`${a} ${op} ${b}\`:**`,
      `• **Bước 1:** Xác định hai số hạng \`${a}\` và \`${b}\` cùng phép toán \`${op}\`.`,
      `• **Bước 2:** Thực hiện tính ra kết quả **${ans}**.`,
      `• **Tự kiểm tra lại kết quả:** Thử ngược lại \`${checkDesc}\` → Khớp chính xác!`,
    ].join('\n');
  }

  return null;
}

function isOutOfScopeQuery(queryNorm: string): boolean {
  return /\b(thoi\s*tiet|du\s*bao\s*thoi\s*tiet|gia\s*vang|ty\s*gia|chung\s*khoan|bitcoin|crypto|bong\s*da|world\s*cup|ca\s*si|dien\s*vien|nau\s*an|mon\s*pho|cong\s*thuc\s*nau|benh\s*tat|thuoc\s*chua|thu\s*do\s*(nuoc|cua)|chien\s*tranh|tong\s*thong|chinh\s*tri)\b/.test(
    queryNorm
  );
}

export interface LocalTutorOutput {
  reply: string;
  blocked: boolean;
  source: 'guardrail' | 'builtin_tutor';
}

function normalizeQuery(text: string): string {
  return stripVietnameseDiacritics(text)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function findOptionLine(
  optionsSummary: string[] | undefined,
  letter: string | null | undefined
): string | null {
  if (!optionsSummary || !letter) return null;
  const upper = letter.trim().toUpperCase();
  return (
    optionsSummary.find((line) => line.trim().toUpperCase().startsWith(`${upper}.`)) ??
    null
  );
}

function splitExplanationIntoSteps(explanation: string): string[] {
  const clean = explanation.trim();
  if (!clean) return [];
  const rawParts = clean
    .split(/(?:\n+|(?<=[.!?])\s+(?=[A-ZÀ-Ỹ0-9]))/u)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (rawParts.length <= 1) return [clean];
  return rawParts.slice(0, 5);
}

function buildSimilarPracticeExample(
  subject: CourseSubject,
  topicLabel: string
): string {
  const normTopic = normalizeQuery(topicLabel);

  if (subject === 'scratch') {
    if (normTopic.includes('vong lap') || normTopic.includes('loop')) {
      return [
        '**Ví dụ tương tự (Scratch — Vòng lặp):**',
        '```',
        'when green flag clicked',
        'set [x] to (0)',
        'repeat (4)',
        '  change [x] by (3)',
        'say (x)',
        '```',
        'Em thử nhẩm xem: sau 4 lần lặp, mỗi lần tăng `x` thêm `3`, nhân vật sẽ nói số mấy? (Gợi ý: `0 → 3 → 6 → 9 → 12`, đáp án là **12**).',
      ].join('\n');
    }
    if (normTopic.includes('pen') || normTopic.includes('chuyen dong') || normTopic.includes('toa do')) {
      return [
        '**Ví dụ tương tự (Scratch — Tọa độ & Chuyển động):**',
        'Nhân vật đang ở vị trí `(x = 0, y = 0)` hướng `90°` (sang phải). Nếu chạy `change x by (-40)` rồi `change y by (60)`, vị trí mới là gì?',
        '• Trục ngang `x`: `0 + (-40) = -40` (sang trái).',
        '• Trục dọc `y`: `0 + 60 = 60` (lên trên).',
        '→ Vị trí mới là **(-40, 60)**.',
      ].join('\n');
    }
    return [
      '**Ví dụ tương tự (Scratch — Tư duy sự kiện & biến):**',
      'Nếu đặt `set [score] to (5)`, sau đó dùng `if <score > 3> then change [score] by (2)` thì giá trị cuối cùng của `score` là bao nhiêu?',
      '• Vì `5 > 3` đúng (`true`), khối bên trong `if` được chạy → `score = 5 + 2 = 7`.',
    ].join('\n');
  }

  if (subject === 'python') {
    if (normTopic.includes('vong lap') || normTopic.includes('loop')) {
      return [
        '**Ví dụ tương tự (Python — Vòng lặp `for` & `range`):**',
        '```python',
        'total = 0',
        'for i in range(1, 5):',
        '    total += i',
        'print(total)',
        '```',
        'Em nhớ `range(1, 5)` chạy các giá trị `1, 2, 3, 4` (không lấy `5`). Vậy `total = 1 + 2 + 3 + 4 = 10`.',
      ].join('\n');
    }
    if (normTopic.includes('chuoi') || normTopic.includes('string') || normTopic.includes('text')) {
      return [
        '**Ví dụ tương tự (Python — Cắt chuỗi Slicing):**',
        '```python',
        's = "HKICO2025"',
        'print(s[1:4])',
        '```',
        '• Chỉ số bắt đầu từ `0`: `s[0]="H"`, `s[1]="K"`, `s[2]="I"`, `s[3]="C"`.',
        '• `s[1:4]` lấy từ chỉ số `1` đến `4 - 1 = 3` → kết quả là **`KIC`**.',
      ].join('\n');
    }
    if (normTopic.includes('list') || normTopic.includes('dict') || normTopic.includes('tuple')) {
      return [
        '**Ví dụ tương tự (Python — List & Chỉ số âm):**',
        '```python',
        'nums = [10, 20, 30, 40]',
        'nums.append(50)',
        'print(nums[-2])',
        '```',
        '• Sau `append(50)`, danh sách là `[10, 20, 30, 40, 50]`.',
        '• Phần tử cuối là `nums[-1] = 50`, phần tử áp chót là `nums[-2] = 40`.',
      ].join('\n');
    }
    return [
      '**Ví dụ tương tự (Python — Hàm & Giá trị trả về):**',
      '```python',
      'def calc(a, b=3):',
      '    return a * b',
      'print(calc(4))',
      '```',
      '• Tham số `b` có giá trị mặc định là `3`, nên `calc(4)` tính `4 * 3 = 12`.',
    ].join('\n');
  }

  // Default: Blockly
  if (normTopic.includes('danh sach') || normTopic.includes('list')) {
    return [
      '**Ví dụ tương tự (Blockly — Danh sách đánh số từ 1):**',
      'Tạo danh sách `["Apple", "Banana", "Cherry"]` rồi lấy phần tử `get # 2`:',
      '• Trong Blockly chuẩn, phần tử đầu tiên là `#1` (`"Apple"`), phần tử `#2` là **`"Banana"`** (khác với Python/JS đánh số từ `0`).',
    ].join('\n');
  }
  if (normTopic.includes('vong lap') || normTopic.includes('loop')) {
    return [
      '**Ví dụ tương tự (Blockly — Chạy vết vòng lặp):**',
      '`set Count to 1` → `repeat 4 times: change Count by 3` → `print Count`.',
      '• Trước vòng lặp: `Count = 1`.',
      '• Sau 4 lượt: `1 → 4 → 7 → 10 → 13`. Kết quả in ra là **13**.',
    ].join('\n');
  }
  return [
    '**Ví dụ tương tự (Blockly — Logic & Điều kiện):**',
    'Nếu `x = 6` và kiểm tra `if (x > 5) and (x < 10)`:',
    '• `6 > 5` đúng, `6 < 10` đúng → phép `and` trả về `true` nên nhánh `do` sẽ chạy.',
  ].join('\n');
}

function buildQuestionReviewReply(
  queryNorm: string,
  q: SerializedQuestionContext,
  fallbackSubject: CourseSubject,
  isTeacherBypass = false
): string {
  const subject = q.subject ?? fallbackSubject;
  const qLabel = q.questionNumber ? `Câu ${q.questionNumber}` : 'câu hỏi này';
  const examLabel = q.examTitle ? ` (${q.examTitle})` : '';
  const topicLabel = q.topicLabel || 'chuyên đề hiện tại';
  const selected = q.selectedOption ? q.selectedOption.trim().toUpperCase() : null;
  const correct = q.correctOption ? q.correctOption.trim().toUpperCase() : null;

  const selectedLine = findOptionLine(q.optionsSummary, selected);
  const correctLine = findOptionLine(q.optionsSummary, correct);
  const steps = q.explanationVi ? splitExplanationIntoSteps(q.explanationVi) : [];

  const wantsSimilar =
    /\b(vi\s*du|tuong\s*tu|bai\s*tap\s*tuong\s*tu|thu\s*suc|luyen\s*them)\b/.test(queryNorm);
  const wantsSimpler =
    /\b(ngan\s*gon|de\s*hieu|chay\s*vet|tung\s*buoc|giai\s*thich\s*lai|cham\s*lai)\b/.test(queryNorm);
  const wantsTrap =
    /\b(bay|meo|nham|tranh\s*loi|hay\s*sai)\b/.test(queryNorm);

  if (wantsSimilar) {
    const lines: string[] = [
      `Để kiểm tra xem em đã nắm chắc dạng bài **${topicLabel}** ở ${qLabel}${examLabel} chưa, em thử làm nhanh ví dụ này nhé:`,
      '',
      buildSimilarPracticeExample(subject, topicLabel),
    ];
    if (q.commonMistakeVi) {
      lines.push('', `**Mẹo nhớ nhanh:** ${q.commonMistakeVi}`);
    }
    lines.push('', 'Em thử đối chiếu lại với câu gốc xem quy tắc có giống hệt nhau không nhé!');
    return lines.join('\n');
  }

  if (wantsTrap && q.commonMistakeVi) {
    return [
      `Ở **${qLabel}${examLabel}** (chuyên đề **${topicLabel}**), đây là bẫy rất nhiều thí sinh HKICO dễ vướng:`,
      '',
      `• **Lỗi hay gặp:** ${q.commonMistakeVi}`,
      correct
        ? `• **Điểm chốt để chọn đúng ${correct}:** ${q.explanationVi || 'Đối chiếu kỹ từng điều kiện và thứ tự thực hiện lệnh.'}`
        : '',
      '',
      '• **Mẹo thi thật (+4 / -1 / 0):** Trước khi chốt đáp án, em nên nhẩm lại giá trị biến sau từng dòng lệnh hoặc từng lần lặp; nếu phân vân giữa 2 phương án mà chưa kiểm tra được, có thể tạm đánh dấu để soát lại cuối giờ.',
    ]
      .filter(Boolean)
      .join('\n');
  }

  const lines: string[] = [];

  if (isTeacherBypass && correct) {
    lines.push(
      `[Chế độ Giáo viên] Giải thích chuẩn cho **${qLabel}${examLabel}** (chuyên đề **${topicLabel}**) — Đáp án đúng là **${correct}**:`
    );
    if (correctLine) {
      lines.push('', `• **Đáp án chuẩn:** ${correctLine}`);
    }
  } else if (selected && correct && selected !== correct) {
    lines.push(
      `Ở **${qLabel}${examLabel}**, em chọn **${selected}** nhưng đáp án chuẩn HKICO là **${correct}**. Mình cùng gỡ từng bước để em hiểu rõ vì sao nhé:`
    );
    lines.push('');
    if (selectedLine) {
      lines.push(`• **Phương án em chọn:** ${selectedLine}`);
    }
    if (correctLine) {
      lines.push(`• **Phương án đúng:** ${correctLine}`);
    }
  } else if (!selected && correct) {
    lines.push(
      `Ở **${qLabel}${examLabel}** (chuyên đề **${topicLabel}**), đáp án chuẩn HKICO là **${correct}**. Dưới đây là phân tích từng bước:`
    );
    if (correctLine) {
      lines.push('', `• **Đáp án chuẩn:** ${correctLine}`);
    }
  } else if (correct) {
    lines.push(
      `Tuyệt vời! Ở **${qLabel}${examLabel}**, em đã chọn đúng đáp án **${correct}**. Mình phân tích sâu hơn để em nhớ chắc kiến thức chuyên đề **${topicLabel}**:`
    );
    if (correctLine) {
      lines.push('', `• **Đáp án đúng:** ${correctLine}`);
    }
  } else {
    lines.push(`Phân tích chi tiết cho **${qLabel}${examLabel}** (${topicLabel}):`);
  }

  if (steps.length > 0) {
    lines.push('', wantsSimpler ? '**Giải thích gọn từng bước:**' : '**Các bước suy luận:**');
    steps.forEach((step, idx) => {
      lines.push(`${idx + 1}. ${step}`);
    });
  }

  if (q.commonMistakeVi) {
    lines.push('', `**Vì sao dễ nhầm:** ${q.commonMistakeVi}`);
  }

  lines.push(
    '',
    'Em có muốn mình đưa thêm **1 ví dụ nhỏ tương tự** để tự thử sức, hoặc hỏi cụ thể một dòng lệnh nào chưa rõ không?'
  );

  return lines.join('\n');
}

export function generateLocalTutorReply(input: LocalTutorInput): LocalTutorOutput {
  const ctx = input.studentContext ?? {};
  const activeSubject: CourseSubject = ctx.activeSubject ?? 'blockly';
  const subjectMeta = SUBJECT_INFO[activeSubject];

  // 1. Always enforce identical guardrails first
  const guardrail = evaluateUserChatGuardrail({
    message: input.userMessage,
    allowedSubjects: ctx.allowedSubjects,
    isAdmin: Boolean(ctx.isAdmin),
  });
  if (guardrail.blocked) {
    return {
      reply: guardrail.refusalVi,
      blocked: true,
      source: 'guardrail',
    };
  }

  const queryNorm = normalizeQuery(input.userMessage);
  const qCtx = ctx.questionContext;

  // 1b. Early out-of-scope check so non-platform trivia never triggers generic coding hints
  if (isOutOfScopeQuery(queryNorm) && !qCtx) {
    return {
      reply: sanitizeAssistantOutput(UNKNOWN_PLATFORM_INFO_REPLY),
      blocked: false,
      source: 'builtin_tutor',
    };
  }

  // 1c. Multi-turn follow-up resolution (remember last 4 turns if current message is short/elliptical)
  const history = Array.isArray(input.historyTurns) ? input.historyTurns.slice(-6) : [];
  const isShortFollowUp =
    history.length >= 2 &&
    queryNorm.length <= 65 &&
    /\b(lai|ngan\s*gon|chi\s*tiet\s*hon|vi\s*du|buoc\s*truoc|vua\s*roi|tai\s*sao\s*vay|chua\s*hieu|cau\s*do)\b/.test(
      queryNorm
    );
  const prevUserQuery = isShortFollowUp
    ? [...history]
        .reverse()
        .find((t) => t.role === 'user' && normalizeQuery(t.text) !== queryNorm)?.text ?? ''
    : '';
  const prevAssistantReply = isShortFollowUp
    ? [...history].reverse().find((t) => t.role === 'assistant')?.text ?? ''
    : '';

  // 2. Trained 528-question HKICO knowledge lookup + strict unattempted-question lock
  const knowledgeHit = resolveQuestionQueryFromKnowledgeBase({
    userMessage: input.userMessage,
    activeSubject,
    allowedSubjects: ctx.allowedSubjects,
    isAdmin: Boolean(ctx.isAdmin),
    isSignedIn: ctx.isSignedIn,
    completedQuestionIds: ctx.completedQuestionIds,
    completedAnswersMap: ctx.completedAnswersMap,
    explicitQuestionContext: qCtx,
  });

  if (
    knowledgeHit.status === 'unauthorized_course' ||
    knowledgeHit.status === 'unattempted_locked'
  ) {
    return {
      reply: sanitizeAssistantOutput(knowledgeHit.refusalVi),
      blocked: true,
      source: 'guardrail',
    };
  }

  if (knowledgeHit.status === 'ambiguous_exam') {
    return {
      reply: sanitizeAssistantOutput(knowledgeHit.promptVi),
      blocked: false,
      source: 'builtin_tutor',
    };
  }

  if (knowledgeHit.status === 'out_of_range') {
    return {
      reply: sanitizeAssistantOutput(knowledgeHit.messageVi),
      blocked: false,
      source: 'builtin_tutor',
    };
  }

  if (knowledgeHit.status === 'matched_completed') {
    const reply = buildQuestionReviewReply(
      queryNorm,
      knowledgeHit.questionContext,
      activeSubject,
      knowledgeHit.isTeacherBypass
    );
    return {
      reply: sanitizeAssistantOutput(reply),
      blocked: false,
      source: 'builtin_tutor',
    };
  }

  // Fallback for synthetic inline questionContext not in the official bank (only if already answered)
  const asksAccountOrResetOutsideQ =
    /\b(reset\s*mat\s*khau|quen\s*mat\s*khau|ma\s*hoc\s*sinh|dang\s*nhap|xep\s*lop|tinh\s*diem|huy\s*chuong)\b/.test(
      queryNorm
    );

  if (
    qCtx &&
    (qCtx.prompt || qCtx.explanationVi) &&
    (Boolean(ctx.isAdmin) || Boolean(qCtx.selectedOption)) &&
    !asksAccountOrResetOutsideQ
  ) {
    const reply = buildQuestionReviewReply(queryNorm, qCtx, activeSubject);
    return {
      reply: sanitizeAssistantOutput(reply),
      blocked: false,
      source: 'builtin_tutor',
    };
  }

  // 3. Reset / refresh features & password recovery
  if (
    /\b(reset|lam\s*moi|quen\s*mat\s*khau|mat\s*khau|doi\s*mat\s*khau|lam\s*lai\s*(bai|de)|huy\s*bai)\b/.test(
      queryNorm
    )
  ) {
    const reply = [
      'Dưới đây là hướng dẫn đầy đủ về **các tính năng Làm mới / Reset** trên HKICO Arena:',
      '',
      '1. **Làm mới hội thoại Chatbot:** Bấm nút **“Làm mới”** ở góc trên bên phải khung Chatbot để xóa đoạn chat cũ và bắt đầu chủ đề mới. Thao tác này **không làm mất điểm số hay lịch sử thi** của em.',
      '2. **Làm lại bài thi / Hủy bài đang làm dở:**',
      '   • Nếu có bài thi đang làm dở trên màn hình chính, bấm **“Hủy bài này”** để bắt đầu đề khác.',
      '   • Sau khi nộp bài, bấm **“Làm lại đề này”** để thi lại từ đầu và cố gắng phá kỷ lục cũ (hệ thống vẫn lưu lịch sử các lần làm trước).',
      '3. **Reset mật khẩu Mã học sinh:** Học sinh không tự đặt lại mật khẩu. Em hoặc phụ huynh hãy chuyển sang tab **“Nhắn trực tiếp Admin & Email”** hoặc gửi email tới `' +
        BOOTSTRAPPED_ADMIN_EMAIL +
        '` kèm **Mã học sinh** để Thầy/Cô đặt lại mật khẩu (mật khẩu mặc định khi cấp mới thường là `Teky@123`).',
    ].join('\n');
    return { reply: sanitizeAssistantOutput(reply), blocked: false, source: 'builtin_tutor' };
  }

  // 4. HKICO Scoring & Medal Awards (aligned 100% with exams.ts preliminary/final config)
  if (
    /\b(tinh\s*diem|thang\s*diem|tru\s*diem|bo\s*trong|huy\s*chuong|xep\s*giai|diem\s*nen|cong\s*thuc)\b/.test(
      queryNorm
    )
  ) {
    const reply = [
      '**Công thức tính điểm chuẩn HKICO trên nền tảng SteamLab TL:**',
      '',
      '• **Vòng loại Quốc gia (Preliminary):** 16 câu (45 phút) — điểm gốc `+16`, đúng `+2 điểm`, sai `-1 điểm`, bỏ trống `0 điểm` (tối đa `48 điểm`).',
      '• **Vòng Chung kết Quốc gia (National Final):** 20 câu (60 phút) — điểm gốc `+20`, đúng `+4 điểm`, sai `-1 điểm`, bỏ trống `0 điểm` (tối đa `100 điểm`).',
      '• **Vòng Chung kết Quốc tế:** 24 câu (90 phút) — điểm gốc `+24`, đúng `+5 điểm`, sai `-1 điểm`, bỏ trống `0 điểm` (tối đa `144 điểm`).',
      '',
      '**Chiến thuật làm bài thi thử áp lực thời gian:**',
      '• Với câu em chưa chắc chắn sau khi loại trừ, nên bấm **“Bỏ chọn (0đ)”** thay vì đoán bừa để tránh mất `-1 điểm`.',
      '• Mức xếp giải tham khảo: **≥ 85%** hướng tới Huy chương Vàng, **≥ 70%** Huy chương Bạc, **≥ 55%** Huy chương Đồng.',
    ].join('\n');
    return { reply: sanitizeAssistantOutput(reply), blocked: false, source: 'builtin_tutor' };
  }

  // 5. Classroom, teacher, grade auto-advance & single-course lock
  if (
    /\b(lop\s*hoc|ma\s*lop|giao\s*vien|ban\s*cung\s*lop|khoi\s*lop|len\s*lop|mo\s*khoa|chuyen\s*mon|doi\s*mon)\b/.test(
      queryNorm
    )
  ) {
    const lines: string[] = [];
    if (ctx.classCode || ctx.className) {
      lines.push(
        `Thông tin lớp học hiện tại của em: **${sanitizeContextString(ctx.className || ctx.classCode, 80)}** (Mã lớp: \`${sanitizeContextString(ctx.classCode, 30)}\`).`
      );
      if (ctx.teacherName) {
        lines.push(`• **Giáo viên phụ trách:** ${sanitizeContextString(ctx.teacherName, 80)}`);
      }
      if (ctx.classSchedule) {
        lines.push(`• **Lịch học:** ${sanitizeContextString(ctx.classSchedule, 120)}`);
      }
      lines.push(
        '• Em có thể xem đầy đủ danh sách các bạn cùng lớp tại mục **“Lớp học của tôi”** ngay trên Trang chủ hoặc trong trang **Hồ sơ số**.'
      );
    } else {
      lines.push(
        'Hiện hồ sơ của em chưa gắn mã lớp cố định. Em có thể nhắn trực tiếp cho Thầy/Cô ở tab **“Nhắn trực tiếp Admin & Email”** kèm Mã học sinh và tên lớp để được thêm vào đúng lớp nhé.'
      );
    }

    lines.push(
      '',
      '**Quy định về Khối lớp & Môn học:**',
      '• Khối lớp tự động tăng lên mỗi năm học mới (tháng 8) và gắn liền với môn học của lớp nên học sinh không tự chỉnh sửa khối lớp (chỉ tự sửa Họ tên, Số điện thoại, Trường học trong **Hồ sơ số**).',
      '• Mỗi tài khoản học sinh chỉ mở đúng khóa học được phân công (**Scratch**, **Blockly** hoặc **Python**) để bám sát chương trình thi.'
    );
    return {
      reply: sanitizeAssistantOutput(lines.join('\n')),
      blocked: false,
      source: 'builtin_tutor',
    };
  }

  // 6. Exam mistakes summary / weak topics / study roadmap
  if (
    /\b(tong\s*ket|loi\s*sai|diem\s*yeu|chuyen\s*de\s*yeu|lo\s*trinh|on\s*tap|hoc\s*gi|cai\s*thien|goi\s*y)\b/.test(
      queryNorm
    )
  ) {
    const lines: string[] = [
      `**Lộ trình ôn luyện ${subjectMeta.title} (${subjectMeta.gradeRange}) dành cho em:**`,
      '',
    ];
    if (ctx.recentExamSummary) {
      lines.push(`• **Tình hình bài gần nhất:** ${sanitizeContextString(ctx.recentExamSummary, 240)}`);
    }
    if (ctx.weakTopics && ctx.weakTopics.length > 0) {
      lines.push(`• **Chuyên đề cần ưu tiên củng cố:** ${ctx.weakTopics.slice(0, 4).join(', ')}.`);
      lines.push(
        '• **Bước 1:** Vào mục **“Gợi ý bài tập khắc phục điểm yếu”** trên Trang chủ để luyện ngay nhóm câu hỏi thuộc các chuyên đề này ở chế độ Ôn tập từng câu.'
      );
    } else {
      lines.push(
        `• **Bước 1:** Bắt đầu từ **Đề số 1** môn ${subjectMeta.label} ở chế độ **“Ôn tập từng câu”** để làm quen cấu trúc đề và đọc giải thích chi tiết sau mỗi câu.`
      );
    }
    lines.push(
      '• **Bước 2:** Sau mỗi câu làm sai, bấm **“Hỏi Chatbot: Vì sao em sai?”** để xem phân tích lỗi nhầm và thử 1 ví dụ tương tự.',
      '• **Bước 3:** Khi đã đạt trên 75% ở chế độ Ôn tập, chuyển sang **“Thi thử áp lực”** (đồng hồ đếm ngược 60 phút) để rèn tốc độ và chiến thuật bỏ trống câu chưa chắc.'
    );
    return {
      reply: sanitizeAssistantOutput(lines.join('\n')),
      blocked: false,
      source: 'builtin_tutor',
    };
  }

  // 7. Contact Admin / Login Help
  if (
    /\b(lien\s*he|nhan\s*admin|email|dang\s*nhap|ma\s*hoc\s*sinh|tai\s*khoan|khoa\s*tai\s*khoan)\b/.test(
      queryNorm
    )
  ) {
    const reply = [
      '**Hướng dẫn đăng nhập & Liên hệ Thầy/Cô Quản trị:**',
      '',
      '• **Đăng nhập học sinh:** Nhập **Mã học sinh** do giáo viên cấp và **Mật khẩu** ở màn hình đăng nhập.',
      `• **Liên hệ trực tiếp:** Em hoặc phụ huynh chuyển sang tab **“Nhắn trực tiếp Admin & Email”** ngay trên cửa sổ này để gửi tin nhắn vào Hộp thư Quản trị viên, hoặc gửi email trực tiếp tới \`${BOOTSTRAPPED_ADMIN_EMAIL}\`.`,
      '• Khi liên hệ, nhớ ghi rõ **Họ tên + Mã học sinh + Lớp học** để Thầy/Cô hỗ trợ nhanh nhất nhé!',
    ].join('\n');
    return { reply: sanitizeAssistantOutput(reply), blocked: false, source: 'builtin_tutor' };
  }

  // 7b. Step-by-step verified Math / Coding arithmetic solver (with self-check)
  const verifiedStepMath = trySolveVerifiedStepByStepMath(input.userMessage, queryNorm);
  if (verifiedStepMath) {
    return {
      reply: sanitizeAssistantOutput(verifiedStepMath),
      blocked: false,
      source: 'builtin_tutor',
    };
  }

  // 7c. Multi-turn follow-up summary when asking to clarify the previous turn
  if (isShortFollowUp && prevAssistantReply) {
    const snippet = sanitizeContextString(prevAssistantReply.replace(/\n+/g, ' '), 220);
    return {
      reply: sanitizeAssistantOutput(
        [
          prevUserQuery
            ? `Mình tóm tắt lại ngắn gọn ý chính từ câu hỏi trước (**"${sanitizeContextString(prevUserQuery, 80)}"**) nhé:`
            : 'Mình giải thích lại thật ngắn gọn theo ý vừa trao đổi nhé:',
          '',
          `• ${snippet}`,
          '• **Mẹo nhớ nhanh:** Khi đọc code/toán, em cứ viết ra giấy giá trị biến ở từng lượt để tự kiểm tra lại kết quả cuối cùng nhé!',
        ].join('\n')
      ),
      blocked: false,
      source: 'builtin_tutor',
    };
  }

  // 8. Subject-specific conceptual tutoring ONLY when the user explicitly asks about an HKICO subject/topic
  const isPlatformOrStudyConceptQuery =
    /\b(scratch|blockly|python|vong\s*lap|loop|bien|variable|ham|function|danh\s*sach|list|chuoi|slice|range|toa\s*do|clone|pen|but\s*ve|dieu\s*kien|mutator|on\s*luyen|luyen\s*tap|xp|cap\s*do|huy\s*hieu|streak|xu|cua\s*hang|bang\s*xep\s*hang|phu\s*huynh|hkico|chao|xin\s*chao|hello|hi)\b/.test(
      queryNorm
    );

  if (!isPlatformOrStudyConceptQuery) {
    return {
      reply: sanitizeAssistantOutput(UNKNOWN_PLATFORM_INFO_REPLY),
      blocked: false,
      source: 'builtin_tutor',
    };
  }

  if (/^(xin\s*chao|chao|hello|hi)\b/.test(queryNorm) && queryNorm.length <= 24) {
    return {
      reply: sanitizeAssistantOutput(
        `Chào em! Mình là Trợ lý Học tập thân thiện của **SteamLab TL · HKICO Arena** (đang đồng hành môn **${subjectMeta.title}**). Em cần giải thích câu hỏi đã làm, xem cách tính điểm, lộ trình ôn tập hay hỏi cách dùng website cứ nhắn mình nhé!`
      ),
      blocked: false,
      source: 'builtin_tutor',
    };
  }

  const conceptHints: Record<CourseSubject, string[]> = {
    scratch: [
      '• **Tọa độ sân khấu:** `x` từ `-240` đến `240` (ngang), `y` từ `-180` đến `180` (dọc); tâm sân khấu là `(0, 0)`.',
      '• **Vòng lặp & Clone:** Phân biệt bản gốc (sprite) và bản sao (`when I start as a clone`) — lệnh trong `when green flag clicked` chỉ chạy ở bản gốc, còn bản sao nhận sự kiện `when I start as a clone` và các thông điệp `broadcast`.',
      '• **Bút vẽ Pen:** Muốn vẽ hình đa giác đều `n` cạnh, mỗi góc quay ngoài là `360 / n` độ.',
    ],
    blockly: [
      '• **Danh sách (Lists) trong Blockly:** Chỉ số phần tử đánh số từ **1** (khác với Python/JS từ 0).',
      '• **Vòng lặp & Biến:** Luôn lập bảng chạy vết giá trị biến trước vòng lặp và sau mỗi lượt lặp để tránh lệch 1 bước (off-by-one).',
      '• **Khối Mutator (`if / else if / else`):** Dùng biểu tượng bánh răng xanh để gắn thêm nhánh điều kiện.',
    ],
    python: [
      '• **`range(start, stop, step)`:** Luôn dừng trước `stop` (không bao gồm `stop`).',
      '• **Slicing `s[a:b]`:** Lấy từ chỉ số `a` đến `b - 1`; chỉ số âm `-1` là phần tử cuối cùng.',
      '• **Kiểu dữ liệu & Tham chiếu:** `list` là mutable (thay đổi tại chỗ), còn `tuple` và `str` là immutable (không gán trực tiếp `s[0] = ...`).',
    ],
  };

  const reply = [
    `Ghi nhớ trọng tâm môn **${subjectMeta.title}** trên nền tảng SteamLab TL:`,
    '',
    ...conceptHints[activeSubject],
    '',
    '• Nếu em muốn hỏi **một câu cụ thể đã làm**, hãy nhắn dạng **“Giải thích Câu 5 Đề số 1”** hoặc bấm **“Hỏi Chatbot: Vì sao em sai?”** ngay dưới câu hỏi đó nhé!',
  ].join('\n');

  return {
    reply: sanitizeAssistantOutput(reply),
    blocked: false,
    source: 'builtin_tutor',
  };
}
