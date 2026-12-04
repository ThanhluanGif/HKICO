import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLegalDocumentSections,
  DEFAULT_BUSINESS_LEGAL_PROFILE,
  evaluateLegalComplianceChecklist,
  LEGAL_DOCUMENT_TABS,
  sanitizeBusinessLegalProfile,
} from './legalCompliance';

test('evaluateLegalComplianceChecklist detects missing address/phone and marks ready when complete', () => {
  const initialReport = evaluateLegalComplianceChecklist(DEFAULT_BUSINESS_LEGAL_PROFILE);
  assert.equal(initialReport.readyForRegistration, false);
  assert.ok(initialReport.passedCount >= 4);

  const completeProfile = sanitizeBusinessLegalProfile({
    ...DEFAULT_BUSINESS_LEGAL_PROFILE,
    businessAddress: 'Số 18 Phố Duy Tân, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội',
    hotline: '0912345678',
    registrationNumber: '01A8099999',
    taxCode: '8099999999',
  });
  const readyReport = evaluateLegalComplianceChecklist(completeProfile);
  assert.equal(readyReport.readyForRegistration, true);
  assert.equal(readyReport.passedCount, 7); // 7/8 passed; only MOIT optional if blank
});

test('buildLegalDocumentSections interpolates live business details across all 5 legal docs', () => {
  const profile = sanitizeBusinessLegalProfile({
    ...DEFAULT_BUSINESS_LEGAL_PROFILE,
    businessName: 'HỘ KINH DOANH TEST HKICO',
    ownerFullName: 'Nguyễn Thành Luân',
    businessAddress: 'Số 10 Xuân Thủy, Cầu Giấy, Hà Nội',
    hotline: '0987654321',
    registrationNumber: '01D8011223',
    taxCode: '0123456789',
  });

  for (const tab of LEGAL_DOCUMENT_TABS) {
    const doc = buildLegalDocumentSections(tab.id, profile);
    assert.ok(doc.title.length > 5);
    assert.ok(doc.sections.length >= 2);
  }

  const ownerDoc = buildLegalDocumentSections('owner_info', profile);
  const joined = ownerDoc.sections.flatMap((s) => s.paragraphs).join('\n');
  assert.ok(joined.includes('HỘ KINH DOANH TEST HKICO'));
  assert.ok(joined.includes('01D8011223'));
  assert.ok(joined.includes('0987654321'));
});
