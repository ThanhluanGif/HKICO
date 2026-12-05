import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  ChevronDown,
  Coins,
  Crown,
  Flame,
  GraduationCap,
  HelpCircle,
  History,
  Home,
  LogIn,
  LogOut,
  MessageSquare,
  Play,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCircle2,
  Users,
} from 'lucide-react';
import { UserRole } from '../types/exam';
import { StudentAvatar } from './StudentAvatar';
import { SttlMascot } from './SttlMascot';
import { ResilientImage } from './ResilientImage';
import { APP_VISUALS } from '../utils/visualAssets';
import { FestivalThemeDefinition, FestivalThemeSelection } from '../utils/festivalThemes';
import { FestivalThemeSwitcher } from './FestivalThemeSwitcher';
import { FestivalAnimatedIcon } from './FestivalAnimatedIcons';

export type AppTab =
  | 'dashboard'
  | 'knowledge'
  | 'history'
  | 'leaderboard'
  | 'honor'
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
  isGuest?: boolean;
  guestExamsRemaining?: number;
  coinBalance?: number;
  role?: UserRole;
  unreadMessagesCount?: number;
  pendingApprovalsCount?: number;
  userLabel: string;
  avatarId?: string;
  onPrimaryAction: () => void;
  onOpenStore?: () => void;
  onOpenChatbot?: (tab?: 'chat' | 'message') => void;
  onSelectAdminSection?: (
    section: 'overview' | 'classes' | 'students' | 'tracking' | 'payments' | 'support'
  ) => void;
  onRequestSignIn?: () => void;
  onSignOut: () => void;
  activeFestivalTheme?: FestivalThemeDefinition;
  selectedFestivalTheme?: FestivalThemeSelection;
  festivalEffectsEnabled?: boolean;
  onSelectFestivalTheme?: (selection: FestivalThemeSelection) => void;
  onToggleFestivalEffects?: () => void;
  onApplyGlobalFestivalTheme?: (selection: FestivalThemeSelection) => Promise<void>;
}

type NavGroupId = 'study' | 'progress' | 'community';

interface NavSubItem {
  id?: AppTab;
  action?: 'store';
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  iconChipClass: string;
  badgeCount?: number;
}

interface NavGroupConfig {
  id: NavGroupId;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  iconChipClass: string;
  guide: string;
  items: NavSubItem[];
}

const ROLE_PILL_META: Record<
  UserRole,
  {
    label: string;
    className: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  }
> = {
  superadmin: {
    label: 'Superadmin',
    className: 'bg-[#0B2242] text-amber-300 border-[#173a66]',
    icon: Crown,
  },
  teacher: {
    label: 'Giáo viên',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: GraduationCap,
  },
  student: {
    label: 'Thí sinh',
    className: 'bg-sky-50 text-[#0B2242] border-sky-200',
    icon: Sparkles,
  },
  parent: {
    label: 'Phụ huynh',
    className: 'bg-amber-50 text-amber-900 border-amber-200',
    icon: Sparkles,
  },
};

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  hasActiveSession,
  isInExam,
  isAdmin,
  isGuest = false,
  guestExamsRemaining = 2,
  coinBalance = 0,
  role = 'student',
  unreadMessagesCount = 0,
  pendingApprovalsCount = 0,
  userLabel,
  avatarId,
  onPrimaryAction,
  onOpenStore,
  onOpenChatbot,
  onSelectAdminSection,
  onRequestSignIn,
  onSignOut,
  activeFestivalTheme,
  selectedFestivalTheme = 'auto',
  festivalEffectsEnabled = true,
  onSelectFestivalTheme,
  onToggleFestivalEffects,
  onApplyGlobalFestivalTheme,
}) => {
  const [openGroup, setOpenGroup] = useState<NavGroupId | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenGroup(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenGroup(null);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const profileLabel =
    role === 'superadmin'
      ? 'Hồ sơ Quản trị'
      : role === 'teacher'
      ? 'Hồ sơ Giáo viên'
      : role === 'parent'
      ? 'Hồ sơ Phụ huynh'
      : 'Hồ sơ Thí sinh';

  const roleMeta = ROLE_PILL_META[role] ?? ROLE_PILL_META.student;
  const RoleIcon = roleMeta.icon;

  const navGroups: NavGroupConfig[] = [
    {
      id: 'progress',
      label: 'Tiến độ - Thành tích',
      icon: Trophy,
      iconChipClass: 'bg-amber-100 text-amber-700',
      guide: 'Xem Lịch sử làm bài, XP/Huy hiệu, Bảng Vàng Vinh Danh & Bảng xếp hạng.',
      items: [
        ...(role !== 'parent'
          ? [
              {
                id: 'history' as AppTab,
                label: 'Lịch sử & Lỗi sai',
                desc: 'Tổng hợp bài đã làm & phân tích lỗ hổng kiến thức',
                icon: History,
                iconChipClass: 'bg-violet-100 text-violet-700',
              },
              {
                id: 'reminders' as AppTab,
                label: 'Lịch ôn tập & Mục tiêu',
                desc: 'Cài đặt khung giờ nhắc học & giữ chuỗi Streak',
                icon: Bell,
                iconChipClass: 'bg-teal-100 text-teal-700',
              },
            ]
          : []),
        {
          id: 'honor',
          label: 'Vinh danh Học sinh',
          desc: 'Bảng Vàng tiêu biểu, Bục Top 3 Huy chương & Giấy khen',
          icon: Award,
          iconChipClass: 'bg-amber-100 text-amber-700',
        },
        {
          id: 'leaderboard',
          label: 'Bảng xếp hạng',
          desc: 'Top thí sinh điểm cao theo tuần & môn học',
          icon: Trophy,
          iconChipClass: 'bg-orange-100 text-orange-700',
        },
        {
          id: 'profile',
          label: profileLabel,
          desc: 'Thông tin cá nhân, XP, Huy hiệu & Avatar 3D',
          icon: UserCircle2,
          iconChipClass: 'bg-sky-100 text-[#0099D6]',
        },
      ],
    },
    {
      id: 'community',
      label: 'Kết nối & Cửa hàng',
      icon: MessageSquare,
      iconChipClass: 'bg-sky-100 text-[#0099D6]',
      guide: 'Tin nhắn lớp học & Cửa hàng Xu / Khóa học / Mascot 3D.',
      items: [
        {
          id: 'messages',
          label: 'Tin nhắn & Lớp học',
          desc: 'Trao đổi trực tiếp với Giáo viên & Quản trị viên',
          icon: MessageSquare,
          iconChipClass: 'bg-rose-100 text-rose-700',
          badgeCount: unreadMessagesCount,
        },
        ...(onOpenStore
          ? [
              {
                action: 'store' as const,
                label: 'Cửa hàng Xu & Khóa học',
                desc: 'Điểm danh 7 ngày, mở khóa môn học & Avatar 3D',
                icon: Coins,
                iconChipClass: 'bg-amber-100 text-amber-700',
              },
            ]
          : []),
      ],
    },
  ];

  const isGroupActive = (group: NavGroupConfig) =>
    group.items.some((item) => item.id && item.id === activeTab);

  const activeGroupLabel = (group: NavGroupConfig) => {
    const activeItem = group.items.find((item) => item.id && item.id === activeTab);
    return activeItem ? activeItem.label : group.label;
  };

  return (
    <header className="sticky top-0 z-30 border-b fest-header-shell backdrop-blur-md shadow-[0_4px_20px_-6px_rgba(11,34,66,0.12)]">
      {/* Festival-Adaptive Brand Accent Ribbon */}
      <div
        aria-hidden="true"
        className="h-[4px] w-full fest-top-ribbon"
      />

      {/* Tier 1: Brand Identity + Role + Wallet + Profile + Primary CTA */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 h-[60px]">
        <button
          type="button"
          onClick={() => {
            setOpenGroup(null);
            onSelectTab('dashboard');
          }}
          data-mascot-title="SteamLab TL · HKICO Arena"
          data-mascot-guide="Trang chủ Kho đề thi Olympic Tin học Quốc tế HKICO tại steamlabtl.online."
          aria-label="SteamLab TL — HKICO Arena (Về Kho đề thi)"
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer rounded-xl py-1 transition-transform hover:scale-[1.01]"
        >
          <ResilientImage
            src={APP_VISUALS.brandLogo.src}
            alt={APP_VISUALS.brandLogo.alt}
            width={112}
            height={40}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-9 sm:h-10 w-auto object-contain mix-blend-multiply"
            fallback={
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B2242] font-mono text-xs font-extrabold text-amber-300">
                STTL
              </span>
            }
          />
          <span
            aria-hidden="true"
            className="hidden sm:inline-block h-6 w-px bg-slate-200"
          />
          {activeFestivalTheme && activeFestivalTheme.id !== 'default' ? (
            <FestivalAnimatedIcon
              eventId={activeFestivalTheme.id}
              variant="primary"
              size="sm"
              className="hidden lg:inline-flex"
            />
          ) : (
            <SttlMascot
              variant="buddy"
              size="xs"
              animate={false}
              className="hidden lg:inline-flex"
            />
          )}
          <span className="hidden sm:flex flex-col leading-tight">
            <span className="font-display text-[15px] font-extrabold tracking-tight fest-heading-ink">
              SteamLab <span className="fest-accent-strong">TL</span> · HKICO
            </span>
            <span className="text-[10.5px] font-bold fest-accent-warm">
              {activeFestivalTheme && activeFestivalTheme.id !== 'default'
                ? `${activeFestivalTheme.shortName} · steamlabtl.online`
                : 'steamlabtl.online · Đấu trường Tin học'}
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {isGuest ? (
            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 whitespace-nowrap shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden={true} />
              <span>Khách thử ({guestExamsRemaining} bài còn lại)</span>
            </span>
          ) : (
            <span
              className={`hidden xl:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap shadow-2xs ${roleMeta.className}`}
            >
              <RoleIcon className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
              <span>{roleMeta.label}</span>
            </span>
          )}

          {onOpenStore && (
            <button
              type="button"
              onClick={onOpenStore}
              data-mascot-title="Cửa hàng Xu & Avatar 3D"
              data-mascot-guide="Mở Cửa hàng Xu để đổi Avatar 3D, kích hoạt Vé ôn tập, mở khóa tài liệu hoặc nạp Xu QR 24/7!"
              title="Mở Cửa hàng Xu HKICO"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl steam-cta-orange px-3 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Coins className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{coinBalance.toLocaleString('vi-VN')} Xu</span>
              <span className="hidden xl:inline rounded-md bg-black/15 px-1.5 py-0.5 text-[10px] font-extrabold">
                Cửa hàng
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => (isGuest && onRequestSignIn ? onRequestSignIn() : onSelectTab('profile'))}
            data-mascot-title="Hồ sơ & Avatar 3D"
            data-mascot-guide="Xem hồ sơ thành tích, mã học sinh và bộ sưu tập Avatar 3D của bạn."
            title={`${profileLabel}: ${userLabel}`}
            aria-label={`Mở ${profileLabel} của ${userLabel}`}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-sky-200/90 bg-sky-50/60 pl-1.5 pr-2 sm:pr-2.5 text-xs font-medium text-slate-700 hover:bg-sky-100/70 hover:border-[#0099D6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <StudentAvatar avatarId={avatarId} role={role} size="xs" />
            <span className="hidden lg:inline max-w-[125px] truncate font-semibold text-slate-800">
              {userLabel}
            </span>
          </button>

          {!isInExam && (
            <button
              type="button"
              onClick={onPrimaryAction}
              data-mascot-title={hasActiveSession ? 'Tiếp tục làm bài' : 'Vào thi thử ngay'}
              data-mascot-guide="Bắt đầu nhanh bài thi thử HKICO có chấm điểm tự động và đồng hồ đếm ngược chuẩn thi thật."
              className="hidden lg:inline-flex h-9 items-center gap-1.5 rounded-xl steam-cta-cyan px-3 sm:px-3.5 text-xs font-extrabold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{hasActiveSession ? 'Tiếp tục làm bài' : isGuest ? 'Thi thử (5 câu)' : 'Thi thử ngay'}</span>
            </button>
          )}

          {isGuest && onRequestSignIn ? (
            <button
              type="button"
              onClick={onRequestSignIn}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#0B2242] px-3 text-xs font-bold text-white hover:bg-[#133666] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đăng nhập</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignOut}
              title={`Đăng xuất (${userLabel})`}
              aria-label={`Đăng xuất ${userLabel}`}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 sm:px-3 text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50/60 hover:border-rose-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          )}
        </div>
      </div>

      {/* Tier 2: Compact Grouped Feature Hubs (Festival-Adaptive Tints) */}
      <div className="border-t fest-nav-subbar">
        <nav
          ref={navRef}
          aria-label="Thanh menu nhóm chức năng"
          className="mx-auto max-w-7xl px-3 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Direct Mission 6 Primary Links: Trang chủ / Luyện tập / Đề thi */}
            <button
              type="button"
              aria-current={activeTab === 'dashboard' ? 'page' : undefined}
              onClick={() => {
                setOpenGroup(null);
                onSelectTab('dashboard');
              }}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs sm:text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'fest-nav-active font-bold'
                  : 'border border-slate-200/90 bg-white fest-heading-ink font-semibold hover:bg-slate-50'
              }`}
            >
              <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Trang chủ</span>
            </button>

            {role !== 'parent' && (
              <>
                <button
                  type="button"
                  aria-current={activeTab === 'knowledge' ? 'page' : undefined}
                  onClick={() => {
                    setOpenGroup(null);
                    onSelectTab('knowledge');
                  }}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs sm:text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
                    activeTab === 'knowledge'
                      ? 'fest-nav-active font-bold'
                      : 'border border-slate-200/90 bg-white fest-heading-ink font-semibold hover:bg-slate-50'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5 text-[#FF8800] shrink-0" aria-hidden="true" />
                  <span>{isAdmin ? 'Tạo / Giao đề' : 'Luyện tập'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenGroup(null);
                    onSelectTab('dashboard');
                    window.setTimeout(() => {
                      document
                        .getElementById('exam-list-heading')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 80);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs sm:text-[13px] fest-heading-ink font-semibold hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#0099D6] shrink-0" aria-hidden="true" />
                  <span>Đề thi</span>
                </button>
              </>
            )}

            {/* Grouped Dropdown Feature Hubs */}
            {navGroups.map((group) => {
              const Icon = group.icon;
              const isOpen = openGroup === group.id;
              const isActive = isGroupActive(group);
              const groupBadge = group.items.reduce((sum, i) => sum + (i.badgeCount ?? 0), 0);

              return (
                <div key={group.id} className="relative">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenGroup((prev) => (prev === group.id ? null : group.id))}
                    data-mascot-title={group.label}
                    data-mascot-guide={group.guide}
                    className={`inline-flex h-9 items-center gap-2 rounded-xl px-3 text-xs sm:text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
                      isActive || isOpen
                        ? 'fest-nav-active font-bold'
                        : 'border border-slate-200/90 bg-white text-slate-700 font-semibold hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-lg shrink-0 ${
                        isActive || isOpen ? 'bg-white/20 text-amber-200' : group.iconChipClass
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden={true} />
                    </span>
                    <span>{isActive ? activeGroupLabel(group) : group.label}</span>
                    {groupBadge > 0 && (
                      <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-white tabular-nums">
                        {groupBadge > 9 ? '9+' : groupBadge}
                      </span>
                    )}
                    <ChevronDown
                      className={`h-3.5 w-3.5 opacity-80 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen && (
                    <div
                      role="menu"
                      className="absolute left-0 top-[calc(100%+8px)] z-50 w-72 rounded-2xl border border-sky-200 bg-white p-2 shadow-[0_18px_40px_-10px_rgba(11,34,66,0.28)] space-y-1"
                    >
                      <div className="px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                        Nhóm {group.label}
                      </div>
                      {group.items.map((sub) => {
                        const SubIcon = sub.icon;
                        const subActive = Boolean(sub.id && sub.id === activeTab);
                        return (
                          <button
                            key={sub.id ?? sub.action ?? sub.label}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenGroup(null);
                              if (sub.action === 'store' && onOpenStore) {
                                onOpenStore();
                              } else if (sub.id) {
                                onSelectTab(sub.id);
                              }
                            }}
                            className={`w-full flex items-start gap-2.5 rounded-xl p-2.5 text-left transition-colors cursor-pointer ${
                              subActive
                                ? 'bg-sky-50 border border-sky-200 text-[#0B2242]'
                                : 'hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl shrink-0 ${sub.iconChipClass}`}
                            >
                              <SubIcon className="h-4 w-4" aria-hidden={true} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-extrabold text-[#0B2242] truncate">
                                  {sub.label}
                                </span>
                                {(sub.badgeCount ?? 0) > 0 && (
                                  <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                                    {sub.badgeCount}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                                {sub.desc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Side: Festival Theme Switcher + Admin Hub Button */}
          <div className="flex items-center gap-2 shrink-0">
            {activeFestivalTheme && onSelectFestivalTheme && onToggleFestivalEffects && (
              <FestivalThemeSwitcher
                activeTheme={activeFestivalTheme}
                selectedTheme={selectedFestivalTheme}
                effectsEnabled={festivalEffectsEnabled}
                isSuperadmin={role === 'superadmin'}
                onSelectTheme={onSelectFestivalTheme}
                onToggleEffects={onToggleFestivalEffects}
                onApplyGlobalTheme={onApplyGlobalFestivalTheme}
              />
            )}

            {isAdmin && (
              <div className="flex flex-wrap items-center gap-1.5">
                {onSelectAdminSection && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenGroup(null);
                        onSelectAdminSection('classes');
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                    >
                      <Users className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Quản lý lớp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenGroup(null);
                        onSelectAdminSection('tracking');
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50/80 px-2.5 text-xs font-bold text-[#0B2242] hover:bg-sky-100 cursor-pointer"
                    >
                      <BarChart3 className="h-3.5 w-3.5 text-[#0099D6]" aria-hidden="true" />
                      <span>Xem kết quả</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  aria-current={activeTab === 'admin' ? 'page' : undefined}
                  onClick={() => {
                    setOpenGroup(null);
                    onSelectTab('admin');
                  }}
                  className={`inline-flex h-9 items-center gap-2 rounded-xl px-3 text-xs sm:text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
                    activeTab === 'admin'
                      ? 'bg-gradient-to-r from-[#0B2242] to-[#FF8800] text-white font-bold shadow-[0_3px_0_#071730]'
                      : 'border border-amber-300/90 bg-amber-50/75 text-[#0B2242] font-bold hover:bg-amber-100'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{role === 'teacher' ? 'Bảng Giáo viên' : 'Quản trị'}</span>
                  {role === 'superadmin' && pendingApprovalsCount > 0 && (
                    <span className="rounded-full bg-[#FF8800] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-slate-950 tabular-nums">
                      {pendingApprovalsCount > 9 ? '9+' : pendingApprovalsCount}
                    </span>
                  )}
                </button>
              </div>
            )}

            {onOpenChatbot && (
              <button
                type="button"
                onClick={() => {
                  setOpenGroup(null);
                  onOpenChatbot('chat');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 text-xs font-bold text-[#0B2242] hover:bg-sky-100 whitespace-nowrap cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5 text-[#0099D6]" aria-hidden="true" />
                <span>Hỗ trợ</span>
              </button>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
};
