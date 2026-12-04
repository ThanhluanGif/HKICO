import type {
  CourseSubject,
  DocumentAuditStatus,
  KnowledgeResourceScope,
} from '../types/exam';

export interface DocumentAuditResult {
  verdict: DocumentAuditStatus;
  detectedCompetition: string;
  confidence: number;
  reasonVi: string;
  recommendedScope: 'subject' | 'class';
  scannedAt: string;
  model: string;
  contentFingerprint: string;
}

/**
 * Deterministic lightweight fingerprint of a document's subject, title, and text.
 * Any edit to these fields invalidates a previous AI scan so teachers cannot swap
 * content after passing verification.
 */
export function buildDocumentContentFingerprint(input: {
  subject: CourseSubject;
  title: string;
  contentText: string;
}): string {
  const normalized = [
    input.subject.trim().toLowerCase(),
    input.title.trim().replace(/\s+/g, ' ').toLowerCase(),
    input.contentText.trim().replace(/\s+/g, ' ').toLowerCase(),
  ].join('\n---\n');

  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + ((i & 0xff) << 3);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function sanitizeDocumentAuditResult(
  raw: unknown,
  meta: {
    fingerprint: string;
    model?: string;
    scannedAt?: string;
  }
): DocumentAuditResult {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawVerdict = String(obj.verdict ?? '').trim().toLowerCase();
  const verdict: DocumentAuditStatus =
    rawVerdict === 'approved_common'
      ? 'approved_common'
      : rawVerdict === 'rejected'
      ? 'rejected'
      : 'classroom_only';

  const rawConfidence = Number(obj.confidence);
  const confidence = Number.isFinite(rawConfidence)
    ? Math.max(0, Math.min(100, Math.round(rawConfidence)))
    : 80;

  const detectedCompetition =
    String(obj.detectedCompetition ?? '').trim().slice(0, 120) ||
    (verdict === 'approved_common'
      ? 'HKICO (Scratch / Blockly / Python)'
      : verdict === 'classroom_only'
      ? 'Tài liệu ngoài kỳ thi HKICO'
      : 'Nội dung không hợp lệ');

  const reasonVi =
    String(obj.reasonVi ?? '').trim().slice(0, 400) ||
    (verdict === 'approved_common'
      ? 'Tài liệu khớp chuẩn kiến thức cuộc thi Olympic Tin học Quốc tế HKICO và được phép đưa vào Kho tài liệu chung.'
      : verdict === 'classroom_only'
      ? 'Nội dung mang tính học thuật nhưng nằm ngoài chương trình các cuộc thi HKICO của hệ thống, nên hệ thống tự động chuyển về Kho tài liệu lớp học riêng của giáo viên.'
      : 'Tài liệu không phù hợp tiêu chuẩn học thuật hoặc chứa nội dung không hợp lệ nên bị từ chối.');

  return {
    verdict,
    detectedCompetition,
    confidence,
    reasonVi,
    recommendedScope: verdict === 'approved_common' ? 'subject' : 'class',
    scannedAt: meta.scannedAt ?? new Date().toISOString(),
    model: (meta.model ?? 'gemini-4-hydrogen').trim().slice(0, 80),
    contentFingerprint: meta.fingerprint,
  };
}

export type EnforceDocumentScopeResult =
  | {
      ok: true;
      effectiveScope: KnowledgeResourceScope;
      autoRoutedToClassroom: boolean;
      auditStatus: 'approved_common' | 'classroom_only';
      auditNote: string;
      detectedCompetition: string;
      scannedAt: string;
      noticeVi?: string;
    }
  | {
      ok: false;
      requiresScan: boolean;
      errorVi: string;
    };

/**
 * Enforces STTL's AI Document Audit policy:
 * - Every pushed document must be verified by AI before saving (unless Superadmin overrides).
 * - Rejected (spam/unsafe/off-topic non-educational) documents are blocked from saving.
 * - Documents outside the platform's supported HKICO competitions (`classroom_only`)
 *   are NEVER allowed into the common library (`scope === 'subject'`) and are
 *   automatically routed to the teacher's classroom library (`scope === 'class'` or `'student'`).
 */
export function enforceDocumentScopeWithAudit(params: {
  requestedScope: KnowledgeResourceScope;
  audit: DocumentAuditResult | null;
  currentFingerprint: string;
  isSuperadmin: boolean;
}): EnforceDocumentScopeResult {
  const { requestedScope, audit, currentFingerprint, isSuperadmin } = params;

  const hasFreshAudit = Boolean(
    audit && audit.contentFingerprint === currentFingerprint
  );

  if (!hasFreshAudit) {
    if (isSuperadmin) {
      return {
        ok: true,
        effectiveScope: requestedScope,
        autoRoutedToClassroom: false,
        auditStatus: requestedScope === 'subject' ? 'approved_common' : 'classroom_only',
        auditNote: 'Đã được Superadmin xác duyệt trực tiếp.',
        detectedCompetition: 'HKICO (Superadmin)',
        scannedAt: new Date().toISOString(),
      };
    }
    return {
      ok: false,
      requiresScan: true,
      errorVi:
        'Nội dung tài liệu chưa được AI kiểm chứng (hoặc vừa chỉnh sửa). Hệ thống sẽ quét AI tự động trước khi lưu.',
    };
  }

  if (audit!.verdict === 'rejected') {
    return {
      ok: false,
      requiresScan: false,
      errorVi: `AI Kiểm định STTL từ chối tải lên: ${audit!.reasonVi}`,
    };
  }

  if (audit!.verdict === 'classroom_only') {
    if (requestedScope === 'subject') {
      return {
        ok: true,
        effectiveScope: 'class',
        autoRoutedToClassroom: true,
        auditStatus: 'classroom_only',
        auditNote: audit!.reasonVi,
        detectedCompetition: audit!.detectedCompetition,
        scannedAt: audit!.scannedAt,
        noticeVi: `Tài liệu thuộc chủ đề "${audit!.detectedCompetition}" (ngoài danh mục cuộc thi HKICO của hệ thống) nên STTL AI đã tự động chuyển về nguồn Tài liệu Lớp học riêng của giáo viên và không đưa vào Tài liệu chung.`,
      };
    }
    return {
      ok: true,
      effectiveScope: requestedScope,
      autoRoutedToClassroom: false,
      auditStatus: 'classroom_only',
      auditNote: audit!.reasonVi,
      detectedCompetition: audit!.detectedCompetition,
      scannedAt: audit!.scannedAt,
    };
  }

  // verdict === 'approved_common'
  return {
    ok: true,
    effectiveScope: requestedScope,
    autoRoutedToClassroom: false,
    auditStatus: 'approved_common',
    auditNote: audit!.reasonVi,
    detectedCompetition: audit!.detectedCompetition,
    scannedAt: audit!.scannedAt,
  };
}
