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
import { db, formatFriendlyFirestoreError, reportSoftFirestoreReadError } from '../firebase';
import { StudentKudoDoc, UserRole } from '../types/exam';
import {
  getCachedOrFetch,
  invalidateFirestoreCachePrefix,
} from '../utils/firestoreCache';
import { sanitizeKudoInput } from '../utils/parentCompanionUtils';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  return new Date().toISOString();
}

export async function fetchStudentKudos(
  studentUid: string,
  forceRefresh = false
): Promise<StudentKudoDoc[]> {
  if (!studentUid) return [];
  return getCachedOrFetch(
    `student_kudos:${studentUid}`,
    async () => {
      try {
        const q = query(
          collection(db, 'student_kudos'),
          where('studentUid', '==', studentUid),
          limit(20)
        );
        const snap = await getDocs(q);
        return snap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              studentUid: String(data.studentUid ?? ''),
              senderUid: String(data.senderUid ?? ''),
              senderName: String(data.senderName ?? 'Gia đình'),
              senderRole: (String(data.senderRole ?? 'parent') as UserRole),
              emoji: String(data.emoji ?? '🌟'),
              message: String(data.message ?? ''),
              createdAt: tsToIso(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      } catch (err) {
        reportSoftFirestoreReadError(err, `student_kudos:${studentUid}`);
        return [];
      }
    },
    { ttlMs: 60_000, forceRefresh }
  );
}

export async function sendStudentKudo(params: {
  studentUid: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  emoji: string;
}): Promise<{ ok: true; kudo: StudentKudoDoc } | { ok: false; errorVi: string }> {
  if (!params.studentUid || !params.senderUid) {
    return { ok: false, errorVi: 'Thiếu thông tin người nhận hoặc người gửi.' };
  }
  const valid = sanitizeKudoInput(params.message, params.emoji);
  if (!valid.ok) return valid;

  const kudoId = `kudo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();
  try {
    await setDoc(doc(db, 'student_kudos', kudoId), {
      id: kudoId,
      studentUid: params.studentUid,
      senderUid: params.senderUid,
      senderName: params.senderName.trim().slice(0, 100) || 'Phụ huynh',
      senderRole: params.senderRole,
      emoji: valid.emoji,
      message: valid.message,
      createdAt: serverTimestamp(),
    });
    invalidateFirestoreCachePrefix(`student_kudos:${params.studentUid}`);
    return {
      ok: true,
      kudo: {
        id: kudoId,
        studentUid: params.studentUid,
        senderUid: params.senderUid,
        senderName: params.senderName.trim() || 'Phụ huynh',
        senderRole: params.senderRole,
        emoji: valid.emoji,
        message: valid.message,
        createdAt: nowIso,
      },
    };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err) };
  }
}
