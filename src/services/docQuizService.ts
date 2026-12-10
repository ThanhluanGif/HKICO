import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { auth, db, formatFriendlyFirestoreError, reportSoftFirestoreReadError } from '../firebase';
import type { CourseSubject, UserRole } from '../types/exam';
import {
  buildFallbackQuizFromDocumentText,
  type DocQuizQuestionItem,
  type DocQuizRecord,
  type DocQuizSaveInput,
  sanitizeDocQuizQuestions,
  validateDocQuizSaveInput,
} from '../utils/docQuizUtils';
import { getCachedOrFetch, invalidateFirestoreCachePrefix } from '../utils/firestoreCache';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  return new Date().toISOString();
}

function mapDocQuiz(id: string, data: Record<string, unknown>): DocQuizRecord {
  const subject: CourseSubject =
    data.subject === 'scratch' || data.subject === 'python' ? data.subject : 'blockly';
  return {
    id,
    title: String(data.title ?? 'Đề Quiz từ tài liệu'),
    subject,
    sourceResourceId: String(data.sourceResourceId ?? ''),
    sourceResourceTitle: String(data.sourceResourceTitle ?? ''),
    scope: data.scope === 'class' ? 'class' : 'subject',
    classId: String(data.classId ?? ''),
    classCode: String(data.classCode ?? ''),
    durationMinutes: Math.max(5, Math.min(90, Number(data.durationMinutes) || 20)),
    questions: sanitizeDocQuizQuestions(data.questions, subject, 25),
    authorUid: String(data.authorUid ?? ''),
    authorName: String(data.authorName ?? 'Giáo viên'),
    authorRole: data.authorRole === 'superadmin' ? 'superadmin' : 'teacher',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

/**
 * Fetches published Document Quizzes visible to the current role/user,
 * matching the 2-tier Firestore Security Rules strictly.
 */
export async function fetchDocQuizzesForActor(params: {
  role: UserRole;
  actorUid: string;
  studentClassId?: string;
  teacherClassIds?: string[];
  forceRefresh?: boolean;
}): Promise<DocQuizRecord[]> {
  if (!params.actorUid) return [];
  const cacheKey = `doc_quizzes:${params.role}:${params.actorUid}:${params.studentClassId ?? ''}`;

  return getCachedOrFetch(
    cacheKey,
    async () => {
      const colRef = collection(db, 'doc_quizzes');
      const merged = new Map<string, DocQuizRecord>();

      const ingest = (snap: Awaited<ReturnType<typeof getDocs>>) => {
        snap.docs.forEach((d) => {
          const item = mapDocQuiz(d.id, d.data() as Record<string, unknown>);
          if (item.questions.length > 0) {
            merged.set(item.id, item);
          }
        });
      };

      try {
        if (params.role === 'superadmin') {
          const snap = await getDocs(query(colRef, limit(120)));
          ingest(snap);
        } else if (params.role === 'teacher') {
          const queries = [
            getDocs(query(colRef, where('scope', '==', 'subject'), limit(80))),
            getDocs(query(colRef, where('authorUid', '==', params.actorUid), limit(80))),
          ];
          const classIds = (params.teacherClassIds ?? []).filter(Boolean).slice(0, 5);
          for (const cid of classIds) {
            queries.push(
              getDocs(
                query(colRef, where('scope', '==', 'class'), where('classId', '==', cid), limit(40))
              )
            );
          }
          const settled = await Promise.allSettled(queries);
          settled.forEach((r) => {
            if (r.status === 'fulfilled') ingest(r.value);
          });
        } else if (params.role === 'student') {
          const queries = [getDocs(query(colRef, where('scope', '==', 'subject'), limit(80)))];
          if (params.studentClassId) {
            queries.push(
              getDocs(
                query(
                  colRef,
                  where('scope', '==', 'class'),
                  where('classId', '==', params.studentClassId),
                  limit(60)
                )
              )
            );
          }
          const settled = await Promise.allSettled(queries);
          settled.forEach((r) => {
            if (r.status === 'fulfilled') ingest(r.value);
          });
        } else {
          // parent
          const snap = await getDocs(query(colRef, where('scope', '==', 'subject'), limit(60)));
          ingest(snap);
        }
      } catch (err) {
        reportSoftFirestoreReadError(err, `doc_quizzes:${params.role}`);
      }

      return Array.from(merged.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    },
    { forceRefresh: params.forceRefresh, ttlMs: 30_000 }
  );
}

/**
 * Requests AI-generated Quiz draft questions from an uploaded document via Cloudflare Worker.
 * Automatically falls back to deterministic educational synthesis if offline or quota-limited.
 */
export async function generateQuizDraftFromDocument(params: {
  title: string;
  subject: CourseSubject;
  contentText: string;
  questionCount: number;
  difficulty: 'foundation' | 'intermediate' | 'olympiad';
  pageImages?: string[];
  partContext?: string;
}): Promise<{
  ok: true;
  source: 'gemini' | 'fallback';
  suggestedTitle: string;
  durationMinutes: number;
  questions: DocQuizQuestionItem[];
  noteVi?: string;
}> {
  const count = Math.max(3, Math.min(20, Math.round(params.questionCount || 8)));
  const recommendedDuration = count === 20 ? 60 : Math.max(10, Math.min(45, count * 2));
  try {
    const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : '';
    const resp = await fetch('/api/ai/generate-quiz-from-doc', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
      },
      body: JSON.stringify({
        title: params.title,
        subject: params.subject,
        contentText: params.contentText,
        questionCount: count,
        difficulty: params.difficulty,
        ...(params.partContext ? { partContext: params.partContext } : {}),
        ...(Array.isArray(params.pageImages) && params.pageImages.length > 0
          ? { pageImages: params.pageImages.slice(0, 4) }
          : {}),
      }),
    });

    if (resp.ok) {
      const data = (await resp.json()) as {
        ok?: boolean;
        source?: 'gemini' | 'fallback';
        suggestedTitle?: string;
        durationMinutes?: number;
        questions?: unknown[];
      };
      const clean = sanitizeDocQuizQuestions(data.questions, params.subject, count);
      if (clean.length > 0) {
        return {
          ok: true,
          source: data.source === 'gemini' ? 'gemini' : 'fallback',
          suggestedTitle: data.suggestedTitle || `Quiz · ${params.title}`,
          durationMinutes: data.durationMinutes || recommendedDuration,
          questions: clean,
        };
      }
    }
  } catch {
    // Fall back cleanly below
  }

  return {
    ok: true,
    source: 'fallback',
    suggestedTitle: `Quiz · ${params.title}`,
    durationMinutes: recommendedDuration,
    questions: buildFallbackQuizFromDocumentText({
      title: params.title,
      subject: params.subject,
      contentText: params.contentText,
      count,
      difficulty: params.difficulty,
    }),
    noteVi: 'Đã tạo bộ câu hỏi mẫu từ nội dung tài liệu — bạn có thể chỉnh sửa trực tiếp trước khi xuất bản.',
  };
}

export async function saveDocQuiz(params: {
  input: DocQuizSaveInput;
  authorUid: string;
  authorName: string;
  authorRole: 'superadmin' | 'teacher';
}): Promise<{ ok: true; quiz: DocQuizRecord } | { ok: false; errorVi: string }> {
  const check = validateDocQuizSaveInput(params.input, params.authorRole);
  if (!check.ok) return check;
  const v = check.value;

  const nowIso = new Date().toISOString();
  const quizId =
    v.id || `dq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const payload: DocQuizRecord = {
    id: quizId,
    title: v.title,
    subject: v.subject,
    sourceResourceId: v.sourceResourceId ?? '',
    sourceResourceTitle: v.sourceResourceTitle ?? '',
    scope: v.scope,
    classId: v.classId ?? '',
    classCode: v.classCode ?? '',
    durationMinutes: v.durationMinutes,
    questions: v.questions,
    authorUid: params.authorUid,
    authorName: params.authorName.trim().slice(0, 120) || 'Giáo viên',
    authorRole: params.authorRole,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  try {
    await setDoc(doc(db, 'doc_quizzes', quizId), payload);
    invalidateFirestoreCachePrefix('doc_quizzes:');
    return { ok: true, quiz: payload };
  } catch (err) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(err, 'lưu bộ Quiz từ tài liệu'),
    };
  }
}

export async function deleteDocQuiz(
  quizId: string
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  if (!quizId) return { ok: false, errorVi: 'Thiếu mã bộ Quiz.' };
  try {
    await deleteDoc(doc(db, 'doc_quizzes', quizId));
    invalidateFirestoreCachePrefix('doc_quizzes:');
    return { ok: true };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err, 'xóa bộ Quiz') };
  }
}
