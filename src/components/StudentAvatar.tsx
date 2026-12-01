import React, { useEffect, useState } from 'react';
import { Award, Cpu, Lock, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { AvatarId, UserRole } from '../types/exam';
import { normalizeAvatarId } from '../utils/accountValidation';
import { EXCLUSIVE_3D_AVATAR_MAP } from '../utils/monetization';

export interface AvatarCatalogItem {
  id: AvatarId;
  label: string;
  tagline: string;
  modelUrl: string;
  roles: UserRole[];
  bgClass: string;
  borderClass: string;
  textClass: string;
  badgeText: string;
  isExclusive3D?: boolean;
  priceCoins?: number;
}

const FLUENT_3D = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets';
const MEMO_3D = 'https://cdn.jsdelivr.net/gh/alohe/avatars/png';

/** Curated 3D character models + Exclusive HKICO 3D collectibles with crisp inline SVG geometry. */
export const AVATAR_CATALOG: AvatarCatalogItem[] = [
  {
    id: 'student_grad_3d',
    label: 'Thí sinh 3D',
    tagline: 'Sẵn sàng chinh phục HKICO',
    modelUrl: `${FLUENT_3D}/Student/Default/3D/student_3d_default.png`,
    roles: ['student'],
    bgClass: 'bg-gradient-to-b from-blue-50 to-indigo-100/80',
    borderClass: 'border-blue-200',
    textClass: 'text-blue-700',
    badgeText: 'Học sinh',
  },
  {
    id: 'student_boy_3d',
    label: 'Nam sinh Năng động 3D',
    tagline: 'Tư duy nhanh nhạy',
    modelUrl: `${MEMO_3D}/memo_8.png`,
    roles: ['student'],
    bgClass: 'bg-gradient-to-b from-amber-50 to-orange-100/70',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-700',
    badgeText: 'Học sinh',
  },
  {
    id: 'student_girl_3d',
    label: 'Nữ sinh Sáng tạo 3D',
    tagline: 'Đam mê lập trình',
    modelUrl: `${MEMO_3D}/memo_2.png`,
    roles: ['student'],
    bgClass: 'bg-gradient-to-b from-rose-50 to-pink-100/70',
    borderClass: 'border-rose-200',
    textClass: 'text-rose-700',
    badgeText: 'Học sinh',
  },
  {
    id: 'student_cap_3d',
    label: 'Coder Cá tính 3D',
    tagline: 'Giải thuật chuẩn xác',
    modelUrl: `${MEMO_3D}/memo_4.png`,
    roles: ['student'],
    bgClass: 'bg-gradient-to-b from-sky-50 to-blue-100/70',
    borderClass: 'border-sky-200',
    textClass: 'text-sky-700',
    badgeText: 'Học sinh',
  },
  {
    id: 'mecha_fox_3d',
    label: 'Mecha Fox 3D',
    tagline: 'Cáo cơ khí phản xạ',
    modelUrl: 'inline://mecha_fox_3d',
    roles: ['student', 'teacher'],
    bgClass: 'bg-gradient-to-br from-orange-100 via-amber-50 to-slate-100',
    borderClass: 'border-orange-300',
    textClass: 'text-orange-800',
    badgeText: '120 Xu · 3D Pro',
    isExclusive3D: true,
    priceCoins: 120,
  },
  {
    id: 'cyber_owl_3d',
    label: 'Cyber Owl 3D',
    tagline: 'Kính quang học Blockly',
    modelUrl: 'inline://cyber_owl_3d',
    roles: ['student', 'teacher'],
    bgClass: 'bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100',
    borderClass: 'border-sky-300',
    textClass: 'text-sky-800',
    badgeText: '180 Xu · 3D Pro',
    isExclusive3D: true,
    priceCoins: 180,
  },
  {
    id: 'astro_panda_3d',
    label: 'Astro Panda 3D',
    tagline: 'Phi hành gia không gian',
    modelUrl: 'inline://astro_panda_3d',
    roles: ['student', 'teacher'],
    bgClass: 'bg-gradient-to-br from-indigo-100 via-slate-50 to-sky-100',
    borderClass: 'border-indigo-300',
    textClass: 'text-indigo-800',
    badgeText: '240 Xu · Epic',
    isExclusive3D: true,
    priceCoins: 240,
  },
  {
    id: 'quantum_bot_3d',
    label: 'Quantum Bot 3D',
    tagline: 'Lõi lượng tử HKICO',
    modelUrl: 'inline://quantum_bot_3d',
    roles: ['student', 'teacher'],
    bgClass: 'bg-gradient-to-br from-cyan-100 via-teal-50 to-blue-100',
    borderClass: 'border-cyan-300',
    textClass: 'text-cyan-800',
    badgeText: '300 Xu · Epic',
    isExclusive3D: true,
    priceCoins: 300,
  },
  {
    id: 'dragon_coder_3d',
    label: 'Dragon Coder 3D',
    tagline: 'Rồng Python huyền thoại',
    modelUrl: 'inline://dragon_coder_3d',
    roles: ['student', 'teacher', 'superadmin'],
    bgClass: 'bg-gradient-to-br from-emerald-100 via-teal-50 to-amber-100',
    borderClass: 'border-emerald-300',
    textClass: 'text-emerald-800',
    badgeText: '420 Xu · Legend',
    isExclusive3D: true,
    priceCoins: 420,
  },
  {
    id: 'holo_champion_3d',
    label: 'Holo Champion 3D',
    tagline: 'Vương miện Quán quân Vàng',
    modelUrl: 'inline://holo_champion_3d',
    roles: ['student', 'teacher', 'superadmin'],
    bgClass: 'bg-gradient-to-br from-amber-100 via-yellow-50 to-orange-100',
    borderClass: 'border-amber-400',
    textClass: 'text-amber-900',
    badgeText: '550 Xu · Mythic',
    isExclusive3D: true,
    priceCoins: 550,
  },
  {
    id: 'teacher_mentor_3d',
    label: 'Giảng viên 3D',
    tagline: 'Dẫn dắt đội tuyển',
    modelUrl: `${FLUENT_3D}/Teacher/Default/3D/teacher_3d_default.png`,
    roles: ['teacher', 'superadmin'],
    bgClass: 'bg-gradient-to-b from-emerald-50 to-teal-100/80',
    borderClass: 'border-emerald-200',
    textClass: 'text-emerald-700',
    badgeText: 'Giáo viên',
  },
  {
    id: 'teacher_tech_3d',
    label: 'Mentor Công nghệ 3D',
    tagline: 'Chuyên gia thuật toán',
    modelUrl: `${FLUENT_3D}/Technologist/Default/3D/technologist_3d_default.png`,
    roles: ['teacher', 'student'],
    bgClass: 'bg-gradient-to-b from-violet-50 to-indigo-100/80',
    borderClass: 'border-violet-200',
    textClass: 'text-violet-700',
    badgeText: 'Chuyên gia',
  },
  {
    id: 'teacher_glasses_3d',
    label: 'Cô giáo Mentor 3D',
    tagline: 'Đồng hành cùng lớp học',
    modelUrl: `${MEMO_3D}/memo_7.png`,
    roles: ['teacher'],
    bgClass: 'bg-gradient-to-b from-teal-50 to-emerald-100/70',
    borderClass: 'border-teal-200',
    textClass: 'text-teal-700',
    badgeText: 'Giáo viên',
  },
  {
    id: 'admin_director_3d',
    label: 'Giám đốc Điều hành 3D',
    tagline: 'Điều phối học viện',
    modelUrl: `${MEMO_3D}/memo_1.png`,
    roles: ['superadmin', 'teacher'],
    bgClass: 'bg-gradient-to-b from-slate-100 to-indigo-100/80',
    borderClass: 'border-indigo-200',
    textClass: 'text-indigo-800',
    badgeText: 'Superadmin',
  },
  {
    id: 'admin_leader_3d',
    label: 'Quản trị Chiến lược 3D',
    tagline: 'Kiểm soát chất lượng',
    modelUrl: `${MEMO_3D}/memo_5.png`,
    roles: ['superadmin', 'teacher'],
    bgClass: 'bg-gradient-to-b from-indigo-50 to-blue-100/80',
    borderClass: 'border-indigo-200',
    textClass: 'text-indigo-700',
    badgeText: 'Superadmin',
  },
  {
    id: 'admin_crown_3d',
    label: 'Vương miện Root 3D',
    tagline: 'Toàn quyền hệ thống',
    modelUrl: `${FLUENT_3D}/Crown/3D/crown_3d.png`,
    roles: ['superadmin'],
    bgClass: 'bg-gradient-to-b from-amber-50 to-yellow-100/80',
    borderClass: 'border-amber-300',
    textClass: 'text-amber-700',
    badgeText: 'Root Admin',
  },
  {
    id: 'owl',
    label: 'Cú Thông Thái 3D',
    tagline: 'Tư duy logic',
    modelUrl: `${FLUENT_3D}/Owl/3D/owl_3d.png`,
    roles: ['student', 'teacher', 'superadmin'],
    bgClass: 'bg-gradient-to-b from-blue-50 to-sky-100/70',
    borderClass: 'border-blue-200',
    textClass: 'text-blue-700',
    badgeText: 'Linh vật 3D',
  },
  {
    id: 'rocket',
    label: 'Tên Lửa Số 3D',
    tagline: 'Bứt phá tốc độ',
    modelUrl: `${FLUENT_3D}/Rocket/3D/rocket_3d.png`,
    roles: ['student', 'teacher', 'superadmin'],
    bgClass: 'bg-gradient-to-b from-indigo-50 to-sky-100/70',
    borderClass: 'border-indigo-200',
    textClass: 'text-indigo-700',
    badgeText: 'Linh vật 3D',
  },
  {
    id: 'robot',
    label: 'Robot Blockly 3D',
    tagline: 'Lắp ghép chuẩn xác',
    modelUrl: `${FLUENT_3D}/Robot/3D/robot_3d.png`,
    roles: ['student', 'teacher'],
    bgClass: 'bg-gradient-to-b from-emerald-50 to-cyan-100/70',
    borderClass: 'border-emerald-200',
    textClass: 'text-emerald-700',
    badgeText: 'Blockly 3D',
  },
  {
    id: 'astronaut',
    label: 'Phi Hành Gia 3D',
    tagline: 'Khám phá thuật toán',
    modelUrl: `${FLUENT_3D}/Astronaut/Default/3D/astronaut_3d_default.png`,
    roles: ['student', 'teacher', 'superadmin'],
    bgClass: 'bg-gradient-to-b from-sky-50 to-indigo-100/70',
    borderClass: 'border-sky-200',
    textClass: 'text-sky-700',
    badgeText: 'Linh vật 3D',
  },
  {
    id: 'fox',
    label: 'Cáo Nhanh Nhẹn 3D',
    tagline: 'Phản xạ nhạy bén',
    modelUrl: `${FLUENT_3D}/Fox/3D/fox_3d.png`,
    roles: ['student'],
    bgClass: 'bg-gradient-to-b from-amber-50 to-orange-100/70',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-700',
    badgeText: 'Linh vật 3D',
  },
  {
    id: 'cat',
    label: 'Mèo Scratch 3D',
    tagline: 'Sáng tạo không giới hạn',
    modelUrl: `${FLUENT_3D}/Cat%20face/3D/cat_face_3d.png`,
    roles: ['student'],
    bgClass: 'bg-gradient-to-b from-orange-50 to-amber-100/70',
    borderClass: 'border-orange-200',
    textClass: 'text-orange-700',
    badgeText: 'Scratch 3D',
  },
  {
    id: 'python',
    label: 'Rắn Python 3D',
    tagline: 'Chinh phục code',
    modelUrl: `${FLUENT_3D}/Snake/3D/snake_3d.png`,
    roles: ['student', 'teacher'],
    bgClass: 'bg-gradient-to-b from-teal-50 to-emerald-100/70',
    borderClass: 'border-teal-200',
    textClass: 'text-teal-700',
    badgeText: 'Python 3D',
  },
  {
    id: 'trophy',
    label: 'Cúp Vô Địch 3D',
    tagline: 'Mục tiêu Huy chương Vàng',
    modelUrl: `${FLUENT_3D}/Trophy/3D/trophy_3d.png`,
    roles: ['student', 'teacher', 'superadmin'],
    bgClass: 'bg-gradient-to-b from-yellow-50 to-amber-100/80',
    borderClass: 'border-yellow-200',
    textClass: 'text-yellow-700',
    badgeText: 'Thành tích 3D',
  },
];

const Exclusive3DSvg: React.FC<{ id: AvatarId; sizePx: number }> = ({ id, sizePx }) => {
  switch (id) {
    case 'mecha_fox_3d':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <defs>
            <linearGradient id="mfox" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#C2410C" />
            </linearGradient>
          </defs>
          <polygon points="14,14 29,28 16,38" fill="url(#mfox)" />
          <polygon points="66,14 51,28 64,38" fill="url(#mfox)" />
          <path d="M18 32 C18 20, 62 20, 62 32 L56 60 C52 67, 28 67, 24 60 Z" fill="url(#mfox)" />
          <path d="M24 44 L40 64 L56 44 Z" fill="#FFF7ED" />
          <rect x="23" y="34" width="34" height="11" rx="5" fill="#0F172A" />
          <rect x="27" y="37" width="10" height="4.5" rx="2.2" fill="#38BDF8" />
          <rect x="43" y="37" width="10" height="4.5" rx="2.2" fill="#38BDF8" />
          <polygon points="40,56 36,51 44,51" fill="#0F172A" />
        </svg>
      );
    case 'cyber_owl_3d':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <defs>
            <linearGradient id="cowl" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <circle cx="40" cy="43" r="24" fill="url(#cowl)" />
          <polygon points="20,24 28,16 32,26" fill="#0284C7" />
          <polygon points="60,24 52,16 48,26" fill="#0284C7" />
          <circle cx="31" cy="39" r="9.5" fill="#0F172A" stroke="#7DD3FC" strokeWidth="2" />
          <circle cx="49" cy="39" r="9.5" fill="#0F172A" stroke="#7DD3FC" strokeWidth="2" />
          <circle cx="31" cy="39" r="3.5" fill="#22D3EE" />
          <circle cx="49" cy="39" r="3.5" fill="#22D3EE" />
          <polygon points="40,46 36,53 44,53" fill="#FBBF24" />
        </svg>
      );
    case 'astro_panda_3d':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <circle cx="40" cy="40" r="27" fill="#E0E7FF" stroke="#4F46E5" strokeWidth="2.5" />
          <circle cx="24" cy="24" r="7" fill="#1E293B" />
          <circle cx="56" cy="24" r="7" fill="#1E293B" />
          <circle cx="40" cy="42" r="18" fill="#FFFFFF" />
          <ellipse cx="32" cy="40" rx="5.5" ry="7" transform="rotate(-12 32 40)" fill="#1E293B" />
          <ellipse cx="48" cy="40" rx="5.5" ry="7" transform="rotate(12 48 40)" fill="#1E293B" />
          <circle cx="32" cy="39" r="2" fill="#38BDF8" />
          <circle cx="48" cy="39" r="2" fill="#38BDF8" />
          <ellipse cx="40" cy="48" rx="3.2" ry="2.2" fill="#0F172A" />
          <path d="M22 28 Q40 16 58 28" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" />
        </svg>
      );
    case 'quantum_bot_3d':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <defs>
            <linearGradient id="qbot" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2DD4BF" />
              <stop offset="100%" stopColor="#0F766E" />
            </linearGradient>
          </defs>
          <rect x="38" y="8" width="4" height="9" rx="2" fill="#0F766E" />
          <circle cx="40" cy="8" r="4" fill="#22D3EE" />
          <rect x="17" y="18" width="46" height="42" rx="14" fill="url(#qbot)" />
          <rect x="23" y="27" width="34" height="20" rx="9" fill="#0F172A" />
          <circle cx="33" cy="37" r="4" fill="#22D3EE" />
          <circle cx="47" cy="37" r="4" fill="#22D3EE" />
          <path d="M31 54 H49" stroke="#CCFBF1" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'dragon_coder_3d':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <defs>
            <linearGradient id="dcode" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#065F46" />
            </linearGradient>
          </defs>
          <polygon points="18,16 30,27 20,33" fill="#FBBF24" />
          <polygon points="62,16 50,27 60,33" fill="#FBBF24" />
          <path d="M18 33 C18 20, 62 20, 62 33 L55 61 C50 67, 30 67, 25 61 Z" fill="url(#dcode)" />
          <path d="M27 36 H36 L34 43 H27 Z" fill="#FDE047" />
          <path d="M53 36 H44 L46 43 H53 Z" fill="#FDE047" />
          <circle cx="32" cy="39.5" r="2" fill="#0F172A" />
          <circle cx="48" cy="39.5" r="2" fill="#0F172A" />
          <path d="M31 53 Q40 59 49 53" fill="none" stroke="#A7F3D0" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'holo_champion_3d':
    default:
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <defs>
            <linearGradient id="hchamp" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <polygon points="20,25 27,11 40,21 53,11 60,25" fill="url(#hchamp)" />
          <circle cx="40" cy="46" r="21" fill="url(#hchamp)" stroke="#FEF08A" strokeWidth="2" />
          <rect x="26" y="38" width="28" height="12" rx="6" fill="#0F172A" />
          <circle cx="34" cy="44" r="3" fill="#FDE047" />
          <circle cx="46" cy="44" r="3" fill="#FDE047" />
          <polygon points="40,54 36,60 44,60" fill="#FFFFFF" opacity="0.9" />
        </svg>
      );
  }
};

export function getDefaultAvatarForRole(role?: UserRole): AvatarId {
  if (role === 'superadmin') return 'admin_director_3d';
  if (role === 'teacher') return 'teacher_mentor_3d';
  return 'student_grad_3d';
}

export function getRecommendedAvatarsForRole(role?: UserRole): AvatarCatalogItem[] {
  const target: UserRole = role ?? 'student';
  const primary = AVATAR_CATALOG.filter((a) => a.roles.includes(target));
  const secondary = AVATAR_CATALOG.filter((a) => !a.roles.includes(target));
  return [...primary, ...secondary];
}

const SIZE_CLASSES: Record<
  'xs' | 'sm' | 'md' | 'lg' | 'xl',
  { box: string; img: string; px: number }
> = {
  xs: { box: 'h-7 w-7 rounded-lg p-0.5', img: 'h-5.5 w-5.5', px: 22 },
  sm: { box: 'h-9 w-9 rounded-xl p-0.5', img: 'h-7.5 w-7.5', px: 30 },
  md: { box: 'h-11 w-11 rounded-xl p-1', img: 'h-9 w-9', px: 36 },
  lg: { box: 'h-16 w-16 rounded-2xl p-1.5', img: 'h-13 w-13', px: 52 },
  xl: { box: 'h-24 w-24 rounded-3xl p-2', img: 'h-20 w-20', px: 80 },
};

interface StudentAvatarProps {
  avatarId?: string | null;
  role?: UserRole;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  interactive3D?: boolean;
  locked?: boolean;
  className?: string;
}

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  avatarId,
  role,
  size = 'md',
  interactive3D = false,
  locked = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedId = avatarId ? normalizeAvatarId(avatarId) : getDefaultAvatarForRole(role);
  const item = AVATAR_CATALOG.find((a) => a.id === resolvedId) ?? AVATAR_CATALOG[0];
  const dims = SIZE_CLASSES[size];
  const isInline3D = item.modelUrl.startsWith('inline://') || EXCLUSIVE_3D_AVATAR_MAP.has(item.id);

  useEffect(() => {
    setImgFailed(false);
  }, [item.modelUrl]);

  const renderFallbackIcon = () => {
    if (role === 'superadmin') {
      return <ShieldCheck className={dims.img} aria-hidden="true" />;
    }
    if (resolvedId === 'robot' || resolvedId === 'python') {
      return <Cpu className={dims.img} aria-hidden="true" />;
    }
    if (resolvedId === 'trophy' || resolvedId === 'admin_crown_3d') {
      return <Award className={dims.img} aria-hidden="true" />;
    }
    return <UserRound className={dims.img} aria-hidden="true" />;
  };

  return (
    <span
      title={item.label}
      className={`relative inline-flex items-center justify-center border shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] shrink-0 overflow-hidden transition-transform duration-300 ${
        interactive3D ? 'hover:scale-105 hover:-rotate-2 surface-3d-sheen' : ''
      } ${dims.box} ${item.bgClass} ${item.borderClass} ${item.textClass} ${className}`}
    >
      {isInline3D ? (
        <Exclusive3DSvg id={item.id} sizePx={dims.px} />
      ) : !imgFailed ? (
        <img
          src={item.modelUrl}
          alt={item.label}
          width={dims.px}
          height={dims.px}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`${dims.img} object-contain drop-shadow-xs select-none pointer-events-none`}
        />
      ) : (
        renderFallbackIcon()
      )}

      {isInline3D && !locked && (size === 'lg' || size === 'xl') && (
        <span className="pointer-events-none absolute top-1 right-1 inline-flex items-center justify-center rounded-full bg-white/85 px-1 py-0.5 text-[9px] font-extrabold text-amber-700 shadow-2xs">
          <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
        </span>
      )}

      {locked && (
        <span className="absolute inset-0 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px]">
          <Lock className="h-4 w-4 text-white drop-shadow-xs" aria-hidden="true" />
        </span>
      )}
    </span>
  );
};
