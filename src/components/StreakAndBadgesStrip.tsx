import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Flame, Trophy } from 'lucide-react';
import { StudentStreakAndBadgeSummary } from '../utils/streakAndBadges';
import { BadgeMedalArt } from './AchievementArtwork';

interface StreakAndBadgesStripProps {
  summary: StudentStreakAndBadgeSummary;
  compactTitle?: string;
}

export const StreakAndBadgesStrip: React.FC<StreakAndBadgesStripProps> = ({
  summary,
  compactTitle = 'Chuỗi học tập & 8 Huy hiệu',
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((p) => !p)}
        className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900 tabular-nums">
            <Flame className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            {summary.currentStreakDays} ngày liên tiếp
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800 border border-indigo-200 tabular-nums">
            <Trophy className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            {summary.earnedCount}/8 huy hiệu
          </span>
          <span className="text-xs font-semibold text-slate-600 hidden sm:inline">
            {compactTitle}
          </span>
        </div>

        <div className="flex items-center gap-1 text-xs font-semibold text-slate-500">
          <span>{expanded ? 'Thu gọn' : 'Xem 8 huy hiệu'}</span>
          {expanded ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 p-4 space-y-3.5 bg-[#F6F8FB]/70">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-3">
              <span className="tabular-nums">
                Kỷ lục dài nhất: <strong className="text-[#0B2242]">{summary.longestStreakDays} ngày</strong>
              </span>
              <span className="text-slate-300">|</span>
              <span>
                {summary.studiedToday
                  ? 'Hôm nay đã ghi nhận bài làm.'
                  : summary.isStreakBroken
                  ? 'Chuỗi vừa gián đoạn — làm 1 bài hôm nay để bắt đầu lại!'
                  : 'Hoàn thành 1 bài hôm nay để giữ chuỗi ngày học.'}
              </span>
            </div>

            {summary.recent7Days.length > 0 && (
              <div className="flex items-center gap-1.5" aria-label="7 ngày gần nhất">
                {summary.recent7Days.map((day) => (
                  <span
                    key={day.dayKey}
                    title={`${day.weekdayLabel} (${day.dateShort})`}
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-bold ${
                      day.studied
                        ? 'bg-[#0B2242] text-white'
                        : day.isToday
                        ? 'border border-dashed border-sky-400 bg-sky-50 text-sky-800'
                        : 'bg-white border border-slate-200 text-slate-400'
                    }`}
                  >
                    {day.studied ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      day.weekdayLabel
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {summary.badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-xl border p-3 text-xs transition-colors ${
                  badge.earned
                    ? 'border-amber-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
                    : 'border-slate-200 bg-white/75'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <BadgeMedalArt badgeId={badge.id} earned={badge.earned} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-[#0B2242] leading-snug">{badge.title}</div>
                    <div
                      className={`text-[10px] font-bold ${
                        badge.earned ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {badge.earned ? 'Đã đạt' : badge.progressLabel}
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-slate-600 leading-snug">
                  {badge.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
