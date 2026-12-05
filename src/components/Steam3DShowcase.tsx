import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Award,
  BookOpen,
  Code2,
  Cpu,
  Layers,
  Puzzle,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { CourseSubject, SUBJECT_INFO, SUBJECT_ORDER } from '../types/exam';
import { APP_VISUALS } from '../utils/visualAssets';
import { ResilientImage } from './ResilientImage';

interface SteamSubjectCardProps {
  subject: CourseSubject;
  active?: boolean;
  onSelect?: (subject: CourseSubject) => void;
}

const SUBJECT_3D_STYLE: Record<
  CourseSubject,
  {
    badgeLabel: string;
    border: string;
    pillClass: string;
    glow: string;
    accentBar: string;
    stageBg: string;
    chipClass: string;
    PropIcon: React.ComponentType<{ className?: string }>;
    guide: string;
  }
> = {
  scratch: {
    badgeLabel: 'STEAM Sáng tạo · Lớp 1–4',
    border: 'border-orange-300/90 hover:border-[#FF8800]',
    pillClass: 'bg-gradient-to-r from-[#FF8800] to-amber-500 text-slate-950',
    glow: 'hover:shadow-[0_16px_34px_-12px_rgba(255,136,0,0.42)]',
    accentBar: 'from-[#FF8800] via-amber-400 to-orange-500',
    stageBg: 'from-orange-50 via-amber-50/50 to-white',
    chipClass: 'border-orange-200 bg-orange-50/90 text-orange-900',
    PropIcon: Puzzle,
    guide:
      'Lộ trình Scratch chuẩn HKICO dành cho Lớp 1–4: làm chủ Sân khấu, Clone, Bút vẽ Pen và 12 đề thực chiến!',
  },
  blockly: {
    badgeLabel: 'STEAM Tư duy Logic · Lớp 5–7',
    border: 'border-sky-300/90 hover:border-[#0099D6]',
    pillClass: 'bg-gradient-to-r from-[#0099D6] to-blue-600 text-white',
    glow: 'hover:shadow-[0_16px_34px_-12px_rgba(0,153,214,0.42)]',
    accentBar: 'from-[#0099D6] via-cyan-400 to-blue-700',
    stageBg: 'from-sky-50 via-cyan-50/50 to-white',
    chipClass: 'border-sky-200 bg-sky-50/90 text-[#0B2242]',
    PropIcon: Layers,
    guide:
      'Lộ trình Blockly chuẩn HKICO dành cho Lớp 5–7: rèn Hàm, Biến, Vòng lặp lồng nhau và 14 đề XML/Logic Olympiad!',
  },
  python: {
    badgeLabel: 'STEAM Thuật toán Pro · Lớp 8–12',
    border: 'border-emerald-300/90 hover:border-emerald-500',
    pillClass: 'bg-gradient-to-r from-[#0B2242] to-emerald-600 text-white',
    glow: 'hover:shadow-[0_16px_34px_-12px_rgba(16,185,129,0.38)]',
    accentBar: 'from-[#0B2242] via-[#0099D6] to-emerald-500',
    stageBg: 'from-slate-50 via-emerald-50/50 to-white',
    chipClass: 'border-emerald-200 bg-emerald-50/90 text-emerald-900',
    PropIcon: Code2,
    guide:
      'Lộ trình Python chuẩn HKICO dành cho Lớp 8–12: bứt phá Thuật toán, Chuỗi, Danh sách, Đệ quy và đề Chung kết!',
  },
};

export const SteamSubjectCard: React.FC<SteamSubjectCardProps> = ({
  subject,
  active = false,
  onSelect,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, hovering: false });
  const info = SUBJECT_INFO[subject];
  const showcase = APP_VISUALS.subjectsShowcase[subject];
  const courseLogo = APP_VISUALS.courses[subject];
  const style = SUBJECT_3D_STYLE[subject];
  const PropIcon = style.PropIcon;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const y = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({
      rx: Math.round(-y * 12),
      ry: Math.round(x * 14),
      hovering: true,
    });
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0, hovering: false })}
      onClick={() => onSelect?.(subject)}
      data-mascot-title={`${showcase.subjectTitle} · ${info.gradeRange}`}
      data-mascot-guide={style.guide}
      animate={
        prefersReducedMotion
          ? undefined
          : {
              rotateX: tilt.rx,
              rotateY: tilt.ry,
              y: tilt.hovering ? -4 : 0,
            }
      }
      transition={{ type: 'spring', stiffness: 240, damping: 20 }}
      style={{ perspective: 800, transformStyle: 'preserve-3d' }}
      className={`group relative rounded-2xl border bg-white overflow-hidden transition-shadow surface-3d-sheen ${
        onSelect ? 'cursor-pointer' : ''
      } ${style.border} ${style.glow} ${
        active ? 'ring-2 ring-[#0099D6] shadow-lg' : 'shadow-sm'
      }`}
    >
      <div className={`h-1.5 w-full bg-gradient-to-r ${style.accentBar}`} />

      {/* 3D Subject Diorama Stage (Pure Subject Icon & Official Logo — No Coach) */}
      <div
        className={`relative h-36 bg-gradient-to-b ${style.stageBg} flex items-center justify-center p-3 overflow-hidden border-b border-slate-100`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-8 bottom-2 h-5 rounded-full bg-[#0B2242]/10 blur-md"
        />

        {/* Floating 3D Language Orb */}
        <div
          style={{ transform: 'translateZ(26px)' }}
          className={`relative z-10 h-20 w-24 rounded-2xl border-2 border-white/80 p-3 flex items-center justify-center shadow-[0_14px_26px_-8px_rgba(11,34,66,0.35)] transition-transform duration-300 group-hover:scale-108 group-hover:-translate-y-1 ${courseLogo.logoBgClass}`}
        >
          <ResilientImage
            src={courseLogo.src}
            alt={courseLogo.alt}
            loading="eager"
            decoding="async"
            className="h-full w-full object-contain drop-shadow-sm"
            fallback={
              <span className="font-display text-sm font-extrabold text-[#0B2242]">
                {SUBJECT_INFO[subject].label}
              </span>
            }
          />
          <span className="absolute -bottom-2 -right-2 inline-flex h-7 w-7 items-center justify-center rounded-xl border border-white bg-[#0B2242] text-amber-300 shadow-sm">
            <PropIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>

        <span
          className={`absolute top-2.5 left-2.5 z-20 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold shadow-xs ${style.pillClass}`}
        >
          <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
          {style.badgeLabel}
        </span>
      </div>

      {/* Subject Metadata & Curriculum Modules */}
      <div className="p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-extrabold text-[#0B2242]">
            {showcase.subjectTitle}
          </h3>
          <span className="font-mono text-[11px] font-extrabold text-[#0099D6] tabular-nums">
            {info.examCount} đề · {info.questionCount} câu
          </span>
        </div>
        <p className="text-[11.5px] text-slate-600 leading-snug">
          {showcase.specialty}
        </p>
        <div className="flex flex-wrap gap-1 pt-0.5">
          {showcase.modules.map((mod) => (
            <span
              key={mod}
              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${style.chipClass}`}
            >
              {mod}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export const SteamSubjectsStage: React.FC<{
  selectedSubject?: CourseSubject;
  onSelectSubject?: (subject: CourseSubject) => void;
}> = ({ selectedSubject, onSelectSubject }) => {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF8800] to-amber-500 text-slate-950 shadow-xs">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-sm sm:text-base font-extrabold text-[#0B2242]">
              Hệ thống 3 Môn học &amp; Lộ trình Ôn luyện HKICO
            </h2>
            <p className="text-[11.5px] text-slate-500">
              Rê chuột vào từng thẻ môn học để tương tác 3D và nghe Linh vật giới thiệu lộ trình
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold">
          <span className="steam-badge-3d inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-amber-900">
            <Trophy className="h-3 w-3 text-[#FF8800]" aria-hidden="true" />
            Huy chương HKICO
          </span>
          <span className="steam-badge-3d inline-flex items-center gap-1 rounded-full border border-sky-300 bg-sky-50 px-2.5 py-1 text-[#0B2242]">
            <Award className="h-3 w-3 text-[#0099D6]" aria-hidden="true" />
            Huy hiệu STEAM
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {SUBJECT_ORDER.map((subj) => (
          <SteamSubjectCard
            key={subj}
            subject={subj}
            active={selectedSubject === subj}
            onSelect={onSelectSubject}
          />
        ))}
      </div>
    </div>
  );
};

export const SteamTactileBadgesStrip: React.FC = () => {
  const badges = [
    {
      icon: Trophy,
      label: 'Huy hiệu Vàng HKICO',
      sub: 'Top 8% Chung kết QG',
      tone: 'border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50 text-amber-950',
      iconBg: 'bg-gradient-to-br from-[#FF8800] to-amber-500 text-slate-950',
      guide: 'Chinh phục mốc ≥ 90% ở chế độ Thi thử để nhận Huy hiệu Vàng HKICO và cộng thưởng Xu!',
    },
    {
      icon: Cpu,
      label: 'Tư duy Thuật toán STEAM',
      sub: '35 đề chuẩn · 692 câu',
      tone: 'border-sky-300 bg-gradient-to-br from-sky-50 to-cyan-50 text-[#0B2242]',
      iconBg: 'bg-gradient-to-br from-[#0099D6] to-[#0B2242] text-white',
      guide: 'Môn Scratch, Blockly và Python được tổ chức theo từng chuyên đề giúp giáo viên dễ dàng giảng dạy trên lớp.',
    },
    {
      icon: Zap,
      label: 'Phản xạ & Streak Mỗi ngày',
      sub: 'Rèn luyện bền bỉ',
      tone: 'border-rose-200 bg-gradient-to-br from-rose-50 to-amber-50/70 text-rose-950',
      iconBg: 'bg-gradient-to-br from-rose-500 to-orange-500 text-white',
      guide: 'Học sinh duy trì luyện tập mỗi ngày để giữ chuỗi Streak và nhận thưởng Xu động lực!',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      {badges.map((b) => {
        const Icon = b.icon;
        return (
          <div
            key={b.label}
            data-mascot-title={b.label}
            data-mascot-guide={b.guide}
            className={`steam-badge-3d rounded-2xl border p-2.5 flex items-center gap-2.5 cursor-default ${b.tone}`}
          >
            <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${b.iconBg}`}>
              <Icon className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold truncate">{b.label}</p>
              <p className="text-[10.5px] opacity-80 truncate">{b.sub}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
