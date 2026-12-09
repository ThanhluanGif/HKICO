import {
  BLOCKLY_CURRICULUM_EXAM_ID,
  BLOCKLY_CURRICULUM_QUESTIONS,
} from '../data/blocklyCurriculum';
import {
  ALL_EXTRA_CURRICULUM_MAP,
  SCRATCH_CURRICULUM_EXAM_ID,
  SCRATCH_CURRICULUM_QUESTIONS,
} from '../data/curriculumLibrary';
import { ALL_EXAMS, ALL_QUESTIONS_MAP } from '../data/exams';
import { loadPersistedGeneratedQuestions } from './examMixerAndGenerator';
import { getSubjectByExamId } from './scoring';
import {
  ChatMediaType,
  CourseSubject,
  ExamPaper,
  Question,
  SUBJECT_INFO,
  UserRole,
} from '../types/exam';

/** Strict limits kept in sync with firestore.rules and firebase-blueprint.json */
export const CHAT_MEDIA_LIMITS = {
  /** Max base64 Data URL length stored inside a Firestore message document (~450KB < 1MB doc cap) */
  maxDataUrlLength: 450_000,
  /** Target compressed image Data URL length (~300KB leaves ample room for text & metadata) */
  targetImageDataUrlLength: 300_000,
  /** Max pixel dimension (width or height) when compressing images */
  maxImageEdgePx: 1024,
  /** Max voice recording duration in seconds */
  maxVoiceDurationSec: 60,
  /** Max allowed audio duration accepted on upload/validation */
  maxAcceptedDurationSec: 120,
  maxMimeTypeLength: 80,
  maxFileNameLength: 120,
} as const;

export const ALLOWED_IMAGE_DATA_URL_PREFIX =
  /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export const ALLOWED_AUDIO_DATA_URL_PREFIX =
  /^data:audio\/(webm|ogg|mp4|mpeg|wav|aac|x-m4a|mp3)(;[a-zA-Z0-9=._"-]+){0,4};base64,[A-Za-z0-9+/=]+$/i;

export interface ChatMediaPayload {
  mediaType: ChatMediaType;
  mediaDataUrl: string;
  mediaMimeType: string;
  mediaDurationSec: number;
  mediaFileName: string;
}

export interface ChatMediaValidationResult {
  valid: boolean;
  errorVi?: string;
  sanitized?: ChatMediaPayload;
}

export function formatAudioDuration(rawSeconds: number): string {
  const safe = Number.isFinite(rawSeconds) ? Math.max(0, Math.round(rawSeconds)) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function validateChatMediaPayload(
  input?: Partial<ChatMediaPayload> | null
): ChatMediaValidationResult {
  if (!input || !input.mediaType) {
    return {
      valid: true,
      sanitized: {
        mediaType: '',
        mediaDataUrl: '',
        mediaMimeType: '',
        mediaDurationSec: 0,
        mediaFileName: '',
      },
    };
  }

  const mediaType = input.mediaType;
  const dataUrl = String(input.mediaDataUrl ?? '').trim();
  const mimeType = String(input.mediaMimeType ?? '')
    .trim()
    .slice(0, CHAT_MEDIA_LIMITS.maxMimeTypeLength);
  const fileName = String(input.mediaFileName ?? '')
    .trim()
    .slice(0, CHAT_MEDIA_LIMITS.maxFileNameLength);
  const rawDuration = Number(input.mediaDurationSec ?? 0);
  const durationSec = Number.isFinite(rawDuration)
    ? Math.max(0, Math.min(CHAT_MEDIA_LIMITS.maxAcceptedDurationSec, Math.round(rawDuration)))
    : 0;

  if (mediaType !== 'image' && mediaType !== 'audio') {
    return { valid: false, errorVi: 'Định dạng tệp đính kèm không được hỗ trợ.' };
  }

  if (!dataUrl) {
    return { valid: false, errorVi: 'Dữ liệu tệp đính kèm bị trống.' };
  }

  if (dataUrl.length > CHAT_MEDIA_LIMITS.maxDataUrlLength) {
    return {
      valid: false,
      errorVi:
        mediaType === 'image'
          ? 'Ảnh sau khi nén vẫn quá dung lượng cho phép (~320KB). Vui lòng chọn ảnh nhỏ hơn.'
          : 'Đoạn ghi âm quá dung lượng cho phép (~320KB). Vui lòng ghi âm ngắn hơn (tối đa 60 giây).',
    };
  }

  if (mediaType === 'image' && !ALLOWED_IMAGE_DATA_URL_PREFIX.test(dataUrl)) {
    return {
      valid: false,
      errorVi: 'Chỉ hỗ trợ gửi ảnh định dạng JPG, PNG, WebP hoặc GIF.',
    };
  }

  if (mediaType === 'audio' && !ALLOWED_AUDIO_DATA_URL_PREFIX.test(dataUrl)) {
    return {
      valid: false,
      errorVi: 'Chỉ hỗ trợ tin nhắn thoại định dạng WebM, OGG, MP4/M4A, MP3 hoặc WAV.',
    };
  }

  return {
    valid: true,
    sanitized: {
      mediaType,
      mediaDataUrl: dataUrl,
      mediaMimeType: mimeType || (mediaType === 'image' ? 'image/jpeg' : 'audio/webm'),
      mediaDurationSec: mediaType === 'audio' ? durationSec : 0,
      mediaFileName: fileName,
    },
  };
}

export function buildLastMessagePreview(params: {
  text: string;
  mediaType?: ChatMediaType;
  mediaDurationSec?: number;
  attachmentType?: '' | 'question' | 'permission_request';
  attachmentLabel?: string;
}): string {
  const cleanText = params.text.trim();
  const prefixes: string[] = [];

  if (params.mediaType === 'image') {
    prefixes.push('[Hình ảnh]');
  } else if (params.mediaType === 'audio') {
    const dur =
      typeof params.mediaDurationSec === 'number' && params.mediaDurationSec > 0
        ? ` ${formatAudioDuration(params.mediaDurationSec)}`
        : '';
    prefixes.push(`[Tin nhắn thoại${dur}]`);
  }

  if (params.attachmentType === 'question') {
    prefixes.push(
      params.attachmentLabel
        ? `[Câu hỏi: ${params.attachmentLabel}]`
        : '[Đính kèm câu hỏi]'
    );
  } else if (params.attachmentType === 'permission_request' && !cleanText) {
    prefixes.push(
      params.attachmentLabel ? `[${params.attachmentLabel}]` : '[Yêu cầu cấp quyền]'
    );
  }

  if (cleanText && prefixes.length > 0) {
    return `${prefixes.join(' ')} ${cleanText}`.slice(0, 2000);
  }
  if (cleanText) {
    return cleanText.slice(0, 2000);
  }
  return (prefixes.join(' ') || 'Tin nhắn mới').slice(0, 2000);
}

export interface ResolvedAttachedQuestion {
  question: Question;
  exam: ExamPaper;
  subject: CourseSubject;
  subjectLabel: string;
  shortLabel: string;
}

const EXAM_BY_QUESTION_ID = new Map<string, ExamPaper>();
for (const exam of ALL_EXAMS) {
  for (const q of exam.questions) {
    EXAM_BY_QUESTION_ID.set(q.id, exam);
  }
}

const VIRTUAL_CURRICULUM_EXAM: ExamPaper = {
  id: BLOCKLY_CURRICULUM_EXAM_ID,
  subject: 'blockly',
  title: 'Giáo án Chuẩn Blockly HKICO (6 Chương)',
  subtitle: 'Bộ câu hỏi chuẩn hình ảnh từ Giáo án TEKY 84 trang',
  yearLabel: 'Giáo án TEKY',
  roundType: 'national_final',
  questionCount: BLOCKLY_CURRICULUM_QUESTIONS.length,
  durationMinutes: 60,
  correctPoints: 4,
  wrongPenalty: 1,
  basePoints: BLOCKLY_CURRICULUM_QUESTIONS.length,
  maxScore: BLOCKLY_CURRICULUM_QUESTIONS.length * 5,
  pdfStartPage: 1,
  questions: BLOCKLY_CURRICULUM_QUESTIONS,
};

const VIRTUAL_SCRATCH_CURRICULUM_EXAM: ExamPaper = {
  id: SCRATCH_CURRICULUM_EXAM_ID,
  subject: 'scratch',
  title: 'Giáo trình Scratch HKICO Quốc tế',
  subtitle: 'Bộ câu hỏi hình chụp thực tế từ đề Scratch HKICO Quốc tế 1 & 2',
  yearLabel: 'HKICO Quốc tế',
  roundType: 'national_final',
  questionCount: SCRATCH_CURRICULUM_QUESTIONS.length,
  durationMinutes: 40,
  correctPoints: 4,
  wrongPenalty: 1,
  basePoints: SCRATCH_CURRICULUM_QUESTIONS.length,
  maxScore: SCRATCH_CURRICULUM_QUESTIONS.length * 5,
  pdfStartPage: 1,
  questions: SCRATCH_CURRICULUM_QUESTIONS,
};

export function resolveAttachedQuestionRecord(
  questionId: string
): ResolvedAttachedQuestion | null {
  const cleanId = questionId.trim();
  if (!cleanId) return null;
  const question = ALL_QUESTIONS_MAP.get(cleanId);
  const exam = EXAM_BY_QUESTION_ID.get(cleanId);
  if (question && exam) {
    const subject = exam.subject;
    return {
      question,
      exam,
      subject,
      subjectLabel: SUBJECT_INFO[subject].label,
      shortLabel: `${exam.title} · Câu ${question.number}`,
    };
  }

  const curriculumQ = ALL_EXTRA_CURRICULUM_MAP.get(cleanId);
  if (curriculumQ) {
    const subj = getSubjectByExamId(curriculumQ.examId);
    const virtualExam =
      subj === 'scratch' ? VIRTUAL_SCRATCH_CURRICULUM_EXAM : VIRTUAL_CURRICULUM_EXAM;
    return {
      question: curriculumQ,
      exam: virtualExam,
      subject: subj,
      subjectLabel: SUBJECT_INFO[subj].label,
      shortLabel: `Giáo trình ${SUBJECT_INFO[subj].label} · Câu ${curriculumQ.number}`,
    };
  }

  const generatedQ = loadPersistedGeneratedQuestions().find((q) => q.id === cleanId);
  if (generatedQ) {
    const subj = getSubjectByExamId(generatedQ.examId);
    return {
      question: generatedQ,
      exam: {
        ...(subj === 'scratch' ? VIRTUAL_SCRATCH_CURRICULUM_EXAM : VIRTUAL_CURRICULUM_EXAM),
        subject: subj,
        title: `Đề sinh phản xạ ${SUBJECT_INFO[subj].label} HKICO`,
      },
      subject: subj,
      subjectLabel: SUBJECT_INFO[subj].label,
      shortLabel: `Đề sinh ${SUBJECT_INFO[subj].label} · Câu ${generatedQ.number}`,
    };
  }

  return null;
}

/**
 * Teachers and Superadmin can always inspect the official answer key & explanation
 * so they can guide students accurately. Students only see the official answer key
 * if they have already completed/submitted that question.
 */
export function canRevealQuestionAnswer(params: {
  role: UserRole;
  questionId: string;
  completedQuestionIds?: ReadonlySet<string> | readonly string[];
}): boolean {
  if (params.role === 'superadmin' || params.role === 'teacher') {
    return true;
  }
  if (!params.completedQuestionIds) return false;
  if (Array.isArray(params.completedQuestionIds)) {
    return params.completedQuestionIds.includes(params.questionId);
  }
  return (params.completedQuestionIds as ReadonlySet<string>).has(params.questionId);
}

/** Browser-side helper: compresses an image File into a crisp JPEG/WebP Data URL under Firestore limits. */
export async function compressImageFileToDataUrl(
  file: File
): Promise<{ ok: true; media: ChatMediaPayload } | { ok: false; errorVi: string }> {
  if (!file.type.startsWith('image/')) {
    return { ok: false, errorVi: 'Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP, GIF).' };
  }
  if (file.size > 15 * 1024 * 1024) {
    return { ok: false, errorVi: 'Ảnh gốc quá lớn (tối đa 15MB). Vui lòng chọn ảnh nhỏ hơn.' };
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.readAsDataURL(file);
  });

  // If already small GIF/PNG/JPEG/WebP, keep original directly
  if (
    rawDataUrl.length <= CHAT_MEDIA_LIMITS.targetImageDataUrlLength &&
    ALLOWED_IMAGE_DATA_URL_PREFIX.test(rawDataUrl)
  ) {
    return {
      ok: true,
      media: {
        mediaType: 'image',
        mediaDataUrl: rawDataUrl,
        mediaMimeType: file.type || 'image/jpeg',
        mediaDurationSec: 0,
        mediaFileName: file.name.slice(0, CHAT_MEDIA_LIMITS.maxFileNameLength),
      },
    };
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Không thể giải mã hình ảnh.'));
    el.src = rawDataUrl;
  });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { ok: false, errorVi: 'Trình duyệt không hỗ trợ xử lý nén hình ảnh.' };
  }

  const maxEdges = [CHAT_MEDIA_LIMITS.maxImageEdgePx, 800, 640];
  const qualities = [0.8, 0.68, 0.55, 0.42];
  let bestUrl = '';

  for (const maxEdge of maxEdges) {
    const ratio = Math.min(1, maxEdge / Math.max(img.width, img.height, 1));
    canvas.width = Math.max(1, Math.round(img.width * ratio));
    canvas.height = Math.max(1, Math.round(img.height * ratio));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const q of qualities) {
      const candidate = canvas.toDataURL('image/jpeg', q);
      bestUrl = candidate;
      if (candidate.length <= CHAT_MEDIA_LIMITS.targetImageDataUrlLength) {
        return {
          ok: true,
          media: {
            mediaType: 'image',
            mediaDataUrl: candidate,
            mediaMimeType: 'image/jpeg',
            mediaDurationSec: 0,
            mediaFileName: file.name.slice(0, CHAT_MEDIA_LIMITS.maxFileNameLength),
          },
        };
      }
    }
  }

  const check = validateChatMediaPayload({
    mediaType: 'image',
    mediaDataUrl: bestUrl,
    mediaMimeType: 'image/jpeg',
    mediaDurationSec: 0,
    mediaFileName: file.name,
  });
  if (!check.valid || !check.sanitized) {
    return {
      ok: false,
      errorVi: check.errorVi ?? 'Ảnh vẫn vượt dung lượng tối đa sau khi nén.',
    };
  }
  return { ok: true, media: check.sanitized };
}

/** Browser-side helper: converts a recorded or uploaded audio Blob into a validated Data URL. */
export async function audioBlobToMediaPayload(params: {
  blob: Blob;
  durationSec: number;
  fileName?: string;
}): Promise<{ ok: true; media: ChatMediaPayload } | { ok: false; errorVi: string }> {
  if (!params.blob || params.blob.size === 0) {
    return {
      ok: false,
      errorVi: 'Bản ghi âm bị trống. Vui lòng nói gần micro ít nhất 1 giây rồi bấm Dừng.',
    };
  }

  const rawMime = (params.blob.type || 'audio/webm').replace(/\s+/g, '').toLowerCase();
  let mimeBase = rawMime.split(';')[0] || 'audio/webm';
  // Safari / WebKit MediaRecorder sometimes tags audio-only streams as video/mp4 or video/webm
  if (mimeBase === 'video/mp4') mimeBase = 'audio/mp4';
  if (mimeBase === 'video/webm') mimeBase = 'audio/webm';
  if (mimeBase === 'application/octet-stream' || !mimeBase) mimeBase = 'audio/webm';

  if (!mimeBase.startsWith('audio/')) {
    return { ok: false, errorVi: `Định dạng ghi âm không hỗ trợ (${mimeBase}).` };
  }

  // Strip ;codecs=... parameters so FileReader emits a clean, universally accepted Data URL
  const normalizedBlob = new Blob([params.blob], { type: mimeBase });

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Không thể đọc dữ liệu ghi âm.'));
    reader.readAsDataURL(normalizedBlob);
  });

  const check = validateChatMediaPayload({
    mediaType: 'audio',
    mediaDataUrl: dataUrl,
    mediaMimeType: mimeBase,
    mediaDurationSec: params.durationSec,
    mediaFileName: params.fileName ?? 'tin-nhan-thoai.webm',
  });

  if (!check.valid || !check.sanitized) {
    return {
      ok: false,
      errorVi: check.errorVi ?? 'Không thể xử lý tin nhắn thoại.',
    };
  }
  return { ok: true, media: check.sanitized };
}

/** Picks the most compact MediaRecorder audio MIME type supported by the current browser. */
export function pickSupportedAudioRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}
