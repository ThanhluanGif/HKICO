import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Flame, Trophy } from 'lucide-react';
import { StudentStreakAndBadgeSummary } from '../utils/streakAndBadges';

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
        className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 cursor-pointer"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
            <Flame className="h-3.5 w-3.5 text-amber-600" />
            {summary.currentStreakDays} ngày liên tiếp
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-200">
            <Trophy className="h-3.5 w-3.5 text-indigo-600" />
            {summary.earnedCount}/8 huy hiệu
          </span>
          <span className="text-xs font-semibold text-slate-600 hidden sm:inline">
            {compactTitle}
          </span>
        </div>

        <div className="flex items-center gap-1 text-xs font-semibold text-slate-500">
          <span>{expanded ? 'Thu gọn' : 'Xem 8 huy hiệu'}</span>
          {expanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 p-4 space-y-3 bg-slate-50/50">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              Kỷ lục dài nhất: <strong>{summary.longestStreakDays} ngày</strong>
            </span>
            <span>
              {summary.studiedToday
                ? 'Hôm nay đã ghi nhận bài làm.'
                : summary.isStreakBroken
                ? 'Chuỗi vừa gián đoạn — làm 1 bài hôm nay để bắt đầu lại!'
                : 'Hoàn thành 1 bài hôm nay để giữ chuỗi ngày học.'}
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {summary.badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-xl border p-3 text-xs transition-opacity ${
                  badge.earned
                    ? 'border-amber-200 bg-white shadow-2xs'
                    : 'border-slate-200 bg-slate-100/70 opacity-60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xl leading-none">{badge.emoji}</span>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{badge.title}</div>
                    <div className="text-[10px] font-semibold text-amber-700">
                      {badge.earned ? 'Đã đạt' : 'Chưa mở khóa'}
                    </div>
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-600 leading-snug">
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
