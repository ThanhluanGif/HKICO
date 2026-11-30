import React from 'react';
import {
  Bell,
  BookOpen,
  History,
  LogOut,
  Play,
  ShieldCheck,
  Trophy,
  UserCircle2,
} from 'lucide-react';
import { StudentAvatar } from './StudentAvatar';
import { APP_VISUALS } from '../utils/visualAssets';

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

interface NavItemConfig {
  id: AppTab;
  label: string;
  compactLabel: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const BASE_NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Kho đề', compactLabel: 'Kho đề', icon: BookOpen },
  { id: 'history', label: 'Lịch sử & Lỗi sai', compactLabel: 'Lịch sử', icon: History },
  { id: 'leaderboard', label: 'Bảng xếp hạng', compactLabel: 'Xếp hạng', icon: Trophy },
  { id: 'reminders', label: 'Nhắc nhở', compactLabel: 'Nhắc nhở', icon: Bell },
  { id: 'profile', label: 'Hồ sơ số', compactLabel: 'Hồ sơ', icon: UserCircle2 },
];

const ADMIN_NAV_ITEM: NavItemConfig = {
  id: 'admin',
  label: 'Quản trị',
  compactLabel: 'Quản trị',
  icon: ShieldCheck,
};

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
  const navItems = isAdmin ? [...BASE_NAV_ITEMS, ADMIN_NAV_ITEM] : BASE_NAV_ITEMS;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/85 bg-white/95 backdrop-blur-md shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 lg:gap-5 px-4 sm:px-6 h-[68px]">
        {/* Zone 1: Brand Identity */}
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          aria-label="SteamLab TL — HKICO Arena (Về Kho đề)"
          className="inline-flex items-center gap-2.5 sm:gap-3 text-left whitespace-nowrap shrink-0 cursor-pointer rounded-xl py-1 group"
        >
          <img
            src={APP_VISUALS.brandLogo.src}
            alt={APP_VISUALS.brandLogo.alt}
            referrerPolicy="no-referrer"
            className="h-10 sm:h-11 w-auto object-contain mix-blend-multiply transition-opacity group-hover:opacity-90"
          />
          <span
            aria-hidden="true"
            className="hidden sm:inline-block h-7 w-px bg-slate-200/90"
          />
          <span className="hidden sm:flex flex-col leading-tight">
            <span className="font-display text-[15px] font-extrabold tracking-tight text-slate-900">
              HKICO Arena
            </span>
            <span className="hidden xl:block text-[11px] font-medium text-slate-500">
              Ôn luyện Olympic Tin học
            </span>
          </span>
        </button>

        {/* Zone 2: Primary Desktop Navigation (Full-height items, zero clipping) */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex h-full items-center justify-center gap-0.5 lg:gap-1"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className="relative h-full inline-flex items-center px-1 cursor-pointer group"
              >
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 lg:px-3 py-2 text-[13px] lg:text-[13.5px] transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50/90 text-blue-700 font-semibold'
                      : 'text-slate-600 font-medium group-hover:text-slate-900 group-hover:bg-slate-100/80'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive
                        ? 'text-blue-700'
                        : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                    aria-hidden={true}
                  />
                  <span className="hidden xl:inline">{item.label}</span>
                  <span className="xl:hidden">{item.compactLabel}</span>
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2.5 bottom-0 h-[2.5px] rounded-t-full bg-blue-700"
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
            className="hidden sm:inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200/85 bg-slate-50/75 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100/90 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <StudentAvatar avatarId={avatarId} size="xs" />
            <span className="max-w-[96px] xl:max-w-[126px] truncate font-semibold text-slate-800">
              {userLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            title={`Đăng xuất (${userLabel})`}
            aria-label={`Đăng xuất ${userLabel}`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 xl:px-3 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span className="hidden xl:inline">Đăng xuất</span>
          </button>

          {!isInExam && (
            <>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block h-5 w-px bg-slate-200/90 mx-0.5"
              />
              <button
                type="button"
                onClick={onPrimaryAction}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 text-xs sm:text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>{hasActiveSession ? 'Tiếp tục làm bài' : 'Thi thử ngay'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Sub-Nav: Clean scrollable pill bar with icons (never squishes 6 Admin tabs) */}
      <nav
        aria-label="Điều hướng di động"
        className="flex md:hidden items-center gap-1 overflow-x-auto no-scrollbar border-t border-slate-100 bg-slate-50/70 px-2.5 py-1.5"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`inline-flex flex-1 min-w-fit shrink-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-white text-blue-700 font-semibold shadow-2xs ring-1 ring-slate-200/80'
                  : 'text-slate-600 font-medium hover:text-slate-900'
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`}
                aria-hidden={true}
              />
              <span>{item.compactLabel}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
