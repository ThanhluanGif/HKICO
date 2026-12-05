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
    id: 'kid_ninja_3d',
    label: 'Code Ninja Nhí 3D',
    tagline: 'Ninja nhí đeo băng đô LED xanh',
    modelUrl: '/assets/avatars/kid_ninja_3d.jpg',
    roles: ['student', 'teacher'],
    bgClass: 'bg-gradient-to-br from-sky-100 via-blue-50 to-cyan-100',
    borderClass: 'border-sky-300',
    textClass: 'text-sky-900',
    badgeText: '80 Xu · Kid 3D',
    isExclusive3D: true,
    priceCoins: 80,
  },
  {
    id: 'kid_dino_3d',
    label: 'Dino Blockly 3D',
    tagline: 'Khủng long con lắp ghép khối lệnh',
    modelUrl: 'inline://kid_dino_3d',
    roles: ['student', 'teacher'],
    bgClass: 'bg-gradient-to-br from-emerald-100 via-teal-50 to-lime-100',
    borderClass: 'border-emerald-300',
    textClass: 'text-emerald-900',
    badgeText: '100 Xu · Kid 3D',
    isExclusive3D: true,
    priceCoins: 100,
  },
  {
    id: 'kid_unicorn_3d',
    label: 'Kỳ Lân Sáng Tạo 3D',
    tagline: 'Kỳ lân cầu vồng lấp lánh',
    modelUrl: 'inline://kid_unicorn_3d',
    roles: ['student', 'teacher'],
    bgClass: 'bg-gradient-to-br from-pink-100 via-fuchsia-50 to-violet-100',
    borderClass: 'border-pink-300',
    textClass: 'text-fuchsia-900',
    badgeText: '140 Xu · Kid Star',
    isExclusive3D: true,
    priceCoins: 140,
  },
  {
    id: 'kid_shiba_3d',
    label: 'Shiba Siêu Sao 3D',
    tagline: 'Cún Shiba tai nghe & sao vàng',
    modelUrl: '/assets/avatars/kid_shiba_3d.jpg',
    roles: ['student', 'teacher'],
    bgClass: 'bg-gradient-to-br from-amber-100 via-orange-50 to-yellow-100',
    borderClass: 'border-amber-300',
    textClass: 'text-amber-900',
    badgeText: '160 Xu · Kid Star',
    isExclusive3D: true,
    priceCoins: 160,
  },
  {
    id: 'kid_astronaut_3d',
    label: 'Phi Hành Gia Nhí 3D',
    tagline: 'Nhà thám hiểm vũ trụ nhí',
    modelUrl: 'inline://kid_astronaut_3d',
    roles: ['student', 'teacher', 'superadmin'],
    bgClass: 'bg-gradient-to-br from-indigo-100 via-blue-50 to-cyan-100',
    borderClass: 'border-indigo-300',
    textClass: 'text-indigo-900',
    badgeText: '220 Xu · Kid Hero',
    isExclusive3D: true,
    priceCoins: 220,
  },
  {
    id: 'kid_phoenix_3d',
    label: 'Phượng Hoàng Lửa 3D',
    tagline: 'Linh thú rực sáng Huy chương Vàng',
    modelUrl: 'inline://kid_phoenix_3d',
    roles: ['student', 'teacher', 'superadmin'],
    bgClass: 'bg-gradient-to-br from-orange-100 via-rose-50 to-amber-100',
    borderClass: 'border-orange-400',
    textClass: 'text-orange-950',
    badgeText: '360 Xu · Legend Kid',
    isExclusive3D: true,
    priceCoins: 360,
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
    modelUrl: `${FLUENT_3D}/Cat/3D/cat_3d.png`,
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
    case 'kid_ninja_3d':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-md">
          <defs>
            <radialGradient id="kninja-bg" cx="35%" cy="28%" r="70%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </radialGradient>
            <linearGradient id="kninja-skin" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDE2C8" />
              <stop offset="100%" stopColor="#F3B890" />
            </linearGradient>
          </defs>
          <circle cx="40" cy="42" r="26" fill="url(#kninja-bg)" />
          <ellipse cx="40" cy="46" rx="17" ry="15" fill="url(#kninja-skin)" />
          <rect x="18" y="25" width="44" height="12" rx="6" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.8" />
          <rect x="23" y="28.5" width="34" height="5" rx="2.5" fill="#22D3EE" />
          <circle cx="33" cy="45" r="3.4" fill="#0F172A" />
          <circle cx="47" cy="45" r="3.4" fill="#0F172A" />
          <circle cx="34" cy="43.8" r="1.2" fill="#FFFFFF" />
          <circle cx="48" cy="43.8" r="1.2" fill="#FFFFFF" />
          <ellipse cx="27" cy="49.5" rx="3" ry="1.8" fill="#FB7185" opacity="0.45" />
          <ellipse cx="53" cy="49.5" rx="3" ry="1.8" fill="#FB7185" opacity="0.45" />
          <path d="M35 53 Q40 57 45 53" fill="none" stroke="#9A3412" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M24 22 Q40 14 56 22" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.4" strokeLinecap="round" />
        </svg>
      );
    case 'kid_dino_3d':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-md">
          <defs>
            <radialGradient id="kdino-body" cx="35%" cy="25%" r="75%">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="55%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#047857" />
            </radialGradient>
            <radialGradient id="kdino-belly" cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FEF9C3" />
              <stop offset="100%" stopColor="#FDE047" />
            </radialGradient>
          </defs>
          {/* 3D crest spikes */}
          <path d="M34 11 L40 4 L46 11 Z" fill="#F59E0B" />
          <path d="M22 18 L25 10 L32 14 Z" fill="#FBBF24" />
          <path d="M58 18 L55 10 L48 14 Z" fill="#FBBF24" />
          {/* Chubby 3D clay head */}
          <ellipse cx="40" cy="44" rx="25" ry="23" fill="url(#kdino-body)" />
          <ellipse cx="40" cy="54" rx="16" ry="11" fill="url(#kdino-belly)" />
          {/* Specular clay shine */}
          <ellipse cx="30" cy="28" rx="9" ry="4" transform="rotate(-22 30 28)" fill="#FFFFFF" opacity="0.4" />
          {/* Coding goggles */}
          <rect x="17" y="31" width="46" height="14" rx="7" fill="#EA580C" stroke="#FED7AA" strokeWidth="1.5" />
          <circle cx="30" cy="38" r="6.5" fill="#FFFBEB" stroke="#FB923C" strokeWidth="1.8" />
          <circle cx="50" cy="38" r="6.5" fill="#FFFBEB" stroke="#FB923C" strokeWidth="1.8" />
          <circle cx="31" cy="38" r="3" fill="#0F172A" />
          <circle cx="51" cy="38" r="3" fill="#0F172A" />
          <circle cx="32.2" cy="36.8" r="1.1" fill="#FFFFFF" />
          <circle cx="52.2" cy="36.8" r="1.1" fill="#FFFFFF" />
          {/* Cute rosy cheeks & smile */}
          <ellipse cx="23" cy="48" rx="3.5" ry="2" fill="#FB7185" opacity="0.5" />
          <ellipse cx="57" cy="48" rx="3.5" ry="2" fill="#FB7185" opacity="0.5" />
          <path d="M33 52 Q40 58 47 52" fill="none" stroke="#064E3B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'kid_unicorn_3d':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-md">
          <defs>
            <linearGradient id="kuni-horn" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="50%" stopColor="#F472B6" />
              <stop offset="100%" stopColor="#60A5FA" />
            </linearGradient>
            <radialGradient id="kuni-face" cx="38%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="70%" stopColor="#FDF2F8" />
              <stop offset="100%" stopColor="#E9D5FF" />
            </radialGradient>
            <linearGradient id="kuni-mane" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F472B6" />
              <stop offset="50%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          {/* Ears */}
          <polygon points="19,32 21,17 31,26" fill="#FBCFE8" stroke="#F472B6" strokeWidth="1.5" />
          <polygon points="61,32 59,17 49,26" fill="#FBCFE8" stroke="#F472B6" strokeWidth="1.5" />
          {/* Rainbow 3D horn */}
          <polygon points="40,4 34,26 46,26" fill="url(#kuni-horn)" />
          <path d="M36 17 L44 15 M35 22 L45 20" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.7" />
          {/* Head */}
          <circle cx="40" cy="45" r="22" fill="url(#kuni-face)" stroke="#E9D5FF" strokeWidth="1.5" />
          {/* Swooping pastel mane */}
          <path d="M24 28 Q36 18 52 27 Q43 33 34 30 Z" fill="url(#kuni-mane)" />
          {/* Big sparkly eyes */}
          <circle cx="32" cy="43" r="4" fill="#3B0764" />
          <circle cx="48" cy="43" r="4" fill="#3B0764" />
          <circle cx="33.3" cy="41.5" r="1.5" fill="#FFFFFF" />
          <circle cx="49.3" cy="41.5" r="1.5" fill="#FFFFFF" />
          <ellipse cx="25" cy="49" rx="3.5" ry="2" fill="#F472B6" opacity="0.55" />
          <ellipse cx="55" cy="49" rx="3.5" ry="2" fill="#F472B6" opacity="0.55" />
          <ellipse cx="40" cy="54" rx="11" ry="7" fill="#FCE7F3" />
          <path d="M35 54 Q40 58 45 54" fill="none" stroke="#9D174D" strokeWidth="2.2" strokeLinecap="round" />
          {/* Sparkle stars */}
          <path d="M14 40 L16 36 L18 40 L22 42 L18 44 L16 48 L14 44 L10 42 Z" fill="#FBBF24" />
          <path d="M64 36 L65.5 33 L67 36 L70 37.5 L67 39 L65.5 42 L64 39 L61 37.5 Z" fill="#38BDF8" />
        </svg>
      );
    case 'kid_shiba_3d':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-md">
          <defs>
            <radialGradient id="kshiba-fur" cx="35%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#FCD34D" />
              <stop offset="65%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </radialGradient>
          </defs>
          <path d="M18 35 A22 22 0 0 1 62 35" fill="none" stroke="#2DD4BF" strokeWidth="5.5" strokeLinecap="round" />
          <polygon points="20,30 24,14 34,25" fill="url(#kshiba-fur)" />
          <polygon points="60,30 56,14 46,25" fill="url(#kshiba-fur)" />
          <circle cx="40" cy="44" r="21" fill="url(#kshiba-fur)" />
          <ellipse cx="40" cy="50" rx="15" ry="12" fill="#FFFBEB" />
          <rect x="12" y="34" width="7" height="16" rx="3.5" fill="#14B8A6" />
          <rect x="61" y="34" width="7" height="16" rx="3.5" fill="#14B8A6" />
          <circle cx="32.5" cy="41" r="3.2" fill="#1E293B" />
          <circle cx="47.5" cy="41" r="3.2" fill="#1E293B" />
          <circle cx="33.5" cy="39.8" r="1.2" fill="#FFFFFF" />
          <circle cx="48.5" cy="39.8" r="1.2" fill="#FFFFFF" />
          <ellipse cx="40" cy="47" rx="3.4" ry="2.4" fill="#1E293B" />
          <path d="M35 53 Q40 57 45 53" fill="none" stroke="#9A3412" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="40,61 42,65 46,65 43,67.5 44,71 40,69 36,71 37,67.5 34,65 38,65" fill="#FACC15" />
        </svg>
      );
    case 'kid_astronaut_3d':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-md">
          <defs>
            <radialGradient id="kastro-helm" cx="32%" cy="25%" r="75%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#E0E7FF" />
              <stop offset="100%" stopColor="#6366F1" />
            </radialGradient>
            <linearGradient id="kastro-visor" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="60%" stopColor="#1E3A8A" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          {/* Antenna */}
          <rect x="38.5" y="6" width="3" height="8" rx="1.5" fill="#6366F1" />
          <circle cx="40" cy="6" r="3.5" fill="#38BDF8" />
          {/* 3D Round Space Helmet */}
          <circle cx="40" cy="42" r="27" fill="url(#kastro-helm)" stroke="#4F46E5" strokeWidth="2" />
          {/* Ear pods */}
          <rect x="10" y="34" width="6" height="16" rx="3" fill="#3B82F6" />
          <rect x="64" y="34" width="6" height="16" rx="3" fill="#3B82F6" />
          {/* Glossy space visor */}
          <rect x="20" y="27" width="40" height="27" rx="13.5" fill="url(#kastro-visor)" stroke="#93C5FD" strokeWidth="1.8" />
          {/* Cute glowing digital eyes */}
          <circle cx="32" cy="40" r="4" fill="#38BDF8" />
          <circle cx="48" cy="40" r="4" fill="#38BDF8" />
          <circle cx="33.5" cy="38.5" r="1.5" fill="#FFFFFF" />
          <circle cx="49.5" cy="38.5" r="1.5" fill="#FFFFFF" />
          <path d="M35 47 Q40 50.5 45 47" fill="none" stroke="#7DD3FC" strokeWidth="2.2" strokeLinecap="round" />
          {/* Glass curved reflection */}
          <path d="M25 32 Q36 28 48 31" fill="none" stroke="#FFFFFF" strokeWidth="2.2" opacity="0.55" strokeLinecap="round" />
          {/* Gold rocket badge */}
          <circle cx="40" cy="63" r="5" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.2" />
          <polygon points="40,59.5 42.5,64.5 37.5,64.5" fill="#FFFFFF" />
        </svg>
      );
    case 'kid_phoenix_3d':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-md">
          <defs>
            <radialGradient id="kphx-body" cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="48%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#BE123C" />
            </radialGradient>
            <linearGradient id="kphx-crest" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
          </defs>
          {/* Fiery 3D wing flares */}
          <path d="M12 48 Q12 30 26 36 L22 55 Z" fill="#FB7185" />
          <path d="M68 48 Q68 30 54 36 L58 55 Z" fill="#FB7185" />
          {/* Golden crown crest */}
          <path d="M32 21 L28 10 L37 16 L40 6 L43 16 L52 10 L48 21 Z" fill="url(#kphx-crest)" />
          {/* Chibi 3D round face */}
          <circle cx="40" cy="44" r="22" fill="url(#kphx-body)" stroke="#FDE047" strokeWidth="1.5" />
          <ellipse cx="32" cy="30" rx="8" ry="3.5" transform="rotate(-18 32 30)" fill="#FFFFFF" opacity="0.35" />
          {/* Heroic eyes */}
          <ellipse cx="31.5" cy="42" rx="4.2" ry="4.8" fill="#1E293B" />
          <ellipse cx="48.5" cy="42" rx="4.2" ry="4.8" fill="#1E293B" />
          <circle cx="33" cy="40.3" r="1.7" fill="#FFFFFF" />
          <circle cx="50" cy="40.3" r="1.7" fill="#FFFFFF" />
          <circle cx="30" cy="44" r="0.9" fill="#FDE047" />
          <circle cx="47" cy="44" r="0.9" fill="#FDE047" />
          {/* Golden beak */}
          <polygon points="40,46 35,52 40,56 45,52" fill="#FACC15" stroke="#FEF08A" strokeWidth="1" />
          {/* Rosy cheeks */}
          <ellipse cx="24" cy="48" rx="3" ry="1.8" fill="#FFE4E6" opacity="0.65" />
          <ellipse cx="56" cy="48" rx="3" ry="1.8" fill="#FFE4E6" opacity="0.65" />
        </svg>
      );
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

interface HumanPortraitTheme {
  bgStart: string;
  bgEnd: string;
  hair: string;
  shirt: string;
  accent: string;
  hasCap?: boolean;
  hasGradCap?: boolean;
  hasGlasses?: boolean;
  isFemale?: boolean;
}

const HUMAN_PORTRAIT_THEMES: Partial<Record<AvatarId, HumanPortraitTheme>> = {
  student_grad_3d: {
    bgStart: '#38BDF8',
    bgEnd: '#1D4ED8',
    hair: '#1E293B',
    shirt: '#0F172A',
    accent: '#FBBF24',
    hasGradCap: true,
  },
  student_boy_3d: {
    bgStart: '#FBBF24',
    bgEnd: '#EA580C',
    hair: '#292524',
    shirt: '#2563EB',
    accent: '#FDE047',
  },
  student_girl_3d: {
    bgStart: '#FB7185',
    bgEnd: '#DB2777',
    hair: '#3F271E',
    shirt: '#EC4899',
    accent: '#FDE68A',
    isFemale: true,
  },
  student_cap_3d: {
    bgStart: '#60A5FA',
    bgEnd: '#0369A1',
    hair: '#0F172A',
    shirt: '#0284C7',
    accent: '#FF8800',
    hasCap: true,
  },
  teacher_mentor_3d: {
    bgStart: '#34D399',
    bgEnd: '#047857',
    hair: '#1E293B',
    shirt: '#0F766E',
    accent: '#FBBF24',
    hasGlasses: true,
  },
  teacher_tech_3d: {
    bgStart: '#A78BFA',
    bgEnd: '#4338CA',
    hair: '#1E1B4B',
    shirt: '#312E81',
    accent: '#38BDF8',
    hasGlasses: true,
  },
  teacher_glasses_3d: {
    bgStart: '#2DD4BF',
    bgEnd: '#0F766E',
    hair: '#451A03',
    shirt: '#0D9488',
    accent: '#FEF08A',
    hasGlasses: true,
    isFemale: true,
  },
  admin_director_3d: {
    bgStart: '#6366F1',
    bgEnd: '#1E1B4B',
    hair: '#0F172A',
    shirt: '#0B2242',
    accent: '#F59E0B',
    hasGlasses: true,
  },
  admin_leader_3d: {
    bgStart: '#3B82F6',
    bgEnd: '#1E3A8A',
    hair: '#1F2937',
    shirt: '#1E293B',
    accent: '#38BDF8',
  },
};

/** Full-color 3D SVG fallback portraits used whenever external CDN avatars fail or load offline. */
const StandardPortraitSvg: React.FC<{ id: AvatarId; sizePx: number }> = ({ id, sizePx }) => {
  const human = HUMAN_PORTRAIT_THEMES[id];
  if (human) {
    const gid = `hp-${id}`;
    return (
      <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
        <defs>
          <radialGradient id={gid} cx="35%" cy="25%" r="75%">
            <stop offset="0%" stopColor={human.bgStart} />
            <stop offset="100%" stopColor={human.bgEnd} />
          </radialGradient>
        </defs>
        <circle cx="40" cy="40" r="35" fill={`url(#${gid})`} />
        <path d="M16 70 C19 54, 61 54, 64 70 Z" fill={human.shirt} />
        <path d="M35 55 L40 64 L45 55 Z" fill={human.accent} />
        {human.isFemale && (
          <path d="M21 36 C21 20, 59 20, 59 36 V54 H21 Z" fill={human.hair} />
        )}
        <circle cx="40" cy="36" r="15.5" fill="#FDE2C8" />
        <path d="M24 34 C24 19, 56 19, 56 34 C51 27, 29 27, 24 34 Z" fill={human.hair} />
        {human.hasGradCap && (
          <>
            <polygon points="18,22 40,12 62,22 40,30" fill="#0F172A" stroke={human.accent} strokeWidth="1.5" />
            <line x1="57" y1="23" x2="57" y2="35" stroke={human.accent} strokeWidth="2.2" />
            <circle cx="57" cy="36" r="2.2" fill={human.accent} />
          </>
        )}
        {human.hasCap && (
          <>
            <path d="M24 27 C26 16, 54 16, 56 27 Z" fill={human.accent} />
            <rect x="23" y="25" width="38" height="4.5" rx="2.2" fill="#0F172A" />
          </>
        )}
        <circle cx="34.5" cy="37" r="2.3" fill="#0F172A" />
        <circle cx="45.5" cy="37" r="2.3" fill="#0F172A" />
        {human.hasGlasses && (
          <g fill="none" stroke="#0F172A" strokeWidth="1.8">
            <rect x="29" y="33" width="10" height="8" rx="3" />
            <rect x="41" y="33" width="10" height="8" rx="3" />
            <line x1="39" y1="37" x2="41" y2="37" />
          </g>
        )}
        <path d="M35.5 44.5 Q40 48.5 44.5 44.5" fill="none" stroke="#9A3412" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  switch (id) {
    case 'cat':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <circle cx="40" cy="40" r="35" fill="#FDBA74" />
          <polygon points="19,32 18,13 35,23" fill="#EA580C" />
          <polygon points="61,32 62,13 45,23" fill="#EA580C" />
          <circle cx="40" cy="43" r="21" fill="#FB923C" />
          <ellipse cx="40" cy="48" rx="13" ry="10" fill="#FFF7ED" />
          <circle cx="33" cy="40" r="3" fill="#0F172A" />
          <circle cx="47" cy="40" r="3" fill="#0F172A" />
          <polygon points="40,45 37,48 43,48" fill="#F43F5E" />
          <path d="M35 51 Q40 55 45 51" fill="none" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'fox':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <circle cx="40" cy="40" r="35" fill="#FED7AA" />
          <polygon points="18,34 19,12 36,24" fill="#C2410C" />
          <polygon points="62,34 61,12 44,24" fill="#C2410C" />
          <path d="M18 36 C18 22, 62 22, 62 36 L40 64 Z" fill="#EA580C" />
          <path d="M22 42 L40 64 L58 42 Q40 48 22 42 Z" fill="#FFFBEB" />
          <circle cx="32.5" cy="38" r="2.8" fill="#0F172A" />
          <circle cx="47.5" cy="38" r="2.8" fill="#0F172A" />
          <circle cx="40" cy="54" r="3.2" fill="#0F172A" />
        </svg>
      );
    case 'owl':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <circle cx="40" cy="40" r="35" fill="#0B2242" />
          <ellipse cx="40" cy="44" rx="22" ry="23" fill="#1E40AF" />
          <ellipse cx="40" cy="52" rx="13" ry="12" fill="#E0F2FE" />
          <circle cx="32" cy="36" r="8" fill="#FFFFFF" stroke="#FF8800" strokeWidth="2.5" />
          <circle cx="48" cy="36" r="8" fill="#FFFFFF" stroke="#FF8800" strokeWidth="2.5" />
          <circle cx="32" cy="36" r="3.4" fill="#0F172A" />
          <circle cx="48" cy="36" r="3.4" fill="#0F172A" />
          <polygon points="40,40 36,46 44,46" fill="#F59E0B" />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <circle cx="40" cy="40" r="35" fill="#1E1B4B" />
          <path d="M40 12 C52 24, 54 44, 48 56 H32 C26 44, 28 24, 40 12 Z" fill="#F8FAFC" />
          <path d="M40 12 C45 18, 48 24, 49 28 H31 C32 24, 35 18, 40 12 Z" fill="#EF4444" />
          <circle cx="40" cy="37" r="6.5" fill="#38BDF8" stroke="#0B2242" strokeWidth="2.2" />
          <polygon points="31,46 21,58 32,56" fill="#F97316" />
          <polygon points="49,46 59,58 48,56" fill="#F97316" />
          <polygon points="36,56 40,68 44,56" fill="#FACC15" />
        </svg>
      );
    case 'robot':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <circle cx="40" cy="40" r="35" fill="#0F766E" />
          <line x1="40" y1="11" x2="40" y2="21" stroke="#CBD5E1" strokeWidth="3" />
          <circle cx="40" cy="11" r="4" fill="#F59E0B" />
          <rect x="20" y="21" width="40" height="36" rx="11" fill="#F1F5F9" />
          <rect x="25" y="28" width="30" height="14" rx="5" fill="#0F172A" />
          <circle cx="33" cy="35" r="3.5" fill="#2DD4BF" />
          <circle cx="47" cy="35" r="3.5" fill="#2DD4BF" />
          <rect x="31" y="46" width="18" height="5" rx="2.5" fill="#64748B" />
        </svg>
      );
    case 'astronaut':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <circle cx="40" cy="40" r="35" fill="#0B2242" />
          <circle cx="40" cy="40" r="23" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
          <rect x="23" y="28" width="34" height="22" rx="10" fill="#1E3A8A" />
          <path d="M27 33 Q33 30 39 33" stroke="#7DD3FC" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <circle cx="33" cy="40" r="2.6" fill="#FDE047" />
          <circle cx="47" cy="40" r="2.6" fill="#FDE047" />
        </svg>
      );
    case 'python':
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <circle cx="40" cy="40" r="35" fill="#064E3B" />
          <path d="M26 52 C22 36, 32 22, 46 24 C56 26, 58 36, 48 42 C38 47, 46 58, 56 54" fill="none" stroke="#34D399" strokeWidth="10" strokeLinecap="round" />
          <circle cx="51" cy="29" r="2.5" fill="#0F172A" />
          <circle cx="40" cy="54" r="4" fill="#FACC15" />
        </svg>
      );
    case 'trophy':
    case 'admin_crown_3d':
    default:
      return (
        <svg viewBox="0 0 80 80" width={sizePx} height={sizePx} className="drop-shadow-sm">
          <circle cx="40" cy="40" r="35" fill="#FEF3C7" />
          <path d="M24 20 H56 V36 C56 47, 49 53, 40 53 C31 53, 24 47, 24 36 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          <rect x="36" y="53" width="8" height="9" fill="#D97706" />
          <rect x="28" y="61" width="24" height="6" rx="3" fill="#92400E" />
          <polygon points="40,26 43,33 50,33 44,37 46,44 40,40 34,44 36,37 30,33 37,33" fill="#FEF08A" />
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
  const hasPhotoAsset = item.modelUrl.startsWith('/assets/') || item.modelUrl.startsWith('https://');
  const isInline3D = item.modelUrl.startsWith('inline://') || (EXCLUSIVE_3D_AVATAR_MAP.has(item.id) && !hasPhotoAsset);
  const isCustomPhoto3D = item.modelUrl.startsWith('/assets/');

  useEffect(() => {
    setImgFailed(false);
  }, [item.modelUrl]);

  const renderFallbackIcon = () => {
    if (isCustomPhoto3D || EXCLUSIVE_3D_AVATAR_MAP.has(item.id)) {
      return <Exclusive3DSvg id={item.id} sizePx={dims.px} />;
    }
    return <StandardPortraitSvg id={item.id} sizePx={dims.px} />;
  };

  return (
    <span
      title={item.label}
      className={`relative inline-flex items-center justify-center border shadow-[inset_0_2px_3px_rgba(255,255,255,0.85),0_4px_10px_-3px_rgba(15,23,42,0.18)] shrink-0 overflow-hidden transition-transform duration-300 ${
        interactive3D ? 'hover:scale-105 hover:-rotate-2 surface-3d-sheen' : ''
      } ${isCustomPhoto3D && !imgFailed ? 'p-0' : ''} ${dims.box} ${item.bgClass} ${item.borderClass} ${item.textClass} ${className}`}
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
          loading="eager"
          decoding="async"
          onError={() => setImgFailed(true)}
          className={
            isCustomPhoto3D
              ? 'h-full w-full object-cover select-none pointer-events-none'
              : `${dims.img} object-contain drop-shadow-xs select-none pointer-events-none`
          }
        />
      ) : (
        renderFallbackIcon()
      )}

      {(isInline3D || isCustomPhoto3D) && !locked && (size === 'lg' || size === 'xl') && (
        <span className="pointer-events-none absolute top-1 right-1 inline-flex items-center justify-center rounded-full bg-white/90 px-1 py-0.5 text-[9px] font-extrabold text-amber-700 shadow-xs">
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
