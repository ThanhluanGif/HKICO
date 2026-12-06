import React from 'react';
import { CheckCircle2, Compass, PlayCircle } from 'lucide-react';
import { ChapterJourneyNode } from '../utils/studentJourney';

interface ChapterJourneyStripProps {
  nodes: ChapterJourneyNode[];
  selectedChapterId?: string;
  onSelectChapter: (chapterId: string) => void;
}

export const ChapterJourneyStrip: React.FC<ChapterJourneyStripProps> = ({
  nodes,
  selectedChapterId,
  onSelectChapter,
}) => {
  if (nodes.length === 0) return null;
  const masteredCount = nodes.filter((n) => n.status === 'mastered').length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-blue-600" />
          <h3 className="text-xs sm:text-sm font-bold text-slate-900">
            Bản đồ hành trình theo chương
          </h3>
        </div>
        <span className="rounded-lg bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
          Đã chinh phục {masteredCount}/{nodes.length} chặng
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {nodes.map((node) => {
          const isSelected = node.chapterId === selectedChapterId;
          const badgeClass =
            node.status === 'mastered'
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
              : node.status === 'in_progress'
              ? 'border-amber-200 bg-amber-50/70 text-amber-900'
              : 'border-slate-200 bg-slate-50 text-slate-700';

          return (
            <button
              key={node.chapterId}
              type="button"
              onClick={() => onSelectChapter(node.chapterId)}
              className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${badgeClass} ${
                isSelected ? 'ring-2 ring-blue-500 ring-offset-1' : 'hover:border-blue-300'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wide">
                <span>Chặng {node.number}</span>
                {node.status === 'mastered' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                ) : node.status === 'in_progress' ? (
                  <PlayCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-slate-300" />
                )}
              </div>
              <div className="mt-1 text-xs font-bold line-clamp-2 min-h-[2rem]">
                {node.title}
              </div>
              <div className="mt-1.5 text-[10px] font-medium opacity-80">
                {node.attemptedCount}/{node.totalQuestions} câu
                {node.attemptedCount > 0 ? ` · ${node.accuracyPercent}%` : ''}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
