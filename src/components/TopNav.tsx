import React, { useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  MessageSquare,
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
  | 'messages'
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
  spacedReviewDueCount?: number;
  assignedCount?: number;
  unreadMessagesCount?: number;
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
  spacedReviewDueCount = 0,
  assignedCount = 0,
  unreadMessagesCount = 0,
  onSignOut,
}) => {
  const mobileNavRef = useRef<HTMLDivElement | null>(null);
  const roleBadge = ROLE_BADGES[role] ?? ROLE_BADGES.student;

  const messagesHint =
    role === 'parent'
      ? 'Giáo viên & Con'
      : role === 'teacher'
      ? 'Học sinh & Phụ huynh'
      : role === 'superadmin'
      ? 'Hỗ trợ các vai trò'
      : 'Giáo viên & Gia đình';

  const navItems: Array<{
    id: AppTab;
    label: string;
    hint: string;
    badge?: number;
    icon: React.ComponentType<{ className?: string }>;
  }> =
    role === 'parent'
      ? [
          {
            id: 'dashboard',
            label: 'Tiến độ của con',
            hint: 'Báo cáo & Kỹ năng',
            icon: LayoutDashboard,
          },
          {
            id: 'messages',
            label: 'Tin nhắn',
            hint: messagesHint,
            badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
            icon: MessageSquare,
          },
          {
            id: 'profile',
            label: 'Hồ sơ',
            hint: 'Tài khoản & Mật khẩu',
            icon: UserCircle2,
          },
        ]
      : [
          ...(isAdmin
            ? [
                {
                  id: 'admin' as AppTab,
                  label: role === 'teacher' ? 'Quản lý lớp' : 'Quản trị',
                  hint: role === 'teacher' ? 'Lớp học & Giao đề' : 'Hệ thống & Học viên',
                  icon: ShieldCheck,
                },
              ]
            : []),
          {
            id: 'dashboard',
            label: isAdmin ? 'Kho đề' : 'Làm đề',
            hint: isAdmin ? '35 đề chuẩn HKICO' : 'Kho đề & Bài giao',
            badge:
              !isAdmin && (spacedReviewDueCount > 0 || assignedCount > 0)
                ? spacedReviewDueCount + assignedCount
                : undefined,
            icon: LayoutDashboard,
          },
          {
            id: 'knowledge',
            label: 'Ôn tập',
            hint: 'Bài giảng & Code Lab',
            icon: GraduationCap,
          },
          {
            id: 'messages',
            label: 'Tin nhắn',
            hint: messagesHint,
            badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
            icon: MessageSquare,
          },
          ...(role === 'student'
            ? [
                {
                  id: 'history' as AppTab,
                  label: 'Lịch sử',
                  hint: 'Bài làm & Câu sai',
                  icon: History,
                },
              ]
            : []),
          {
            id: 'profile',
            label: 'Hồ sơ',
            hint: 'Thông tin & Mật khẩu',
            icon: UserCircle2,
          },
        ];

  const scrollMobileTabs = (direction: -1 | 1) => {
    mobileNavRef.current?.scrollBy({
      left: direction * 180,
      behavior: 'smooth',
    });
  };

  // Distraction-free compact bar during an active exam
  if (isInExam) {
    return (
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src={APP_VISUALS.brandLogo.src}
              alt={APP_VISUALS.brandLogo.alt}
              width={36}
              height={28}
              loading="eager"
              className="h-7 w-auto rounded-md object-contain bg-white"
            />
            <span className="text-sm font-extrabold text-[#0B2242]">
              SteamLab TL · Phòng thi HKICO
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <StudentAvatar avatarId={avatarId} role={role} size="xs" />
            <span className="font-semibold text-[#0B2242] max-w-[140px] truncate">
              {userLabel}
            </span>
          </div>
        </div>
      </header>
    );
  }

  return (
    <>
      {/* ================= DESKTOP LEFT SIDEBAR (>= lg) ================= */}
      <aside
        aria-label="Thanh điều hướng chính bên trái"
        className="hidden lg:flex lg:flex-col lg:w-60 xl:w-64 shrink-0 border-r border-slate-200/90 bg-white sticky top-0 h-screen"
      >
        {/* Brand Block */}
        <div className="border-b border-slate-100 px-4 py-4">
          <button
            type="button"
            onClick={() => onSelectTab(isAdmin ? 'admin' : 'dashboard')}
            className="flex items-center gap-2.5 text-left w-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer"
          >
            <img
              src={APP_VISUALS.brandLogo.src}
              alt={APP_VISUALS.brandLogo.alt}
              width={40}
              height={32}
              loading="eager"
              className="h-9 w-auto rounded-lg object-contain bg-white shrink-0"
            />
            <div className="min-w-0">
              <span className="block text-sm font-extrabold tracking-tight text-[#0B2242] truncate">
                SteamLab TL
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                HKICO Arena 2026
              </span>
            </div>
          </button>

          {role === 'student' && workspaceTheme && (
            <div className="mt-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold w-full justify-center ${workspaceTheme.badgeClass}`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${workspaceTheme.accentDotClass}`}
                  aria-hidden="true"
                />
                {workspaceTheme.groupLabel} · {workspaceTheme.languageLabel}
              </span>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Danh mục chức năng">
          <p className="px-3 pb-1.5 text-[11px] font-semibold text-slate-400">
            Khu vực làm việc
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#0B2242] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-[#0B2242]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4.5 w-4.5 shrink-0 ${
                      isActive ? 'text-sky-300' : 'text-slate-500 group-hover:text-[#0B2242]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <span className="block text-sm font-bold leading-tight truncate">
                      {item.label}
                    </span>
                    <span
                      className={`block text-[11px] leading-tight mt-0.5 truncate ${
                        isActive ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {item.hint}
                    </span>
                  </div>
                </div>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                      isActive
                        ? 'bg-sky-400/20 text-sky-200'
                        : 'bg-sky-50 text-sky-700 border border-sky-200'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Profile + Sign Out */}
        <div className="border-t border-slate-100 p-3 space-y-2 bg-slate-50/60">
          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-left hover:border-slate-300 transition-colors cursor-pointer"
          >
            <StudentAvatar avatarId={avatarId} role={role} size="xs" />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-xs font-bold text-[#0B2242] truncate">{userLabel}</div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500">
                {accountCode && (
                  <span className="font-mono font-semibold truncate">{accountCode}</span>
                )}
                <span className={`rounded border px-1 py-0 font-semibold shrink-0 ${roleBadge.badgeClass}`}>
                  {roleBadge.label}
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* ================= MOBILE / TABLET TOP BAR + SCROLLABLE TABS (< lg) ================= */}
      <header className="lg:hidden sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          <button
            type="button"
            onClick={() => onSelectTab(isAdmin ? 'admin' : 'dashboard')}
            className="flex items-center gap-2 text-left cursor-pointer min-w-0"
          >
            <img
              src={APP_VISUALS.brandLogo.src}
              alt={APP_VISUALS.brandLogo.alt}
              width={36}
              height={28}
              loading="eager"
              className="h-7 w-auto rounded-md object-contain bg-white shrink-0"
            />
            <div className="min-w-0 leading-tight">
              <span className="block text-sm font-extrabold text-[#0B2242] truncate">
                SteamLab TL
              </span>
              <span className="block text-[10px] font-medium text-slate-500 truncate">
                {accountCode ? `${accountCode} · ${roleBadge.label}` : roleBadge.label}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {role === 'student' && workspaceTheme && (
              <span
                className={`hidden sm:inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${workspaceTheme.badgeClass}`}
              >
                {workspaceTheme.groupLabel} · {workspaceTheme.languageLabel}
              </span>
            )}
            <button
              type="button"
              onClick={onSignOut}
              title="Đăng xuất"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thoát</span>
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Tab Strip with Left/Right Scroll Arrows */}
        <div className="flex items-center gap-1 border-t border-slate-100 bg-slate-50/80 px-2 py-1.5">
          <button
            type="button"
            onClick={() => scrollMobileTabs(-1)}
            aria-label="Cuộn menu sang trái"
            className="flex h-8 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <nav
            ref={mobileNavRef}
            aria-label="Điều hướng di động"
            className="flex flex-1 items-center gap-1.5 overflow-x-auto scrollbar-none"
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
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0B2242] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0 font-mono text-[10px] ${
                        isActive ? 'bg-sky-400/25 text-sky-200' : 'bg-sky-50 text-sky-700'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => scrollMobileTabs(1)}
            aria-label="Cuộn menu sang phải"
            className="flex h-8 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>
    </>
  );
};
