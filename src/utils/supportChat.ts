import { SupportChatTurn } from '../types/exam';
import { BOOTSTRAPPED_ADMIN_EMAIL, normalizeEmail, normalizeStudentCode } from './accountValidation';

export const SUPPORT_LIMITS = {
  subjectMaxLength: 140,
  messageMaxLength: 2000,
  transcriptMaxLength: 4000,
  replyMaxLength: 2000,
  contactEmailMaxLength: 200,
} as const;

export const CHATBOT_QUICK_PROMPTS: Array<{ id: string; label: string; prompt: string }> = [
  {
    id: 'forgot_pw',
    label: 'Quên mật khẩu / Mã HS',
    prompt: 'Em quên mật khẩu hoặc chưa có mã học sinh (dạng TE-013575) thì làm thế nào để vào thi?',
  },
  {
    id: 'scoring',
    label: 'Cách tính điểm HKICO',
    prompt: 'Cách tính điểm đúng, sai, bỏ trống và xếp giải HKICO Blockly trong ứng dụng như thế nào?',
  },
  {
    id: 'roadmap',
    label: 'Khóa Scratch & Python',
    prompt: 'Ngoài Blockly thì khi nào có thêm tài liệu ôn tập Scratch và Python trên hồ sơ số?',
  },
  {
    id: 'contact_admin',
    label: 'Nhắn giáo viên hỗ trợ',
    prompt: 'Em hoặc phụ huynh muốn liên hệ trực tiếp với giáo viên quản trị qua email hoặc tin nhắn thì làm sao?',
  },
];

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
    rawSubject || 'Hỗ trợ học tập & Tài khoản HKICO Blockly'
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
    'Kính gửi Thầy/Cô Quản trị viên HKICO Blockly Arena,',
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
