import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Gift,
  History,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  AttemptReviewDoc,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  OptionLetter,
  Question,
  UserAccountDoc,
} from '../types/exam';
import { loadCompletedLabIds } from '../utils/codingLabEngine';
import {
  computeEarnedStudentXu,
  loadStudentRewardWallet,
  redeemStudentReward,
  saveStudentRewardWallet,
  StudentVirtualWalletState,
  VIRTUAL_REWARD_ITEMS,
} from '../utils/roleHubLogic';
import { evaluateStudentStreakAndBadges } from '../utils/streakAndBadges';
import { evaluateMascotTier } from '../utils/studentJourney';
import { HistoryView } from './HistoryView';
import { StreakAndBadgesStrip } from './StreakAndBadgesStrip';
import { SttlMascot } from './SttlMascot';
import { StudentProgressChart } from './StudentProgressChart';

interface StudentAchievementsViewProps {
  currentUser: UserAccountDoc;
  attempts: ExamAttempt[];
  exams: ExamPaper[];
  questionsMap: Map<string, Question>;
  allowedSubjects: CourseSubject[];
  selectedSubject: CourseSubject;
  wallet?: StudentVirtualWalletState;
  attemptReviews?: AttemptReviewDoc[];
  onWalletChange?: (next: StudentVirtualWalletState) => Promise<void> | void;
  onInspectAttempt: (attempt: ExamAttempt) => void;
  onDeleteAttempt: (attemptId: string) => void;
  onDrillMistakes: (questionIds: string[], label: string) => void;
  onGoToArena: () => void;
  onAskChatbotAboutQuestion?: (payload: {
    question: Question;
    selectedOption: OptionLetter | null;
    askMode?: 'why_wrong' | 'step_by_step' | 'similar_example' | 'explain_more';
  }) => void;
}

type AchievementsSubTab = 'rewards' | 'badges' | 'history';

export const StudentAchievementsView: React.FC<StudentAchievementsViewProps> = ({
  currentUser,
  attempts,
  exams,
  questionsMap,
  allowedSubjects,
  selectedSubject,
  wallet: walletProp,
  attemptReviews = [],
  onWalletChange,
  onInspectAttempt,
  onDeleteAttempt,
  onDrillMistakes,
  onGoToArena,
  onAskChatbotAboutQuestion,
}) => {
  const [subTab, setSubTab] = useState<AchievementsSubTab>('rewards');
  const [localWallet, setLocalWallet] = useState<StudentVirtualWalletState>(() =>
    walletProp ?? loadStudentRewardWallet(currentUser.uid)
  );
  const wallet = walletProp ?? localWallet;
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const streakSummary = useMemo(
    () => evaluateStudentStreakAndBadges(attempts),
    [attempts]
  );

  const mascotTier = useMemo(() => evaluateMascotTier(attempts), [attempts]);

  const completedLabCount = useMemo(
    () => loadCompletedLabIds(currentUser.uid).length,
    [currentUser.uid]
  );

  const totalEarnedXu = useMemo(
    () =>
      computeEarnedStudentXu({
        attempts,
        streakDays: streakSummary.currentStreakDays,
        completedLabCount,
        claimedQuestCount: wallet.claimedQuestDates?.length ?? 0,
      }),
    [attempts, streakSummary.currentStreakDays, completedLabCount, wallet.claimedQuestDates]
  );

  const availableXu = Math.max(0, totalEarnedXu - wallet.spentXu);

  const commitWallet = (next: StudentVirtualWalletState) => {
    setLocalWallet(next);
    saveStudentRewardWallet(currentUser.uid, next);
    void onWalletChange?.(next);
  };

  const handleRedeem = (itemId: string) => {
    const res = redeemStudentReward({
      wallet,
      totalEarnedXu,
      itemId,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.errorVi });
      return;
    }
    commitWallet(res.wallet);
    const item = VIRTUAL_REWARD_ITEMS.find((i) => i.id === itemId);
    setFeedback({
      type: 'ok',
      text: `Đã đổi thành công "${item?.name ?? 'vật phẩm'}" và đồng bộ trang bị lên tài khoản!`,
    });
  };

  const handleEquip = (itemId: string, category: 'title' | 'frame' | 'badge') => {
    if (category === 'badge') return;
    const next: StudentVirtualWalletState = {
      ...wallet,
      equippedTitleId:
        category === 'title'
          ? wallet.equippedTitleId === itemId
            ? null
            : itemId
          : wallet.equippedTitleId,
      equippedFrameId:
        category === 'frame'
          ? wallet.equippedFrameId === itemId
            ? null
            : itemId
          : wallet.equippedFrameId,
    };
    commitWallet(next);
    setFeedback({
      type: 'ok',
      text: 'Đã lưu trang bị — hiển thị đồng bộ trên Trang chủ, Đấu trường và Hồ sơ.',
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-6">
      {/* Header Banner with Mascot + Xu Wallet */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <SttlMascot variant={mascotTier.variant} size="lg" animate={false} />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-0.5 text-xs font-bold text-amber-800">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                Cấp {mascotTier.tier}/5 · {mascotTier.title}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B2242]">
                Thành tích &amp; Phần thưởng ảo
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
                {mascotTier.nextHint}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-center min-w-[110px]">
              <div className="flex items-center justify-center gap-1 font-mono text-2xl font-extrabold text-amber-700 tabular-nums">
                <Coins className="h-5 w-5" aria-hidden="true" />
                {availableXu}
              </div>
              <div className="text-[11px] font-bold text-amber-900">Xu đổi thưởng</div>
            </div>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-center min-w-[110px]">
              <div className="font-mono text-2xl font-extrabold text-indigo-800 tabular-nums">
                {streakSummary.earnedCount}/8
              </div>
              <div className="text-[11px] font-bold text-indigo-900">Huy hiệu đạt</div>
            </div>
          </div>
        </div>

        {/* Sub-tab Switcher */}
        <div
          role="tablist"
          aria-label="Khu vực Thành tích"
          className="mt-5 flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'rewards'}
            onClick={() => setSubTab('rewards')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              subTab === 'rewards'
                ? 'bg-[#0B2242] text-white'
                : 'text-slate-600 hover:text-[#0B2242]'
            }`}
          >
            <Gift className="h-4 w-4" aria-hidden="true" />
            Kho Phần thưởng ảo ({wallet.ownedIds.length}/{VIRTUAL_REWARD_ITEMS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'badges'}
            onClick={() => setSubTab('badges')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              subTab === 'badges'
                ? 'bg-[#0B2242] text-white'
                : 'text-slate-600 hover:text-[#0B2242]'
            }`}
          >
            <Award className="h-4 w-4" aria-hidden="true" />
            Huy hiệu &amp; Chuỗi ngày
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'history'}
            onClick={() => setSubTab('history')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              subTab === 'history'
                ? 'bg-[#0B2242] text-white'
                : 'text-slate-600 hover:text-[#0B2242]'
            }`}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            Lịch sử điểm ({attempts.length})
          </button>
        </div>
      </section>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-semibold ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* TAB 1: VIRTUAL REWARDS SHOP */}
      {subTab === 'rewards' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-sky-900 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-sky-600 shrink-0" aria-hidden="true" />
              Cách kiếm Xu: <strong>+10–20 Xu</strong> mỗi bài thi · <strong>+8 Xu</strong> mỗi bài Code Lab · <strong>+5 Xu</strong> mỗi ngày giữ chuỗi.
            </span>
            <span className="font-mono font-bold tabular-nums">
              Tổng tích lũy: {totalEarnedXu} Xu
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {VIRTUAL_REWARD_ITEMS.map((item) => {
              const owned = wallet.ownedIds.includes(item.id);
              const isEquipped =
                wallet.equippedTitleId === item.id || wallet.equippedFrameId === item.id;
              const canAfford = availableXu >= item.costXu;

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border text-2xl ${item.accentClass}`}
                      >
                        {item.icon}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                        {item.category === 'title'
                          ? 'Danh hiệu'
                          : item.category === 'frame'
                          ? 'Khung Avatar'
                          : 'Huy hiệu'}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-[#0B2242]">{item.name}</h3>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-extrabold text-amber-700 tabular-nums">
                      <Coins className="h-4 w-4" aria-hidden="true" />
                      {item.costXu} Xu
                    </span>

                    {owned ? (
                      item.category === 'badge' ? (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-700">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Đã sở hữu
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEquip(item.id, item.category)}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                            isEquipped
                              ? 'bg-emerald-600 text-white'
                              : 'border border-slate-200 bg-white text-[#0B2242] hover:bg-slate-50'
                          }`}
                        >
                          {isEquipped ? 'Đang dùng' : 'Trang bị'}
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRedeem(item.id)}
                        disabled={!canAfford}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                          canAfford
                            ? 'bg-[#0B2242] hover:bg-[#13427A] text-white cursor-pointer'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? 'Đổi ngay' : `Thiếu ${item.costXu - availableXu} Xu`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: STREAK & 8 BADGES */}
      {subTab === 'badges' && (
        <div className="space-y-4">
          <StreakAndBadgesStrip
            summary={streakSummary}
            compactTitle="Toàn bộ 8 huy hiệu chăm chỉ & vượt khó HKICO"
          />

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {streakSummary.badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-2xl border p-4 space-y-2 ${
                  badge.earned
                    ? 'border-amber-200 bg-white'
                    : 'border-slate-200 bg-slate-50 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xl leading-none">{badge.emoji}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      badge.earned
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {badge.earned ? 'Đã đạt' : 'Chưa mở'}
                  </span>
                </div>
                <div className="text-sm font-extrabold text-[#0B2242]">{badge.title}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{badge.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SCORE CHART & FULL ATTEMPT HISTORY */}
      {subTab === 'history' && (
        <div className="space-y-6">
          {attemptReviews.length > 0 && (
            <section className="rounded-2xl border border-sky-200 bg-sky-50/50 p-5 space-y-2.5">
              <h2 className="text-sm font-extrabold text-[#0B2242]">
                Nhận xét gần đây từ Thầy/Cô ({attemptReviews.length})
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {attemptReviews.slice(0, 4).map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-sky-200 bg-white p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold text-[#0B2242]">
                      <span className="truncate">{rev.examTitle}</span>
                      <span className="text-[10px] text-slate-500 shrink-0">
                        {rev.teacherName}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
          <StudentProgressChart
            attempts={attempts}
            selectedSubject={selectedSubject}
            canSwitchAllSubjects={allowedSubjects.length > 1}
            onStartPractice={onGoToArena}
          />
          <HistoryView
            attempts={attempts}
            exams={exams}
            questionsMap={questionsMap}
            allowedSubjects={allowedSubjects}
            initialSubject={selectedSubject}
            onInspectAttempt={onInspectAttempt}
            onDeleteAttempt={onDeleteAttempt}
            onDrillMistakes={onDrillMistakes}
            onGoToExams={onGoToArena}
            onAskChatbotAboutQuestion={onAskChatbotAboutQuestion}
          />
        </div>
      )}
    </div>
  );
};
