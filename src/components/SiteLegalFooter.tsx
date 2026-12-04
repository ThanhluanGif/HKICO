import React from 'react';
import {
  Building2,
  Clock,
  CreditCard,
  FileCheck2,
  Globe,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { BusinessLegalProfile, LegalDocumentId } from '../types/exam';
import { LEGAL_DOCUMENT_TABS } from '../utils/legalCompliance';
import { APP_VISUALS } from '../utils/visualAssets';

interface SiteLegalFooterProps {
  legalProfile: BusinessLegalProfile;
  onOpenLegalDoc: (docId: LegalDocumentId) => void;
  onOpenChatbot?: () => void;
  onOpenRating?: () => void;
  contextLine?: string;
}

export const SiteLegalFooter: React.FC<SiteLegalFooterProps> = ({
  legalProfile,
  onOpenLegalDoc,
  onOpenChatbot,
  onOpenRating,
  contextLine,
}) => {
  const yearNow = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-slate-800 bg-[#0B1E38] text-slate-200">
      <div
        aria-hidden="true"
        className="h-[3px] w-full bg-gradient-to-r from-[#0284C7] via-[#F59E0B] to-[#10B981]"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10 space-y-7">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-7">
          {/* Col 1: Business Identity & Legal Registration Info (5 cols) */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white p-1.5 shrink-0">
                <img
                  src={APP_VISUALS.brandLogo.src}
                  alt={APP_VISUALS.brandLogo.alt}
                  width={96}
                  height={34}
                  referrerPolicy="no-referrer"
                  className="h-8 w-auto object-contain"
                />
              </div>
              <div>
                <p className="font-display text-sm font-extrabold tracking-tight text-white">
                  {legalProfile.businessName}
                </p>
                <p className="text-[11px] font-semibold text-amber-300">
                  {legalProfile.businessType} · Nền tảng Ôn thi Olympic Tin học HKICO
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {legalProfile.serviceDescription}
            </p>

            <dl className="space-y-1.5 text-xs text-slate-300 pt-1">
              <div className="flex items-start gap-2">
                <Building2 className="h-3.5 w-3.5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <dt className="inline font-semibold text-white">Chủ hộ kinh doanh: </dt>
                  <dd className="inline">{legalProfile.ownerFullName}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <FileCheck2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <dt className="inline font-semibold text-white">Số ĐKKD / MST: </dt>
                  <dd className="inline font-mono">
                    {legalProfile.registrationNumber || legalProfile.taxCode
                      ? [
                          legalProfile.registrationNumber
                            ? `ĐKKD: ${legalProfile.registrationNumber}`
                            : '',
                          legalProfile.taxCode ? `MST: ${legalProfile.taxCode}` : '',
                          legalProfile.issuedDate ? `Cấp: ${legalProfile.issuedDate}` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')
                      : 'Đang hoàn thiện thủ tục cấp mã số ĐKKD trên Cổng dịch vụ công'}
                  </dd>
                </div>
              </div>

              {legalProfile.issuedBy && (
                <div className="flex items-start gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <dt className="inline font-semibold text-white">Cơ quan cấp / quản lý: </dt>
                    <dd className="inline">{legalProfile.issuedBy}</dd>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2">
                <MapPin className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <dt className="inline font-semibold text-white">Địa chỉ trụ sở: </dt>
                  <dd className="inline">{legalProfile.businessAddress}</dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Col 2: Contact & Support Channels (3 cols) */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Liên hệ &amp; Tiếp nhận Khiếu nại
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>
                  Hotline:{' '}
                  {legalProfile.hotline ? (
                    <a
                      href={`tel:${legalProfile.hotline.replace(/\s+/g, '')}`}
                      className="font-mono font-bold text-white hover:underline"
                    >
                      {legalProfile.hotline}
                    </a>
                  ) : (
                    <span className="text-slate-400">Cập nhật trong mục Pháp lý</span>
                  )}
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <a
                  href={`mailto:${legalProfile.contactEmail}`}
                  className="font-semibold text-white hover:text-sky-300 hover:underline break-all"
                >
                  {legalProfile.contactEmail}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Hỗ trợ: {legalProfile.supportHours}</span>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <span className="font-mono text-slate-200">{legalProfile.websiteDomain}</span>
              </li>
            </ul>

            <div className="flex flex-wrap gap-2 pt-1">
              {onOpenRating && (
                <button
                  type="button"
                  onClick={onOpenRating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
                >
                  <Star className="h-3.5 w-3.5 fill-slate-950 text-slate-950" aria-hidden="true" />
                  Đánh giá 1–5★
                </button>
              )}
              {onOpenChatbot && (
                <button
                  type="button"
                  onClick={onOpenChatbot}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  Chatbot hỗ trợ
                </button>
              )}
            </div>
          </div>

          {/* Col 3: Mandatory Legal & Policy Links + Payment Transparency (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Quy định, Chính sách &amp; Minh bạch Giao dịch
            </h3>
            <ul className="space-y-1.5 text-xs">
              {LEGAL_DOCUMENT_TABS.map((tab) => (
                <li key={tab.id}>
                  <button
                    type="button"
                    onClick={() => onOpenLegalDoc(tab.id)}
                    className="text-left text-slate-200 hover:text-amber-300 hover:underline transition-colors cursor-pointer"
                  >
                    → {tab.title}
                  </button>
                </li>
              ))}
            </ul>

            <div className="rounded-xl border border-slate-700/90 bg-slate-900/60 p-3 space-y-1.5 text-[11px] text-slate-300">
              <div className="flex items-center gap-1.5 font-bold text-white">
                <CreditCard className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Thanh toán hợp lệ (VNĐ): VietQR / SePay · Minh bạch giá niêm yết</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                {legalProfile.moitNoticeNumber
                  ? `Đã xác nhận thông báo Website cung cấp dịch vụ trực tuyến · Mã số: ${legalProfile.moitNoticeNumber}`
                  : 'Đầy đủ Điều khoản, Bảo mật (NĐ 13/2023), Chính sách Thanh toán & Hoàn tiền phục vụ đăng ký Hộ kinh doanh trên Cổng Dịch vụ công.'}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Compliance Bar */}
        <div className="border-t border-slate-800 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            © {yearNow} {legalProfile.businessName}. Bảo lưu mọi quyền.{' '}
            {contextLine ? `· ${contextLine}` : ''}
          </span>
          <span>
            Tuân thủ quy định công bố thông tin giao dịch điện tử &amp; bảo vệ dữ liệu học sinh trực tuyến.
          </span>
        </div>
      </div>
    </footer>
  );
};
