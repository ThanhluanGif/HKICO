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
  Sparkles,
  Star,
} from 'lucide-react';
import { BusinessLegalProfile, LegalDocumentId } from '../types/exam';
import { LEGAL_DOCUMENT_TABS } from '../utils/legalCompliance';
import { APP_VISUALS } from '../utils/visualAssets';
import { ResilientImage } from './ResilientImage';
import { FestivalThemeDefinition } from '../utils/festivalThemes';
import { FestivalAnimatedIcon } from './FestivalAnimatedIcons';

interface SiteLegalFooterProps {
  legalProfile: BusinessLegalProfile;
  onOpenLegalDoc: (docId: LegalDocumentId) => void;
  onOpenChatbot?: () => void;
  onOpenRating?: () => void;
  contextLine?: string;
  activeFestivalTheme?: FestivalThemeDefinition;
}

export const SiteLegalFooter: React.FC<SiteLegalFooterProps> = ({
  legalProfile,
  onOpenLegalDoc,
  onOpenChatbot,
  onOpenRating,
  contextLine,
  activeFestivalTheme,
}) => {
  const yearNow = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t fest-footer-shell text-slate-700">
      {/* Festival-Adaptive Top Ribbon */}
      <div
        aria-hidden="true"
        className="h-1.5 w-full fest-footer-ribbon"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 lg:gap-6">
          {/* Col 1: STEAM Brand Identity & Legal Registration Card (5 cols) */}
          <div className="lg:col-span-5 rounded-2xl border border-sky-200/80 bg-white/95 p-5 shadow-2xs space-y-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-1.5 shrink-0">
                <ResilientImage
                  src={APP_VISUALS.brandLogo.src}
                  alt={APP_VISUALS.brandLogo.alt}
                  width={96}
                  height={34}
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-8 w-auto object-contain mix-blend-multiply"
                  fallback={
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B2242] font-mono text-[11px] font-extrabold text-amber-300">
                      STTL
                    </span>
                  }
                />
              </div>
              <div>
                <p className="font-display text-sm font-extrabold tracking-tight text-[#0B2242]">
                  {legalProfile.businessName}
                </p>
                <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0099D6]">
                  <Sparkles className="h-3 w-3 text-[#FF8800]" aria-hidden="true" />
                  {legalProfile.businessType} · Học viện STEAM &amp; Ôn thi HKICO
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {legalProfile.serviceDescription}
            </p>

            <dl className="space-y-1.5 text-xs text-slate-600 pt-1">
              <div className="flex items-start gap-2">
                <Building2 className="h-3.5 w-3.5 text-[#0099D6] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <dt className="inline font-bold text-[#0B2242]">Đại diện hộ kinh doanh: </dt>
                  <dd className="inline">{legalProfile.ownerFullName}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <FileCheck2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <dt className="inline font-bold text-[#0B2242]">Số ĐKKD / MST: </dt>
                  <dd className="inline font-mono text-slate-700">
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
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0099D6] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <dt className="inline font-bold text-[#0B2242]">Cơ quan cấp / quản lý: </dt>
                    <dd className="inline">{legalProfile.issuedBy}</dd>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#FF8800] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <dt className="inline font-bold text-[#0B2242]">Địa chỉ liên hệ: </dt>
                  <dd className="inline">{legalProfile.businessAddress}</dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Col 2: Parent & Student Support Channels Card (3 cols) */}
          <div className="lg:col-span-3 rounded-2xl border border-amber-200/80 bg-white/95 p-5 shadow-2xs space-y-3.5 flex flex-col justify-between">
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B2242] flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#FF8800]" aria-hidden="true" />
                Đồng hành Phụ huynh &amp; Học sinh
              </h3>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>
                    Hotline:{' '}
                    {legalProfile.hotline ? (
                      <a
                        href={`tel:${legalProfile.hotline.replace(/\s+/g, '')}`}
                        className="font-mono font-bold text-[#0B2242] hover:text-[#0099D6] hover:underline"
                      >
                        {legalProfile.hotline}
                      </a>
                    ) : (
                      <span className="text-slate-500">Cập nhật trong mục Pháp lý</span>
                    )}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-[#0099D6] shrink-0" aria-hidden="true" />
                  <a
                    href={`mailto:${legalProfile.contactEmail}`}
                    className="font-semibold text-[#0099D6] hover:text-[#0B2242] hover:underline break-all"
                  >
                    {legalProfile.contactEmail}
                  </a>
                </li>
                <li className="flex items-start gap-2">
                  <Clock className="h-3.5 w-3.5 text-[#FF8800] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Hỗ trợ: {legalProfile.supportHours}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Globe className="h-3.5 w-3.5 text-[#0099D6] shrink-0" aria-hidden="true" />
                  <span className="font-mono font-semibold text-[#0B2242]">
                    {legalProfile.websiteDomain}
                  </span>
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {onOpenRating && (
                <button
                  type="button"
                  onClick={onOpenRating}
                  className="inline-flex items-center gap-1.5 rounded-xl steam-cta-orange px-3 py-1.5 text-xs font-extrabold cursor-pointer"
                >
                  <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Đánh giá 1–5★
                </button>
              )}
              {onOpenChatbot && (
                <button
                  type="button"
                  onClick={onOpenChatbot}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-[#0B2242] hover:bg-sky-100 transition-colors cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-[#0099D6]" aria-hidden="true" />
                  Chatbot hỗ trợ
                </button>
              )}
            </div>
          </div>

          {/* Col 3: Policies & Payment Transparency Card (4 cols) */}
          <div className="lg:col-span-4 rounded-2xl border border-sky-200/80 bg-white/95 p-5 shadow-2xs space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B2242] flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#0099D6]" aria-hidden="true" />
              Chính sách &amp; An toàn Học đường
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 text-xs">
              {LEGAL_DOCUMENT_TABS.map((tab) => (
                <li key={tab.id}>
                  <button
                    type="button"
                    onClick={() => onOpenLegalDoc(tab.id)}
                    className="text-left font-medium text-slate-700 hover:text-[#0099D6] hover:underline transition-colors cursor-pointer"
                  >
                    → {tab.title}
                  </button>
                </li>
              ))}
            </ul>

            <div className="rounded-xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/80 via-sky-50/50 to-white p-3 space-y-1 text-[11px] text-slate-600">
              <div className="flex items-center gap-1.5 font-bold text-[#0B2242]">
                <CreditCard className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>Thanh toán minh bạch (VNĐ) · VietQR / SePay</span>
              </div>
              <p className="leading-relaxed">
                {legalProfile.moitNoticeNumber
                  ? `Đã xác nhận thông báo Website cung cấp dịch vụ trực tuyến · Mã số: ${legalProfile.moitNoticeNumber}`
                  : 'Đầy đủ Điều khoản sử dụng, Bảo vệ dữ liệu học sinh (NĐ 13/2023/NĐ-CP) & Quy định thanh toán minh bạch.'}
              </p>
            </div>
          </div>
        </div>

        {/* Bright Copyright & Trust Bar */}
        <div className="border-t border-slate-200/80 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11.5px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-2">
            {activeFestivalTheme && activeFestivalTheme.id !== 'default' && (
              <FestivalAnimatedIcon eventId={activeFestivalTheme.id} variant="secondary" size="xs" />
            )}
            <span>
              © {yearNow} <strong className="fest-heading-ink">{legalProfile.businessName}</strong> ({legalProfile.websiteDomain}). Bảo lưu mọi quyền.{' '}
              {contextLine ? `· ${contextLine}` : ''}
            </span>
          </span>
          <span className="fest-accent-strong font-semibold">
            {activeFestivalTheme && activeFestivalTheme.id !== 'default'
              ? `${activeFestivalTheme.name} · Môi trường giáo dục STEAM an toàn`
              : 'Môi trường giáo dục STEAM an toàn · Minh bạch thông tin phụ huynh & học sinh'}
          </span>
        </div>
      </div>
    </footer>
  );
};
