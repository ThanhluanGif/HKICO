import React from 'react';
import {
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { AvatarId, UserRole } from '../types/exam';
import type { HkicoWorkspaceTheme } from '../utils/hkicoTheme';
import { APP_VISUALS } from '../utils/visualAssets';
import { StudentAvatar } from './StudentAvatar';

export type AppTab =
  | 'dashboard'
  | 'knowledge'
  | 'history'
  | 'profile'
  | 'admin';

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  isInExam: boolean;
  isAdmin: boolean;
  role: UserRole;
  userLabel: string;
  accountCode?: string;
  avatarId?: AvatarId;
  workspaceTheme?: HkicoWorkspaceTheme;
  onSignOut: () => void;
}

const ROLE_BADGES: Record<UserRole, { label: string; badgeClass: string }> = {
  student: { label: 'Học sinh', badgeClass: 'bg-sky-50 text-sky-800 border-sky-200' },
  parent: { label: 'Phụ huynh', badgeClass: 'bg-teal-50 text-teal-800 border-teal-200' },
  teacher: { label: 'Giáo viên', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  superadmin: { label: 'Quản trị', badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
};

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  isInExam,
  isAdmin,
  role,
  userLabel,
  accountCode,
  avatarId,
  workspaceTheme,
  onSignOut,
}) => {
  const roleBadge = ROLE_BADGES[role] ?? ROLE_BADGES.student;

  const navItems: Array<{
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> =
    role === 'parent'
      ? [
          { id: 'dashboard', label: 'Tiến độ của con', icon: LayoutDashboard },
          { id: 'profile', label: 'Hồ sơ', icon: UserCircle2 },
        ]
      : [
          ...(isAdmin
            ? [
                {
                  id: 'admin' as AppTab,
                  label: role === 'teacher' ? 'Quản lý lớp' : 'Quản trị',
                  icon: ShieldCheck,
                },
              ]
            : []),
          {
            id: 'dashboard',
            label: isAdmin ? 'Kho đề' : 'Phòng học',
            icon: LayoutDashboard,
          },
          { id: 'knowledge', label: 'Ôn tập', icon: GraduationCap },
          ...(role === 'student'
            ? [{ id: 'history' as AppTab, label: 'Lịch sử', icon: History }]
            : []),
          { id: 'profile', label: 'Hồ sơ', icon: UserCircle2 },
        ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={() => !isInExam && onSelectTab(isAdmin ? 'admin' : 'dashboard')}
          disabled={isInExam}
          className="flex items-center gap-2.5 text-left rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:cursor-default cursor-pointer shrink-0"
        >
          <img
            src={APP_VISUALS.brandLogo.src}
            alt={APP_VISUALS.brandLogo.alt}
            width={40}
            height={32}
            loading="eager"
            className="h-8 w-auto rounded-lg object-contain bg-white"
          />
          <span className="hidden sm:block leading-tight">
            <span className="block text-sm font-extrabold tracking-tight text-[#0B2242]">
              SteamLab TL
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <span>HKICO Arena</span>
              {role === 'student' && workspaceTheme && (
                <span
                  className={`inline-flex items-center rounded border px-1.5 py-0 text-[10px] font-bold ${workspaceTheme.badgeClass}`}
                >
                  {workspaceTheme.groupLabel} · {workspaceTheme.languageLabel}
                </span>
              )}
            </span>
          </span>
        </button>

        {/* Primary Segmented Navigation */}
        {!isInExam && (
          <nav
            className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100/90 p-1"
            aria-label="Điều hướng chính"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs sm:text-[13px] font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0B2242] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-white/80 hover:text-[#0B2242]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* User Profile & Sign Out */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isInExam}
            onClick={() => onSelectTab('profile')}
            className="hidden md:flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:border-slate-300 hover:bg-slate-50 disabled:opacity-70 transition-colors cursor-pointer"
          >
            <StudentAvatar avatarId={avatarId} role={role} size="xs" />
            <div className="leading-tight">
              <div className="text-xs font-bold text-[#0B2242] max-w-[140px] truncate">
                {userLabel}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500">
                {accountCode && <span className="font-mono font-semibold">{accountCode}</span>}
                <span className={`rounded border px-1.5 py-0 font-semibold ${roleBadge.badgeClass}`}>
                  {roleBadge.label}
                </span>
              </div>
            </div>
          </button>

          {!isInExam && (
            <button
              type="button"
              onClick={onSignOut}
              title="Đăng xuất"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
