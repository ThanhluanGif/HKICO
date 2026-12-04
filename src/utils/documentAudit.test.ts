import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDocumentContentFingerprint,
  enforceDocumentScopeWithAudit,
  sanitizeDocumentAuditResult,
} from './documentAudit';

test('buildDocumentContentFingerprint changes whenever title, subject, or content changes', () => {
  const base = buildDocumentContentFingerprint({
    title: 'Chuyên đề vòng lặp Blockly HKICO',
    subject: 'blockly',
    contentText: 'Repeat 5 times move forward',
  });
  const editedContent = buildDocumentContentFingerprint({
    title: 'Chuyên đề vòng lặp Blockly HKICO',
    subject: 'blockly',
    contentText: 'Repeat 10 times move forward',
  });
  const editedSubject = buildDocumentContentFingerprint({
    title: 'Chuyên đề vòng lặp Blockly HKICO',
    subject: 'python',
    contentText: 'Repeat 5 times move forward',
  });

  assert.notEqual(base, editedContent);
  assert.notEqual(base, editedSubject);
  assert.equal(
    base,
    buildDocumentContentFingerprint({
      title: '  chuyên đề vòng lặp blockly hkico  ',
      subject: 'blockly',
      contentText: 'repeat   5 times move forward',
    })
  );
});

test('sanitizeDocumentAuditResult normalizes valid AI verdicts and clamps confidence bounds', () => {
  const parsed = sanitizeDocumentAuditResult(
    {
      verdict: 'classroom_only',
      detectedCompetition: 'IMO Toán Quốc tế',
      confidence: 145,
      reasonVi: 'Nội dung thuộc Toán nâng cao ngoài hệ thống HKICO.',
    },
    {
      fingerprint: 'fp_01',
      model: 'gemini-4-hydrogen',
      scannedAt: '2026-05-01T10:00:00.000Z',
    }
  );

  assert.equal(parsed.verdict, 'classroom_only');
  assert.equal(parsed.recommendedScope, 'class');
  assert.equal(parsed.confidence, 100);
  assert.equal(parsed.detectedCompetition, 'IMO Toán Quốc tế');
  assert.equal(parsed.contentFingerprint, 'fp_01');
});

test('enforceDocumentScopeWithAudit requires a fresh scan for teachers and lets superadmin override', () => {
  const fp = 'fp_blockly_1';
  const missing = enforceDocumentScopeWithAudit({
    requestedScope: 'subject',
    audit: null,
    currentFingerprint: fp,
    isSuperadmin: false,
  });
  assert.equal(missing.ok, false);
  if (missing.ok) return;
  assert.equal(missing.requiresScan, true);

  const stale = enforceDocumentScopeWithAudit({
    requestedScope: 'subject',
    audit: {
      verdict: 'approved_common',
      detectedCompetition: 'HKICO Blockly',
      confidence: 92,
      reasonVi: 'Đạt chuẩn HKICO.',
      recommendedScope: 'subject',
      scannedAt: '2026-05-01T10:00:00.000Z',
      model: 'gemini-4-hydrogen',
      contentFingerprint: fp,
    },
    currentFingerprint: 'fp_blockly_edited',
    isSuperadmin: false,
  });
  assert.equal(stale.ok, false);
  if (stale.ok) return;
  assert.equal(stale.requiresScan, true);

  const superadminBypass = enforceDocumentScopeWithAudit({
    requestedScope: 'subject',
    audit: null,
    currentFingerprint: fp,
    isSuperadmin: true,
  });
  assert.equal(superadminBypass.ok, true);
  if (!superadminBypass.ok) return;
  assert.equal(superadminBypass.effectiveScope, 'subject');
  assert.equal(superadminBypass.auditStatus, 'approved_common');
});

test('enforceDocumentScopeWithAudit auto-routes non-HKICO educational docs from common subject to classroom_only', () => {
  const fp = 'fp_python_extra';
  const classroomOnlyAudit = {
    verdict: 'classroom_only' as const,
    detectedCompetition: 'Tin học trẻ / Tài liệu mở rộng ngoài HKICO',
    confidence: 88,
    reasonVi: 'Tài liệu hợp lệ nhưng nằm ngoài phạm vi kỳ thi HKICO.',
    recommendedScope: 'class' as const,
    scannedAt: '2026-05-01T10:00:00.000Z',
    model: 'gemini-4-hydrogen',
    contentFingerprint: fp,
  };

  const routedToClass = enforceDocumentScopeWithAudit({
    requestedScope: 'subject',
    audit: classroomOnlyAudit,
    currentFingerprint: fp,
    isSuperadmin: false,
  });
  assert.equal(routedToClass.ok, true);
  if (!routedToClass.ok) return;
  assert.equal(routedToClass.effectiveScope, 'class');
  assert.equal(routedToClass.autoRoutedToClassroom, true);
  assert.equal(routedToClass.auditStatus, 'classroom_only');
  assert.ok(routedToClass.noticeVi && routedToClass.noticeVi.includes('Lớp học'));

  const keptForStudent = enforceDocumentScopeWithAudit({
    requestedScope: 'student',
    audit: classroomOnlyAudit,
    currentFingerprint: fp,
    isSuperadmin: false,
  });
  assert.equal(keptForStudent.ok, true);
  if (!keptForStudent.ok) return;
  assert.equal(keptForStudent.effectiveScope, 'student');
  assert.equal(keptForStudent.autoRoutedToClassroom, false);
});

test('enforceDocumentScopeWithAudit rejects spam/unsafe documents completely', () => {
  const fp = 'fp_scratch_spam';
  const rejected = enforceDocumentScopeWithAudit({
    requestedScope: 'class',
    audit: {
      verdict: 'rejected',
      detectedCompetition: 'Không hợp lệ',
      confidence: 99,
      reasonVi: 'Nội dung quảng cáo/spam không phù hợp học tập.',
      recommendedScope: 'class',
      scannedAt: '2026-05-01T10:00:00.000Z',
      model: 'gemini-4-hydrogen',
      contentFingerprint: fp,
    },
    currentFingerprint: fp,
    isSuperadmin: false,
  });
  assert.equal(rejected.ok, false);
  if (rejected.ok) return;
  assert.equal(rejected.requiresScan, false);
});

test('enforceDocumentScopeWithAudit allows HKICO-verified docs into common subject library', () => {
  const fp = 'fp_scratch_hkico_ok';
  const approved = enforceDocumentScopeWithAudit({
    requestedScope: 'subject',
    audit: {
      verdict: 'approved_common',
      detectedCompetition: 'HKICO Scratch Quốc tế',
      confidence: 96,
      reasonVi: 'Đúng chuẩn đề thi HKICO Scratch.',
      recommendedScope: 'subject',
      scannedAt: '2026-05-01T10:00:00.000Z',
      model: 'gemini-4-hydrogen',
      contentFingerprint: fp,
    },
    currentFingerprint: fp,
    isSuperadmin: false,
  });
  assert.equal(approved.ok, true);
  if (!approved.ok) return;
  assert.equal(approved.effectiveScope, 'subject');
  assert.equal(approved.autoRoutedToClassroom, false);
  assert.equal(approved.auditStatus, 'approved_common');
});
