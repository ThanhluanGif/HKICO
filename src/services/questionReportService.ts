import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, formatFriendlyFirestoreError, reportSoftFirestoreReadError } from '../firebase';
import {
  CourseSubject,
  QuestionReportDoc,
  QuestionReportKind,
  QuestionReportStatus,
  UserRole,
} from '../types/exam';
import {
  getCachedOrFetch,
  invalidateFirestoreCachePrefix,
} from '../utils/firestoreCache';
import { recordAuditLog } from './systemSettingsService';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  return new Date().toISOString();
}

function mapReportDoc(id: string, data: Record<string, unknown>): QuestionReportDoc {
  return {
    id,
    kind:
      data.kind === 'ai_explanation' ? 'ai_explanation' : 'question_error',
    questionId: String(data.questionId ?? ''),
    examTitle: typeof data.examTitle === 'string' ? data.examTitle : undefined,
    subject:
      data.subject === 'scratch' ||
      data.subject === 'blockly' ||
      data.subject === 'python'
        ? data.subject
        : undefined,
    reason: String(data.reason ?? ''),
    reporterUid: String(data.reporterUid ?? ''),
    reporterName: String(data.reporterName ?? ''),
    reporterRole: (String(data.reporterRole ?? 'student') as UserRole),
    classId: typeof data.classId === 'string' ? data.classId : undefined,
    status:
      data.status === 'resolved' || data.status === 'dismissed'
        ? data.status
        : 'open',
    resolvedByUid:
      typeof data.resolvedByUid === 'string' ? data.resolvedByUid : undefined,
    resolvedNote:
      typeof data.resolvedNote === 'string' ? data.resolvedNote : undefined,
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

export async function submitQuestionReport(params: {
  kind: QuestionReportKind;
  questionId: string;
  examTitle?: string;
  subject?: CourseSubject;
  reason: string;
  reporterUid: string;
  reporterName: string;
  reporterRole: UserRole;
  classId?: string;
}): Promise<{ ok: true; id: string } | { ok: false; errorVi: string }> {
  const cleanReason = params.reason.trim().slice(0, 1800);
  if (cleanReason.length < 4) {
    return { ok: false, errorVi: 'Vui lòng mô tả ngắn lỗi bạn phát hiện (tối thiểu 4 ký tự).' };
  }
  const cleanQuestionId = params.questionId.trim().slice(0, 150);
  if (!cleanQuestionId || !params.reporterUid) {
    return { ok: false, errorVi: 'Thiếu thông tin câu hỏi hoặc tài khoản.' };
  }

  const reportId = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const payload: Record<string, unknown> = {
    id: reportId,
    kind: params.kind,
    questionId: cleanQuestionId,
    examTitle: params.examTitle ? params.examTitle.trim().slice(0, 180) : null,
    subject: params.subject ?? null,
    reason: cleanReason,
    reporterUid: params.reporterUid,
    reporterName: params.reporterName.trim().slice(0, 100),
    reporterRole: params.reporterRole,
    classId: params.classId ? params.classId.trim().slice(0, 100) : null,
    status: 'open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'question_reports', reportId), payload);
    invalidateFirestoreCachePrefix('question_reports:');
    return { ok: true, id: reportId };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err) };
  }
}

export async function fetchQuestionReports(params: {
  role: UserRole;
  actorUid: string;
  forceRefresh?: boolean;
}): Promise<QuestionReportDoc[]> {
  if (!params.actorUid) return [];
  const isStaff = params.role === 'superadmin' || params.role === 'teacher';
  return getCachedOrFetch(
    `question_reports:${params.role}:${params.actorUid}`,
    async () => {
      try {
        const q = isStaff
          ? query(
              collection(db, 'question_reports'),
              orderBy('createdAt', 'desc'),
              limit(80)
            )
          : query(
              collection(db, 'question_reports'),
              where('reporterUid', '==', params.actorUid),
              limit(40)
            );
        const snap = await getDocs(q);
        return snap.docs
          .map((d) => mapReportDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      } catch (err) {
        reportSoftFirestoreReadError(err, 'question_reports');
        return [];
      }
    },
    { ttlMs: 60_000, forceRefresh: params.forceRefresh }
  );
}

export async function resolveQuestionReport(params: {
  report: QuestionReportDoc;
  status: Extract<QuestionReportStatus, 'resolved' | 'dismissed'>;
  resolvedNote: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
}): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  try {
    await updateDoc(doc(db, 'question_reports', params.report.id), {
      status: params.status,
      resolvedByUid: params.actorUid,
      resolvedNote: params.resolvedNote.trim().slice(0, 800),
      updatedAt: serverTimestamp(),
    });
    invalidateFirestoreCachePrefix('question_reports:');

    await recordAuditLog({
      action: 'report_resolve',
      actorUid: params.actorUid,
      actorName: params.actorName,
      actorRole: params.actorRole,
      targetId: params.report.questionId,
      targetLabel: `Báo lỗi ${params.report.kind === 'ai_explanation' ? 'AI' : 'Câu hỏi'} · ${params.report.questionId}`,
      detail: `${params.status === 'resolved' ? 'Đã xử lý' : 'Bỏ qua'}: ${params.resolvedNote.trim() || params.report.reason}`,
    });

    return { ok: true };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err) };
  }
}
