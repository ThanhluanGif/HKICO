import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { auth, db, formatFriendlyFirestoreError, reportSoftFirestoreReadError } from '../firebase';
import type {
  ArenaStandingsPayload,
  AttemptReviewDoc,
  CodingLabSubmissionDoc,
  CourseSubject,
} from '../types/exam';
import {
  getCachedOrFetch,
  invalidateFirestoreCachePrefix,
} from '../utils/firestoreCache';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  return new Date().toISOString();
}

function mapCodeSubmission(
  id: string,
  d: Record<string, unknown>
): CodingLabSubmissionDoc {
  const subj: CourseSubject =
    d.subject === 'scratch' || d.subject === 'python' || d.subject === 'blockly'
      ? d.subject
      : 'blockly';
  return {
    id,
    studentUid: String(d.studentUid ?? ''),
    studentName: String(d.studentName ?? 'Học sinh'),
    studentCode: String(d.studentCode ?? ''),
    classId: String(d.classId ?? ''),
    teacherUid: String(d.teacherUid ?? ''),
    subject: subj,
    exerciseId: String(d.exerciseId ?? ''),
    exerciseTitle: String(d.exerciseTitle ?? ''),
    codeSnapshot: String(d.codeSnapshot ?? ''),
    passed: Boolean(d.passed),
    passedChecks: Number(d.passedChecks ?? 0),
    totalChecks: Number(d.totalChecks ?? 0),
    updatedAt: tsToIso(d.updatedAt),
  };
}

function mapAttemptReview(id: string, d: Record<string, unknown>): AttemptReviewDoc {
  return {
    id,
    attemptId: String(d.attemptId ?? ''),
    targetType: d.targetType === 'code_lab' ? 'code_lab' : 'exam',
    studentUid: String(d.studentUid ?? ''),
    studentName: String(d.studentName ?? ''),
    examTitle: String(d.examTitle ?? ''),
    teacherUid: String(d.teacherUid ?? ''),
    teacherName: String(d.teacherName ?? 'Giáo viên'),
    comment: String(d.comment ?? ''),
    sentToParent: Boolean(d.sentToParent),
    sentKudo: Boolean(d.sentKudo),
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

export async function saveCodingLabSubmission(params: {
  studentUid: string;
  studentName: string;
  studentCode: string;
  classId: string;
  teacherUid: string;
  subject: CourseSubject;
  exerciseId: string;
  exerciseTitle: string;
  codeSnapshot: string;
  passed: boolean;
  passedChecks: number;
  totalChecks: number;
}): Promise<{ ok: true; id: string } | { ok: false; errorVi: string }> {
  if (!params.studentUid || !params.exerciseId) {
    return { ok: false, errorVi: 'Thiếu thông tin học sinh hoặc mã bài tập.' };
  }
  const safeEx = params.exerciseId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  const subId = `${params.studentUid}_${safeEx}`;
  try {
    await setDoc(doc(db, 'coding_lab_submissions', subId), {
      id: subId,
      studentUid: params.studentUid,
      studentName: params.studentName.trim().slice(0, 100) || 'Học sinh',
      studentCode: params.studentCode.trim().slice(0, 32),
      classId: params.classId.trim().slice(0, 64),
      teacherUid: params.teacherUid.trim().slice(0, 128),
      subject: params.subject,
      exerciseId: params.exerciseId.trim().slice(0, 80),
      exerciseTitle: params.exerciseTitle.trim().slice(0, 160),
      codeSnapshot: params.codeSnapshot.slice(0, 11800),
      passed: Boolean(params.passed),
      passedChecks: Math.max(0, Math.min(50, Math.round(params.passedChecks))),
      totalChecks: Math.max(0, Math.min(50, Math.round(params.totalChecks))),
      updatedAt: serverTimestamp(),
    });
    invalidateFirestoreCachePrefix('code_subs:');
    return { ok: true, id: subId };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'lưu bài thực hành Code Lab'),
    };
  }
}

export async function fetchCodingLabSubmissionsForStudents(
  studentUids: string[],
  forceRefresh = false
): Promise<CodingLabSubmissionDoc[]> {
  const unique = Array.from(new Set(studentUids.filter(Boolean))).slice(0, 40);
  if (unique.length === 0) return [];
  const key = `code_subs:${unique.slice().sort().join(',')}`;
  return getCachedOrFetch(
    key,
    async () => {
      try {
        const chunks: string[][] = [];
        for (let i = 0; i < unique.length; i += 10) {
          chunks.push(unique.slice(i, i + 10));
        }
        const snaps = await Promise.all(
          chunks.map((chunk) =>
            getDocs(
              query(
                collection(db, 'coding_lab_submissions'),
                where('studentUid', 'in', chunk),
                limit(80)
              )
            )
          )
        );
        const rows: CodingLabSubmissionDoc[] = [];
        for (const snap of snaps) {
          for (const d of snap.docs) {
            rows.push(mapCodeSubmission(d.id, d.data() as Record<string, unknown>));
          }
        }
        return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      } catch (error) {
        reportSoftFirestoreReadError(error, 'coding_lab_submissions');
        return [];
      }
    },
    { ttlMs: 45_000, forceRefresh }
  );
}

export async function saveAttemptReview(params: {
  attemptId: string;
  targetType: 'exam' | 'code_lab';
  studentUid: string;
  studentName: string;
  examTitle: string;
  teacherUid: string;
  teacherName: string;
  comment: string;
  sentToParent: boolean;
  sentKudo: boolean;
}): Promise<{ ok: true; review: AttemptReviewDoc } | { ok: false; errorVi: string }> {
  const cleanComment = params.comment.trim().slice(0, 1500);
  if (!cleanComment) {
    return { ok: false, errorVi: 'Vui lòng nhập nội dung nhận xét.' };
  }
  const safeAttempt = params.attemptId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  const reviewId = `${params.targetType}_${params.studentUid}_${safeAttempt}`;
  const nowIso = new Date().toISOString();
  try {
    await setDoc(doc(db, 'attempt_reviews', reviewId), {
      id: reviewId,
      attemptId: params.attemptId.trim().slice(0, 100),
      targetType: params.targetType,
      studentUid: params.studentUid,
      studentName: params.studentName.trim().slice(0, 100),
      examTitle: params.examTitle.trim().slice(0, 160),
      teacherUid: params.teacherUid,
      teacherName: params.teacherName.trim().slice(0, 100) || 'Giáo viên',
      comment: cleanComment,
      sentToParent: Boolean(params.sentToParent),
      sentKudo: Boolean(params.sentKudo),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    invalidateFirestoreCachePrefix('attempt_reviews:');
    return {
      ok: true,
      review: {
        id: reviewId,
        attemptId: params.attemptId,
        targetType: params.targetType,
        studentUid: params.studentUid,
        studentName: params.studentName,
        examTitle: params.examTitle,
        teacherUid: params.teacherUid,
        teacherName: params.teacherName,
        comment: cleanComment,
        sentToParent: params.sentToParent,
        sentKudo: params.sentKudo,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'lưu lịch sử nhận xét'),
    };
  }
}

export async function fetchAttemptReviewsForStudent(
  studentUid: string,
  forceRefresh = false
): Promise<AttemptReviewDoc[]> {
  if (!studentUid) return [];
  return getCachedOrFetch(
    `attempt_reviews:one:${studentUid}`,
    async () => {
      try {
        const snap = await getDocs(
          query(
            collection(db, 'attempt_reviews'),
            where('studentUid', '==', studentUid),
            limit(60)
          )
        );
        return snap.docs
          .map((d) => mapAttemptReview(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      } catch (error) {
        reportSoftFirestoreReadError(error, `attempt_reviews/${studentUid}`);
        return [];
      }
    },
    { ttlMs: 45_000, forceRefresh }
  );
}

export async function fetchAttemptReviewsForStudents(
  studentUids: string[],
  forceRefresh = false
): Promise<AttemptReviewDoc[]> {
  const unique = Array.from(new Set(studentUids.filter(Boolean))).slice(0, 40);
  if (unique.length === 0) return [];
  const key = `attempt_reviews:many:${unique.slice().sort().join(',')}`;
  return getCachedOrFetch(
    key,
    async () => {
      try {
        const chunks: string[][] = [];
        for (let i = 0; i < unique.length; i += 10) {
          chunks.push(unique.slice(i, i + 10));
        }
        const snaps = await Promise.all(
          chunks.map((chunk) =>
            getDocs(
              query(
                collection(db, 'attempt_reviews'),
                where('studentUid', 'in', chunk),
                limit(80)
              )
            )
          )
        );
        const rows: AttemptReviewDoc[] = [];
        for (const snap of snaps) {
          for (const d of snap.docs) {
            rows.push(mapAttemptReview(d.id, d.data() as Record<string, unknown>));
          }
        }
        return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      } catch (error) {
        reportSoftFirestoreReadError(error, 'attempt_reviews');
        return [];
      }
    },
    { ttlMs: 45_000, forceRefresh }
  );
}

export async function fetchArenaStandingsClient(
  forceRefresh = false
): Promise<ArenaStandingsPayload | null> {
  const uid = auth.currentUser?.uid ?? '';
  if (!uid) return null;
  return getCachedOrFetch(
    `arena_standings:${uid}`,
    async () => {
      try {
        const token = await auth.currentUser?.getIdToken().catch(() => null);
        if (!token) return null;
        const resp = await fetch('/api/arena/standings', {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!resp.ok) return null;
        const data = (await resp.json()) as ArenaStandingsPayload & { ok?: boolean };
        return data.ok ? data : null;
      } catch {
        return null;
      }
    },
    { ttlMs: 90_000, forceRefresh }
  );
}
