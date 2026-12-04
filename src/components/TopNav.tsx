import React from 'react';
import {
  Bell,
  BookOpen,
  Coins,
  Crown,
  Flame,
  GraduationCap,
  History,
  LogIn,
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
import { SttlMascot } from './SttlMascot';
import { APP_VISUALS } from '../utils/visualAssets';

export type AppTab =
  | 'dashboard'
  | 'knowledge'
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
  onRequestSignIn?: () => void;
  onSignOut: () => void;
}

interface NavItemConfig {
  id: AppTab;
  label: string;
  compactLabel: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  iconChipClass: string;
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
    className: 'bg-[#0B2545] text-amber-300 border-[#173a66]',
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
  onRequestSignIn,
  onSignOut,
}) => {
  const profileLabel =
    role === 'superadmin'
      ? 'Hồ sơ Quản trị'
      : role === 'teacher'
      ? 'Hồ sơ Giáo viên'
      : 'Hồ sơ Thí sinh';

  const baseNavItems: NavItemConfig[] = [
    {
      id: 'dashboard',
      label: 'Kho đề thi',
      compactLabel: 'Kho đề',
      icon: BookOpen,
      iconChipClass: 'bg-blue-100 text-blue-700',
    },
    {
      id: 'knowledge',
      label: 'Ôn luyện kiến thức',
      compactLabel: 'Ôn kiến thức',
      icon: Flame,
      iconChipClass: 'bg-orange-100 text-orange-700',
    },
    {
      id: 'history',
      label: 'Lịch sử & Lỗi sai',
      compactLabel: 'Lịch sử',
      icon: History,
      iconChipClass: 'bg-violet-100 text-violet-700',
    },
    {
      id: 'leaderboard',
      label: 'Bảng xếp hạng',
      compactLabel: 'Xếp hạng',
      icon: Trophy,
      iconChipClass: 'bg-amber-100 text-amber-700',
    },
    {
      id: 'messages',
      label: 'Tin nhắn',
      compactLabel: 'Tin nhắn',
      icon: MessageSquare,
      iconChipClass: 'bg-rose-100 text-rose-700',
    },
    {
      id: 'reminders',
      label: 'Lịch ôn tập',
      compactLabel: 'Nhắc nhở',
      icon: Bell,
      iconChipClass: 'bg-teal-100 text-teal-700',
    },
    {
      id: 'profile',
      label: profileLabel,
      compactLabel: 'Hồ sơ',
      icon: UserCircle2,
      iconChipClass: 'bg-sky-100 text-sky-700',
    },
  ];

  const adminNavItem: NavItemConfig = {
    id: 'admin',
    label: role === 'teacher' ? 'Quản lý Lớp & HS' : 'Quản trị Hệ thống',
    compactLabel: role === 'teacher' ? 'Lớp & HS' : 'Quản trị',
    icon: ShieldCheck,
    iconChipClass: 'bg-indigo-100 text-indigo-700',
  };

  const navItems = isAdmin ? [...baseNavItems, adminNavItem] : baseNavItems;
  const roleMeta = ROLE_PILL_META[role] ?? ROLE_PILL_META.student;
  const RoleIcon = roleMeta.icon;

  const navGuideMeta: Record<AppTab, string> = {
    dashboard: 'Kho 35 đề thi chuẩn HKICO (Scratch, Blockly, Python) kèm chế độ Luyện tập và Thi thử tính giờ thực tế.',
    knowledge: 'Ôn luyện 9 chuyên đề trọng tâm, xem tài liệu PDF bản quyền STTL và trộn đề thông minh.',
    history: 'Xem lại lịch sử các bài đã làm, biểu đồ tiến bộ và danh sách lỗi sai kèm giải thích từ Gia sư AI.',
    leaderboard: 'Bảng vinh danh top thí sinh đạt điểm cao & tốc độ giải đề xuất sắc trên toàn hệ thống.',
    messages: 'Trao đổi trực tiếp với Giáo viên phụ trách, nhóm lớp học và quản trị viên.',
    reminders: 'Thiết lập khung giờ nhắc ôn tập hàng ngày để giữ chuỗi streak và đạt mục tiêu điểm.',
    profile: 'Quản lý hồ sơ cá nhân, đổi Avatar 3D, xem mã học sinh và huy hiệu thành tích.',
    admin:
      role === 'superadmin'
        ? 'Trung tâm điều hành Superadmin: Biểu đồ báo cáo, Lượng truy cập, Đánh giá 1–5★, Thanh toán VietQR & Pháp lý.'
        : 'Quản lý lớp học, cấp tài khoản học sinh, theo dõi kết quả và tạo lộ trình học AI.',
  };

  return (
    <header className="sticky top-0 z-30 border-b border-sky-200/80 bg-white/95 backdrop-blur-md shadow-[0_4px_20px_-6px_rgba(11,34,66,0.12)]">
      {/* SteamLab TL Brand Accent Line: Navy -> Electric Cyan -> Energy Orange -> Olympiad Gold */}
      <div
        aria-hidden="true"
        className="h-[3.5px] w-full bg-gradient-to-r from-[#0B2242] via-[#0099D6] to-[#FF8800]"
      />

      {/* Tier 1: Brand Identity + Role Status + Account Chip + Primary Exam CTA */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 h-[60px]">
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          data-mascot-title="SteamLab TL · HKICO Arena"
          data-mascot-guide="Trang chủ Kho đề thi Olympic Tin học Quốc tế HKICO tại steamlabtl.online."
          aria-label="SteamLab TL — HKICO Arena (Về Kho đề thi)"
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer rounded-xl py-1 transition-transform hover:scale-[1.01]"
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
          <SttlMascot
            variant="buddy"
            size="xs"
            animate={false}
            className="hidden md:inline-flex"
          />
          <span className="hidden sm:flex flex-col leading-tight">
            <span className="font-display text-[15px] font-extrabold tracking-tight text-[#0B2242]">
              SteamLab <span className="text-[#0099D6]">TL</span> · HKICO
            </span>
            <span className="text-[10.5px] font-bold text-[#FF8800]">
              steamlabtl.online · Đấu trường Tin học
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {isGuest ? (
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 whitespace-nowrap shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden={true} />
              <span>Khách thử ({guestExamsRemaining} bài còn lại)</span>
            </span>
          ) : (
            <span
              className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap shadow-2xs ${roleMeta.className}`}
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
              data-mascot-guide="Mở Cửa hàng Xu để đổi Avatar 3D độc quyền, kích hoạt Vé ôn tập, mở khóa tài liệu hoặc nạp Xu qua VietQR 24/7!"
              title="Mở Cửa hàng Xu HKICO · Nạp Xu QR 24/7, Mở khóa Môn học & Avatar 3D"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl steam-cta-orange px-3 text-xs font-extrabold text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Coins className="h-3.5 w-3.5 text-slate-950 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{coinBalance.toLocaleString('vi-VN')} Xu</span>
              <span className="hidden lg:inline rounded-md bg-slate-950/15 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                + Nạp Xu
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
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-sky-200/90 bg-sky-50/60 pl-1.5 pr-2.5 text-xs font-medium text-slate-700 hover:bg-sky-100/70 hover:border-[#0099D6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <StudentAvatar avatarId={avatarId} role={role} size="xs" />
            <span className="hidden sm:inline max-w-[125px] truncate font-semibold text-slate-800">
              {userLabel}
            </span>
          </button>

          {!isInExam && (
            <button
              type="button"
              onClick={onPrimaryAction}
              data-mascot-title={hasActiveSession ? 'Tiếp tục làm bài' : 'Vào thi thử ngay'}
              data-mascot-guide="Bắt đầu nhanh bài thi thử HKICO có chấm điểm tự động và đồng hồ đếm ngược chuẩn thi thật."
              className="inline-flex h-9 items-center gap-1.5 rounded-xl steam-cta-cyan px-3 sm:px-3.5 text-xs font-extrabold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{hasActiveSession ? 'Tiếp tục làm bài' : isGuest ? 'Thi thử (5 câu)' : 'Thi thử ngay'}</span>
            </button>
          )}

          {isGuest && onRequestSignIn ? (
            <button
              type="button"
              onClick={onRequestSignIn}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-bold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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

      {/* Tier 2: Color-coded Full-Width Aligned Menubar */}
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
                data-mascot-title={item.label}
                data-mascot-guide={navGuideMeta[item.id]}
                className={`relative inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-xl px-2.5 lg:px-2 text-[12.5px] xl:text-[13px] whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0B2242] to-[#0099D6] text-white font-bold shadow-[0_3px_0_#071730]'
                    : 'text-slate-700 font-semibold hover:bg-white hover:text-[#0B2242] hover:shadow-2xs hover:-translate-y-0.5'
                }`}
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-lg shrink-0 ${
                    isActive ? 'bg-white/15 text-amber-300' : item.iconChipClass
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden={true} />
                </span>
                <span className="hidden md:inline">{item.label}</span>
                <span className="md:hidden">{item.compactLabel}</span>
                {badgeCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums ${
                      item.id === 'admin' ? 'bg-amber-500' : 'bg-rose-600'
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
