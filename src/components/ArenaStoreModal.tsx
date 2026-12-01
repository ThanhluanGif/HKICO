import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Bot,
  CheckCircle2,
  Coins,
  Crown,
  Lock,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { AvatarId, CourseSubject, SUBJECT_INFO, UserRole } from '../types/exam';
import {
  AI_PRO_PACK_OFFERS,
  COIN_TOPUP_PACKAGES,
  COURSE_UNLOCK_OFFERS,
  EXCLUSIVE_3D_AVATAR_OFFERS,
  formatVnd,
  isAvatarUnlocked,
} from '../utils/monetization';
import { StudentAvatar } from './StudentAvatar';
import { BotMascot3D } from './BotMascot3D';

export type StoreTabId = 'courses' | 'avatars' | 'topup';

interface ArenaStoreModalProps {
  isOpen: boolean;
  initialTab?: StoreTabId;
  onClose: () => void;
  isGuest: boolean;
  role: UserRole;
  coinBalance: number;
  aiProCredits: number;
  currentAvatarId?: AvatarId;
  allowedSubjects: CourseSubject[];
  unlockedSubjects: CourseSubject[];
  unlockedAvatars: AvatarId[];
  onUnlockSubject: (subject: CourseSubject) => Promise<{ ok: boolean; message: string }>;
  onUnlockAvatar: (avatarId: AvatarId) => Promise<{ ok: boolean; message: string }>;
  onEquipAvatar: (avatarId: AvatarId) => Promise<void>;
  onBuyAiProPack: (packId: string) => Promise<{ ok: boolean; message: string }>;
  onTopUpPackage: (packageId: string) => Promise<{ ok: boolean; message: string }>;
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
  unlockedSubjects,
  unlockedAvatars,
  onUnlockSubject,
  onUnlockAvatar,
  onEquipAvatar,
  onBuyAiProPack,
  onTopUpPackage,
  onRequestSignIn,
}) => {
  const [activeTab, setActiveTab] = useState<StoreTabId>(initialTab);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pendingTopUpId, setPendingTopUpId] = useState<string | null>(null);

  if (!isOpen) return null;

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
        className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 px-5 sm:px-6 py-4 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-amber-400/15 border border-amber-400/35 p-2">
              <Crown className="h-6 w-6 text-amber-300" aria-hidden="true" />
            </div>
            <div>
              <h2 id="arena-store-title" className="text-base sm:text-lg font-extrabold tracking-tight">
                HKICO Xu & Cửa hàng 3D
              </h2>
              <p className="text-xs text-slate-300">
                {isGuest
                  ? 'Đang ở chế độ Khách · Đăng nhập Học sinh hoặc Giáo viên để tích Xu & mở khóa'
                  : 'Dùng Xu thưởng từ luyện đề hoặc nạp Xu để mở khóa Môn học, AI Tutor Pro và Avatar 3D'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400/15 border border-amber-300/35 px-3 py-1.5 text-xs font-extrabold text-amber-200">
              <Coins className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>{coinBalance.toLocaleString('vi-VN')} Xu</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400/15 border border-sky-300/35 px-3 py-1.5 text-xs font-bold text-sky-200">
              <Bot className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <span>{aiProCredits} lượt AI Pro</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa hàng Xu"
              className="rounded-xl p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-slate-200 bg-slate-50/90 px-5 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'courses', label: 'Mở khóa Môn học', icon: BookOpen },
                { id: 'avatars', label: 'Bộ sưu tập Avatar 3D', icon: Sparkles },
                { id: 'topup', label: 'Nạp Xu & AI Tutor Pro', icon: Wallet },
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
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {tab.label}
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              Đăng nhập ngay để lưu Xu
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-50/40">
          {feedback && (
            <div
              role="status"
              className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold flex items-center gap-2 ${
                feedback.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{feedback.text}</span>
            </div>
          )}

          {activeTab === 'courses' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-blue-200/80 bg-blue-50/60 p-4 flex items-center gap-3 text-xs sm:text-sm text-blue-900">
                <ShieldCheck className="h-5 w-5 text-blue-700 shrink-0" aria-hidden="true" />
                <div>
                  Hoàn thành bài thi thử & luyện chuyên đề giúp bạn kiếm thêm <strong>+15 đến +70 Xu</strong> mỗi lượt. Khi đủ Xu, bạn có thể tự mở rộng sang cả Scratch, Blockly và Python!
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {COURSE_UNLOCK_OFFERS.map((offer) => {
                  const info = SUBJECT_INFO[offer.subject];
                  const owned =
                    !isGuest &&
                    (allowedSubjects.includes(offer.subject) ||
                      unlockedSubjects.includes(offer.subject));
                  return (
                    <div
                      key={offer.subject}
                      className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                        owned
                          ? 'border-emerald-300 bg-emerald-50/40'
                          : 'border-slate-200 bg-white hover:border-blue-300 shadow-xs'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                            {info.label}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                              owned
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {owned ? 'Đã mở khóa' : `${offer.priceCoins} Xu`}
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
                      </div>

                      {owned ? (
                        <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600/10 py-2.5 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Đã sẵn sàng trên tài khoản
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
                          Đăng nhập để mở khóa
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === `course_${offer.subject}`}
                          onClick={() =>
                            void handleAction(`course_${offer.subject}`, () =>
                              onUnlockSubject(offer.subject)
                            )
                          }
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
                        >
                          <Coins className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                          {busyId === `course_${offer.subject}`
                            ? 'Đang mở khóa...'
                            : `Mở khóa với ${offer.priceCoins} Xu`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'avatars' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {EXCLUSIVE_3D_AVATAR_OFFERS.map((avatar) => {
                const owned = isAvatarUnlocked(avatar.id, unlockedAvatars, role);
                const equipped = currentAvatarId === avatar.id;
                return (
                  <div
                    key={avatar.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-all ${
                      equipped
                        ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20'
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
                          className={`inline-block rounded-full bg-gradient-to-r ${avatar.accentGradient} px-2 py-0.5 text-[10px] font-extrabold text-white`}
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
                          : `Mở khóa ${avatar.priceCoins} Xu`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'topup' && (
            <div className="space-y-6">
              {/* AI Pro Packs */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <BotMascot3D size="sm" mood="happy" />
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Đổi Xu lấy lượt AI Tutor Pro (Phân tích đề kèm hình ảnh)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Đảm bảo duy trì máy chủ AI Gemini Pro cho học viên khi luyện tập chuyên sâu.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {AI_PRO_PACK_OFFERS.map((pack) => (
                    <div
                      key={pack.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                          {pack.title}
                        </div>
                        <p className="text-[11px] text-slate-600">{pack.note}</p>
                      </div>
                      <button
                        type="button"
                        disabled={isGuest || busyId === pack.id}
                        onClick={() =>
                          void handleAction(pack.id, () => onBuyAiProPack(pack.id))
                        }
                        className="shrink-0 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                      >
                        {pack.priceCoins} Xu
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Coin Top-Up Tiers */}
              <div className="space-y-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Nạp Xu HKICO nâng cấp tài khoản (Try-Free → Toàn diện)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Chọn gói Xu phù hợp. Sau khi xác nhận thanh toán VietQR / chuyển khoản học viện, Xu sẽ cộng trực tiếp vào tài khoản học viên.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {COIN_TOPUP_PACKAGES.map((pkg) => {
                    const isConfirming = pendingTopUpId === pkg.id;
                    return (
                      <div
                        key={pkg.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4 shadow-xs"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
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
                        ) : isConfirming ? (
                          <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
                            <p className="font-bold">
                              Xác nhận kích hoạt {pkg.coins + pkg.bonusCoins} Xu ({formatVnd(pkg.priceVnd)})?
                            </p>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={busyId === pkg.id}
                                onClick={async () => {
                                  await handleAction(pkg.id, () => onTopUpPackage(pkg.id));
                                  setPendingTopUpId(null);
                                }}
                                className="flex-1 rounded-lg bg-amber-500 py-1.5 font-extrabold text-slate-950 hover:bg-amber-400 cursor-pointer"
                              >
                                Kích hoạt ngay
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingTopUpId(null)}
                                className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-600 cursor-pointer"
                              >
                                Hủy
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingTopUpId(pkg.id)}
                            className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            Chọn {pkg.title}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
