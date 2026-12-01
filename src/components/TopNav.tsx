import React from 'react';
import {
  Bell,
  BookOpen,
  Crown,
  GraduationCap,
  History,
  LogOut,
  MessageSquare,
  Play,
  ShieldCheck,
  Sparkles,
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
  pendingApprovalsCount?: number;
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

const ROLE_PILL_META: Record<
  UserRole,
  { label: string; className: string; icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }> }
> = {
  superadmin: {
    label: 'Superadmin',
    className: 'bg-slate-900 text-amber-300 border-slate-800',
    icon: Crown,
  },
  teacher: {
    label: 'Giáo viên',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: GraduationCap,
  },
  student: {
    label: 'Thí sinh',
    className: 'bg-blue-50 text-blue-800 border-blue-200',
    icon: Sparkles,
  },
};

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  hasActiveSession,
  isInExam,
  isAdmin,
  role = 'student',
  unreadMessagesCount = 0,
  pendingApprovalsCount = 0,
  userLabel,
  avatarId,
  onPrimaryAction,
  onSignOut,
}) => {
  const profileLabel =
    role === 'superadmin'
      ? 'Hồ sơ Quản trị'
      : role === 'teacher'
      ? 'Hồ sơ Giáo viên'
      : 'Hồ sơ Thí sinh';

  const baseNavItems: NavItemConfig[] = [
    { id: 'dashboard', label: 'Kho đề thi', compactLabel: 'Kho đề', icon: BookOpen },
    { id: 'history', label: 'Lịch sử & Lỗi sai', compactLabel: 'Lịch sử', icon: History },
    { id: 'leaderboard', label: 'Bảng xếp hạng', compactLabel: 'Xếp hạng', icon: Trophy },
    { id: 'messages', label: 'Tin nhắn', compactLabel: 'Tin nhắn', icon: MessageSquare },
    { id: 'reminders', label: 'Lịch ôn tập', compactLabel: 'Nhắc nhở', icon: Bell },
    { id: 'profile', label: profileLabel, compactLabel: 'Hồ sơ', icon: UserCircle2 },
  ];

  const adminNavItem: NavItemConfig = {
    id: 'admin',
    label: role === 'teacher' ? 'Quản lý Lớp & HS' : 'Quản trị Hệ thống',
    compactLabel: role === 'teacher' ? 'Lớp & HS' : 'Quản trị',
    icon: ShieldCheck,
  };

  const navItems = isAdmin ? [...baseNavItems, adminNavItem] : baseNavItems;
  const roleMeta = ROLE_PILL_META[role] ?? ROLE_PILL_META.student;
  const RoleIcon = roleMeta.icon;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-[0_1px_4px_rgba(11,21,40,0.04)]">
      {/* Tier 1: Brand Identity + Role Status + Account Chip + Primary Exam CTA */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 h-[60px]">
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          aria-label="SteamLab TL — HKICO Arena (Về Kho đề thi)"
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer rounded-xl py-1 transition-opacity hover:opacity-90"
        >
          <img
            src={APP_VISUALS.brandLogo.src}
            alt={APP_VISUALS.brandLogo.alt}
            width={112}
            height={40}
            referrerPolicy="no-referrer"
            className="h-9 sm:h-10 w-auto object-contain mix-blend-multiply"
          />
          <span
            aria-hidden="true"
            className="hidden sm:inline-block h-6 w-px bg-slate-200"
          />
          <span className="hidden sm:flex flex-col leading-tight">
            <span className="font-display text-[15px] font-extrabold tracking-tight text-slate-900">
              HKICO Arena
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              Đấu trường Olympic Tin học
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${roleMeta.className}`}
          >
            <RoleIcon className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
            <span>{roleMeta.label}</span>
          </span>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            title={`${profileLabel}: ${userLabel}`}
            aria-label={`Mở ${profileLabel} của ${userLabel}`}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/80 pl-1.5 pr-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <StudentAvatar avatarId={avatarId} role={role} size="xs" />
            <span className="hidden sm:inline max-w-[135px] truncate font-semibold text-slate-800">
              {userLabel}
            </span>
          </button>

          {!isInExam && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-700 px-3 sm:px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{hasActiveSession ? 'Tiếp tục làm bài' : 'Thi thử ngay'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSignOut}
            title={`Đăng xuất (${userLabel})`}
            aria-label={`Đăng xuất ${userLabel}`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 sm:px-3 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span className="hidden sm:inline">Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Tier 2: Full-width Symmetrically Aligned Menubar across ALL Functions */}
      <div className="border-t border-slate-200/80 bg-slate-50/90">
        <nav
          aria-label="Thanh menu chức năng chính"
          className="mx-auto max-w-7xl px-3 sm:px-6 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar lg:grid lg:grid-flow-col lg:auto-cols-fr lg:gap-1.5"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            const badgeCount =
              item.id === 'messages'
                ? unreadMessagesCount
                : item.id === 'admin' && role === 'superadmin'
                ? pendingApprovalsCount
                : 0;

            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg px-3 lg:px-2.5 text-[12.5px] xl:text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-blue-700 font-semibold shadow-xs ring-1 ring-slate-200/95'
                    : 'text-slate-600 font-medium hover:bg-white/75 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-blue-700' : 'text-slate-400'
                  }`}
                  aria-hidden={true}
                />
                <span className="hidden md:inline">{item.label}</span>
                <span className="md:hidden">{item.compactLabel}</span>
                {badgeCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums ${
                      item.id === 'admin' ? 'bg-amber-600' : 'bg-rose-600'
                    }`}
                  >
                    {badgeCount > 9 ? '9+' : badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
