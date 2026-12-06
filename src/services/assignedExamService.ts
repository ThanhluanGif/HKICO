import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  formatFriendlyFirestoreError,
  OperationType,
  reportFirestoreListenerError,
  reportSoftFirestoreReadError,
} from '../firebase';
import {
  AssignedExamRecord,
  CourseSubject,
  SUBJECT_ORDER,
} from '../types/exam';
import {
  getCachedOrFetch,
  invalidateFirestoreCachePrefix,
} from '../utils/firestoreCache';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function mapAssignedExamDoc(
  id: string,
  data: Record<string, unknown>
): AssignedExamRecord {
  const subject: CourseSubject =
    data.subject === 'scratch' ||
    data.subject === 'blockly' ||
    data.subject === 'python'
      ? data.subject
      : 'blockly';
  return {
    id,
    title: String(data.title ?? 'Đề thầy cô giao'),
    subject,
    teacherId: String(data.teacherId ?? ''),
    teacherName: String(data.teacherName ?? 'Giáo viên HKICO'),
    classId: String(data.classId ?? ''),
    classCode: String(data.classCode ?? ''),
    examMode:
      data.examMode === 'official_exam' ? 'official_exam' : 'custom_questions',
    questionIds: Array.isArray(data.questionIds)
      ? data.questionIds
          .filter((x): x is string => typeof x === 'string')
          .slice(0, 40)
      : [],
    examId: typeof data.examId === 'number' ? data.examId : null,
    dueDate: typeof data.dueDate === 'string' && data.dueDate ? data.dueDate : null,
    instructions:
      typeof data.instructions === 'string' && data.instructions
        ? data.instructions
        : null,
    status: data.status === 'archived' ? 'archived' : 'active',
    createdByUid: String(data.createdByUid ?? ''),
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

export async function saveAssignedExam(params: {
  id?: string;
  title: string;
  subject: CourseSubject;
  teacherId: string;
  teacherName: string;
  classId: string;
  classCode: string;
  examMode: 'official_exam' | 'custom_questions';
  questionIds: string[];
  examId?: number | null;
  dueDate?: string | null;
  instructions?: string | null;
  status?: 'active' | 'archived';
  createdByUid: string;
}): Promise<{ ok: true; id: string } | { ok: false; errorVi: string }> {
  const cleanTitle = params.title.trim().slice(0, 160);
  if (!cleanTitle) {
    return { ok: false, errorVi: 'Vui lòng nhập tiêu đề bài giao cho lớp.' };
  }
  const cleanClassId = params.classId.trim().toUpperCase();
  const cleanClassCode = (params.classCode || cleanClassId).trim().toUpperCase();
  if (!cleanClassId || !cleanClassCode) {
    return { ok: false, errorVi: 'Vui lòng chọn lớp học để giao đề.' };
  }
  if (!SUBJECT_ORDER.includes(params.subject)) {
    return { ok: false, errorVi: 'Môn học không hợp lệ.' };
  }
  const qIds = Array.from(
    new Set(params.questionIds.filter((q) => typeof q === 'string' && q.trim()))
  ).slice(0, 40);
  if (params.examMode === 'custom_questions' && qIds.length === 0) {
    return { ok: false, errorVi: 'Vui lòng chọn ít nhất 1 câu hỏi cho đề tùy chỉnh.' };
  }
  if (
    params.examMode === 'official_exam' &&
    (!params.examId || params.examId < 1 || params.examId > 999)
  ) {
    return { ok: false, errorVi: 'Vui lòng chọn bộ đề chuẩn HKICO hợp lệ.' };
  }

  const assignmentId =
    params.id?.trim() ||
    `asgn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const effectiveAuthUid = auth.currentUser?.uid || params.createdByUid;
  const cleanDue = params.dueDate?.trim() ? params.dueDate.trim().slice(0, 32) : null;
  const cleanInstructions = params.instructions?.trim()
    ? params.instructions.trim().slice(0, 500)
    : null;
  const cleanExamId =
    params.examMode === 'official_exam' && typeof params.examId === 'number'
      ? params.examId
      : null;

  try {
    const ref = doc(db, 'assigned_exams', assignmentId);
    if (params.id) {
      await updateDoc(ref, {
        title: cleanTitle,
        subject: params.subject,
        teacherName: params.teacherName.trim().slice(0, 120) || 'Giáo viên HKICO',
        classId: cleanClassId,
        classCode: cleanClassCode,
        examMode: params.examMode,
        questionIds: qIds,
        examId: cleanExamId,
        dueDate: cleanDue,
        instructions: cleanInstructions,
        status: params.status === 'archived' ? 'archived' : 'active',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: assignmentId,
        title: cleanTitle,
        subject: params.subject,
        teacherId: params.teacherId,
        teacherName: params.teacherName.trim().slice(0, 120) || 'Giáo viên HKICO',
        classId: cleanClassId,
        classCode: cleanClassCode,
        examMode: params.examMode,
        questionIds: qIds,
        examId: cleanExamId,
        dueDate: cleanDue,
        instructions: cleanInstructions,
        status: params.status === 'archived' ? 'archived' : 'active',
        createdByUid: effectiveAuthUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    invalidateFirestoreCachePrefix('assigned_exams:');
    return { ok: true, id: assignmentId };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'lưu bài tập giao cho lớp'),
    };
  }
}

export async function deleteAssignedExam(
  assignmentId: string
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  try {
    await deleteDoc(doc(db, 'assigned_exams', assignmentId));
    invalidateFirestoreCachePrefix('assigned_exams:');
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'xóa bài tập đã giao'),
    };
  }
}

export async function fetchAssignedExamsForUser(params: {
  role: 'superadmin' | 'teacher' | 'student' | 'parent';
  teacherId?: string;
  authUid?: string;
  studentClassId?: string;
  forceRefresh?: boolean;
}): Promise<AssignedExamRecord[]> {
  const safeClass = (params.studentClassId ?? '').trim().toUpperCase();
  const safeTeacher = (params.teacherId ?? '').trim();
  const safeAuthUid = (params.authUid ?? auth.currentUser?.uid ?? '').trim();
  const key = `assigned_exams:${params.role}:${safeTeacher}:${safeClass}:${safeAuthUid}`;

  return getCachedOrFetch(
    key,
    async () => {
      const colRef = collection(db, 'assigned_exams');
      const queries: Array<ReturnType<typeof query>> = [];
      if (params.role === 'superadmin') {
        queries.push(query(colRef, limit(120)));
      } else if (params.role === 'teacher') {
        if (safeTeacher) {
          queries.push(query(colRef, where('teacherId', '==', safeTeacher), limit(100)));
        }
        if (safeAuthUid) {
          queries.push(
            query(colRef, where('createdByUid', '==', safeAuthUid), limit(100))
          );
        }
      } else if (safeClass) {
        queries.push(
          query(
            colRef,
            where('status', '==', 'active'),
            where('classId', '==', safeClass),
            limit(60)
          )
        );
      }

      if (queries.length === 0) return [];
      const merged = new Map<string, AssignedExamRecord>();
      let successCount = 0;
      let firstError: unknown = null;
      await Promise.all(
        queries.map((q) =>
          getDocs(q)
            .then((snap) => {
              successCount += 1;
              snap.docs.forEach((d) =>
                merged.set(
                  d.id,
                  mapAssignedExamDoc(d.id, d.data() as Record<string, unknown>)
                )
              );
            })
            .catch((err) => {
              if (!firstError) firstError = err;
            })
        )
      );
      if (successCount === 0 && firstError) {
        reportSoftFirestoreReadError(firstError, 'assigned_exams');
        throw firstError;
      }
      return Array.from(merged.values()).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      );
    },
    { ttlMs: 120_000, forceRefresh: params.forceRefresh }
  );
}

/**
 * Realtime listener ONLY for assigned exams in a student's (or parent's linked child's) class,
 * so new assignments from teachers appear immediately while keeping Firestore read costs minimal.
 */
export function subscribeAssignedExamsForClass(
  classId: string | undefined,
  onUpdate: (exams: AssignedExamRecord[]) => void
): () => void {
  const safeClass = (classId ?? '').trim().toUpperCase();
  if (!safeClass) {
    onUpdate([]);
    return () => {};
  }

  const q = query(
    collection(db, 'assigned_exams'),
    where('status', '==', 'active'),
    where('classId', '==', safeClass),
    limit(60)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapAssignedExamDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onUpdate(list);
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, 'assigned_exams');
    }
  );
}
