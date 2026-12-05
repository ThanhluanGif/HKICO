import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  HeartHandshake,
  MessageSquareHeart,
  Send,
  Sparkles,
  Star,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  fetchMyWebsiteRatings,
  fetchWebsiteRatingConfig,
  submitWebsiteRating,
  submitWebsiteRatingFollowUp,
} from '../services/accountService';
import {
  StarRatingValue,
  TrafficVisitorRole,
  WebsiteRatingRecord,
  WebsiteRatingSummary,
} from '../types/exam';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../utils/accountValidation';
import {
  formatRoleLabelVi,
  LOW_RATING_QUICK_REASONS,
  SmartRatingPromptDecision,
  STAR_RATING_LABELS,
} from '../utils/websiteRatings';

interface WebsiteRatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  userRole: TrafficVisitorRole;
  userName?: string;
  userCode?: string;
  userEmail?: string;
  autoPromptDecision?: SmartRatingPromptDecision | null;
  onRatingSubmitted?: (stars: StarRatingValue) => void;
  onSnoozeAutoPrompt?: () => void;
}

export const WebsiteRatingModal: React.FC<WebsiteRatingModalProps> = ({
  isOpen,
  onClose,
  userRole,
  userName = '',
  userCode = '',
  userEmail = '',
  autoPromptDecision = null,
  onRatingSubmitted,
  onSnoozeAutoPrompt,
}) => {
  const [selectedStars, setSelectedStars] = useState<StarRatingValue | null>(null);
  const [hoverStars, setHoverStars] = useState<StarRatingValue | null>(null);
  const [comment, setComment] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRating, setSubmittedRating] = useState<WebsiteRatingRecord | null>(null);

  const [followUpDraft, setFollowUpDraft] = useState('');
  const [followUpSending, setFollowUpSending] = useState(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);

  const [myRatings, setMyRatings] = useState<WebsiteRatingRecord[]>([]);
  const [summary, setSummary] = useState<WebsiteRatingSummary | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setErrorMsg(null);
    setFollowUpError(null);
    void Promise.all([fetchWebsiteRatingConfig(), fetchMyWebsiteRatings()]).then(
      ([cfg, mine]) => {
        if (!active) return;
        setSummary(cfg.summary);
        setMyRatings(mine);
      }
    );
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const activeStarPreview = hoverStars ?? selectedStars;
  const starMeta = activeStarPreview ? STAR_RATING_LABELS[activeStarPreview] : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStars) {
      setErrorMsg('Bạn hãy chạm chọn số sao từ 1 đến 5 sao trước khi gửi nhé.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const effectiveName = userName.trim() || guestName.trim();
      const effectiveEmail = userEmail.trim() || guestEmail.trim();
      const res = await submitWebsiteRating({
        stars: selectedStars,
        comment,
        userRole,
        userName: effectiveName,
        userCode,
        userEmail: effectiveEmail,
      });
      if (!res.ok) {
        setErrorMsg(res.errorVi);
        return;
      }
      setSubmittedRating(res.rating);
      if (res.summary) setSummary(res.summary);
      setMyRatings((prev) => [res.rating, ...prev.filter((r) => r.id !== res.rating.id)]);
      onRatingSubmitted?.(selectedStars);
      setComment('');
      setFollowUpDraft('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendFollowUp = async (ratingId: string) => {
    if (!followUpDraft.trim()) {
      setFollowUpError('Vui lòng chia sẻ lý do hoặc chọn gợi ý nhanh để Superadmin hỗ trợ bạn.');
      return;
    }
    setFollowUpError(null);
    setFollowUpSending(true);
    try {
      const res = await submitWebsiteRatingFollowUp({
        ratingId,
        answer: followUpDraft,
      });
      if (!res.ok) {
        setFollowUpError(res.errorVi);
        return;
      }
      setSubmittedRating(res.rating);
      setMyRatings((prev) => prev.map((r) => (r.id === res.rating.id ? res.rating : r)));
      setFollowUpDraft('');
    } finally {
      setFollowUpSending(false);
    }
  };

  const handleResetNewRating = () => {
    setSubmittedRating(null);
    setSelectedStars(null);
    setHoverStars(null);
    setComment('');
    setFollowUpDraft('');
    setErrorMsg(null);
    setFollowUpError(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="website-rating-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
    >
      <div className="relative w-full max-w-2xl rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="steam-hero-mesh px-5 py-4 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FF8800]/20 border border-[#FF8800]/45 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
              <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
              <span>Đánh giá Trải nghiệm SteamLab TL · HKICO</span>
            </div>
            <h2 id="website-rating-modal-title" className="text-lg sm:text-xl font-extrabold tracking-tight">
              Chia sẻ cảm nhận 1–5 sao của bạn
            </h2>
            <p className="text-xs text-sky-100/90">
              Dành cho học sinh, quý thầy cô giáo &amp; phụ huynh · Phản hồi tận tâm từ Quản trị viên ({BOOTSTRAPPED_ADMIN_EMAIL})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại đánh giá"
            className="rounded-xl bg-white/10 p-2 text-white hover:bg-white/20 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {autoPromptDecision?.shouldPrompt && !submittedRating && (
            <div className="rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-50 via-white to-amber-50/70 p-4 space-y-2 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2242] px-2.5 py-1 text-[11px] font-extrabold text-amber-300">
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  {autoPromptDecision.reason === 'periodic_recheck'
                    ? `Đánh giá định kỳ · Lần #${autoPromptDecision.cycleNumber}`
                    : 'Mốc trải nghiệm thực tế'}
                </span>
                {autoPromptDecision.previousStars !== null && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600">
                    Lần trước:
                    <strong className="font-mono text-amber-700">
                      {autoPromptDecision.previousStars}★
                    </strong>
                    {autoPromptDecision.daysSinceLastRating !== null && (
                      <span>({autoPromptDecision.daysSinceLastRating} ngày trước)</span>
                    )}
                  </span>
                )}
              </div>
              <p className="text-sm font-extrabold text-[#0B2242]">
                {autoPromptDecision.headlineVi}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                {autoPromptDecision.subtitleVi}
              </p>
            </div>
          )}

          {summary && summary.totalCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/90 to-white px-4 py-3 text-xs">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1 rounded-xl bg-amber-400 px-2.5 py-1 font-mono text-sm font-extrabold text-slate-950">
                  <Star className="h-3.5 w-3.5 fill-slate-950 text-slate-950" aria-hidden="true" />
                  <span>{summary.averageStars.toFixed(1)}</span>
                </div>
                <span className="font-semibold text-slate-800">
                  Điểm trung bình cộng đồng từ <strong>{summary.totalCount}</strong> lượt đánh giá
                </span>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                Vai trò của bạn: <strong className="text-slate-800">{formatRoleLabelVi(userRole)}</strong>
              </span>
            </div>
          )}

          {submittedRating ? (
            <div className="space-y-4">
              {/* Thank-you & Superadmin Automated Reply Banner */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
                  submittedRating.stars < 3
                    ? 'border-rose-200 bg-gradient-to-br from-rose-50/90 via-white to-amber-50/60'
                    : 'border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-sky-50/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className={`h-5 w-5 shrink-0 ${
                        submittedRating.stars < 3 ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-extrabold text-slate-900">
                      Đã ghi nhận đánh giá {submittedRating.stars} sao của bạn!
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5" aria-label={`${submittedRating.stars} trên 5 sao`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-4 w-4 ${
                          n <= submittedRating.stars
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                </div>

                {/* Automated Superadmin Message tailored for 1..5 stars */}
                <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 space-y-1.5 shadow-2xs">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-blue-800 uppercase tracking-wide">
                    <MessageSquareHeart className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                    <span>Tin nhắn phản hồi tự động từ Superadmin ({submittedRating.stars}★)</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {submittedRating.autoReplyMessage}
                  </p>
                </div>

                {/* Under 3 stars: Automatic Follow-up Question asking WHY */}
                {submittedRating.requiresFollowUp && (
                  <div className="rounded-2xl border border-rose-300 bg-white p-4 space-y-3 shadow-xs">
                    <div className="flex items-start gap-2.5">
                      <HeartHandshake className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-1">
                        <p className="text-xs sm:text-sm font-extrabold text-rose-900">
                          {submittedRating.followUpQuestion}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          Câu trả lời của bạn được gửi thẳng tới bảng theo dõi Superadmin để hỗ trợ tận tâm nhất.
                        </p>
                      </div>
                    </div>

                    {submittedRating.followUpAnswer ? (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-1">
                        <p className="text-[11px] font-bold text-emerald-800">
                          ✓ Bạn đã gửi lý do tới Superadmin:
                        </p>
                        <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap">
                          {submittedRating.followUpAnswer}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {LOW_RATING_QUICK_REASONS.map((reason) => (
                            <button
                              key={reason}
                              type="button"
                              onClick={() =>
                                setFollowUpDraft((prev) =>
                                  prev.trim() ? `${prev.trim()}; ${reason}` : reason
                                )
                              }
                              className="rounded-lg border border-rose-200 bg-rose-50/60 px-2.5 py-1 text-[11px] font-semibold text-rose-900 hover:bg-rose-100 transition-colors cursor-pointer"
                            >
                              + {reason}
                            </button>
                          ))}
                        </div>
                        <textarea
                          rows={3}
                          value={followUpDraft}
                          onChange={(e) => {
                            setFollowUpDraft(e.target.value);
                            if (followUpError) setFollowUpError(null);
                          }}
                          placeholder="Chia sẻ lý do vì sao bạn đánh giá dưới 3 sao để Superadmin hỗ trợ tận tâm ngay..."
                          className="w-full rounded-xl border border-slate-300 bg-slate-50/60 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 focus:outline-none"
                        />
                        {followUpError && (
                          <p role="alert" className="text-xs font-semibold text-rose-700">
                            {followUpError}
                          </p>
                        )}
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={followUpSending}
                            onClick={() => void handleSendFollowUp(submittedRating.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                          >
                            <Send className="h-3.5 w-3.5" aria-hidden="true" />
                            {followUpSending ? 'Đang gửi lý do...' : 'Gửi lý do để nhận hỗ trợ tận tâm'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetNewRating}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Gửi thêm đánh giá khác
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#0B2545] px-4 py-2 text-xs font-bold text-white hover:bg-[#133868] cursor-pointer"
                >
                  Hoàn tất &amp; Đóng
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Interactive 1-5 Star Selector (Static geometry — zero hover wobble or layout shift) */}
              <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-b from-sky-50/70 via-white to-amber-50/40 p-4 sm:p-5 text-center space-y-3">
                <p className="text-xs sm:text-sm font-bold text-[#0B2242]">
                  Bạn cảm thấy trải nghiệm học tập &amp; giảng dạy trên SteamLab TL thế nào?
                </p>

                <div
                  className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-2xs"
                  role="radiogroup"
                  aria-label="Chọn mức đánh giá từ 1 đến 5 sao"
                  onMouseLeave={() => setHoverStars(null)}
                >
                  {([1, 2, 3, 4, 5] as const).map((star) => {
                    const active = activeStarPreview !== null && star <= activeStarPreview;
                    const isPicked = selectedStars === star;
                    return (
                      <button
                        key={star}
                        type="button"
                        role="radio"
                        aria-checked={isPicked}
                        aria-label={`${star} sao`}
                        onMouseEnter={() => setHoverStars(star)}
                        onFocus={() => setHoverStars(star)}
                        onBlur={() => setHoverStars(null)}
                        onClick={() => {
                          setSelectedStars(star);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        className={`flex h-16 w-14 sm:w-16 flex-col items-center justify-center gap-1 rounded-xl border transition-colors duration-150 cursor-pointer ${
                          isPicked
                            ? 'border-[#FF8800] bg-amber-50/90 shadow-2xs'
                            : active
                            ? 'border-amber-200 bg-amber-50/40'
                            : 'border-transparent bg-transparent hover:bg-slate-50'
                        }`}
                      >
                        <Star
                          className={`h-7 w-7 transition-colors duration-150 ${
                            active
                              ? 'fill-[#FF8800] text-[#FF8800]'
                              : 'text-slate-300'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-mono text-[11px] font-bold text-[#0B2242]">
                          {star}★
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Fixed-height preview slot prevents any vertical jumping while moving across stars */}
                <div className="min-h-[68px] flex flex-col items-center justify-center gap-1.5">
                  {starMeta ? (
                    <>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${starMeta.badgeClass}`}
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        {starMeta.title}
                      </span>
                      <p className="text-[11.5px] text-slate-600">{starMeta.subtitle}</p>
                      {autoPromptDecision?.previousStars != null && activeStarPreview != null && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-bold ${
                            activeStarPreview > autoPromptDecision.previousStars
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : activeStarPreview < autoPromptDecision.previousStars
                              ? 'border-rose-200 bg-rose-50 text-rose-800'
                              : 'border-slate-200 bg-slate-50 text-slate-700'
                          }`}
                        >
                          {activeStarPreview > autoPromptDecision.previousStars ? (
                            <TrendingUp className="h-3 w-3" aria-hidden="true" />
                          ) : activeStarPreview < autoPromptDecision.previousStars ? (
                            <TrendingDown className="h-3 w-3" aria-hidden="true" />
                          ) : null}
                          <span>
                            So với lần trước ({autoPromptDecision.previousStars}★)
                          </span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          <strong className="font-mono">
                            {activeStarPreview}★ (
                            {activeStarPreview > autoPromptDecision.previousStars
                              ? `+${activeStarPreview - autoPromptDecision.previousStars}★ Cải thiện`
                              : activeStarPreview < autoPromptDecision.previousStars
                              ? `${activeStarPreview - autoPromptDecision.previousStars}★ Cần khắc phục`
                              : 'Giữ vững'}
                            )
                          </strong>
                        </span>
                      )}
                    </>
                  ) : (
                    <p className="text-xs font-medium text-slate-500">
                      Di chuột hoặc chạm vào biểu tượng sao ở trên để chọn mức đánh giá
                    </p>
                  )}
                </div>
              </div>

              {userRole === 'guest' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="rating-guest-name" className="text-xs font-semibold text-slate-700 block">
                      Tên của bạn (tùy chọn)
                    </label>
                    <input
                      id="rating-guest-name"
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Học sinh / Phụ huynh / Giáo viên..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="rating-guest-email" className="text-xs font-semibold text-slate-700 block">
                      Email / SĐT liên hệ nếu cần hỗ trợ (tùy chọn)
                    </label>
                    <input
                      id="rating-guest-email"
                      type="text"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="email@example.com hoặc SĐT"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="rating-comment" className="text-xs font-semibold text-slate-700 block">
                  Nhận xét / Góp ý của bạn (tùy chọn)
                </label>
                <textarea
                  id="rating-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Chia sẻ điều bạn thích hoặc mong muốn cải thiện trên HKICO Arena..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 focus:outline-none"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                {autoPromptDecision?.shouldPrompt && onSnoozeAutoPrompt ? (
                  <button
                    type="button"
                    onClick={onSnoozeAutoPrompt}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Nhắc lại sau 3 ngày
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Đóng
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 shadow-sm hover:from-amber-400 hover:to-orange-400 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Đang gửi đánh giá...' : 'Gửi đánh giá sao'}
                </button>
              </div>
            </form>
          )}

          {/* Previous Ratings History & Superadmin Manual Replies */}
          {myRatings.length > 0 && (
            <div className="border-t border-slate-200 pt-4 space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Lịch sử đánh giá của bạn ({myRatings.length})
              </h3>
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {myRatings.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-3.5 w-3.5 ${
                              n <= item.stars ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                        <span className="ml-1 font-bold text-slate-800">{item.stars} sao</span>
                      </div>
                      <span className="font-mono text-[10.5px] text-slate-400">
                        {new Date(item.createdAt).toLocaleString('vi-VN')}
                      </span>
                    </div>
                    {item.comment && <p className="text-slate-700">{item.comment}</p>}
                    <div className="rounded-lg bg-white border border-slate-200/80 px-2.5 py-2 text-[11.5px] text-slate-700">
                      <strong className="text-blue-800">Phản hồi tự động:</strong> {item.autoReplyMessage}
                    </div>
                    {item.followUpAnswer && (
                      <div className="rounded-lg bg-rose-50/70 border border-rose-200 px-2.5 py-2 text-[11.5px] text-rose-950">
                        <strong>Lý do bạn chia sẻ:</strong> {item.followUpAnswer}
                      </div>
                    )}
                    {item.superadminReply && (
                      <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-2 text-[11.5px] text-emerald-950">
                        <strong>Phản hồi trực tiếp từ Superadmin:</strong> {item.superadminReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
