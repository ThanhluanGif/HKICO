import React from 'react';
import { AvatarId } from '../types/exam';
import { normalizeAvatarId } from '../utils/accountValidation';

export interface AvatarCatalogItem {
  id: AvatarId;
  label: string;
  tagline: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

export const AVATAR_CATALOG: AvatarCatalogItem[] = [
  {
    id: 'owl',
    label: 'Cú Thông Thái',
    tagline: 'Tư duy logic',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
    textClass: 'text-blue-700',
  },
  {
    id: 'rocket',
    label: 'Tên Lửa Số',
    tagline: 'Bứt phá tốc độ',
    bgClass: 'bg-indigo-50',
    borderClass: 'border-indigo-200',
    textClass: 'text-indigo-700',
  },
  {
    id: 'robot',
    label: 'Robot Blockly',
    tagline: 'Lắp ghép chuẩn xác',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    textClass: 'text-emerald-700',
  },
  {
    id: 'astronaut',
    label: 'Phi Hành Gia',
    tagline: 'Khám phá thuật toán',
    bgClass: 'bg-sky-50',
    borderClass: 'border-sky-200',
    textClass: 'text-sky-700',
  },
  {
    id: 'fox',
    label: 'Cáo Nhanh Nhẹn',
    tagline: 'Phản xạ nhạy bén',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-700',
  },
  {
    id: 'cat',
    label: 'Mèo Scratch',
    tagline: 'Sáng tạo không giới hạn',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-200',
    textClass: 'text-orange-700',
  },
  {
    id: 'python',
    label: 'Rắn Python',
    tagline: 'Chinh phục code',
    bgClass: 'bg-teal-50',
    borderClass: 'border-teal-200',
    textClass: 'text-teal-700',
  },
  {
    id: 'trophy',
    label: 'Cúp Vô Địch',
    tagline: 'Mục tiêu Huy chương Vàng',
    bgClass: 'bg-yellow-50',
    borderClass: 'border-yellow-200',
    textClass: 'text-yellow-700',
  },
];

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', { box: string; icon: string }> = {
  xs: { box: 'h-6 w-6 rounded-md', icon: 'h-4 w-4' },
  sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-5 w-5' },
  md: { box: 'h-10 w-10 rounded-xl', icon: 'h-6 w-6' },
  lg: { box: 'h-14 w-14 rounded-2xl', icon: 'h-8 w-8' },
  xl: { box: 'h-20 w-20 rounded-2xl', icon: 'h-12 w-12' },
};

function renderAvatarSvg(id: AvatarId, className: string) {
  switch (id) {
    case 'owl':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M8 10L11 7L16 9L21 7L24 10V19C24 23.4183 20.4183 27 16 27C11.5817 27 8 23.4183 8 19V10Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="12.5" cy="14.5" r="2.5" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="19.5" cy="14.5" r="2.5" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="12.5" cy="14.5" r="0.8" fill="currentColor" />
          <circle cx="19.5" cy="14.5" r="0.8" fill="currentColor" />
          <path d="M14.5 18.5L16 20.5L17.5 18.5Z" fill="currentColor" />
          <path d="M12 23.5C13.3 22.5 18.7 22.5 20 23.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 5C20 8.5 22 13 22 18L19 22H13L10 18C10 13 12 8.5 16 5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="14" r="2.2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M10 16.5L7 20L10.5 20.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M22 16.5L25 20L21.5 20.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M14 24.5L16 27.5L18 24.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'robot':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 5V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="5" r="1.5" fill="currentColor" />
          <rect x="7" y="9" width="18" height="15" rx="4" stroke="currentColor" strokeWidth="2" />
          <circle cx="12.5" cy="15.5" r="1.6" fill="currentColor" />
          <circle cx="19.5" cy="15.5" r="1.6" fill="currentColor" />
          <path d="M12 20H20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M5 14V18M27 14V18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'astronaut':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="14" r="7.5" stroke="currentColor" strokeWidth="2" />
          <rect x="11" y="11" width="10" height="6" rx="3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9.5 26C10.5 22.8 13 21.5 16 21.5C19 21.5 21.5 22.8 22.5 26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M6.5 13V16M25.5 13V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'fox':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M7 8L12.5 12H19.5L25 8L24 18.5L16 25.5L8 18.5L7 8Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="12.5" cy="16.5" r="1.3" fill="currentColor" />
          <circle cx="19.5" cy="16.5" r="1.3" fill="currentColor" />
          <circle cx="16" cy="21" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'cat':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M8 9L12.5 11.5H19.5L24 9V18.5C24 22.6421 20.4183 25.5 16 25.5C11.5817 25.5 8 22.6421 8 18.5V9Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="12.5" cy="16" r="1.3" fill="currentColor" />
          <circle cx="19.5" cy="16" r="1.3" fill="currentColor" />
          <path d="M14.5 19.5L16 20.8L17.5 19.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5.5 17.5H9M23 17.5H26.5M5.5 20.5H9M23 20.5H26.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'python':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 6C11.5 6 11 8.5 11 10.5V13H17V14H9.5C7.5 14 6 15.8 6 18.5C6 21.2 7.5 23 9.5 23H12V20.5C12 18.5 13.5 17 15.5 17H20.5C22.2 17 23.5 15.6 23.5 13.8V10.5C23.5 8 21 6 16 6Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M16 26C20.5 26 21 23.5 21 21.5V19H15V18H22.5C24.5 18 26 16.2 26 13.5C26 11.2 24.8 9.6 23.2 9.1"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="13.5" cy="9.5" r="1" fill="currentColor" />
          <circle cx="18.5" cy="22.5" r="1" fill="currentColor" />
        </svg>
      );
    case 'trophy':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M10 7H22V14C22 17.3137 19.3137 20 16 20C12.6863 20 10 17.3137 10 14V7Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M10 9H6.5V12C6.5 14 8 15.2 10 15.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M22 9H25.5V12C25.5 14 24 15.2 22 15.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M16 20V25M11.5 25H20.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

interface StudentAvatarProps {
  avatarId?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  avatarId,
  size = 'md',
  className = '',
}) => {
  const safeId = normalizeAvatarId(avatarId);
  const item = AVATAR_CATALOG.find((a) => a.id === safeId) ?? AVATAR_CATALOG[0];
  const dims = SIZE_CLASSES[size];

  return (
    <span
      title={item.label}
      className={`inline-flex items-center justify-center border shrink-0 ${dims.box} ${item.bgClass} ${item.borderClass} ${item.textClass} ${className}`}
    >
      {renderAvatarSvg(safeId, dims.icon)}
    </span>
  );
};
