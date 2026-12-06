import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, formatFriendlyFirestoreError } from '../firebase';
import {
  CourseSubject,
  ExamOption,
  OptionLetter,
  QuestionApprovalStatus,
  TeacherCustomQuestion,
  TopicCategory,
  UserRole,
} from '../types/exam';
import { getCachedOrFetch, invalidateFirestoreCachePrefix } from '../utils/firestoreCache';
import { recordAuditLog } from './systemSettingsService';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  return new Date().toISOString();
}

function mapCustomQuestionDoc(
  id: string,
  data: Record<string, unknown>
): TeacherCustomQuestion {
  const subject: CourseSubject =
    data.subject === 'scratch' ||
    data.subject === 'blockly' ||
    data.subject === 'python'
      ? data.subject
      : 'blockly';
  const difficulty: 'basic' | 'intermediate' | 'advanced' =
    data.difficulty === 'basic' || data.difficulty === 'advanced'
      ? data.difficulty
      : 'intermediate';
  const rawOptions = Array.isArray(data.options)
    ? (data.options as Array<Record<string, unknown>>)
    : [];
  const options: ExamOption[] = rawOptions
    .map((o) => ({
      letter: (String(o.letter ?? 'A').toUpperCase() as OptionLetter),
      text: String(o.text ?? ''),
    }))
    .filter((o) => ['A', 'B', 'C', 'D', 'E'].includes(o.letter));

  const correctRaw = String(data.correctAnswer ?? 'A').toUpperCase();
  const correctAnswer: OptionLetter = ['A', 'B', 'C', 'D', 'E'].includes(correctRaw)
    ? (correctRaw as OptionLetter)
    : 'A';

  return {
    id,
    examId: Number(data.examId ?? 9000),
    number: Number(data.number ?? 1),
    subject,
    topic: String(data.topic ?? 'loops') as TopicCategory,
    difficulty,
    prompt: String(data.prompt ?? ''),
    visual: data.visual as TeacherCustomQuestion['visual'],
    figureUrls: Array.isArray(data.figureUrls)
      ? data.figureUrls.filter((x): x is string => typeof x === 'string')
      : undefined,
    sourceRef: typeof data.sourceRef === 'string' ? data.sourceRef : undefined,
    sourceFileName:
      typeof data.sourceFileName === 'string' ? data.sourceFileName : undefined,
    options:
      options.length >= 2
        ? options
        : [
            { letter: 'A', text: 'A' },
            { letter: 'B', text: 'B' },
            { letter: 'C', text: 'C' },
            { letter: 'D', text: 'D' },
          ],
    correctAnswer,
    explanationVi: String(data.explanationVi ?? ''),
    commonMistakeVi: String(data.commonMistakeVi ?? ''),
    teacherUid: String(data.teacherUid ?? data.createdByUid ?? ''),
    createdByUid: String(data.createdByUid ?? ''),
    approvalStatus:
      data.approvalStatus === 'pending' || data.approvalStatus === 'rejected'
        ? data.approvalStatus
        : 'approved',
    reviewedByUid:
      typeof data.reviewedByUid === 'string' ? data.reviewedByUid : undefined,
    isFlaggedError: Boolean(data.isFlaggedError),
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

export async function fetchTeacherCustomQuestions(params: {
  role: 'superadmin' | 'teacher';
  actorUid: string;
  forceRefresh?: boolean;
}): Promise<TeacherCustomQuestion[]> {
  if (!params.actorUid) return [];
  return getCachedOrFetch(
    `teacher_questions:${params.role}:${params.actorUid}`,
    async () => {
      const colRef = collection(db, 'teacher_questions');
      const q =
        params.role === 'superadmin'
          ? query(colRef, limit(200))
          : query(colRef, where('createdByUid', '==', params.actorUid), limit(200));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => mapCustomQuestionDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    { ttlMs: 120_000, forceRefresh: params.forceRefresh }
  );
}

export async function saveTeacherCustomQuestion(params: {
  id?: string;
  actorUid: string;
  actorRole?: UserRole;
  subject: CourseSubject;
  topic: TopicCategory;
  difficulty: 'basic' | 'intermediate' | 'advanced';
  prompt: string;
  codeSnippet?: string;
  imageDataUrl?: string;
  sourceFileName?: string;
  options: Array<{ letter: OptionLetter; text: string }>;
  correctAnswer: OptionLetter;
  explanationVi: string;
  commonMistakeVi?: string;
}): Promise<{ ok: true; question: TeacherCustomQuestion } | { ok: false; errorVi: string }> {
  const prompt = params.prompt.trim().slice(0, 1500);
  if (prompt.length < 4) {
    return { ok: false, errorVi: 'Nội dung câu hỏi cần tối thiểu 4 ký tự.' };
  }
  const cleanOptions = params.options
    .map((o) => ({ letter: o.letter, text: o.text.trim().slice(0, 400) }))
    .filter((o) => o.text.length > 0);
  if (cleanOptions.length < 2) {
    return { ok: false, errorVi: 'Cần nhập tối thiểu 2 đáp án.' };
  }
  if (!cleanOptions.some((o) => o.letter === params.correctAnswer)) {
    return { ok: false, errorVi: 'Đáp án đúng phải nằm trong các lựa chọn đã nhập.' };
  }
  if (params.imageDataUrl && params.imageDataUrl.length > 260_000) {
    return { ok: false, errorVi: 'Ảnh đính kèm quá lớn (tối đa ~250KB).' };
  }

  const questionId =
    params.id?.trim() ||
    `tq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const cleanCode = params.codeSnippet?.trim() ?? '';
  const visual: TeacherCustomQuestion['visual'] = cleanCode
    ? {
        kind: 'code',
        language: params.subject === 'python' ? 'python' : 'javascript',
        caption: 'Đoạn mã / Khối lệnh do giáo viên biên soạn',
        code: cleanCode.slice(0, 4000),
        showLineNumbers: true,
      }
    : undefined;
  const figureUrls = params.imageDataUrl?.trim() ? [params.imageDataUrl.trim()] : undefined;

  const docPayload: Record<string, unknown> = {
    id: questionId,
    examId: 9000,
    number: 1,
    subject: params.subject,
    topic: params.topic,
    difficulty: params.difficulty,
    prompt,
    options: cleanOptions,
    correctAnswer: params.correctAnswer,
    explanationVi: params.explanationVi.trim().slice(0, 1200) || 'Xem lại cách giải cùng giáo viên.',
    commonMistakeVi: (params.commonMistakeVi ?? '').trim().slice(0, 500),
    teacherUid: params.actorUid,
    createdByUid: params.actorUid,
    sourceFileName: (params.sourceFileName ?? '').trim().slice(0, 120),
    approvalStatus: params.actorRole === 'superadmin' ? 'approved' : 'pending',
    updatedAt: serverTimestamp(),
  };
  if (visual) docPayload.visual = visual;
  if (figureUrls) docPayload.figureUrls = figureUrls;

  try {
    const ref = doc(db, 'teacher_questions', questionId);
    if (params.id) {
      await updateDoc(ref, docPayload);
    } else {
      docPayload.createdAt = serverTimestamp();
      await setDoc(ref, docPayload);
    }
    invalidateFirestoreCachePrefix('teacher_questions:');
    const nowIso = new Date().toISOString();
    return {
      ok: true,
      question: {
        id: questionId,
        examId: 9000,
        number: 1,
        subject: params.subject,
        topic: params.topic,
        difficulty: params.difficulty,
        prompt,
        visual,
        figureUrls,
        sourceFileName: docPayload.sourceFileName as string,
        options: cleanOptions,
        correctAnswer: params.correctAnswer,
        explanationVi: docPayload.explanationVi as string,
        commonMistakeVi: docPayload.commonMistakeVi as string,
        teacherUid: params.actorUid,
        createdByUid: params.actorUid,
        approvalStatus: params.actorRole === 'superadmin' ? 'approved' : 'pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'lưu câu hỏi tùy chỉnh'),
    };
  }
}

export async function reviewTeacherCustomQuestion(params: {
  question: TeacherCustomQuestion;
  approvalStatus: Exclude<QuestionApprovalStatus, 'pending'>;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
}): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  try {
    await updateDoc(doc(db, 'teacher_questions', params.question.id), {
      approvalStatus: params.approvalStatus,
      reviewedByUid: params.actorUid,
      updatedAt: serverTimestamp(),
    });
    invalidateFirestoreCachePrefix('teacher_questions:');
    await recordAuditLog({
      action:
        params.approvalStatus === 'approved'
          ? 'question_approve'
          : 'question_reject',
      actorUid: params.actorUid,
      actorName: params.actorName,
      actorRole: params.actorRole,
      targetId: params.question.id,
      targetLabel: params.question.prompt.slice(0, 80),
      detail: `${
        params.approvalStatus === 'approved' ? 'Duyệt' : 'Từ chối'
      } câu hỏi tùy chỉnh môn ${params.question.subject}.`,
    });
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'duyệt câu hỏi tùy chỉnh'),
    };
  }
}

export async function deleteTeacherCustomQuestion(
  questionId: string
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  try {
    await deleteDoc(doc(db, 'teacher_questions', questionId));
    invalidateFirestoreCachePrefix('teacher_questions:');
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'xóa câu hỏi tùy chỉnh'),
    };
  }
}

export async function compressQuestionImageFile(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không đọc được file ảnh.'));
      el.src = objectUrl;
    });

    const maxSide = 960;
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height, 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.82, 0.68, 0.52, 0.38]) {
      const candidate = canvas.toDataURL('image/jpeg', quality);
      if (candidate.length <= 240_000) return candidate;
    }
    return canvas.toDataURL('image/jpeg', 0.3);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
