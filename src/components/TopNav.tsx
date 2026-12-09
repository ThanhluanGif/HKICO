import React, { useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Eye,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  PenLine,
  ShieldCheck,
  Swords,
  TrendingUp,
  UserCircle2,
  Users,
} from 'lucide-react';
import { AvatarId, UserRole } from '../types/exam';
import type { HkicoWorkspaceTheme } from '../utils/hkicoTheme';
import { APP_VISUALS } from '../utils/visualAssets';
import { getEquippedFrameRingClass } from '../utils/roleHubLogic';
import { StudentAvatar } from './StudentAvatar';

export type AppTab =
  | 'home'
  | 'journey'
  | 'arena'
  | 'achievements'
  | 'dashboard'
  | 'knowledge'
  | 'messages'
  | 'history'
  | 'profile'
  | 'admin'
  | 'teacher_classes'
  | 'teacher_assignments'
  | 'teacher_grading'
  | 'teacher_reports'
  | 'parent_overview'
  | 'parent_results'
  | 'parent_schedule';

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
  equippedFrameId?: string | null;
  equippedTitleName?: string | null;
  onSignOut: () => void;
}

interface NavMenuItem {
  id: AppTab;
  label: string;
  hint: string;
  badge?: number;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_BADGES: Record<UserRole, { label: string; badgeClass: string }> = {
  student: { label: 'Học sinh', badgeClass: 'bg-sky-50 text-sky-800 border-sky-200' },
  parent: { label: 'Phụ huynh', badgeClass: 'bg-teal-50 text-teal-800 border-teal-200' },
  teacher: { label: 'Giáo viên', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  superadmin: { label: 'Quản trị', badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
};

export function getDefaultTabForRole(role: UserRole): AppTab {
  switch (role) {
    case 'superadmin':
      return 'admin';
    case 'teacher':
      return 'teacher_classes';
    case 'parent':
      return 'parent_overview';
    case 'student':
    default:
      return 'home';
  }
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  isInExam,
  role,
  userLabel,
  accountCode,
  avatarId,
  workspaceTheme,
  spacedReviewDueCount = 0,
  assignedCount = 0,
  unreadMessagesCount = 0,
  equippedFrameId = null,
  equippedTitleName = null,
  onSignOut,
}) => {
  const frameRingClass = getEquippedFrameRingClass(equippedFrameId);
  const useMobileBottomBar = role === 'student' || role === 'parent';
  const mobileNavRef = useRef<HTMLDivElement | null>(null);
  const [showRolePreview, setShowRolePreview] = useState(
    () => activeTab === 'dashboard' || activeTab === 'knowledge'
  );
  const roleBadge = ROLE_BADGES[role] ?? ROLE_BADGES.student;
  const homeTab = getDefaultTabForRole(role);

  const navItems: NavMenuItem[] =
    role === 'student'
      ? [
          {
            id: 'home',
            label: 'Trang chủ',
            hint: 'Hôm nay học gì',
            badge: assignedCount > 0 ? assignedCount : undefined,
            icon: Home,
          },
          {
            id: 'journey',
            label: 'Hành trình',
            hint: 'Lộ trình theo chặng',
            icon: Compass,
          },
          {
            id: 'knowledge',
            label: 'Ôn tập',
            hint: 'Bài giảng, Code & Câu sai',
            badge: spacedReviewDueCount > 0 ? spacedReviewDueCount : undefined,
            icon: GraduationCap,
          },
          {
            id: 'arena',
            label: 'Đấu trường',
            hint: 'Thi thử, Xếp hạng & Đội',
            icon: Swords,
          },
          {
            id: 'achievements',
            label: 'Thành tích',
            hint: 'Huy hiệu, Xu & Lịch sử',
            icon: Award,
          },
          {
            id: 'profile',
            label: 'Hồ sơ',
            hint: 'Thông tin & Mật khẩu',
            icon: UserCircle2,
          },
        ]
      : role === 'teacher'
      ? [
          {
            id: 'teacher_classes',
            label: 'Lớp học',
            hint: 'Lớp, học sinh & tiến độ',
            icon: Users,
          },
          {
            id: 'teacher_assignments',
            label: 'Giao bài',
            hint: 'Chọn đề, đặt hạn & nộp',
            icon: ClipboardCheck,
          },
          {
            id: 'dashboard',
            label: 'Kho đề',
            hint: '35 đề chuẩn HKICO',
            icon: BookOpen,
          },
          {
            id: 'teacher_grading',
            label: 'Chấm & Nhận xét',
            hint: 'Bài nộp & gửi phụ huynh',
            icon: PenLine,
          },
          {
            id: 'teacher_reports',
            label: 'Báo cáo',
            hint: 'Thống kê & câu nhiều sai',
            icon: BarChart3,
          },
          {
            id: 'profile',
            label: 'Hồ sơ',
            hint: 'Thông tin & Mật khẩu',
            icon: UserCircle2,
          },
        ]
      : role === 'parent'
      ? [
          {
            id: 'parent_overview',
            label: 'Tổng quan con',
            hint: 'Tiến độ, chuỗi & kỹ năng',
            icon: LayoutDashboard,
          },
          {
            id: 'parent_results',
            label: 'Kết quả',
            hint: 'Điểm thi & so sánh',
            icon: TrendingUp,
          },
          {
            id: 'parent_schedule',
            label: 'Lịch & Thông báo',
            hint: 'Bài giao, lịch thi & nhắc học',
            badge: assignedCount > 0 ? assignedCount : undefined,
            icon: CalendarClock,
          },
          {
            id: 'profile',
            label: 'Hồ sơ',
            hint: 'Tài khoản & Mật khẩu',
            icon: UserCircle2,
          },
        ]
      : [
          {
            id: 'admin',
            label: 'Quản trị',
            hint: 'Học viên, Lớp, Nội dung & Cấu hình',
            icon: ShieldCheck,
          },
          {
            id: 'profile',
            label: 'Hồ sơ',
            hint: 'Thông tin & Mật khẩu',
            icon: UserCircle2,
          },
        ];

  // Secondary "Xem như vai trò khác" group for Admin (and quick slide/Code Lab preview for Teacher)
  const mobileBottomItems: NavMenuItem[] =
    role === 'student'
      ? navItems.filter((item) => item.id !== 'profile').slice(0, 5)
      : role === 'parent'
      ? navItems.slice(0, 4)
      : [];

  const previewRoleItems: NavMenuItem[] =
    role === 'superadmin'
      ? [
          {
            id: 'dashboard',
            label: 'Kho đề',
            hint: '35 đề chuẩn HKICO',
            icon: BookOpen,
          },
          {
            id: 'knowledge',
            label: 'Ôn tập',
            hint: 'Bài giảng & Code Lab',
            icon: GraduationCap,
          },
        ]
      : role === 'teacher'
      ? [
          {
            id: 'knowledge',
            label: 'Bài giảng & Code Lab',
            hint: 'Xem góc học sinh & học liệu',
            icon: GraduationCap,
          },
        ]
      : [];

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

  const isMessagesActive = activeTab === 'messages';
  const messagesAriaLabel =
    unreadMessagesCount > 0
      ? `Tin nhắn (${unreadMessagesCount} hội thoại chưa đọc)`
      : 'Mở hộp thư Tin nhắn';

  return (
    <>
      {/* ================= DESKTOP LEFT SIDEBAR (>= lg) ================= */}
      <aside
        aria-label="Thanh điều hướng chính bên trái"
        className="hidden lg:flex lg:flex-col lg:w-64 shrink-0 border-r border-slate-200/90 bg-white sticky top-0 h-screen"
      >
        {/* Brand Block + Compact Corner Messages Button */}
        <div className="border-b border-slate-100 px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectTab(homeTab)}
              className="flex items-center gap-2.5 text-left min-w-0 flex-1 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer"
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

            <button
              type="button"
              onClick={() => onSelectTab('messages')}
              aria-label={messagesAriaLabel}
              aria-current={isMessagesActive ? 'page' : undefined}
              title="Tin nhắn trao đổi"
              className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                isMessagesActive
                  ? 'border-[#0B2242] bg-[#0B2242] text-sky-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700'
              }`}
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              {unreadMessagesCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[10px] font-bold text-white tabular-nums ring-2 ring-white">
                  {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                </span>
              )}
            </button>
          </div>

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
            {role === 'student'
              ? 'Góc học tập của em'
              : role === 'teacher'
              ? 'Không gian giảng dạy'
              : role === 'parent'
              ? 'Đồng hành cùng con'
              : 'Quản trị hệ thống'}
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id ||
              (item.id === 'achievements' && activeTab === 'history') ||
              (item.id === 'arena' && activeTab === 'dashboard' && role === 'student');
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

          {/* Secondary collapsible group: "Xem như vai trò khác" for Admin & quick preview for Teacher */}
          {previewRoleItems.length > 0 && (
            <div className="pt-4 mt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowRolePreview((p) => !p)}
                aria-expanded={showRolePreview}
                className="flex w-full items-center justify-between px-3 py-1.5 text-[11px] font-bold text-slate-500 hover:text-[#0B2242] cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Xem như vai trò khác
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${showRolePreview ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
              {showRolePreview && (
                <div className="mt-1 space-y-1">
                  {previewRoleItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectTab(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-sky-50 text-[#0B2242] border border-sky-200'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-sky-600' : 'text-slate-400 group-hover:text-[#0B2242]'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <span className="block text-xs font-bold leading-tight truncate">
                            {item.label}
                          </span>
                          <span className="block text-[10px] text-slate-500 leading-tight mt-0.5 truncate">
                            {item.hint}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </nav>

        {/* Bottom Profile + Compact Message Shortcut + Sign Out */}
        <div className="border-t border-slate-100 p-3 space-y-2 bg-slate-50/60">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectTab('profile')}
              className="flex flex-1 min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-left hover:border-slate-300 transition-colors cursor-pointer"
            >
              <div className={`rounded-full shrink-0 ${frameRingClass}`}>
                <StudentAvatar avatarId={avatarId} role={role} size="xs" />
              </div>
              <div className="min-w-0 flex-1 leading-tight">
                <div className="text-xs font-bold text-[#0B2242] truncate">{userLabel}</div>
                {equippedTitleName && role === 'student' && (
                  <div className="mt-0.5 text-[10px] font-bold text-amber-700 truncate">
                    {equippedTitleName}
                  </div>
                )}
                <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500">
                  {accountCode && (
                    <span className="font-mono font-semibold truncate">{accountCode}</span>
                  )}
                  <span
                    className={`rounded border px-1 py-0 font-semibold shrink-0 ${roleBadge.badgeClass}`}
                  >
                    {roleBadge.label}
                  </span>
                </div>
              </div>
            </button>
          </div>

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
            onClick={() => onSelectTab(homeTab)}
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

            {/* Compact Messages Icon Button in Top-Right Corner */}
            <button
              type="button"
              onClick={() => onSelectTab('messages')}
              aria-label={messagesAriaLabel}
              aria-current={isMessagesActive ? 'page' : undefined}
              className={`relative inline-flex h-8.5 w-8.5 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                isMessagesActive
                  ? 'border-[#0B2242] bg-[#0B2242] text-sky-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-sky-50 hover:text-sky-700'
              }`}
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              {unreadMessagesCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-bold text-white tabular-nums ring-2 ring-white">
                  {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                </span>
              )}
            </button>

            {/* Quick Avatar -> Profile on mobile (especially helpful when bottom bar shows 5 study tabs) */}
            <button
              type="button"
              onClick={() => onSelectTab('profile')}
              aria-label="Mở Hồ sơ cá nhân"
              className={`inline-flex items-center justify-center rounded-full cursor-pointer ${frameRingClass}`}
            >
              <StudentAvatar avatarId={avatarId} role={role} size="xs" />
            </button>

            <button
              type="button"
              onClick={onSignOut}
              title="Đăng xuất"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Thoát</span>
            </button>
          </div>
        </div>

        {/* Tablet/Staff Horizontal Tab Strip with Left/Right Scroll Arrows (hidden on < md for student/parent who use Bottom Nav) */}
        <div
          className={`${
            useMobileBottomBar ? 'hidden md:flex' : 'flex'
          } items-center gap-1 border-t border-slate-100 bg-slate-50/80 px-2 py-1.5`}
        >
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
            {[...navItems, ...previewRoleItems].map((item) => {
              const Icon = item.icon;
              const isActive =
                activeTab === item.id ||
                (item.id === 'achievements' && activeTab === 'history');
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

      {/* ================= MOBILE FIXED BOTTOM TAB BAR (< md, Student & Parent) ================= */}
      {useMobileBottomBar && mobileBottomItems.length > 0 && (
        <nav
          aria-label="Thanh điều hướng nhanh dưới cùng"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(11,34,66,0.06)]"
        >
          <div
            className={`grid ${
              mobileBottomItems.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
            } px-1 py-1.5`}
          >
            {mobileBottomItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                activeTab === item.id ||
                (item.id === 'achievements' && activeTab === 'history') ||
                (item.id === 'arena' && activeTab === 'dashboard' && role === 'student');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 px-1 text-[10px] font-bold transition-colors cursor-pointer min-h-[48px] ${
                    isActive ? 'text-[#0B2242] bg-sky-50' : 'text-slate-500 hover:text-[#0B2242]'
                  }`}
                >
                  <div className="relative">
                    <Icon
                      className={`h-4.5 w-4.5 ${isActive ? 'text-sky-600' : 'text-slate-500'}`}
                      aria-hidden="true"
                    />
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="absolute -right-2 -top-1.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-rose-600 px-0.5 font-mono text-[9px] font-bold text-white tabular-nums">
                        {item.badge > 9 ? '9+' : item.badge}
                      </span>
                    )}
                  </div>
                  <span className="leading-tight truncate max-w-full">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
};
