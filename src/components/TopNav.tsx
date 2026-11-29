import React from 'react';
import { LogOut } from 'lucide-react';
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
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 h-16">
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
        >
          HKICO Blockly
        </button>

        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-4 lg:gap-5 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'text-blue-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-blue-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            title={`Hồ sơ số: ${userLabel}`}
            aria-label={`Mở hồ sơ số của ${userLabel}`}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <StudentAvatar avatarId={avatarId} size="xs" />
            <span className="max-w-[110px] truncate">{userLabel}</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            title={`Đăng xuất (${userLabel})`}
            aria-label={`Đăng xuất ${userLabel}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Đăng xuất</span>
          </button>

          {!isInExam && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="rounded-lg bg-blue-700 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              {hasActiveSession ? 'Tiếp tục làm bài' : 'Thi thử ngay'}
            </button>
          )}
        </div>
      </div>

      {/* Mobile bottom-row sub-nav */}
      <nav
        aria-label="Điều hướng di động"
        className={`grid ${isAdmin ? 'grid-cols-6' : 'grid-cols-5'} md:hidden border-t border-slate-100 px-1.5 py-1.5 gap-1`}
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-1 py-1.5 rounded-md text-[11px] sm:text-xs font-medium text-center whitespace-nowrap cursor-pointer ${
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
