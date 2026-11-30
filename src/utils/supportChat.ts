import { CourseSubject, SUBJECT_INFO, SupportChatTurn } from '../types/exam';
import { BOOTSTRAPPED_ADMIN_EMAIL, normalizeEmail, normalizeStudentCode } from './accountValidation';

export const SUPPORT_LIMITS = {
  subjectMaxLength: 140,
  messageMaxLength: 2000,
  transcriptMaxLength: 4000,
  replyMaxLength: 2000,
  contactEmailMaxLength: 200,
} as const;

export interface QuickPromptItem {
  id: string;
  label: string;
  prompt: string;
}

export const CHATBOT_QUICK_PROMPTS: QuickPromptItem[] = [
  {
    id: 'forgot_pw',
    label: 'Quên mật khẩu / Reset',
    prompt: 'Em quên mật khẩu hoặc cần reset tài khoản mã học sinh (dạng TE-013575) thì làm thế nào?',
  },
  {
    id: 'scoring',
    label: 'Cách tính điểm HKICO',
    prompt: 'Cách tính điểm đúng, sai, bỏ trống và xếp giải HKICO trong ứng dụng như thế nào?',
  },
  {
    id: 'reset_features',
    label: 'Các tính năng làm mới / reset',
    prompt: 'Các tính năng làm mới hội thoại, làm lại bài thi và reset mật khẩu hoạt động ra sao?',
  },
  {
    id: 'contact_admin',
    label: 'Nhắn giáo viên hỗ trợ',
    prompt: 'Em hoặc phụ huynh muốn liên hệ trực tiếp với giáo viên quản trị qua email hoặc tin nhắn thì làm sao?',
  },
];

export function getChatbotQuickPrompts(options: {
  isSignedIn: boolean;
  activeSubject?: CourseSubject;
  allowedSubjects?: CourseSubject[];
  hasWeakTopics?: boolean;
  hasClass?: boolean;
  activeQuestion?: {
    questionNumber?: number;
    selectedOption?: string | null;
    correctOption?: string;
  } | null;
}): QuickPromptItem[] {
  if (!options.isSignedIn) {
    return CHATBOT_QUICK_PROMPTS;
  }

  // Contextual follow-up prompts when discussing a specific question/mistake
  if (options.activeQuestion) {
    const qNum = options.activeQuestion.questionNumber;
    const selected = options.activeQuestion.selectedOption;
    const correct = options.activeQuestion.correctOption;
    const isWrong = Boolean(selected && correct && selected !== correct);
    const qLabel = qNum ? `Câu ${qNum}` : 'câu này';

    const questionPrompts: QuickPromptItem[] = [];
    if (isWrong && selected && correct) {
      questionPrompts.push({
        id: 'q_why_wrong',
        label: `Vì sao chọn ${selected} lại sai?`,
        prompt: `Hãy chỉ rõ từng bước vì sao ở ${qLabel}, đáp án ${selected} của em chưa đúng và đáp án ${correct} mới đúng ạ?`,
      });
    } else if (correct) {
      questionPrompts.push({
        id: 'q_why_correct',
        label: `Vì sao đáp án là ${correct}?`,
        prompt: `Hãy giải thích chi tiết từng bước vì sao ${qLabel} có đáp án đúng là ${correct} ạ?`,
      });
    }

    questionPrompts.push(
      {
        id: 'q_step_by_step',
        label: 'Giải thích chậm từng bước',
        prompt: `Thầy/trợ lý có thể chạy vết giá trị biến hoặc giải thích từng bước thật dễ hiểu cho ${qLabel} không ạ?`,
      },
      {
        id: 'q_avoid_trap',
        label: 'Mẹo tránh bẫy lỗi sai này',
        prompt: `Ở dạng bài như ${qLabel}, học sinh hay mắc lỗi gì và có mẹo nào để lần sau không bị nhầm không ạ?`,
      },
      {
        id: 'q_similar_practice',
        label: 'Cho 1 ví dụ tương tự',
        prompt: `Hãy tạo giúp em 1 ví dụ nhỏ tương tự ${qLabel} để em tự thử suy luận xem đã hiểu bài chưa nhé!`,
      }
    );
    return questionPrompts;
  }

  const subjLabel = SUBJECT_INFO[options.activeSubject ?? 'blockly'].label;
  const canSwitchCourses =
    !options.allowedSubjects || options.allowedSubjects.length > 1;

  const prompts: QuickPromptItem[] = [
    {
      id: 'study_plan',
      label: `Lộ trình ôn ${subjLabel}`,
      prompt: `Dựa trên hồ sơ hiện tại của em, hãy gợi ý lộ trình ôn tập môn ${subjLabel} hiệu quả nhất hôm nay.`,
    },
    {
      id: 'scoring',
      label: 'Cách tính điểm & xếp giải',
      prompt: 'Cách tính điểm đúng, sai, bỏ trống và mức điểm dự kiến đạt Huy chương HKICO như thế nào?',
    },
  ];

  if (options.hasWeakTopics) {
    prompts.push({
      id: 'fix_weakness',
      label: 'Khắc phục chuyên đề yếu',
      prompt: `Làm sao để cải thiện nhanh các chuyên đề đang yếu của em ở môn ${subjLabel}?`,
    });
  } else if (canSwitchCourses) {
    prompts.push({
      id: 'subjects',
      label: 'Đổi môn Scratch · Blockly · Python',
      prompt: 'Cách chuyển giữa 3 môn Scratch, Blockly, Python và xem tiến độ từng môn ở đâu?',
    });
  } else {
    prompts.push({
      id: 'reset_features',
      label: 'Cách làm mới & reset',
      prompt: 'Các tính năng làm mới hội thoại, làm lại bài thi và reset mật khẩu trong ứng dụng hoạt động ra sao?',
    });
  }

  prompts.push(
    options.hasClass
      ? {
          id: 'my_class',
          label: 'Xem lớp học & giáo viên',
          prompt: 'Em xem mã lớp, lịch học, giáo viên phụ trách và các bạn cùng lớp ở đâu?',
        }
      : {
          id: 'join_class',
          label: 'Nhờ xếp vào mã lớp',
          prompt: 'Em chưa thấy lớp học trong hồ sơ, làm sao nhắn thầy cô xếp em vào đúng mã lớp?',
        }
  );

  return prompts;
}

export interface SupportMessageValidationResult {
  valid: boolean;
  errorVi?: string;
  sanitized?: {
    subject: string;
    message: string;
    contactEmail: string;
    chatTranscript: string;
  };
}

export function validateSupportMessageInput(input: {
  subject?: string;
  message: string;
  contactEmail?: string;
  chatTranscript?: string;
}): SupportMessageValidationResult {
  const message = input.message.trim().slice(0, SUPPORT_LIMITS.messageMaxLength);
  if (!message || message.length < 4) {
    return {
      valid: false,
      errorVi: 'Vui lòng nhập nội dung tin nhắn tối thiểu 4 ký tự.',
    };
  }

  const contactEmail = normalizeEmail(input.contactEmail ?? '').slice(
    0,
    SUPPORT_LIMITS.contactEmailMaxLength
  );
  if (contactEmail && (!contactEmail.includes('@') || !contactEmail.includes('.'))) {
    return {
      valid: false,
      errorVi: 'Email liên hệ nhận phản hồi chưa đúng định dạng.',
    };
  }

  const rawSubject = (input.subject ?? '').trim();
  const subject = (
    rawSubject || 'Hỗ trợ học tập & Tài khoản HKICO Arena'
  ).slice(0, SUPPORT_LIMITS.subjectMaxLength);

  const chatTranscript = (input.chatTranscript ?? '')
    .trim()
    .slice(0, SUPPORT_LIMITS.transcriptMaxLength);

  return {
    valid: true,
    sanitized: {
      subject,
      message,
      contactEmail,
      chatTranscript,
    },
  };
}

export function formatChatTranscript(turns: SupportChatTurn[], maxTurns = 8): string {
  const recent = turns.slice(-maxTurns);
  return recent
    .map((t) => `${t.role === 'user' ? 'Học sinh/PH' : 'Chatbot'}: ${t.text.trim()}`)
    .join('\n')
    .slice(0, SUPPORT_LIMITS.transcriptMaxLength);
}

export function buildSupportMailtoHref(params: {
  adminEmail?: string;
  studentName?: string;
  studentCode?: string;
  contactEmail?: string;
  subject?: string;
  message: string;
  chatTranscript?: string;
}): string {
  const targetEmail = normalizeEmail(params.adminEmail) || BOOTSTRAPPED_ADMIN_EMAIL;
  const code = params.studentCode ? normalizeStudentCode(params.studentCode) : '';
  const name = (params.studentName ?? '').trim();

  const subjectLine =
    (params.subject ?? '').trim() ||
    `[HKICO Arena] Hỗ trợ${code ? ` - ${code}` : ''}${name ? ` (${name})` : ''}`;

  const bodyLines: string[] = [
    'Kính gửi Thầy/Cô Quản trị viên HKICO Arena,',
    '',
  ];
  if (name) bodyLines.push(`Học sinh / Phụ huynh: ${name}`);
  if (code) bodyLines.push(`Mã học sinh: ${code}`);
  if (params.contactEmail?.trim()) {
    bodyLines.push(`Email liên hệ lại: ${params.contactEmail.trim()}`);
  }
  if (name || code || params.contactEmail?.trim()) {
    bodyLines.push('');
  }
  bodyLines.push('Nội dung cần hỗ trợ:');
  bodyLines.push(params.message.trim() || '(Chưa nhập nội dung)');

  if (params.chatTranscript?.trim()) {
    bodyLines.push('');
    bodyLines.push('--- Lịch sử trao đổi trên Chatbot ---');
    bodyLines.push(params.chatTranscript.trim());
  }

  const encodedSubject = encodeURIComponent(subjectLine);
  const encodedBody = encodeURIComponent(bodyLines.join('\n'));
  return `mailto:${targetEmail}?subject=${encodedSubject}&body=${encodedBody}`;
}
