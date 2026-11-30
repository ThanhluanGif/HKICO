import React from 'react';
import {
  Bell,
  BookOpen,
  History,
  LogOut,
  MessageSquare,
  Play,
  ShieldCheck,
  Trophy,
  UserCircle2,
} from 'lucide-react';
import { UserRole } from '../types/exam';
import { StudentAvatar } from './StudentAvatar';
import { APP_VISUALS } from '../utils/visualAssets';

export type AppTab =
  | 'dashboard'
  | 'history'
  | 'leaderboard'
  | 'messages'
  | 'reminders'
  | 'profile'
  | 'admin';

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  hasActiveSession: boolean;
  isInExam: boolean;
  isAdmin: boolean;
  role?: UserRole;
  unreadMessagesCount?: number;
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
  { id: 'messages', label: 'Tin nhắn', compactLabel: 'Tin nhắn', icon: MessageSquare },
  { id: 'reminders', label: 'Nhắc nhở', compactLabel: 'Nhắc nhở', icon: Bell },
  { id: 'profile', label: 'Hồ sơ số', compactLabel: 'Hồ sơ', icon: UserCircle2 },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  hasActiveSession,
  isInExam,
  isAdmin,
  role,
  unreadMessagesCount = 0,
  userLabel,
  avatarId,
  onPrimaryAction,
  onSignOut,
}) => {
  const adminNavItem: NavItemConfig = {
    id: 'admin',
    label: role === 'teacher' ? 'Giáo viên' : 'Quản trị',
    compactLabel: role === 'teacher' ? 'Giáo viên' : 'Quản trị',
    icon: ShieldCheck,
  };
  const navItems = isAdmin ? [...BASE_NAV_ITEMS, adminNavItem] : BASE_NAV_ITEMS;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/85 bg-white/95 backdrop-blur-md shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 lg:gap-3 px-4 sm:px-5 h-[68px]">
        {/* Zone 1: Brand Identity */}
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          aria-label="SteamLab TL — HKICO Arena (Về Kho đề)"
          className="inline-flex items-center gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer rounded-xl py-1 group"
        >
          <img
            src={APP_VISUALS.brandLogo.src}
            alt={APP_VISUALS.brandLogo.alt}
            referrerPolicy="no-referrer"
            className="h-9 sm:h-10 w-auto object-contain mix-blend-multiply transition-opacity group-hover:opacity-90"
          />
          <span
            aria-hidden="true"
            className="hidden sm:inline-block h-6 w-px bg-slate-200/90"
          />
          <span className="hidden sm:flex flex-col leading-tight">
            <span className="font-display text-[14px] font-extrabold tracking-tight text-slate-900">
              HKICO Arena
            </span>
            <span className="hidden 2xl:block text-[11px] font-medium text-slate-500">
              Ôn luyện Olympic Tin học
            </span>
          </span>
        </button>

        {/* Zone 2: Primary Desktop Navigation */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex h-full min-w-0 items-center justify-center gap-0.5 overflow-x-auto no-scrollbar"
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
                className="relative h-full inline-flex items-center px-0.5 cursor-pointer group shrink-0"
              >
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 lg:px-2.5 py-2 text-[12.5px] lg:text-[13px] transition-colors whitespace-nowrap ${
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
                  <span className="hidden 2xl:inline">{item.label}</span>
                  <span className="2xl:hidden">{item.compactLabel}</span>
                  {item.id === 'messages' && unreadMessagesCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums">
                      {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                    </span>
                  )}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-t-full bg-blue-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Account Controls & Single Primary CTA */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            title={`Hồ sơ số: ${userLabel}`}
            aria-label={`Mở hồ sơ số của ${userLabel}`}
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/85 bg-slate-50/75 px-2 text-xs font-medium text-slate-700 hover:bg-slate-100/90 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <StudentAvatar avatarId={avatarId} size="xs" />
            <span className="max-w-[84px] 2xl:max-w-[120px] truncate font-semibold text-slate-800">
              {userLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            title={`Đăng xuất (${userLabel})`}
            aria-label={`Đăng xuất ${userLabel}`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span className="hidden 2xl:inline">Đăng xuất</span>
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
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-700 px-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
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
              {item.id === 'messages' && unreadMessagesCount > 0 && (
                <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums">
                  {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
