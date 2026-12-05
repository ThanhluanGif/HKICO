import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  Bot,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Crown,
  Gift,
  Lock,
  QrCode,
  RefreshCw,
  Rotate3d,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  AvatarId,
  CourseSubject,
  EconomyPricingConfig,
  PaymentAutoUnlockMode,
  PaymentConfig,
  PaymentOrder,
  PaymentPassPlanChoice,
  SUBJECT_INFO,
  SUBJECT_ORDER,
  SubjectPassMap,
  UserRole,
} from '../types/exam';
import {
  buildSePayQrImageUrl,
  buildVietQrImageUrl,
  calculateOrderBundleBreakdown,
  COIN_MISSIONS,
  CoinMissionId,
  EXCLUSIVE_3D_AVATAR_OFFERS,
  formatVnd,
  getComboAllPassesCoinPrice,
  getMissionPeriodKey,
  getSubjectPassRemainingLabel,
  isAvatarUnlocked,
  isSubjectPassActive,
  KID_MYSTERY_GIFT_PRICE_COINS,
  PracticePassPlanId,
  resolveAiProPackOffers,
  resolveCoinTopUpPackages,
  resolvePracticePassTiers,
  SUBJECT_PASS_CATALOG,
} from '../utils/monetization';
import {
  MASCOT_CATALOG,
  MASCOT_CATALOG_MAP,
  MascotId,
  WeeklyCheckInState,
  getWeeklyCheckInStatus,
  isMascotOwned,
} from '../utils/weeklyLoginAndMascots';
import { isPaymentConfigReady } from '../services/accountService';
import { StudentAvatar } from './StudentAvatar';
import { BotMascot3D } from './BotMascot3D';
import { WeeklyCheckInBoard } from './WeeklyCheckInBoard';
import { SteamMascot3DCanvas } from './SteamMascot3DCanvas';
import { MascotArtworkBadge } from './MascotArtworkBadge';

export type StoreTabId = 'topup' | 'courses' | 'rewards' | 'avatars' | 'mascots';

interface ArenaStoreModalProps {
  isOpen: boolean;
  initialTab?: StoreTabId;
  onClose: () => void;
  isGuest: boolean;
  role: UserRole;
  studentCode?: string;
  coinBalance: number;
  aiProCredits: number;
  currentAvatarId?: AvatarId;
  allowedSubjects: CourseSubject[];
  permanentSubjects?: CourseSubject[];
  unlockedSubjects: CourseSubject[];
  subjectPasses?: SubjectPassMap;
  unlockedAvatars: AvatarId[];
  paymentConfig: PaymentConfig;
  paymentOrders: PaymentOrder[];
  pricingConfig?: EconomyPricingConfig | null;
  myReferralCode?: string;
  redeemedReferralCode?: string | null;
  claimedMissions?: string[];
  dailyExamDoneToday?: boolean;
  weeklyHighAccuracyDone?: boolean;
  weeklyCheckIn?: WeeklyCheckInState | null;
  ownedMascots?: MascotId[];
  equippedMascot?: MascotId;
  onClaimWeeklyCheckIn?: () => Promise<{
    ok: boolean;
    message: string;
    unlockedMascotId?: MascotId | null;
  }>;
  onUnlockMascot?: (mascotId: MascotId) => Promise<{ ok: boolean; message: string }>;
  onEquipMascot?: (mascotId: MascotId) => Promise<void> | void;
  onRedeemCode?: (code: string) => Promise<{ ok: boolean; message: string }>;
  onClaimMission?: (missionId: CoinMissionId) => Promise<{ ok: boolean; message: string }>;
  onOpenAdminPayments?: () => void;
  onActivatePracticePass: (
    subject: CourseSubject,
    planId: PracticePassPlanId
  ) => Promise<{ ok: boolean; message: string }>;
  onActivateAllPracticePasses?: (
    planId: PracticePassPlanId
  ) => Promise<{ ok: boolean; message: string }>;
  onUnlockAvatar: (avatarId: AvatarId) => Promise<{ ok: boolean; message: string }>;
  onOpenMysteryGift?: () => Promise<{
    ok: boolean;
    message: string;
    rewardAvatarId?: AvatarId;
  }>;
  onEquipAvatar: (avatarId: AvatarId) => Promise<void>;
  onBuyAiProPack: (packId: string) => Promise<{ ok: boolean; message: string }>;
  onCreatePaymentOrder: (params: {
    packageId: string;
    autoUnlockMode: PaymentAutoUnlockMode;
    targetSubject?: '' | CourseSubject;
    targetPassPlan?: PaymentPassPlanChoice;
  }) => Promise<
    | { ok: true; order: PaymentOrder; messageVi?: string }
    | { ok: false; message: string }
  >;
  onReportOrderPaid: (orderId: string) => Promise<void>;
  onCancelPaymentOrder: (orderId: string) => Promise<void>;
  onCheckWebhookOrder: (
    order: PaymentOrder
  ) => Promise<{ ok: boolean; message: string; paid?: boolean }>;
  onRequestSignIn: () => void;
}

export const ArenaStoreModal: React.FC<ArenaStoreModalProps> = ({
  isOpen,
  initialTab = 'courses',
  onClose,
  isGuest,
  role,
  coinBalance,
  aiProCredits,
  currentAvatarId,
  allowedSubjects,
  permanentSubjects,
  unlockedSubjects,
  subjectPasses,
  unlockedAvatars,
  paymentConfig,
  paymentOrders,
  pricingConfig,
  myReferralCode = '',
  redeemedReferralCode = null,
  claimedMissions = [],
  dailyExamDoneToday = false,
  weeklyHighAccuracyDone = false,
  weeklyCheckIn,
  ownedMascots = ['owl', 'bot'],
  equippedMascot = 'owl',
  onClaimWeeklyCheckIn,
  onUnlockMascot,
  onEquipMascot,
  onRedeemCode,
  onClaimMission,
  onOpenAdminPayments,
  onActivatePracticePass,
  onActivateAllPracticePasses,
  onUnlockAvatar,
  onOpenMysteryGift,
  onEquipAvatar,
  onBuyAiProPack,
  onCreatePaymentOrder,
  onReportOrderPaid,
  onCancelPaymentOrder,
  onCheckWebhookOrder,
  onRequestSignIn,
}) => {
  const [activeTab, setActiveTab] = useState<StoreTabId>(initialTab);
  const [previewMascotId, setPreviewMascotId] = useState<MascotId>(equippedMascot);
  const [selectedPlanBySubject, setSelectedPlanBySubject] = useState<
    Record<CourseSubject, PracticePassPlanId>
  >({
    scratch: 'pass_7d',
    blockly: 'pass_7d',
    python: 'pass_7d',
  });
  const [comboPlanId, setComboPlanId] = useState<PracticePassPlanId>('pass_7d');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [autoUnlockMode, setAutoUnlockMode] =
    useState<PaymentAutoUnlockMode>('single_subject');
  const [autoTargetSubject, setAutoTargetSubject] = useState<CourseSubject>(() => {
    const locked = SUBJECT_ORDER.find((s) => !allowedSubjects.includes(s));
    return locked ?? 'blockly';
  });
  const [autoTargetPassPlan, setAutoTargetPassPlan] =
    useState<'pass_7d' | 'pass_30d'>('pass_7d');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [qrSourceMode, setQrSourceMode] = useState<'sepay' | 'vietqr' | 'error'>('sepay');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [avatarFilter, setAvatarFilter] = useState<'all' | 'kid' | 'pro'>('all');
  const [revealedGiftAvatarId, setRevealedGiftAvatarId] = useState<AvatarId | null>(null);
  const [promoCodeInput, setPromoCodeInput] = useState('');

  const livePackages = useMemo(
    () => resolveCoinTopUpPackages(pricingConfig),
    [pricingConfig]
  );
  const livePassTiers = useMemo(
    () => resolvePracticePassTiers(pricingConfig),
    [pricingConfig]
  );
  const liveAiPacks = useMemo(
    () => resolveAiProPackOffers(pricingConfig),
    [pricingConfig]
  );

  const bankReady = isPaymentConfigReady(paymentConfig);

  const activePendingOrder = useMemo(
    () =>
      paymentOrders.find(
        (o) => o.status === 'pending' && !o.fulfilled && !o.webhookTxRef
      ) ?? null,
    [paymentOrders]
  );

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setPreviewMascotId(equippedMascot);
      setFeedback(null);
      setQrSourceMode('sepay');
      setRevealedGiftAvatarId(null);
      setNowMs(Date.now());
      if (!paymentConfig.autoUnlockEnabled) {
        setAutoUnlockMode('coins_only');
      }
    }
  }, [isOpen, initialTab, equippedMascot, paymentConfig.autoUnlockEnabled]);

  useEffect(() => {
    setQrSourceMode('sepay');
  }, [activePendingOrder?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen]);

  // Reactive realtime feedback from Firestore `onSnapshot` (fed via `paymentOrders` prop):
  // immediately celebrates in-modal when the active QR checkout order becomes paid or webhook-claimed
  // without any client-side polling loop.
  const watchedPendingOrderIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isOpen) {
      watchedPendingOrderIdRef.current = null;
      return;
    }
    const prevWatchedId = watchedPendingOrderIdRef.current;
    if (prevWatchedId && prevWatchedId !== activePendingOrder?.id) {
      const settledOrder = paymentOrders.find((o) => o.id === prevWatchedId);
      if (
        settledOrder &&
        (settledOrder.status === 'paid' || settledOrder.webhookTxRef.trim().length > 0)
      ) {
        setFeedback({
          ok: true,
          text:
            settledOrder.note ||
            `Thanh toán ${settledOrder.packageTitle} (${settledOrder.transferCode}) đã được xác nhận theo thời gian thực! Số dư Xu & gói học đã được cập nhật ngay lập tức.`,
        });
      }
    }
    watchedPendingOrderIdRef.current = activePendingOrder?.id ?? null;
  }, [isOpen, activePendingOrder?.id, paymentOrders]);

  const handleCopyText = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === label ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (!isOpen) return null;

  const nowDate = new Date(nowMs);
  const weeklyCheckInStatus = getWeeklyCheckInStatus(weeklyCheckIn, nowDate);
  const isSuperadmin = role === 'superadmin';
  const effectivePermanentSubjects: CourseSubject[] = permanentSubjects
    ? Array.from(new Set<CourseSubject>([...permanentSubjects, ...unlockedSubjects]))
    : Array.from(
        new Set<CourseSubject>([
          ...unlockedSubjects,
          ...allowedSubjects.filter((s) => !isSubjectPassActive(subjectPasses, s, nowMs)),
        ])
      );
  const nonPermanentSubjects = SUBJECT_ORDER.filter(
    (s) => !effectivePermanentSubjects.includes(s)
  );

  const handleAction = async (
    key: string,
    fn: () => Promise<{ ok: boolean; message: string }>
  ) => {
    setBusyId(key);
    setFeedback(null);
    try {
      const res = await fn();
      setFeedback({ ok: res.ok, text: res.message });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Không thể thực hiện giao dịch.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="arena-store-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-3xl border border-sky-200/90 bg-white shadow-[0_24px_60px_-14px_rgba(11,34,66,0.42)] flex flex-col"
      >
        {/* SteamLab TL Store Header */}
        <div className="steam-hero-mesh px-5 sm:px-6 py-4 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-gradient-to-br from-[#FF8800] to-amber-400 p-2 text-slate-950 shadow-sm">
              <Crown className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 id="arena-store-title" className="text-base sm:text-lg font-extrabold tracking-tight">
                Cửa hàng Học tập &amp; Ví Xu SteamLab TL
              </h2>
              <p className="text-xs text-sky-100/90">
                {isGuest
                  ? 'Chế độ Khách xem trước · Đăng nhập để lưu Xu, mở khóa môn thi & Avatar 3D'
                  : 'Thanh toán VietQR 24/7 · Điểm danh nhận thưởng mỗi ngày · Mở khóa môn học & Avatar 3D'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF8800]/20 border border-amber-300/45 px-3 py-1.5 text-xs font-extrabold text-amber-200">
              <Coins className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span className="tabular-nums">{coinBalance.toLocaleString('vi-VN')} Xu</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-sky-300/35 px-3 py-1.5 text-xs font-bold text-sky-100">
              <Bot className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <span className="tabular-nums">{aiProCredits} AI Pro</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa hàng Xu"
              className="rounded-xl bg-white/10 p-1.5 text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Weekly 7-Day Check-In Progress Strip (Replaces old auto coin reset) */}
        <div className="border-b border-sky-100 bg-gradient-to-r from-sky-50/85 via-white to-amber-50/85 px-5 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B2242]">
              <CalendarCheck2 className="h-3.5 w-3.5 text-[#0099D6]" aria-hidden="true" />
              <span>
                Đăng nhập 7 ngày tuần này:{' '}
                <strong className="font-mono font-extrabold text-[#0099D6] tabular-nums">
                  {weeklyCheckInStatus.claimedCount}/7 ngày
                </strong>
              </span>
            </span>
            <span className="hidden md:inline text-slate-300">|</span>
            <span className="inline-flex items-center gap-1 font-semibold text-amber-900">
              <Crown className="h-3.5 w-3.5 text-[#FF8800]" aria-hidden="true" />
              <span>Quà Ngày 7: Linh vật 3D Rồng Vàng Hoàng Kim + 120 Xu</span>
            </span>
          </div>
          {!isGuest && weeklyCheckInStatus.canClaimToday && activeTab !== 'rewards' && (
            <button
              type="button"
              onClick={() => setActiveTab('rewards')}
              className="rounded-lg bg-[#FF8800] px-2.5 py-1 text-[11px] font-extrabold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              Điểm danh ngay →
            </button>
          )}
        </div>

        {/* Organized 5-Group Navigation Tabs */}
        <div className="border-b border-slate-200 bg-white px-5 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'rewards', label: 'Điểm danh 7 ngày & Quà', icon: CalendarCheck2 },
                { id: 'mascots', label: 'Linh vật Mascot 3D', icon: Rotate3d },
                { id: 'avatars', label: 'Avatar 3D', icon: Sparkles },
                { id: 'courses', label: 'Khóa học & AI Pro', icon: BookOpen },
                { id: 'topup', label: 'Nạp Xu QR', icon: Wallet },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setFeedback(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#0B2242] to-[#0099D6] text-white shadow-xs'
                      : 'border border-slate-200/80 bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-[#0B2242]'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-amber-300' : ''}`} aria-hidden="true" />
                  {tab.label}
                  {tab.id === 'rewards' && !isGuest && weeklyCheckInStatus.canClaimToday && (
                    <span className="h-2 w-2 rounded-full bg-[#FF8800]" />
                  )}
                </button>
              );
            })}
          </div>

          {isGuest && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestSignIn();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl steam-cta-orange px-3 py-1.5 text-xs font-extrabold text-slate-950 cursor-pointer"
            >
              Đăng nhập ngay để lưu Xu
            </button>
          )}
        </div>

        {/* Single Unified Modern Toast Notification Banner */}
        {feedback && (
          <div
            role="status"
            className={`shrink-0 border-b px-5 sm:px-6 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-between gap-2 ${
              feedback.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-amber-300 bg-amber-50 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {feedback.ok ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-4 w-4 text-[#FF8800] shrink-0" aria-hidden="true" />
              )}
              <span className="truncate sm:whitespace-normal">{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Đóng thông báo"
              className="rounded-lg p-1 text-current/70 hover:bg-black/5 cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-50/40">

          {activeTab === 'courses' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-sky-200/90 bg-gradient-to-r from-sky-50 via-white to-amber-50/70 p-4 flex items-start gap-3 text-xs sm:text-sm text-[#0B2242] shadow-2xs">
                <ShieldCheck className="h-5 w-5 text-[#0099D6] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <div className="font-bold">
                    Kích hoạt Thẻ Luyện Tập HKICO theo môn (Scratch · Blockly · Python)
                  </div>
                  <div className="text-xs text-slate-600 leading-relaxed">
                    Mở khóa ngay kho đề thi chuẩn quốc tế, giáo trình trực tuyến và chấm điểm tự động theo thời hạn linh hoạt (24 giờ / 7 ngày / 30 ngày).
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {SUBJECT_PASS_CATALOG.map((offer) => {
                  const info = SUBJECT_INFO[offer.subject];
                  const passActive =
                    !isGuest && isSubjectPassActive(subjectPasses, offer.subject, nowMs);
                  const passRemaining = !isGuest
                    ? getSubjectPassRemainingLabel(subjectPasses, offer.subject, nowMs)
                    : null;
                  const permanentOwned =
                    !isGuest && effectivePermanentSubjects.includes(offer.subject);

                  const selectedPlanId = selectedPlanBySubject[offer.subject] ?? 'pass_7d';
                  const selectedTier =
                    livePassTiers.find((t) => t.planId === selectedPlanId) ??
                    livePassTiers[1];
                  const missingCoins = Math.max(0, selectedTier.priceCoins - coinBalance);

                  return (
                    <div
                      key={offer.subject}
                      className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                        permanentOwned || passActive
                          ? 'border-emerald-300 bg-emerald-50/35'
                          : 'border-slate-200 bg-white hover:border-blue-300 shadow-xs'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                            {info.label}
                          </span>
                          <span
                            className={`rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold ${
                              permanentOwned
                                ? 'bg-emerald-100 text-emerald-800'
                                : passActive
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {permanentOwned
                              ? 'Theo lớp học'
                              : passActive
                              ? 'Thẻ đang hoạt động'
                              : `Từ ${livePassTiers[0].priceCoins} Xu`}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900">
                          {offer.title}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {offer.subtitle}
                        </p>
                        <p className="text-[11px] font-semibold text-blue-700">
                          {offer.highlight}
                        </p>

                        {passActive && passRemaining && (
                          <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] font-bold text-sky-900 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                              Thời hạn còn lại
                            </span>
                            <span className="font-mono tabular-nums">{passRemaining}</span>
                          </div>
                        )}

                        {!permanentOwned && (
                          <div className="space-y-1.5 pt-1">
                            <div className="text-[11px] font-bold text-slate-500">
                              Chọn gói thời hạn:
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                              {livePassTiers.map((tier) => {
                                const isChosen = selectedPlanId === tier.planId;
                                return (
                                  <button
                                    key={tier.planId}
                                    type="button"
                                    onClick={() =>
                                      setSelectedPlanBySubject((prev) => ({
                                        ...prev,
                                        [offer.subject]: tier.planId,
                                      }))
                                    }
                                    className={`rounded-xl border px-2 py-1.5 text-center transition-colors cursor-pointer ${
                                      isChosen
                                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-white'
                                    }`}
                                  >
                                    <div className="text-[11px] font-bold">
                                      {tier.durationBadge}
                                    </div>
                                    <div className="font-mono text-[11px] font-extrabold text-amber-700">
                                      {tier.priceCoins} Xu
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {permanentOwned ? (
                        <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600/10 py-2.5 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Đã mở theo quyền tài khoản / lớp
                        </div>
                      ) : isGuest ? (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onRequestSignIn();
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                        >
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          Đăng nhập để kích hoạt Thẻ
                        </button>
                      ) : missingCoins > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('topup');
                            setFeedback({
                              ok: false,
                              text: `Bạn cần thêm ${missingCoins.toLocaleString('vi-VN')} Xu để mở ${selectedTier.label} môn ${offer.subject.toUpperCase()}. Hãy nạp thêm Xu bên dưới hoặc tích lũy miễn phí mỗi ngày!`,
                            });
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 py-2.5 text-xs font-extrabold text-amber-900 hover:bg-amber-100 cursor-pointer"
                        >
                          <Wallet className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                          Thiếu {missingCoins.toLocaleString('vi-VN')} Xu · Nạp thêm
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === `pass_${offer.subject}`}
                          onClick={() =>
                            void handleAction(`pass_${offer.subject}`, () =>
                              onActivatePracticePass(offer.subject, selectedTier.planId)
                            )
                          }
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
                        >
                          <Coins className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                          {busyId === `pass_${offer.subject}`
                            ? 'Đang kích hoạt...'
                            : passActive
                            ? `Cộng dồn bằng Xu (+${selectedTier.durationBadge} · ${selectedTier.priceCoins} Xu)`
                            : `Mua bằng Xu · ${selectedTier.priceCoins} Xu`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Combo unlock all remaining subjects with Coins */}
              {!isGuest && nonPermanentSubjects.length >= 2 && onActivateAllPracticePasses && (() => {
                const comboTier =
                  livePassTiers.find((t) => t.planId === comboPlanId) ??
                  livePassTiers[1];
                const singleSum = nonPermanentSubjects.length * comboTier.priceCoins;
                const comboPrice = getComboAllPassesCoinPrice(
                  comboPlanId,
                  nonPermanentSubjects.length,
                  pricingConfig
                );
                const savedCoins = Math.max(0, singleSum - comboPrice);
                const missingCombo = Math.max(0, comboPrice - coinBalance);
                return (
                  <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-white to-blue-50 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
                    <div className="space-y-1.5 min-w-0">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10.5px] font-extrabold text-amber-900">
                        <Sparkles className="h-3 w-3 text-amber-700" aria-hidden="true" />
                        Ưu đãi Combo dùng Xu · Tiết kiệm {savedCoins.toLocaleString('vi-VN')} Xu
                      </div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                        Mở đồng thời {nonPermanentSubjects.length} môn ({nonPermanentSubjects.map((s) => SUBJECT_INFO[s].label).join(' + ')}) bằng Xu
                      </h3>
                      <p className="text-xs text-slate-600">
                        Dùng số Xu trong ví kích hoạt cùng lúc toàn bộ kho đề &amp; tài liệu bảo vệ cho các môn chưa mở (cộng dồn thêm thời hạn nếu đang có thẻ).
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
                      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 gap-1">
                        {livePassTiers.map((tier) => {
                          const tierPrice = getComboAllPassesCoinPrice(
                            tier.planId,
                            nonPermanentSubjects.length,
                            pricingConfig
                          );
                          const active = comboPlanId === tier.planId;
                          return (
                            <button
                              key={tier.planId}
                              type="button"
                              onClick={() => setComboPlanId(tier.planId)}
                              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-blue-700 text-white'
                                  : 'text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {tier.durationBadge} ({tierPrice} Xu)
                            </button>
                          );
                        })}
                      </div>

                      {missingCombo > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('topup');
                            setFeedback({
                              ok: false,
                              text: `Cần thêm ${missingCombo.toLocaleString('vi-VN')} Xu để mua Combo ${nonPermanentSubjects.length} môn (${comboTier.durationBadge}).`,
                            });
                          }}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-100 px-4 py-2.5 text-xs font-extrabold text-amber-950 hover:bg-amber-200 cursor-pointer whitespace-nowrap"
                        >
                          <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                          Thiếu {missingCombo.toLocaleString('vi-VN')} Xu · Nạp Xu
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === 'pass_combo_all'}
                          onClick={() =>
                            void handleAction('pass_combo_all', () =>
                              onActivateAllPracticePasses(comboPlanId)
                            )
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400 disabled:opacity-60 cursor-pointer whitespace-nowrap shadow-xs"
                        >
                          <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                          {busyId === 'pass_combo_all'
                            ? 'Đang mở Combo...'
                            : `Mua Combo · ${comboPrice.toLocaleString('vi-VN')} Xu`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* 3. AI Tutor Pro Packs (Moved cleanly into Courses & Learning tab) */}
              <div className="rounded-2xl border border-sky-200/90 bg-gradient-to-br from-sky-50/50 via-white to-amber-50/50 p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <BotMascot3D size="sm" mood="happy" />
                    <div>
                      <h3 className="text-sm font-extrabold text-[#0B2242]">
                        Gói Gia sư AI Pro · Giải thích Chi tiết Từng câu
                      </h3>
                      <p className="text-xs text-slate-500">
                        Dùng Xu trong ví để kích hoạt thêm lượt phân tích code Scratch / Blockly / Python cùng AI Tutor Pro.
                      </p>
                    </div>
                  </div>
                  {!isGuest && (
                    <span className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-950">
                      <Coins className="h-3.5 w-3.5 text-[#FF8800]" aria-hidden="true" />
                      Số dư: {coinBalance.toLocaleString('vi-VN')} Xu
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {liveAiPacks.map((pack) => {
                    const affordable = isGuest || coinBalance >= pack.priceCoins;
                    const missing = Math.max(0, pack.priceCoins - coinBalance);
                    return (
                      <div
                        key={pack.id}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs sm:text-sm font-extrabold text-[#0B2242]">
                              {pack.title}
                            </span>
                            <span className="rounded-lg bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-900 shrink-0">
                              {pack.priceCoins} Xu
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 leading-relaxed">{pack.note}</p>
                        </div>
                        <button
                          type="button"
                          disabled={isGuest || busyId === pack.id || !affordable}
                          onClick={() =>
                            void handleAction(pack.id, () => onBuyAiProPack(pack.id))
                          }
                          className={`w-full rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                            !affordable
                              ? 'border border-amber-200 bg-amber-50 text-amber-800 cursor-not-allowed'
                              : 'steam-cta-cyan text-white disabled:opacity-50 cursor-pointer'
                          }`}
                        >
                          {isGuest
                            ? 'Đăng nhập để đổi'
                            : busyId === pack.id
                            ? 'Đang kích hoạt...'
                            : affordable
                            ? `Đổi bằng ${pack.priceCoins} Xu`
                            : `Thiếu ${missing.toLocaleString('vi-VN')} Xu`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'avatars' && (() => {
            const kidOffers = EXCLUSIVE_3D_AVATAR_OFFERS.filter(
              (a) => a.collectionTag === 'kid'
            );
            const proOffers = EXCLUSIVE_3D_AVATAR_OFFERS.filter(
              (a) => a.collectionTag !== 'kid'
            );
            const displayedOffers =
              avatarFilter === 'kid'
                ? kidOffers
                : avatarFilter === 'pro'
                ? proOffers
                : EXCLUSIVE_3D_AVATAR_OFFERS;
            const unownedCount = EXCLUSIVE_3D_AVATAR_OFFERS.filter(
              (a) => !isAvatarUnlocked(a.id, unlockedAvatars, role)
            ).length;
            const revealedOffer = revealedGiftAvatarId
              ? EXCLUSIVE_3D_AVATAR_OFFERS.find((a) => a.id === revealedGiftAvatarId) ?? null
              : null;

            return (
              <div className="space-y-4">
                {/* 3D Kid Mystery Gift Box Banner */}
                <div className="surface-3d-sheen rounded-2xl border border-fuchsia-200 bg-gradient-to-r from-indigo-950 via-purple-900 to-fuchsia-900 p-4 sm:p-5 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative h-16 w-16 shrink-0 flex items-center justify-center rounded-2xl bg-white/10 border border-white/20 shadow-inner">
                      <svg viewBox="0 0 64 64" className="h-13 w-13 drop-shadow-[0_4px_10px_rgba(250,204,21,0.45)]" aria-hidden="true">
                        <defs>
                          <linearGradient id="gift-box-3d" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#F472B6" />
                            <stop offset="100%" stopColor="#9333EA" />
                          </linearGradient>
                          <linearGradient id="gift-rib-3d" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#FEF08A" />
                            <stop offset="100%" stopColor="#F59E0B" />
                          </linearGradient>
                        </defs>
                        <rect x="12" y="24" width="40" height="30" rx="6" fill="url(#gift-box-3d)" />
                        <rect x="9" y="17" width="46" height="10" rx="4" fill="#EC4899" stroke="#FBCFE8" strokeWidth="1" />
                        <rect x="28" y="17" width="8" height="37" rx="2" fill="url(#gift-rib-3d)" />
                        <rect x="12" y="34" width="40" height="6" fill="url(#gift-rib-3d)" opacity="0.9" />
                        <path d="M32 17 C24 8, 16 14, 24 18 Z" fill="#FDE047" />
                        <path d="M32 17 C40 8, 48 14, 40 18 Z" fill="#FBBF24" />
                        <circle cx="52" cy="11" r="2.2" fill="#FEF08A" />
                        <circle cx="14" cy="12" r="1.6" fill="#7DD3FC" />
                      </svg>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                        <Gift className="h-3 w-3" aria-hidden="true" />
                        Quà tặng 3D Học Sinh · Tiết kiệm tới 73% Xu
                      </div>
                      <h3 className="text-sm sm:text-base font-extrabold tracking-tight">
                        Rương Quà Bí Ẩn 3D ({KID_MYSTERY_GIFT_PRICE_COINS} Xu / lượt)
                      </h3>
                      <p className="text-[11px] sm:text-xs text-purple-100/90 leading-relaxed">
                        {unownedCount > 0
                          ? `Mở ngẫu nhiên 1 Avatar 3D chưa sở hữu (ưu tiên bộ Kid 3D mới — còn ${unownedCount}/${EXCLUSIVE_3D_AVATAR_OFFERS.length} nhân vật chưa mở).`
                          : 'Bạn đã sưu tầm đủ bộ Avatar 3D! Mở rương để nhận ngay +15 lượt AI Tutor Pro.'}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isGuest ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onRequestSignIn();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
                      >
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        Đăng nhập mở quà
                      </button>
                    ) : coinBalance < KID_MYSTERY_GIFT_PRICE_COINS ? (
                      <button
                        type="button"
                        onClick={() => {
                          const missing = KID_MYSTERY_GIFT_PRICE_COINS - coinBalance;
                          setActiveTab('topup');
                          setFeedback({
                            ok: false,
                            text: `Cần thêm ${missing.toLocaleString('vi-VN')} Xu để mở Hộp Quà 3D Bí Ẩn (${KID_MYSTERY_GIFT_PRICE_COINS} Xu).`,
                          });
                        }}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 border border-amber-300/60 px-4 py-2.5 text-xs font-extrabold text-amber-200 hover:bg-white/25 cursor-pointer"
                      >
                        <Wallet className="h-4 w-4" aria-hidden="true" />
                        Thiếu {(KID_MYSTERY_GIFT_PRICE_COINS - coinBalance).toLocaleString('vi-VN')} Xu · Nạp thêm
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === 'mystery_gift' || !onOpenMysteryGift}
                        onClick={async () => {
                          if (!onOpenMysteryGift) return;
                          setBusyId('mystery_gift');
                          setFeedback(null);
                          try {
                            const res = await onOpenMysteryGift();
                            setFeedback({ ok: res.ok, text: res.message });
                            if (res.ok && res.rewardAvatarId) {
                              setRevealedGiftAvatarId(res.rewardAvatarId);
                            }
                          } catch (err) {
                            setFeedback({
                              ok: false,
                              text:
                                err instanceof Error
                                  ? err.message
                                  : 'Không thể mở Hộp Quà 3D Bí Ẩn.',
                            });
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm hover:from-amber-300 hover:to-yellow-200 disabled:opacity-60 cursor-pointer"
                      >
                        <Gift className="h-4 w-4" aria-hidden="true" />
                        {busyId === 'mystery_gift'
                          ? 'Đang mở rương...'
                          : `Mở Hộp Quà · ${KID_MYSTERY_GIFT_PRICE_COINS} Xu`}
                      </button>
                    )}
                  </div>
                </div>

                {/* Revealed Gift Spotlight */}
                {revealedOffer && (
                  <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-white to-yellow-50 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                    <div className="flex items-center gap-3">
                      <StudentAvatar
                        avatarId={revealedOffer.id}
                        role={role}
                        size="lg"
                        interactive3D
                      />
                      <div>
                        <div className="text-[11px] font-extrabold text-amber-700 uppercase">
                          Quà mới vừa mở khóa!
                        </div>
                        <div className="text-sm font-extrabold text-slate-900">
                          {revealedOffer.name}
                        </div>
                        <div className="text-xs text-slate-600">{revealedOffer.tagline}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onEquipAvatar(revealedOffer.id)}
                      disabled={currentAvatarId === revealedOffer.id}
                      className={`rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer ${
                        currentAvatarId === revealedOffer.id
                          ? 'bg-blue-700 text-white cursor-default'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      {currentAvatarId === revealedOffer.id ? 'Đang trang bị' : 'Trang bị ngay'}
                    </button>
                  </div>
                )}

                {/* Collection Filter Pills */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1">
                    {(
                      [
                        { id: 'all' as const, label: `Tất cả (${EXCLUSIVE_3D_AVATAR_OFFERS.length})` },
                        { id: 'kid' as const, label: `Bộ Kid 3D mới (${kidOffers.length})` },
                        { id: 'pro' as const, label: `Bộ Pro Arena (${proOffers.length})` },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setAvatarFilter(f.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          avatarFilter === f.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-slate-500 font-medium">
                    Đã mở: <strong>{EXCLUSIVE_3D_AVATAR_OFFERS.length - unownedCount}</strong>/{EXCLUSIVE_3D_AVATAR_OFFERS.length} nhân vật 3D
                  </span>
                </div>

                {/* 3D Avatar Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {displayedOffers.map((avatar) => {
                    const owned = isAvatarUnlocked(avatar.id, unlockedAvatars, role);
                    const equipped = currentAvatarId === avatar.id;
                    return (
                      <div
                        key={avatar.id}
                        className={`surface-3d-sheen rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 ${
                          equipped
                            ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20 shadow-sm'
                            : 'border-slate-200 bg-white hover:shadow-md'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <StudentAvatar
                            avatarId={avatar.id}
                            role={role}
                            size="lg"
                            interactive3D
                            locked={!owned}
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <span
                              className={`inline-block rounded-lg bg-gradient-to-r ${avatar.accentGradient} px-2 py-0.5 text-[10px] font-extrabold text-white shadow-2xs`}
                            >
                              {avatar.rarityLabel}
                            </span>
                            <h3 className="text-sm font-extrabold text-slate-900 truncate">
                              {avatar.name}
                            </h3>
                            <p className="text-[11px] text-slate-600 leading-relaxed">
                              {avatar.tagline}
                            </p>
                          </div>
                        </div>

                        {owned ? (
                          <button
                            type="button"
                            disabled={equipped}
                            onClick={() => void onEquipAvatar(avatar.id)}
                            className={`w-full rounded-xl py-2 text-xs font-bold transition-colors ${
                              equipped
                                ? 'bg-blue-700 text-white cursor-default'
                                : 'bg-slate-900 text-white hover:bg-slate-800 cursor-pointer'
                            }`}
                          >
                            {equipped ? 'Đang trang bị' : 'Trang bị Avatar 3D'}
                          </button>
                        ) : isGuest ? (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onRequestSignIn();
                            }}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                          >
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            Cần tài khoản · {avatar.priceCoins} Xu
                          </button>
                        ) : coinBalance < avatar.priceCoins ? (
                          <button
                            type="button"
                            onClick={() => {
                              const missing = avatar.priceCoins - coinBalance;
                              setActiveTab('topup');
                              setFeedback({
                                ok: false,
                                text: `Cần thêm ${missing.toLocaleString('vi-VN')} Xu để mở khóa ${avatar.name} (${avatar.priceCoins} Xu).`,
                              });
                            }}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 py-2 text-xs font-extrabold text-amber-900 hover:bg-amber-100 cursor-pointer"
                          >
                            <Wallet className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                            Thiếu {(avatar.priceCoins - coinBalance).toLocaleString('vi-VN')} Xu · Nạp thêm
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === `av_${avatar.id}`}
                            onClick={() =>
                              void handleAction(`av_${avatar.id}`, () =>
                                onUnlockAvatar(avatar.id)
                              )
                            }
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
                          >
                            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                            {busyId === `av_${avatar.id}`
                              ? 'Đang mở...'
                              : `Mua bằng Xu · ${avatar.priceCoins} Xu`}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {activeTab === 'topup' && (
            <div className="space-y-6">
              {/* 1. Coin Top-Up Tiers & Real SePay QR Checkout (PRIORITY) */}
              <div className="space-y-4">
                {/* Quick Switch Notice to Rewards & Gift Codes tab */}
                {!isGuest && (
                  <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-r from-sky-50/75 via-white to-amber-50/75 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs text-[#0B2242]">
                      <Gift className="h-4 w-4 text-[#FF8800] shrink-0" aria-hidden="true" />
                      <span>
                        Bạn có <strong>Mã quà tặng / Mã giới thiệu</strong> hoặc muốn nhận thưởng điểm danh hàng ngày?
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('rewards')}
                      className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100 cursor-pointer shrink-0"
                    >
                      Mở tab Nhiệm vụ &amp; Quà tặng →
                    </button>
                  </div>
                )}

                {!bankReady && (
                  <div
                    role="status"
                    className="rounded-2xl border border-sky-200 bg-sky-50/75 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#0B2242]"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="h-4 w-4 text-[#0099D6] shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-0.5">
                        <p className="font-extrabold">
                          Cổng thanh toán VietQR tự động đang tạm bảo trì
                        </p>
                        <p className="text-slate-600">
                          {role === 'superadmin'
                            ? 'Superadmin vui lòng kiểm tra lại cấu hình tài khoản ngân hàng nhận tiền trong mục Thanh toán & Nạp Xu.'
                            : 'Bạn vẫn có thể điểm danh nhận Xu miễn phí tại tab Nhiệm vụ & Quà tặng hoặc liên hệ Giáo viên hỗ trợ trực tiếp.'}
                        </p>
                      </div>
                    </div>
                    {role === 'superadmin' && onOpenAdminPayments && (
                      <button
                        type="button"
                        onClick={onOpenAdminPayments}
                        className="shrink-0 rounded-xl steam-cta-orange px-3.5 py-2 text-xs font-extrabold text-slate-950 cursor-pointer whitespace-nowrap"
                      >
                        Cấu hình Thanh toán →
                      </button>
                    )}
                  </div>
                )}

                {/* Active VietQR Checkout Card when student has a pending order */}
                {!isGuest && activePendingOrder && (
                  <div className="rounded-2xl border-2 border-blue-600/80 bg-gradient-to-br from-blue-50/70 via-white to-emerald-50/40 p-4 sm:p-5 space-y-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200/70 pb-3">
                      <div className="flex items-center gap-2">
                        <QrCode className="h-5 w-5 text-blue-700 shrink-0" aria-hidden="true" />
                        <div>
                          <h4 className="text-sm font-extrabold text-slate-900">
                            Quét mã VietQR để thanh toán {activePendingOrder.packageTitle}
                          </h4>
                          <p className="text-[11px] text-slate-600">
                            {calculateOrderBundleBreakdown({
                              packageId: activePendingOrder.packageId,
                              autoUnlockMode: activePendingOrder.autoUnlockMode,
                              targetSubject: activePendingOrder.targetSubject,
                              targetPassPlan: activePendingOrder.targetPassPlan,
                              permanentSubjects: effectivePermanentSubjects,
                              pricing: pricingConfig,
                              orderGrossCoins:
                                activePendingOrder.coins + activePendingOrder.bonusCoins,
                            }).summaryVi}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          activePendingOrder.studentReportedPaidAt
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {activePendingOrder.studentReportedPaidAt
                          ? 'Đã báo chuyển khoản · Chờ đối soát'
                          : 'Đang chờ chuyển khoản'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                      <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-3">
                        {qrSourceMode !== 'error' ? (
                          <img
                            src={
                              qrSourceMode === 'sepay'
                                ? buildSePayQrImageUrl({
                                    bankCode: activePendingOrder.bankCode,
                                    accountNumber: activePendingOrder.bankAccountNumber,
                                    amountVnd: activePendingOrder.amountVnd,
                                    addInfo: activePendingOrder.transferCode,
                                    template: 'compact',
                                  })
                                : buildVietQrImageUrl({
                                    bankCode: activePendingOrder.bankCode,
                                    accountNumber: activePendingOrder.bankAccountNumber,
                                    accountName: activePendingOrder.bankAccountName,
                                    amountVnd: activePendingOrder.amountVnd,
                                    addInfo: activePendingOrder.transferCode,
                                  })
                            }
                            alt={`Mã QR chuyển khoản ${activePendingOrder.transferCode}`}
                            onError={() =>
                              setQrSourceMode((prev) =>
                                prev === 'sepay' ? 'vietqr' : 'error'
                              )
                            }
                            className="w-52 h-auto rounded-lg object-contain"
                          />
                        ) : (
                          <div className="w-52 h-52 flex flex-col items-center justify-center text-center p-4 bg-slate-50 rounded-xl text-xs text-slate-500">
                            <QrCode className="h-8 w-8 mb-2 text-slate-400" aria-hidden="true" />
                            Không tải được ảnh QR. Vui lòng chuyển khoản thủ công theo thông tin bên cạnh.
                          </div>
                        )}
                        <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10.5px] font-bold text-blue-800">
                          <ShieldCheck className="h-3 w-3 text-blue-700" aria-hidden="true" />
                          Tích hợp SePay QR · Đối soát tự động 24/7
                        </span>
                      </div>

                      <div className="md:col-span-7 space-y-2.5 text-xs">
                        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500">Ngân hàng thụ hưởng</span>
                            <span className="font-bold text-slate-900">
                              {paymentConfig.bankName || activePendingOrder.bankCode}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500">Chủ tài khoản thụ hưởng</span>
                            <span className="font-bold text-[#0B2242] uppercase">
                              {activePendingOrder.bankAccountName}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500">Số tài khoản</span>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyText('stk', activePendingOrder.bankAccountNumber)
                              }
                              className="inline-flex items-center gap-1.5 font-mono font-extrabold text-blue-700 hover:text-blue-900 cursor-pointer"
                            >
                              <span>{activePendingOrder.bankAccountNumber}</span>
                              {copiedField === 'stk' ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500">Số tiền chính xác</span>
                            <span className="font-mono text-sm font-extrabold text-rose-700">
                              {formatVnd(activePendingOrder.amountVnd)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                            <span className="text-slate-500">Nội dung chuyển khoản</span>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyText('code', activePendingOrder.transferCode)
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 font-mono text-xs font-extrabold text-amber-950 hover:bg-amber-200 cursor-pointer"
                            >
                              <span>{activePendingOrder.transferCode}</span>
                              {copiedField === 'code' ? (
                                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>

                        <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                          Giữ nguyên nội dung <strong>{activePendingOrder.transferCode}</strong> khi chuyển để SePay nhận diện tự động và tự mở gói ngay khi tiền vào tài khoản.
                        </p>
                        {paymentConfig.webhookInstructionsNote.trim() && (
                          <p className="text-[11px] text-blue-900 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
                            {paymentConfig.webhookInstructionsNote}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={busyId === 'check_webhook'}
                            onClick={() =>
                              void handleAction('check_webhook', () =>
                                onCheckWebhookOrder(activePendingOrder)
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${
                                busyId === 'check_webhook' ? 'animate-spin' : ''
                              }`}
                              aria-hidden="true"
                            />
                            Kiểm tra thanh toán tự động
                          </button>

                          {!activePendingOrder.studentReportedPaidAt && (
                            <button
                              type="button"
                              disabled={busyId === 'report_paid'}
                              onClick={() =>
                                void handleAction('report_paid', async () => {
                                  await onReportOrderPaid(activePendingOrder.id);
                                  return {
                                    ok: true,
                                    message:
                                      'Đã ghi nhận báo chuyển khoản! Hệ thống đang đối soát tự động hoặc Superadmin sẽ xác nhận mở gói cho bạn ngay.',
                                  };
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Tôi đã chuyển khoản
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={busyId === 'cancel_order'}
                            onClick={() =>
                              void handleAction('cancel_order', async () => {
                                await onCancelPaymentOrder(activePendingOrder.id);
                                return { ok: true, message: 'Đã hủy đơn thanh toán.' };
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Hủy đơn
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Auto-unlock configuration panel */}
                {paymentConfig.autoUnlockEnabled && !isGuest && !activePendingOrder && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-blue-700" aria-hidden="true" />
                        Tùy chọn tự động mở gói cho Học sinh ngay khi thanh toán về tài khoản
                      </div>
                      <span className="text-[11px] text-slate-500">
                        Tiền Xu dư còn lại được cộng vào ví HKICO
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {(
                        [
                          {
                            mode: 'single_subject' as const,
                            title: 'Tự động mở 1 môn',
                            desc: 'Mở Thẻ Luyện Tập cho môn bạn chọn + giữ Xu dư',
                          },
                          {
                            mode: 'all_subjects' as const,
                            title: 'Tự động mở cả 3 môn',
                            desc: 'Mở cả Scratch + Blockly + Python cùng lúc',
                          },
                          {
                            mode: 'coins_only' as const,
                            title: 'Chỉ nạp Xu vào ví',
                            desc: 'Nhận 100% Xu để tự chọn mua sau',
                          },
                        ] as const
                      ).map((opt) => {
                        const active = autoUnlockMode === opt.mode;
                        return (
                          <button
                            key={opt.mode}
                            type="button"
                            onClick={() => setAutoUnlockMode(opt.mode)}
                            className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                              active
                                ? 'border-blue-600 bg-blue-50/90 text-blue-950 shadow-2xs'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <div className="text-xs font-bold">{opt.title}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                          </button>
                        );
                      })}
                    </div>

                    {autoUnlockMode !== 'coins_only' && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {autoUnlockMode === 'single_subject' && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-700">Môn mở:</span>
                            <div className="flex gap-1">
                              {SUBJECT_ORDER.map((subj) => (
                                <button
                                  key={subj}
                                  type="button"
                                  onClick={() => setAutoTargetSubject(subj)}
                                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                                    autoTargetSubject === subj
                                      ? 'border-blue-600 bg-blue-700 text-white'
                                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  {SUBJECT_INFO[subj].label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-slate-700">Thời hạn gói:</span>
                          <div className="flex gap-1">
                            {livePassTiers
                              .filter((t) => t.planId === 'pass_7d' || t.planId === 'pass_30d')
                              .map((plan) => (
                                <button
                                  key={plan.planId}
                                  type="button"
                                  onClick={() =>
                                    setAutoTargetPassPlan(plan.planId as 'pass_7d' | 'pass_30d')
                                  }
                                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                                    autoTargetPassPlan === plan.planId
                                      ? 'border-emerald-600 bg-emerald-700 text-white'
                                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  {plan.durationBadge} ({plan.priceCoins} Xu/môn)
                                </button>
                              ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {livePackages.map((pkg) => {
                    const effectiveMode: PaymentAutoUnlockMode = paymentConfig.autoUnlockEnabled
                      ? autoUnlockMode
                      : 'coins_only';
                    const breakdown = calculateOrderBundleBreakdown({
                      packageId: pkg.id,
                      autoUnlockMode: effectiveMode,
                      targetSubject:
                        effectiveMode === 'single_subject' ? autoTargetSubject : '',
                      targetPassPlan:
                        effectiveMode === 'coins_only' ? '' : autoTargetPassPlan,
                      permanentSubjects: effectivePermanentSubjects,
                      pricing: pricingConfig,
                    });
                    const isPopular = pkg.id === 'conqueror_900';
                    return (
                      <div
                        key={pkg.id}
                        className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-shadow ${
                          isPopular
                            ? 'border-blue-400 bg-gradient-to-b from-blue-50/45 via-white to-amber-50/25 shadow-md ring-2 ring-blue-500/15'
                            : 'border-slate-200 bg-white shadow-xs hover:shadow-md'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${
                                isPopular
                                  ? 'bg-gradient-to-r from-blue-700 to-sky-600 text-white'
                                  : 'bg-blue-50 text-blue-700'
                              }`}
                            >
                              {pkg.badge}
                            </span>
                            <span className="text-sm font-extrabold text-slate-900">
                              {formatVnd(pkg.priceVnd)}
                            </span>
                          </div>
                          <h4 className="text-base font-extrabold text-slate-900">
                            {pkg.title}
                          </h4>
                          <div className="inline-flex items-center gap-1.5 text-lg font-extrabold text-amber-600">
                            <Coins className="h-5 w-5" aria-hidden="true" />
                            <span>
                              {(pkg.coins + pkg.bonusCoins).toLocaleString('vi-VN')} Xu
                            </span>
                          </div>
                          {pkg.bonusCoins > 0 && (
                            <p className="text-[11px] font-bold text-emerald-700">
                              Đã gồm +{pkg.bonusCoins.toLocaleString('vi-VN')} Xu thưởng
                            </p>
                          )}
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {pkg.description}
                          </p>
                          {!isGuest && (
                            <div
                              className={`rounded-lg border px-2.5 py-2 text-[11px] font-medium ${
                                breakdown.valid
                                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                                  : 'border-amber-200 bg-amber-50 text-amber-900'
                              }`}
                            >
                              {breakdown.valid ? breakdown.summaryVi : breakdown.errorVi}
                            </div>
                          )}
                        </div>

                        {isGuest ? (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onRequestSignIn();
                            }}
                            className="w-full rounded-xl border border-slate-300 bg-slate-100 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                          >
                            Đăng nhập để nạp Xu
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={
                              !bankReady ||
                              Boolean(activePendingOrder) ||
                              !breakdown.valid ||
                              busyId === `create_${pkg.id}`
                            }
                            onClick={() =>
                              void handleAction(`create_${pkg.id}`, async () => {
                                const res = await onCreatePaymentOrder({
                                  packageId: pkg.id,
                                  autoUnlockMode: effectiveMode,
                                  targetSubject:
                                    effectiveMode === 'single_subject'
                                      ? autoTargetSubject
                                      : '',
                                  targetPassPlan:
                                    effectiveMode === 'coins_only'
                                      ? ''
                                      : autoTargetPassPlan,
                                });
                                if (!res.ok) return { ok: false, message: res.message };
                                return {
                                  ok: true,
                                  message:
                                    res.messageVi ??
                                    `Đã tạo mã QR chuyển khoản ${res.order.transferCode}. Vui lòng quét mã ở khung phía trên.`,
                                };
                              })
                            }
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                            {busyId === `create_${pkg.id}`
                              ? 'Đang tạo mã QR...'
                              : activePendingOrder
                              ? 'Đang có đơn chờ CK ở trên'
                              : 'Tạo mã QR chuyển khoản'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Recent Orders History */}
                {!isGuest && paymentOrders.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Lịch sử giao dịch nạp Xu gần đây ({paymentOrders.length})
                    </h4>
                    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
                      {paymentOrders.slice(0, 6).map((ord) => (
                        <div
                          key={ord.id}
                          className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold text-blue-700">
                                {ord.transferCode}
                              </span>
                              <span className="font-bold text-slate-900">
                                {ord.packageTitle}
                              </span>
                              <span className="font-semibold text-slate-700">
                                {formatVnd(ord.amountVnd)}
                              </span>
                            </div>
                            {ord.note && (
                              <p className="text-[11px] text-slate-500 truncate max-w-xl">
                                {ord.note}
                              </p>
                            )}
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold shrink-0 ${
                              ord.status === 'paid' || Boolean(ord.webhookTxRef.trim())
                                ? 'bg-emerald-100 text-emerald-800'
                                : ord.status === 'cancelled'
                                ? 'bg-slate-200 text-slate-600'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {ord.status === 'paid'
                              ? 'Đã thanh toán & Mở gói'
                              : ord.webhookTxRef.trim()
                              ? 'Đã nhận tự động (SePay)'
                              : ord.status === 'cancelled'
                              ? 'Đã hủy'
                              : ord.studentReportedPaidAt
                              ? 'Chờ đối soát'
                              : 'Chờ chuyển khoản'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'mascots' && (() => {
            const previewMascot = MASCOT_CATALOG_MAP.get(previewMascotId) ?? MASCOT_CATALOG[0];
            const previewOwned = isMascotOwned(previewMascot.id, ownedMascots, isSuperadmin);
            const previewEquipped = equippedMascot === previewMascot.id;
            const previewMissing = Math.max(0, previewMascot.priceCoins - coinBalance);

            return (
              <div className="space-y-5">
                {/* Interactive Live 3D WebGL Preview Stage */}
                <div className="rounded-3xl border border-sky-200 bg-gradient-to-br from-[#0B2242] via-[#103460] to-[#0077B6] p-5 text-white shadow-md flex flex-col md:flex-row items-center gap-5">
                  <div className="h-[156px] w-[156px] rounded-2xl bg-slate-950/45 border border-sky-300/35 flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
                    <SteamMascot3DCanvas
                      modelType={previewMascot.id}
                      mood="happy"
                      size={156}
                      interactive={true}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2 text-center md:text-left">
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-300">
                        {previewMascot.rarityLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-sky-200">
                        <Rotate3d className="h-3.5 w-3.5" aria-hidden="true" />
                        Kéo để xoay 360° · Thay thế Linh vật góc phải
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-extrabold tracking-tight">
                      {previewMascot.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-sky-100/90 leading-relaxed max-w-xl">
                      {previewMascot.tagline}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                      {previewOwned ? (
                        <button
                          type="button"
                          disabled={previewEquipped || !onEquipMascot}
                          onClick={() => void onEquipMascot?.(previewMascot.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors ${
                            previewEquipped
                              ? 'bg-emerald-500/25 border border-emerald-300/50 text-emerald-200 cursor-default'
                              : 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          {previewEquipped
                            ? 'Đang trang bị ở góc phải màn hình'
                            : 'Trang bị thay Mascot mặc định'}
                        </button>
                      ) : isGuest ? (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onRequestSignIn();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
                        >
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          Đăng nhập để mua Mascot 3D
                        </button>
                      ) : previewMissing > 0 ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveTab('rewards')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
                          >
                            <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {previewMascot.isDay7WeeklyReward
                              ? 'Điểm danh 7 ngày nhận miễn phí'
                              : `Thiếu ${previewMissing} Xu · Điểm danh kiếm Xu`}
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveTab('topup')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/25 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
                          >
                            Nạp Xu QR
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === `mascot_${previewMascot.id}` || !onUnlockMascot}
                          onClick={() =>
                            void handleAction(`mascot_${previewMascot.id}`, async () => {
                              if (!onUnlockMascot) {
                                return { ok: false, message: 'Chưa kết nối cửa hàng Mascot.' };
                              }
                              return onUnlockMascot(previewMascot.id);
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 disabled:opacity-60 cursor-pointer"
                        >
                          <Coins className="h-4 w-4" aria-hidden="true" />
                          {busyId === `mascot_${previewMascot.id}`
                            ? 'Đang mở khóa...'
                            : `Mua ngay · ${previewMascot.priceCoins.toLocaleString('vi-VN')} Xu`}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* 8 Mascots Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {MASCOT_CATALOG.map((item) => {
                    const owned = isMascotOwned(item.id, ownedMascots, isSuperadmin);
                    const equipped = equippedMascot === item.id;
                    const selected = previewMascotId === item.id;
                    const missing = Math.max(0, item.priceCoins - coinBalance);

                    return (
                      <div
                        key={item.id}
                        onClick={() => setPreviewMascotId(item.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setPreviewMascotId(item.id);
                          }
                        }}
                        className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition-all cursor-pointer ${
                          selected
                            ? 'border-[#0099D6] bg-sky-50/55 ring-2 ring-sky-400/35 shadow-sm'
                            : equipped
                              ? 'border-emerald-300 bg-emerald-50/40'
                              : 'border-slate-200 bg-white hover:border-sky-300'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <MascotArtworkBadge mascotId={item.id} className="h-14 w-14" />
                            <span className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${item.badgeClass}`}>
                              {item.isDefaultFree
                                ? 'Mặc định'
                                : item.isDay7WeeklyReward
                                  ? 'Quà Ngày 7'
                                  : `${item.priceCoins} Xu`}
                            </span>
                          </div>
                          <div>
                            <h4 className="text-xs sm:text-sm font-extrabold text-[#0B2242] leading-snug">
                              {item.name}
                            </h4>
                            <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                              {item.tagline}
                            </p>
                          </div>
                        </div>

                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="pt-1"
                        >
                          {owned ? (
                            <button
                              type="button"
                              disabled={equipped || !onEquipMascot}
                              onClick={() => {
                                setPreviewMascotId(item.id);
                                void onEquipMascot?.(item.id);
                              }}
                              className={`w-full rounded-xl py-2 text-xs font-extrabold transition-colors ${
                                equipped
                                  ? 'bg-emerald-600 text-white cursor-default'
                                  : 'bg-[#0B2242] text-amber-300 hover:bg-[#164E8C] cursor-pointer'
                              }`}
                            >
                              {equipped ? '✓ Đang trang bị' : 'Trang bị góc phải'}
                            </button>
                          ) : isGuest ? (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onRequestSignIn();
                              }}
                              className="w-full rounded-xl border border-slate-300 bg-slate-100 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                            >
                              Đăng nhập để mua
                            </button>
                          ) : missing > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveTab(item.isDay7WeeklyReward ? 'rewards' : 'topup')
                              }
                              className="w-full rounded-xl border border-amber-300 bg-amber-50 py-2 text-xs font-extrabold text-amber-900 hover:bg-amber-100 cursor-pointer"
                            >
                              {item.isDay7WeeklyReward
                                ? 'Nhận ở Ngày 7'
                                : `Thiếu ${missing} Xu`}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === `mascot_${item.id}` || !onUnlockMascot}
                              onClick={() => {
                                setPreviewMascotId(item.id);
                                void handleAction(`mascot_${item.id}`, async () => {
                                  if (!onUnlockMascot) {
                                    return { ok: false, message: 'Chưa kết nối cửa hàng Mascot.' };
                                  }
                                  return onUnlockMascot(item.id);
                                });
                              }}
                              className="w-full inline-flex items-center justify-center gap-1 rounded-xl steam-cta-orange py-2 text-xs font-extrabold text-slate-950 disabled:opacity-60 cursor-pointer"
                            >
                              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                              {busyId === `mascot_${item.id}`
                                ? 'Đang mua...'
                                : `Mua · ${item.priceCoins} Xu`}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {activeTab === 'rewards' && (
            <div className="space-y-5">
              {/* 7-Day Weekly Login Reward Board */}
              {onClaimWeeklyCheckIn && (
                <WeeklyCheckInBoard
                  weeklyCheckIn={weeklyCheckIn}
                  ownedMascots={ownedMascots}
                  equippedMascot={equippedMascot}
                  isGuest={isGuest}
                  onClaimToday={onClaimWeeklyCheckIn}
                  onEquipMascot={onEquipMascot}
                  onOpenMascotStore={() => setActiveTab('mascots')}
                  onRequestSignIn={() => {
                    onClose();
                    onRequestSignIn();
                  }}
                />
              )}

              {isGuest ? (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-center space-y-3">
                  <Gift className="h-8 w-8 text-[#FF8800] mx-auto" aria-hidden="true" />
                  <div className="space-y-1">
                    <h3 className="text-sm font-extrabold text-[#0B2242]">
                      Đăng nhập để Điểm danh 7 ngày, Nhập Mã quà &amp; Nhận Xu Thưởng
                    </h3>
                    <p className="text-xs text-slate-600">
                      Học sinh đăng nhập bằng Mã học sinh do Giáo viên cấp để nhận thưởng Xu hàng ngày và mở khóa Linh vật Mascot 3D.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRequestSignIn();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl steam-cta-orange px-4 py-2 text-xs font-extrabold text-slate-950 cursor-pointer"
                  >
                    Đăng nhập ngay
                  </button>
                </div>
              ) : (
                <>
                  {/* Motivational Missions Grid */}
                  {onClaimMission && (
                    <div className="rounded-2xl border border-sky-200 bg-white p-4 sm:p-5 space-y-3.5 shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-[#0B2242] flex items-center gap-1.5">
                            <Sparkles className="h-4 w-4 text-[#0099D6]" aria-hidden="true" />
                            Nhiệm vụ Rèn luyện &amp; Điểm danh Nhận Xu
                          </h3>
                          <p className="text-xs text-slate-500">
                            Hoàn thành thói quen học tập mỗi ngày &amp; tuần (GMT+7) để nhận Xu thưởng trực tiếp vào ví.
                          </p>
                        </div>
                        <span className="rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-900 tabular-nums">
                          Ví hiện có: {coinBalance.toLocaleString('vi-VN')} Xu
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {COIN_MISSIONS.map((m) => {
                          const periodKey = getMissionPeriodKey(m.id, nowDate);
                          const alreadyClaimed = claimedMissions.includes(periodKey);
                          const eligible =
                            m.id === 'daily_checkin'
                              ? true
                              : m.id === 'daily_exam'
                              ? dailyExamDoneToday
                              : weeklyHighAccuracyDone;
                          return (
                            <div
                              key={m.id}
                              className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                                alreadyClaimed
                                  ? 'border-emerald-200 bg-emerald-50/40'
                                  : 'border-slate-200 bg-slate-50/70'
                              }`}
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10.5px] font-bold text-slate-500 uppercase">
                                    {m.cadenceLabel}
                                  </span>
                                  <span className="rounded-lg bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-900">
                                    +{m.rewardCoins} Xu
                                  </span>
                                </div>
                                <div className="text-xs font-extrabold text-[#0B2242]">
                                  {m.title}
                                </div>
                                <p className="text-[11px] text-slate-600 leading-relaxed">
                                  {m.description}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={
                                  alreadyClaimed || !eligible || busyId === `mission_${m.id}`
                                }
                                onClick={() =>
                                  void handleAction(`mission_${m.id}`, () => onClaimMission(m.id))
                                }
                                className={`w-full rounded-xl py-2 text-xs font-bold transition-colors ${
                                  alreadyClaimed
                                    ? 'bg-emerald-100 text-emerald-800 cursor-default'
                                    : !eligible
                                    ? 'bg-slate-200 text-slate-600 cursor-not-allowed'
                                    : 'steam-cta-orange text-slate-950 cursor-pointer'
                                }`}
                              >
                                {alreadyClaimed
                                  ? '✓ Đã nhận thưởng'
                                  : busyId === `mission_${m.id}`
                                  ? 'Đang nhận...'
                                  : !eligible
                                  ? 'Chưa đạt điều kiện'
                                  : `Nhận +${m.rewardCoins} Xu`}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Gift Codes & Referral Code */}
                  {(onRedeemCode || myReferralCode) && (
                    <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/55 via-white to-sky-50/40 p-4 sm:p-5 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-[#0B2242] flex items-center gap-1.5">
                            <Gift className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                            Mã Quà Tặng &amp; Mã Giới Thiệu (1 lần / tài khoản)
                          </h3>
                          <p className="text-xs text-slate-600">
                            Nhập mã quà tặng sự kiện hoặc mã giới thiệu <code className="font-mono font-bold">REF-...</code> của bạn bè để nhận Xu thưởng.
                          </p>
                        </div>
                        {myReferralCode && (
                          <button
                            type="button"
                            onClick={() => void handleCopyText('my_ref', myReferralCode)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-50 cursor-pointer"
                          >
                            <span>Mã của bạn: <strong className="font-mono">{myReferralCode}</strong></span>
                            {copiedField === 'my_ref' ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </div>

                      {onRedeemCode && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const trimmed = promoCodeInput.trim();
                            if (!trimmed) return;
                            void handleAction('redeem_code', async () => {
                              const res = await onRedeemCode(trimmed);
                              if (res.ok) setPromoCodeInput('');
                              return res;
                            });
                          }}
                          className="flex flex-col sm:flex-row gap-2"
                        >
                          <input
                            type="text"
                            value={promoCodeInput}
                            onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                            placeholder="Nhập mã quà tặng (VD: HKICO2026) hoặc mã REF-..."
                            className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs font-bold uppercase text-slate-900 focus:border-[#0099D6] focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={busyId === 'redeem_code' || promoCodeInput.trim().length < 4}
                            className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            {busyId === 'redeem_code' ? 'Đang kiểm tra...' : 'Áp dụng nhận Xu'}
                          </button>
                        </form>
                      )}

                      {redeemedReferralCode && (
                        <p className="text-[11px] font-semibold text-emerald-800">
                          ✓ Tài khoản đã kích hoạt mã giới thiệu <strong>{redeemedReferralCode}</strong>.
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
