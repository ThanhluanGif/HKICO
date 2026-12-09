import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Play,
  Sliders,
  Sparkles,
} from 'lucide-react';
import type { HkicoGroup } from '../types/knowledgeGraph';
import {
  HKICO_GROUP_THEMES,
  type WorkspaceDensity,
} from '../utils/hkicoTheme';
import { KNOWLEDGE_GRAPH_SKILLS } from '../data/knowledgeGraphSeed';

interface V2StyleguideViewProps {
  onBack?: () => void;
}

const GROUPS: HkicoGroup[] = ['A', 'B', 'C'];

export const V2StyleguideView: React.FC<V2StyleguideViewProps> = ({ onBack }) => {
  const [group, setGroup] = useState<HkicoGroup>('B');
  const [density, setDensity] = useState<WorkspaceDensity>('standard');
  const [sampleInput, setSampleInput] = useState('HS-2026');

  const theme = HKICO_GROUP_THEMES[group];
  const sampleSkills = KNOWLEDGE_GRAPH_SKILLS.filter((s) =>
    s.groups.includes(group)
  ).slice(0, 4);

  return (
    <div
      data-hkico-group={group}
      data-hkico-density={density}
      className="min-h-screen bg-[#F8FAFC] text-slate-900"
    >
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Quay lại
              </button>
            ) : (
              <a
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Trang chủ
              </a>
            )}
            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
                HKICO Arena · Design System Styleguide (3 Theme A / B / C)
              </h1>
              <p className="text-[11px] text-slate-500">
                Một bộ component duy nhất — chỉ đổi theme token theo nhóm thi HKICO 2026
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Chọn theme nhóm thi"
              className="flex items-center gap-1 rounded-xl bg-slate-100 p-1"
            >
              {GROUPS.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="tab"
                  aria-selected={group === g}
                  onClick={() => {
                    setGroup(g);
                    if (g !== 'C') setDensity('standard');
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    group === g
                      ? 'bg-[#0B2242] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Nhóm {g} · {HKICO_GROUP_THEMES[g].languageLabel}
                </button>
              ))}
            </div>

            {group === 'C' && (
              <button
                type="button"
                onClick={() =>
                  setDensity((d) => (d === 'compact' ? 'standard' : 'compact'))
                }
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  density === 'compact'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <Sliders className="h-3.5 w-3.5" />
                Mật độ: {density === 'compact' ? 'C-Compact (Lớp 10–12)' : 'Tiêu chuẩn (Lớp 8–9)'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        {/* Active Theme Overview */}
        <section className={`${theme.cardRadiusClass} border border-slate-200 bg-white p-6`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-bold ${theme.badgeClass}`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {theme.groupLabel} · {theme.gradeRange} · {theme.languageLabel}
              </span>
              <h2 className={`mt-2 font-extrabold text-[#0B2242] ${theme.headingScaleClass}`}>
                Phong cách giao diện {theme.groupLabel}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{theme.styleNote}</p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-mono">
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">
                radius: {theme.cardRadiusClass}
              </span>
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">
                density: {density}
              </span>
            </div>
          </div>
        </section>

        {/* Buttons, Badges & Form Controls */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className={`${theme.cardRadiusClass} border border-slate-200 bg-white p-5 space-y-4`}>
            <h3 className="text-sm font-extrabold text-[#0B2242]">Nút thao tác &amp; Nhãn trạng thái</h3>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors cursor-pointer ${theme.primaryButtonClass}`}
              >
                <Play className="h-4 w-4" />
                Bắt đầu làm đề
              </button>
              <button
                type="button"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Luyện từng câu
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className={`rounded-md border px-2.5 py-1 text-xs font-bold ${theme.badgeClass}`}>
                {theme.groupLabel} · {theme.languageLabel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" /> Đã vững (88%)
              </span>
              <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
                Đang rèn (62%)
              </span>
              <span className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-800">
                Cần ôn (30%)
              </span>
            </div>
          </div>

          <div className={`${theme.cardRadiusClass} border border-slate-200 bg-white p-5 space-y-3`}>
            <h3 className="text-sm font-extrabold text-[#0B2242]">Ô nhập liệu &amp; Tương phản bàn phím</h3>
            <div>
              <label htmlFor="sg-code" className="mb-1 block text-xs font-semibold text-slate-700">
                Mã tài khoản mẫu (nhấn Tab để kiểm tra vòng focus)
              </label>
              <input
                id="sg-code"
                type="text"
                value={sampleInput}
                onChange={(e) => setSampleInput(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm font-semibold text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
        </section>

        {/* Sample Skill Nodes in Selected Theme */}
        <section className={`${theme.cardRadiusClass} border border-slate-200 bg-white p-5 space-y-4`}>
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-sky-700" />
            <h3 className="text-sm font-extrabold text-[#0B2242]">
              Thẻ kỹ năng mẫu cho {theme.groupLabel} ({theme.languageLabel})
            </h3>
          </div>
          <div className={`grid gap-3 ${density === 'compact' ? 'sm:grid-cols-4' : 'sm:grid-cols-2'}`}>
            {sampleSkills.map((sk, idx) => (
              <div
                key={sk.id}
                className={`rounded-xl border border-slate-200 bg-slate-50/50 ${
                  density === 'compact' ? 'p-3' : 'p-4'
                }`}
              >
                <span className="font-mono text-[11px] font-bold text-slate-400">
                  #{idx + 1} · {sk.id}
                </span>
                <p className="mt-1 text-sm font-bold text-[#0B2242]">{sk.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{sk.description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
