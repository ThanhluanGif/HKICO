import React from 'react';
import {
  BookOpen,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { AvatarId, UserRole } from '../types/exam';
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
  onSignOut: () => void;
}

const ROLE_BADGES: Record<UserRole, { label: string; badgeClass: string }> = {
  student: { label: 'Học sinh', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  parent: { label: 'Phụ huynh', badgeClass: 'bg-teal-50 text-teal-700 border-teal-200' },
  teacher: { label: 'Giáo viên', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  superadmin: { label: 'Admin', badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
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
          { id: 'dashboard', label: 'Kết quả của con', icon: LayoutDashboard },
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
            label: isAdmin ? 'Kho đề' : 'Làm đề',
            icon: LayoutDashboard,
          },
          { id: 'knowledge', label: 'Ôn tập', icon: GraduationCap },
          ...(role === 'student'
            ? [{ id: 'history' as AppTab, label: 'Lịch sử', icon: History }]
            : []),
          { id: 'profile', label: 'Hồ sơ', icon: UserCircle2 },
        ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <button
          type="button"
          onClick={() => !isInExam && onSelectTab(isAdmin ? 'admin' : 'dashboard')}
          disabled={isInExam}
          className="flex items-center gap-2.5 text-left disabled:cursor-default cursor-pointer"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
            <BookOpen className="h-5 w-5" />
          </span>
          <span className="hidden sm:block">
            <span className="block text-sm font-bold text-slate-900 leading-tight">
              HKICO Arena
            </span>
            <span className="block text-[11px] text-slate-500 leading-tight">
              Làm đề &amp; Ôn tập
            </span>
          </span>
        </button>

        {!isInExam && (
          <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Điều hướng chính">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isInExam}
            onClick={() => onSelectTab('profile')}
            className="hidden md:flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-left hover:bg-slate-100 disabled:opacity-70 cursor-pointer"
          >
            <StudentAvatar avatarId={avatarId} role={role} size="xs" />
            <div className="leading-tight">
              <div className="text-xs font-semibold text-slate-800 max-w-[140px] truncate">
                {userLabel}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                {accountCode && <span className="font-mono">{accountCode}</span>}
                <span className={`rounded px-1 border ${roleBadge.badgeClass}`}>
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Thoát</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
