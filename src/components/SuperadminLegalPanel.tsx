import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Save,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { saveBusinessLegalProfile } from '../services/accountService';
import { BusinessLegalProfile, LegalDocumentId } from '../types/exam';
import {
  evaluateLegalComplianceChecklist,
  LEGAL_DOCUMENT_TABS,
} from '../utils/legalCompliance';

interface SuperadminLegalPanelProps {
  legalProfile: BusinessLegalProfile;
  onProfileSaved: (next: BusinessLegalProfile) => void;
  onOpenLegalDoc: (docId: LegalDocumentId) => void;
}

export const SuperadminLegalPanel: React.FC<SuperadminLegalPanelProps> = ({
  legalProfile,
  onProfileSaved,
  onOpenLegalDoc,
}) => {
  const [draft, setDraft] = useState<BusinessLegalProfile>(legalProfile);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setDraft(legalProfile);
  }, [legalProfile]);

  const checklist = useMemo(
    () => evaluateLegalComplianceChecklist(draft),
    [draft]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await saveBusinessLegalProfile(draft);
    if (!res.ok) {
      setNotice({ ok: false, text: res.errorVi });
    } else {
      setDraft(res.profile);
      onProfileSaved(res.profile);
      setNotice({
        ok: true,
        text: '✓ Đã lưu hồ sơ Pháp lý & ĐKKD! Footer và 5 trang chính sách công khai trên toàn website đã được cập nhật ngay lập tức.',
      });
    }
    setSaving(false);
  };

  return (
    <section
      aria-labelledby="superadmin-legal-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6 shadow-xs"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-amber-300 shrink-0">
            <Scale className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="superadmin-legal-heading" className="text-base sm:text-lg font-extrabold text-slate-900">
              Hồ sơ Pháp lý, Đăng ký Kinh doanh Cá nhân &amp; Cổng Dịch vụ công
            </h2>
            <p className="text-xs text-slate-500">
              Quản lý thông tin Hộ kinh doanh hiển thị tại Footer và bộ 5 chính sách công khai chuẩn Nghị định 52/2013/NĐ-CP, 85/2021/NĐ-CP &amp; NĐ 13/2023/NĐ-CP.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold ${
              checklist.readyForRegistration
                ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                : 'bg-amber-100 text-amber-900 border border-amber-200'
            }`}
          >
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            Mức độ sẵn sàng: {checklist.readinessPercent}% ({checklist.passedCount}/{checklist.totalCount})
          </span>
        </div>
      </div>

      {/* Compliance Checklist + Quick Policy Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Checklist 8 Tiêu chí Khai báo Pháp lý
            </h3>
            <span className="font-mono text-xs font-bold text-blue-700">
              {checklist.passedCount}/{checklist.totalCount} đạt
            </span>
          </div>

          <div className="space-y-2">
            {checklist.items.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-3 text-xs flex items-start gap-2.5 ${
                  item.passed
                    ? 'border-emerald-200 bg-white'
                    : item.requiredForPortal
                    ? 'border-amber-300 bg-amber-50/70'
                    : 'border-slate-200 bg-white'
                }`}
              >
                {item.passed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      item.requiredForPortal ? 'text-amber-600' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-0.5">
                  <p className="font-bold text-slate-900">
                    {item.title}{' '}
                    {!item.requiredForPortal && (
                      <span className="font-normal text-[10.5px] text-slate-500">
                        (Điền sau khi nhận giấy phép)
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-600 leading-snug">{item.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 space-y-2">
            <p className="text-xs font-extrabold text-blue-950 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
              Xem trước 5 Văn bản Pháp lý Công khai trên Footer
            </p>
            <div className="flex flex-wrap gap-1.5">
              {LEGAL_DOCUMENT_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onOpenLegalDoc(tab.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-bold text-blue-800 hover:bg-blue-100 cursor-pointer"
                >
                  <span>{tab.shortLabel}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Editable Business Legal Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building2 className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <h3 className="text-sm font-extrabold text-slate-900">
              Cập nhật Thông tin Chủ sở hữu &amp; Giấy phép Kinh doanh Cá nhân
            </h3>
          </div>

          {notice && (
            <div
              role="status"
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                notice.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {notice.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="legal-business-name" className="font-bold text-slate-700 block">
                Tên Hộ kinh doanh / Đơn vị vận hành *
              </label>
              <input
                id="legal-business-name"
                type="text"
                value={draft.businessName}
                onChange={(e) => setDraft((p) => ({ ...p, businessName: e.target.value }))}
                placeholder="VD: HỘ KINH DOANH STEAMLAB TL"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="legal-owner-name" className="font-bold text-slate-700 block">
                Họ tên Chủ hộ kinh doanh *
              </label>
              <input
                id="legal-owner-name"
                type="text"
                value={draft.ownerFullName}
                onChange={(e) => setDraft((p) => ({ ...p, ownerFullName: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="legal-business-type" className="font-bold text-slate-700 block">
                Loại hình kinh doanh
              </label>
              <input
                id="legal-business-type"
                type="text"
                value={draft.businessType}
                onChange={(e) => setDraft((p) => ({ ...p, businessType: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="legal-address" className="font-bold text-slate-700 block">
                Địa chỉ trụ sở đăng ký kinh doanh * (Bắt buộc ghi rõ số nhà, đường, phường/xã, tỉnh/TP)
              </label>
              <input
                id="legal-address"
                type="text"
                value={draft.businessAddress}
                onChange={(e) => setDraft((p) => ({ ...p, businessAddress: e.target.value }))}
                placeholder="Số nhà ..., Đường ..., Phường ..., Quận/Huyện ..., Thành phố ..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="legal-hotline" className="font-bold text-slate-700 block">
                Số điện thoại Hotline chính thức *
              </label>
              <input
                id="legal-hotline"
                type="tel"
                value={draft.hotline}
                onChange={(e) => setDraft((p) => ({ ...p, hotline: e.target.value }))}
                placeholder="VD: 0912 345 678"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="legal-email" className="font-bold text-slate-700 block">
                Email liên hệ chính thức *
              </label>
              <input
                id="legal-email"
                type="email"
                value={draft.contactEmail}
                onChange={(e) => setDraft((p) => ({ ...p, contactEmail: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="legal-reg-no" className="font-bold text-slate-700 block">
                Số Giấy chứng nhận ĐKKD (nếu đã cấp)
              </label>
              <input
                id="legal-reg-no"
                type="text"
                value={draft.registrationNumber}
                onChange={(e) => setDraft((p) => ({ ...p, registrationNumber: e.target.value }))}
                placeholder="VD: 01A8012345"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="legal-tax-code" className="font-bold text-slate-700 block">
                Mã số thuế hộ kinh doanh / cá nhân
              </label>
              <input
                id="legal-tax-code"
                type="text"
                value={draft.taxCode}
                onChange={(e) => setDraft((p) => ({ ...p, taxCode: e.target.value }))}
                placeholder="VD: 8012345678"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="legal-issued-date" className="font-bold text-slate-700 block">
                Ngày cấp ĐKKD
              </label>
              <input
                id="legal-issued-date"
                type="text"
                value={draft.issuedDate}
                onChange={(e) => setDraft((p) => ({ ...p, issuedDate: e.target.value }))}
                placeholder="DD/MM/YYYY"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="legal-issued-by" className="font-bold text-slate-700 block">
                Cơ quan cấp ĐKKD
              </label>
              <input
                id="legal-issued-by"
                type="text"
                value={draft.issuedBy}
                onChange={(e) => setDraft((p) => ({ ...p, issuedBy: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="legal-domain" className="font-bold text-slate-700 block">
                Tên miền Website khai báo
              </label>
              <input
                id="legal-domain"
                type="text"
                value={draft.websiteDomain}
                onChange={(e) => setDraft((p) => ({ ...p, websiteDomain: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="legal-moit" className="font-bold text-slate-700 block">
                Số Thông báo Bộ Công Thương (nếu đã duyệt)
              </label>
              <input
                id="legal-moit"
                type="text"
                value={draft.moitNoticeNumber}
                onChange={(e) => setDraft((p) => ({ ...p, moitNoticeNumber: e.target.value }))}
                placeholder="Chỉ điền sau khi online.gov.vn cấp duyệt"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="legal-desc" className="font-bold text-slate-700 block">
                Mô tả ngành nghề &amp; dịch vụ cung cấp
              </label>
              <textarea
                id="legal-desc"
                rows={2}
                value={draft.serviceDescription}
                onChange={(e) => setDraft((p) => ({ ...p, serviceDescription: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2545] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:bg-[#133868] disabled:opacity-50 cursor-pointer shadow-sm"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Đang lưu hồ sơ...' : 'Lưu & Công khai lên Footer Website'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};
