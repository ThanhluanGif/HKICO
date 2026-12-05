import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Palette, Sparkles, Wand2 } from 'lucide-react';
import {
  FESTIVAL_EVENT_LIST,
  FestivalThemeDefinition,
  FestivalThemeSelection,
  detectVietnamFestivalForDate,
  FESTIVAL_THEMES,
} from '../utils/festivalThemes';
import { FestivalAnimatedIcon } from './FestivalAnimatedIcons';

interface FestivalThemeSwitcherProps {
  activeTheme: FestivalThemeDefinition;
  selectedTheme: FestivalThemeSelection;
  effectsEnabled: boolean;
  isSuperadmin?: boolean;
  onSelectTheme: (selection: FestivalThemeSelection) => void;
  onToggleEffects: () => void;
  onApplyGlobalTheme?: (selection: FestivalThemeSelection) => Promise<void>;
}

export const FestivalThemeSwitcher: React.FC<FestivalThemeSwitcherProps> = ({
  activeTheme,
  selectedTheme,
  effectsEnabled,
  isSuperadmin = false,
  onSelectTheme,
  onToggleEffects,
  onApplyGlobalTheme,
}) => {
  const [open, setOpen] = useState(false);
  const [savingGlobal, setSavingGlobal] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const autoDetected = FESTIVAL_THEMES[detectVietnamFestivalForDate()];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleApplyGlobal = async () => {
    if (!onApplyGlobalTheme || savingGlobal) return;
    setSavingGlobal(true);
    setSavedNotice(null);
    try {
      await onApplyGlobalTheme(selectedTheme);
      setSavedNotice('Đã áp dụng giao diện & tông màu lễ hội cho toàn hệ thống!');
      window.setTimeout(() => setSavedNotice(null), 2600);
    } finally {
      setSavingGlobal(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={`Giao diện Lễ hội: ${activeTheme.name} (${activeTheme.paletteLabel})`}
        className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          activeTheme.id !== 'default'
            ? 'border-black/15 bg-white text-slate-900 shadow-2xs hover:bg-slate-50'
            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-sky-50'
        }`}
      >
        {activeTheme.id !== 'default' ? (
          <FestivalAnimatedIcon eventId={activeTheme.id} size="xs" />
        ) : (
          <Sparkles className="h-3.5 w-3.5 text-[#FF8800] shrink-0" aria-hidden="true" />
        )}
        <span className="max-w-[110px] truncate">{activeTheme.shortName}</span>
        <span className="hidden md:inline-flex items-center -space-x-1" aria-hidden="true">
          {activeTheme.paletteSwatches.slice(0, 4).map((hex, idx) => (
            <span
              key={`${activeTheme.id}-btn-${idx}`}
              className="h-2.5 w-2.5 rounded-full border border-slate-400/50"
              style={{ backgroundColor: hex }}
            />
          ))}
        </span>
        <ChevronDown
          className={`h-3 w-3 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-80 sm:w-[340px] rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden z-50"
        >
          <div className={`bg-gradient-to-r ${activeTheme.bannerGradientClass} px-4 py-3 text-white`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold">
                <Palette className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
                Giao diện &amp; Tông màu Lễ hội VN
              </div>
              <button
                type="button"
                onClick={onToggleEffects}
                className={`rounded-lg px-2 py-0.5 text-[10.5px] font-extrabold cursor-pointer ${
                  effectsEnabled
                    ? 'bg-emerald-400/25 text-emerald-100 border border-emerald-200/40'
                    : 'bg-black/25 text-white/85'
                }`}
              >
                Hiệu ứng: {effectsEnabled ? 'Bật' : 'Tắt'}
              </button>
            </div>
            <p className="mt-1 text-[10.5px] text-white/90">
              Đổi toàn bộ bảng màu giao diện &amp; icon động theo lịch lễ Việt Nam (tự tắt khi đang thi).
            </p>
          </div>

          <div className="max-h-80 overflow-y-auto p-2 space-y-1">
            {/* Auto Calendar Option */}
            <button
              type="button"
              onClick={() => onSelectTheme('auto')}
              className={`w-full rounded-xl px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                selectedTheme === 'auto'
                  ? 'bg-slate-100 border border-slate-300 text-slate-900'
                  : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Wand2 className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold">Tự động theo lịch Việt Nam</div>
                  <div className="text-[10.5px] text-slate-500 truncate">
                    Hôm nay: {autoDetected.shortName} ({autoDetected.dateLabel})
                  </div>
                </div>
              </div>
              {selectedTheme === 'auto' && (
                <Check className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
              )}
            </button>

            <div className="my-1 border-t border-slate-100" />

            {FESTIVAL_EVENT_LIST.map((item) => {
              const selected = selectedTheme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTheme(item.id)}
                  className={`w-full rounded-xl px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-amber-50 border border-amber-300 text-slate-950'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.id !== 'default' ? (
                      <FestivalAnimatedIcon eventId={item.id} size="xs" />
                    ) : (
                      <span
                        className="h-4 w-4 rounded-full shrink-0 border border-slate-300"
                        style={{ backgroundColor: item.accentHex }}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{item.name}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                          {item.paletteSwatches.map((hex, sIdx) => (
                            <span
                              key={`${item.id}-sw-${sIdx}`}
                              className="h-2.5 w-2.5 rounded-full border border-slate-300"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                        <span className="text-[10px] text-slate-500 truncate">
                          {item.dateLabel} · {item.paletteLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                  {selected && (
                    <Check className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {isSuperadmin && onApplyGlobalTheme && (
            <div className="border-t border-slate-200 bg-slate-50 p-2.5 space-y-1.5">
              <button
                type="button"
                disabled={savingGlobal}
                onClick={() => void handleApplyGlobal()}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-extrabold text-amber-300 hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                {savingGlobal
                  ? 'Đang áp dụng...'
                  : 'Áp dụng giao diện này cho toàn hệ thống'}
              </button>
              {savedNotice && (
                <p className="text-center text-[11px] font-bold text-emerald-700">{savedNotice}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
