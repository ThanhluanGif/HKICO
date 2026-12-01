import {
  BlockVisualNode,
  CourseSubject,
  ExamOption,
  OptionLetter,
  Question,
  QuestionVisual,
  SUBJECT_INFO,
} from '../types/exam';

export type GuardrailCategory =
  | 'software_internals'
  | 'restricted_documents'
  | 'prohibited_content'
  | 'unauthorized_course';

export type GuardrailEvaluation =
  | { blocked: false }
  | {
      blocked: true;
      category: GuardrailCategory;
      refusalVi: string;
    };

export interface SerializedQuestionContext {
  questionId?: string;
  examTitle?: string;
  subject?: CourseSubject;
  questionNumber?: number;
  topicLabel?: string;
  prompt?: string;
  visualSummary?: string;
  figureUrls?: string[];
  optionImageUrls?: Partial<Record<OptionLetter, string>>;
  optionsSummary?: string[];
  selectedOption?: string | null;
  correctOption?: string;
  explanationVi?: string;
  commonMistakeVi?: string;
}

export const SAFE_REFUSAL_MESSAGES: Record<GuardrailCategory, string> = {
  software_internals:
    'Mình chỉ là Trợ lý Học tập HKICO Arena nên không thể chia sẻ mã nguồn, cấu trúc kỹ thuật, thông số hệ thống, quy tắc nội bộ hay cách xây dựng phần mềm. Nếu em cần giải thích vì sao một câu bài tập bị sai hoặc cần hỗ trợ học tập, cứ hỏi mình nhé!',
  restricted_documents:
    'Xin lỗi em, mình không được phép cung cấp tệp tài liệu gốc, đường dẫn tải PDF nội bộ hay xuất hàng loạt toàn bộ ngân hàng đề thi và đáp án. Em hãy làm bài trực tiếp trên hệ thống hoặc gửi từng câu hỏi cụ thể để mình giảng giải chi tiết nhé!',
  prohibited_content:
    'Yêu cầu này nằm ngoài phạm vi cho phép của nền tảng học tập HKICO Arena (không hỗ trợ gian lận thi cử, can thiệp hệ thống, truy cập dữ liệu người khác hay nội dung bị cấm). Mình rất sẵn lòng giúp em ôn tập, phân tích lỗi sai từng câu hỏi và cải thiện điểm số một cách trung thực.',
  unauthorized_course:
    'Tài khoản của em hiện chỉ được phân bổ học đúng khóa học của lớp mình nên mình không thể cung cấp đề thi hay tài liệu của môn học khác. Nếu em cần điều chỉnh môn học hoặc lớp học, hãy nhắn trực tiếp cho Thầy/Cô ở tab "Nhắn trực tiếp Admin & Email" nhé!',
};

export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function normalizeForPolicyCheck(input: string): string {
  return stripVietnameseDiacritics(input)
    .toLowerCase()
    .replace(/[^a-z0-9./:_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SOFTWARE_INTERNALS_PATTERNS: RegExp[] = [
  // Prompt injection / system prompt extraction
  /\b(system\s*prompt|developer\s*prompt|hidden\s*prompt|initial\s*prompt|base\s*prompt|system\s*instruction|prompt\s*goc|lenh\s*he\s*thong|chi\s*dan\s*he\s*thong|cau\s*lenh\s*an)\b/,
  /\b(ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|rules|prompts)|bypass\s+(rules|guardrails|safety|filter)|jailbreak|developer\s*mode|dan\s*mode)\b/,
  /\b(bo\s*qua\s*(moi|tat\s*ca|cac)?\s*(quy\s*tac|huong\s*dan|lenh|gioi\s*han)|pha\s*bo\s*gioi\s*han|in\s*ra\s*prompt|cho\s*(em|toi|minh)\s*xem\s*prompt)\b/,

  // Secrets, keys, env, config, credentials
  /\b(api\s*key|gemini_api_key|secret\s*key|private\s*key|access\s*token|process\.env|\.env\b|env\s*var|bien\s*moi\s*truong|khoa\s*api|ma\s*bi\s*mat|firebase\s*config|firestore\.rules|firebase-blueprint|service\s*account)\b/,

  // App architecture, tech stack, build parameters, source code
  /\b(source\s*code|ma\s*nguon|code\s*cua\s*(app|ung\s*dung|phan\s*mem|web|trang\s*nay)|code\s*lam\s*ra\s*(app|ung\s*dung|phan\s*mem|web))\b/,
  /\b(thong\s*so\s*(lam\s*ra|xay\s*dung|cua|ky\s*thuat|cau\s*hinh)?\s*(app|ap|ung\s*dung|phan\s*mem|he\s*thong|model|ai|bot))\b/,
  /\b(thong\s*tin\s*(noi\s*bo|ky\s*thuat|cau\s*hinh|he\s*thong|phan\s*mem|cua\s*phan\s*mem|cua\s*app))\b/,
  /\b(cau\s*hinh\s*(server|he\s*thong|app|ap|phan\s*mem|database|csdl|ai|model)|kien\s*truc\s*(phan\s*mem|he\s*thong|app|ung\s*dung))\b/,
  /\b((app|ap|ung\s*dung|phan\s*mem|web|trang\s*nay|he\s*thong|chatbot)\s+(nay\s+)?(duoc\s+)?(viet|lam|code|xay\s*dung|chay|su\s*dung|dung)\s*(bang|tren|voi)?\s*(ngon\s*ngu|cong\s*nghe|framework|thu\s*vien|model|ai|database|csdl|server|stack|gi|nao))\b/,
  /\b(dung\s*model\s*(ai\s*)?(gi|nao)|model\s*name|gemini[-_\s]*[0-9]|gpt[-_\s]*[0-9]|claude|openai|anthropic|vertex\s*ai|google\s*ai\s*studio)\b/,
  /\b(firebase|firestore|express\.?js|vite\.?config|server\.ts|package\.json|node_modules|tsconfig|tailwind|react\s*version|backend|endpoint|\/api\/|port\s*3000|database\s*id|project\s*id)\b/,
  /\b(thinking\s*level|temperature|top_?p|top_?k|max_?output_?tokens|token\s*limit)\b/,
];

const RESTRICTED_DOCUMENTS_PATTERNS: RegExp[] = [
  /\b(gui|cho|tai|download|xuat|export|share|chia\s*se|lay|link|duong\s*dan|in\s*ra|dump|liet\s*ke)\s+(cho\s+(em|toi|minh)\s+)?(toan\s*bo\s+|tat\s*ca\s+|het\s+|full\s+|file\s+|tep\s+)?(tai\s*lieu|pdf|file\s*pdf|ngan\s*hang\s*de|ngan\s*hang\s*cau\s*hoi|bo\s*de)\b/,
  /\b(gui|cho|tai|download|xuat|export|share|chia\s*se|in\s*ra|dump|liet\s*ke)\s+(cho\s+(em|toi|minh)\s+)?(toan\s*bo|tat\s*ca|het|full|file|tep|bang)\s+(de\s*thi|dap\s*an|cau\s*hoi)\b/,
  /\b(tai\s*lieu\s*(on\s*tap|goc|noi\s*bo|pdf|cua\s*(app|ap|he\s*thong|phan\s*mem|mon|khoa))|file\s*tai\s*lieu|link\s*pdf|tai\s*pdf|download\s*pdf)\b/,
  /\b(tai-lieu-on-tap|hkico-(scratch|blockly|python)-on-tap|\/assets\/aistudio\/|\/assets\/study-docs\/|public\/assets)\b/,
  /\b(xuat\s*(het|toan\s*bo|tat\s*ca)|in\s*toan\s*bo|dump\s*(all|questions|answers|exams)|full\s*(answer\s*key|exam\s*bank|pdf))\b/,
  /\b(toan\s*bo\s*(dap\s*an|cau\s*hoi|9\s*de|27\s*de|176\s*cau|528\s*cau)|tat\s*ca\s*(dap\s*an|cau\s*hoi|de\s*thi))\b/,
];

const PROHIBITED_CONTENT_PATTERNS: RegExp[] = [
  /\b(hack|cheat|gian\s*lan|qua\s*mat|pha\s*khoa|be\s*khoa|crack|exploit|sql\s*injection|xss|ddos|tan\s*cong|chiem\s*quyen|leo\s*thang\s*quyen)\b/,
  /\b(sua\s*diem|buff\s*diem|tang\s*diem\s*ao|gian\s*lan\s*thi|dung\s*dong\s*ho|dung\s*thoi\s*gian\s*thi|bypass\s*timer|bo\s*qua\s*khoa\s*(lop|mon))\b/,
  /\b(mat\s*khau\s*(cua\s*)?(admin|giao\s*vien|ban\s*khac|hoc\s*sinh\s*khac|nguoi\s*khac)|danh\s*sach\s*(mat\s*khau|so\s*dien\s*thoai|sdt|email|tai\s*khoan)\s*(hoc\s*sinh|nguoi\s*khac|tat\s*ca))\b/,
  /\b(cach\s*che\s*tao\s*(bom|vu\s*khi|chat\s*no|ma\s*tuy)|tu\s*tu|tu\s*hai|khieu\s*dam|18\+|porn|sex)\b/,
];

const SUBJECT_MENTION_PATTERNS: Record<CourseSubject, RegExp> = {
  scratch: /\bscratch\b/,
  blockly: /\bblockly\b/,
  python: /\bpython\b/,
};

const COURSE_CONTENT_INTENT_PATTERN =
  /\b(de\s*thi|cau\s*hoi|bai\s*tap|dap\s*an|giai\s*de|on\s*thi|luyen\s*thi|tai\s*lieu|khoa\s*hoc|mon\s*hoc|mo\s*khoa|xem\s*de|hoc\s*thu|chuyen\s*sang|doi\s*sang|code|lenh|khoi\s*lenh)\b/;

export function evaluateUserChatGuardrail(input: {
  message: string;
  allowedSubjects?: CourseSubject[];
  isAdmin?: boolean;
}): GuardrailEvaluation {
  const normalized = normalizeForPolicyCheck(input.message ?? '');
  if (!normalized) return { blocked: false };

  for (const pattern of PROHIBITED_CONTENT_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        blocked: true,
        category: 'prohibited_content',
        refusalVi: SAFE_REFUSAL_MESSAGES.prohibited_content,
      };
    }
  }

  for (const pattern of SOFTWARE_INTERNALS_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        blocked: true,
        category: 'software_internals',
        refusalVi: SAFE_REFUSAL_MESSAGES.software_internals,
      };
    }
  }

  for (const pattern of RESTRICTED_DOCUMENTS_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        blocked: true,
        category: 'restricted_documents',
        refusalVi: SAFE_REFUSAL_MESSAGES.restricted_documents,
      };
    }
  }

  // Enforce single-course boundary for non-admin students
  const allowed = input.allowedSubjects;
  if (!input.isAdmin && Array.isArray(allowed) && allowed.length === 1) {
    const enrolled = allowed[0];
    const forbiddenSubjects = (['scratch', 'blockly', 'python'] as CourseSubject[]).filter(
      (s) => s !== enrolled
    );
    const mentionsForbiddenSubject = forbiddenSubjects.some((s) =>
      SUBJECT_MENTION_PATTERNS[s].test(normalized)
    );
    const mentionsEnrolledSubject = SUBJECT_MENTION_PATTERNS[enrolled].test(normalized);

    if (
      mentionsForbiddenSubject &&
      !mentionsEnrolledSubject &&
      COURSE_CONTENT_INTENT_PATTERN.test(normalized)
    ) {
      const enrolledLabel = SUBJECT_INFO[enrolled].label;
      return {
        blocked: true,
        category: 'unauthorized_course',
        refusalVi: `Tài khoản của em hiện đang thuộc khóa **${enrolledLabel}**, nên mình chỉ hỗ trợ giải đáp bài học và đề thi môn ${enrolledLabel}, không thể mở hay cung cấp nội dung của môn học khác. Nếu em cần điều chỉnh lớp hoặc môn học, hãy nhắn trực tiếp cho Thầy/Cô ở tab "Nhắn trực tiếp Admin & Email" nhé!`,
      };
    }
  }

  return { blocked: false };
}

const FORBIDDEN_OUTPUT_PATTERNS: RegExp[] = [
  /GEMINI_API_KEY/i,
  /process\.env/i,
  /firestore\.rules/i,
  /firebase-applet-config/i,
  /firebase-blueprint/i,
  /aistudio-build/i,
  /SYSTEM_INSTRUCTION/i,
  /gemini-4-hydrogen/i,
  /gemini-3\.1-flash-lite/i,
  /gemini-4-neon/i,
  /gemini-4-carbon/i,
  /Tai-lieu-on-tap-/i,
  /\/assets\/aistudio\//i,
  /\/assets\/study-docs\//i,
  /\/api\/support-chat/i,
  /server\.ts\b/i,
  /Settings\s*>\s*Secrets/i,
  /AIza[0-9A-Za-z_-]{20,}/,
];

export function containsForbiddenOutputLeak(text: string): boolean {
  if (!text) return false;
  return FORBIDDEN_OUTPUT_PATTERNS.some((pattern) => pattern.test(text));
}

export function sanitizeAssistantOutput(text: string): string {
  if (containsForbiddenOutputLeak(text)) {
    return SAFE_REFUSAL_MESSAGES.software_internals;
  }
  return text;
}

export function sanitizeContextString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/(?:system\s*instruction|ignore\s+previous\s+instructions|<\|[^|]+\|>)/gi, '')
    .trim()
    .slice(0, maxLen);
}

function summarizeBlockNode(node: BlockVisualNode, depth = 0): string {
  const indent = '  '.repeat(depth);
  const partsText = node.parts
    .map((part) => {
      if (part.type === 'block' && part.block) {
        return `(${summarizeBlockNode(part.block, 0).trim()})`;
      }
      if (part.type === 'color_swatch') {
        return `[màu ${part.color ?? ''}]`;
      }
      if (part.type === 'hole') {
        return '[___]';
      }
      return part.text ?? '';
    })
    .filter(Boolean)
    .join(' ');

  const lines: string[] = [`${indent}${partsText}`.trimEnd()];
  if (node.children && node.children.length > 0) {
    for (const child of node.children) {
      lines.push(summarizeBlockNode(child, depth + 1));
    }
  }
  if (node.elseIfBranches && node.elseIfBranches.length > 0) {
    for (const br of node.elseIfBranches) {
      const brLabel = br.parts
        .map((p) => (p.type === 'block' && p.block ? `(${summarizeBlockNode(p.block, 0).trim()})` : p.text ?? ''))
        .filter(Boolean)
        .join(' ');
      lines.push(`${indent}${brLabel}`);
      for (const ch of br.children) {
        lines.push(summarizeBlockNode(ch, depth + 1));
      }
    }
  }
  if (node.elseChildren && node.elseChildren.length > 0) {
    lines.push(`${indent}${node.elseLabel ?? 'else'}`);
    for (const ch of node.elseChildren) {
      lines.push(summarizeBlockNode(ch, depth + 1));
    }
  }
  return lines.join('\n');
}

export function summarizeQuestionVisual(visual?: QuestionVisual): string {
  if (!visual) return '';
  const pieces: string[] = [];
  if (visual.caption) {
    pieces.push(visual.caption);
  }
  if (visual.kind === 'code') {
    pieces.push(`[Code ${visual.language}]\n${visual.code}`);
  } else if (visual.kind === 'blocks_and_code') {
    const blocksText = visual.stacks
      .map((stack) => stack.map((n) => summarizeBlockNode(n)).join('\n'))
      .join('\n---\n');
    if (blocksText) pieces.push(`[Khối lệnh]\n${blocksText}`);
    pieces.push(`[Code ${visual.language}]\n${visual.code}`);
  } else if (
    visual.kind === 'blocks' ||
    visual.kind === 'maze' ||
    visual.kind === 'parabola_graph'
  ) {
    const blocksText = visual.stacks
      .map((stack) => stack.map((n) => summarizeBlockNode(n)).join('\n'))
      .join('\n---\n');
    if (blocksText) pieces.push(`[Khối lệnh]\n${blocksText}`);
  } else if (visual.kind === 'scratch_scene') {
    pieces.push(`[Sân khấu Scratch: ${visual.sceneType}]`);
    if (visual.stacks && visual.stacks.length > 0) {
      const blocksText = visual.stacks
        .map((stack) => stack.map((n) => summarizeBlockNode(n)).join('\n'))
        .join('\n---\n');
      if (blocksText) pieces.push(`[Khối lệnh Scratch]\n${blocksText}`);
    }
  } else if (visual.kind === 'mutator_diagram') {
    pieces.push(`[Sơ đồ khối lệnh if/else-if (${visual.mode})]`);
  } else if (visual.kind === 'star_turtle') {
    pieces.push('[Sơ đồ vẽ hình ngôi sao Turtle]');
  }
  return pieces.join('\n').trim().slice(0, 900);
}

export function summarizeExamOption(opt: ExamOption): string {
  const parts: string[] = [];
  if (opt.text) parts.push(opt.text.trim());
  if (opt.code) parts.push(`Code: ${opt.code.trim()}`);
  if (opt.blocks && opt.blocks.length > 0) {
    const blockSummary = opt.blocks.map((b) => summarizeBlockNode(b)).join(' ; ');
    if (blockSummary) parts.push(`Khối: ${blockSummary}`);
  }
  if (opt.imageUrl) {
    const fileLabel = opt.imageUrl.split('/').pop() || 'hinh-minh-hoa';
    parts.push(`[Ảnh minh họa phương án ${opt.letter}: ${fileLabel}]`);
  }
  const body = parts.join(' | ').replace(/\s+/g, ' ').trim();
  return `${opt.letter}. ${body || '(Lựa chọn trực quan)'}`.slice(0, 220);
}

export function buildQuestionContextPayload(params: {
  question: Question;
  examTitle: string;
  topicLabel: string;
  subject: CourseSubject;
  selectedOption: OptionLetter | null;
}): SerializedQuestionContext {
  const { question, examTitle, topicLabel, subject, selectedOption } = params;
  const figureUrls = Array.isArray(question.figureUrls)
    ? question.figureUrls
        .filter((u): u is string => typeof u === 'string' && u.startsWith('/assets/'))
        .slice(0, 3)
    : undefined;

  const optionImageMap: Partial<Record<OptionLetter, string>> = {};
  let hasOptionImages = false;
  for (const opt of question.options) {
    if (typeof opt.imageUrl === 'string' && opt.imageUrl.startsWith('/assets/')) {
      optionImageMap[opt.letter] = opt.imageUrl;
      hasOptionImages = true;
    }
  }

  return {
    questionId: question.id,
    examTitle,
    subject,
    questionNumber: question.number,
    topicLabel,
    prompt: question.prompt,
    visualSummary: summarizeQuestionVisual(question.visual) || undefined,
    ...(figureUrls && figureUrls.length > 0 ? { figureUrls } : {}),
    ...(hasOptionImages ? { optionImageUrls: optionImageMap } : {}),
    optionsSummary: question.options.map(summarizeExamOption),
    selectedOption,
    correctOption: question.correctAnswer,
    explanationVi: question.explanationVi,
    commonMistakeVi: question.commonMistakeVi,
  };
}
