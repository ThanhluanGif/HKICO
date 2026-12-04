import React from 'react';
import {
  Building2,
  CreditCard,
  FileText,
  Mail,
  Phone,
  Printer,
  RotateCcw,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BusinessLegalProfile, LegalDocumentId } from '../types/exam';
import {
  buildLegalDocumentSections,
  LEGAL_DOCUMENT_TABS,
} from '../utils/legalCompliance';

interface LegalPolicyModalProps {
  isOpen: boolean;
  activeDocId: LegalDocumentId;
  onSelectDoc: (docId: LegalDocumentId) => void;
  onClose: () => void;
  legalProfile: BusinessLegalProfile;
}

const DOC_ICONS: Record<
  LegalDocumentId,
  React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
> = {
  owner_info: Building2,
  terms: Scale,
  privacy: ShieldCheck,
  payment_policy: CreditCard,
  refund_complaint: RotateCcw,
};

export const LegalPolicyModal: React.FC<LegalPolicyModalProps> = ({
  isOpen,
  activeDocId,
  onSelectDoc,
  onClose,
  legalProfile,
}) => {
  if (!isOpen) return null;

  const doc = buildLegalDocumentSections(activeDocId, legalProfile);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-policy-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
    >
      <div className="relative w-full max-w-4xl rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0B1E38] via-[#102E57] to-[#1D4ED8] px-5 sm:px-6 py-4 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-2.5 py-0.5 text-[11px] font-bold text-sky-100">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thông tin Pháp lý &amp; Chính sách Công khai</span>
            </div>
            <h2 id="legal-policy-modal-title" className="text-base sm:text-xl font-extrabold tracking-tight">
              {doc.title}
            </h2>
            <p className="text-xs text-sky-100/90">{doc.subtitle}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              In tài liệu
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ chính sách pháp lý"
              className="rounded-xl bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-slate-200 bg-slate-50 px-4 sm:px-6 py-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {LEGAL_DOCUMENT_TABS.map((tab) => {
            const Icon = DOC_ICONS[tab.id];
            const active = activeDocId === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectDoc(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B2545] text-white shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden={true} />
                <span>{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Document Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          <div className="space-y-4">
            {doc.sections.map((section) => (
              <section
                key={section.heading}
                className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 sm:p-5 space-y-2.5"
              >
                <h3 className="text-sm sm:text-base font-extrabold text-[#0B2545]">
                  {section.heading}
                </h3>
                <div className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {section.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          {/* Official Contact Footer Box inside Modal */}
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <p className="font-extrabold text-slate-900">{legalProfile.businessName}</p>
              <p className="text-slate-600">
                Chủ hộ kinh doanh: <strong>{legalProfile.ownerFullName}</strong> · Địa chỉ:{' '}
                {legalProfile.businessAddress}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {legalProfile.hotline && (
                <a
                  href={`tel:${legalProfile.hotline.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-white px-3 py-1.5 font-bold text-blue-800 hover:bg-blue-50"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {legalProfile.hotline}
                </a>
              )}
              <a
                href={`mailto:${legalProfile.contactEmail}`}
                className="inline-flex items-center gap-1 rounded-xl bg-blue-700 px-3 py-1.5 font-bold text-white hover:bg-blue-800"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                {legalProfile.contactEmail}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
