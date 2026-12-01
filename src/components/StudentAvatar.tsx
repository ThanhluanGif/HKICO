import React, { useEffect, useState } from 'react';
import { Award, Cpu, ShieldCheck, UserRound } from 'lucide-react';
import { AvatarId, UserRole } from '../types/exam';
import { normalizeAvatarId } from '../utils/accountValidation';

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
}

const FLUENT_3D = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets';
const MEMO_3D = 'https://cdn.jsdelivr.net/gh/alohe/avatars/png';

/** Curated 3D character models and Fluent 3D collectibles sourced from open web CDNs. */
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
  className?: string;
}

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  avatarId,
  role,
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedId = avatarId ? normalizeAvatarId(avatarId) : getDefaultAvatarForRole(role);
  const item = AVATAR_CATALOG.find((a) => a.id === resolvedId) ?? AVATAR_CATALOG[0];
  const dims = SIZE_CLASSES[size];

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
      className={`inline-flex items-center justify-center border shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] shrink-0 overflow-hidden ${dims.box} ${item.bgClass} ${item.borderClass} ${item.textClass} ${className}`}
    >
      {!imgFailed ? (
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
    </span>
  );
};
