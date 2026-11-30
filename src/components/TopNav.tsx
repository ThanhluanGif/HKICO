import React from 'react';
import { LogOut, Play } from 'lucide-react';
import { StudentAvatar } from './StudentAvatar';

export type AppTab =
  | 'dashboard'
  | 'history'
  | 'leaderboard'
  | 'reminders'
  | 'profile'
  | 'admin';

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  hasActiveSession: boolean;
  isInExam: boolean;
  isAdmin: boolean;
  userLabel: string;
  avatarId?: string;
  onPrimaryAction: () => void;
  onSignOut: () => void;
}

const BASE_NAV_ITEMS: Array<{ id: AppTab; label: string; mobileLabel: string }> = [
  { id: 'dashboard', label: 'Kho đề', mobileLabel: 'Kho đề' },
  { id: 'history', label: 'Lịch sử & Lỗi sai', mobileLabel: 'Lịch sử' },
  { id: 'leaderboard', label: 'Bảng xếp hạng', mobileLabel: 'Xếp hạng' },
  { id: 'reminders', label: 'Nhắc nhở', mobileLabel: 'Nhắc nhở' },
  { id: 'profile', label: 'Hồ sơ số', mobileLabel: 'Hồ sơ' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  hasActiveSession,
  isInExam,
  isAdmin,
  userLabel,
  avatarId,
  onPrimaryAction,
  onSignOut,
}) => {
  const navItems = isAdmin
    ? [...BASE_NAV_ITEMS, { id: 'admin' as AppTab, label: 'Quản trị', mobileLabel: 'Quản trị' }]
    : BASE_NAV_ITEMS;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/85 bg-white/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 h-16">
        {/* Zone 1: Brand Identity */}
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer rounded-lg py-1 group"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white font-mono text-xs font-bold tracking-tight shadow-xs transition-colors group-hover:bg-blue-700"
          >
            HK
          </span>
          <span className="font-display text-[17px] font-extrabold tracking-tight text-slate-900">
            HKICO Arena
          </span>
        </button>

        {/* Zone 2: Primary Navigation */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-1 lg:gap-1.5 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative px-3 py-2 rounded-lg text-[13.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-blue-700 font-semibold'
                    : 'text-slate-600 font-medium hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 -bottom-[14px] h-[2.5px] rounded-full bg-blue-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Account Controls & Single Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            title={`Hồ sơ số: ${userLabel}`}
            aria-label={`Mở hồ sơ số của ${userLabel}`}
            className="hidden sm:inline-flex items-center gap-2 rounded-xl px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <StudentAvatar avatarId={avatarId} size="xs" />
            <span className="max-w-[104px] truncate font-semibold text-slate-800">
              {userLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            title={`Đăng xuất (${userLabel})`}
            aria-label={`Đăng xuất ${userLabel}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 sm:px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span className="hidden lg:inline">Đăng xuất</span>
            <span className="lg:hidden">Thoát</span>
          </button>

          {!isInExam && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{hasActiveSession ? 'Tiếp tục làm bài' : 'Thi thử ngay'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile bottom-row sub-nav */}
      <nav
        aria-label="Điều hướng di động"
        className={`grid ${isAdmin ? 'grid-cols-6' : 'grid-cols-5'} md:hidden border-t border-slate-100 bg-white px-1.5 py-1.5 gap-1`}
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-1 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium text-center whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.mobileLabel}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
