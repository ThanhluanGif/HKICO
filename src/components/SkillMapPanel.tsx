import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Lock,
  Sparkles,
  Target,
} from 'lucide-react';
import type { ExamAttempt, ExamPaper } from '../types/exam';
import type { HkicoGroup } from '../types/knowledgeGraph';
import {
  computeStudentSkillMap,
  HKICO_GROUP_THEMES,
  type SkillMasteryStatus,
  type WorkspaceDensity,
} from '../utils/hkicoTheme';

interface SkillMapPanelProps {
  group: HkicoGroup;
  density?: WorkspaceDensity;
  attempts: ExamAttempt[];
  exams: ExamPaper[];
  /** Chế độ Phụ huynh: dùng ngôn ngữ đồng hành dễ hiểu, không áp lực */
  readOnlyForParent?: boolean;
  studentName?: string;
  onPracticeKnowledge?: () => void;
}

const STATUS_META: Record<
  SkillMasteryStatus,
  {
    label: string;
    pillClass: string;
    barClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  mastered: {
    label: 'Vững',
    pillClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    barClass: 'bg-emerald-500',
    icon: CheckCircle2,
  },
  learning: {
    label: 'Đang rèn',
    pillClass: 'border-amber-200 bg-amber-50 text-amber-800',
    barClass: 'bg-amber-500',
    icon: Target,
  },
  weak: {
    label: 'Cần ôn',
    pillClass: 'border-rose-200 bg-rose-50 text-rose-800',
    barClass: 'bg-rose-500',
    icon: AlertTriangle,
  },
  ready: {
    label: 'Sẵn sàng',
    pillClass: 'border-sky-200 bg-sky-50 text-sky-800',
    barClass: 'bg-sky-400',
    icon: Sparkles,
  },
  locked: {
    label: 'Chờ bước trước',
    pillClass: 'border-slate-200 bg-slate-100 text-slate-600',
    barClass: 'bg-slate-300',
    icon: Lock,
  },
};

export const SkillMapPanel: React.FC<SkillMapPanelProps> = ({
  group,
  density = 'standard',
  attempts,
  exams,
  readOnlyForParent = false,
  studentName,
  onPracticeKnowledge,
}) => {
  const [expanded, setExpanded] = useState(!readOnlyForParent);
  const theme = HKICO_GROUP_THEMES[group];

  const summary = useMemo(
    () => computeStudentSkillMap({ group, attempts, exams }),
    [group, attempts, exams]
  );

  const isCompact = density === 'compact' || group === 'C';

  return (
    <section className={`${theme.cardRadiusClass} border border-slate-200 bg-white overflow-hidden`}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${theme.badgeClass}`}
          >
            <Compass className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
                {readOnlyForParent
                  ? `Bản đồ kỹ năng của ${studentName || 'con'}`
                  : group === 'C'
                  ? 'Cây kỹ năng thuật toán'
                  : 'Bản đồ hành trình kỹ năng'}
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${theme.badgeClass}`}
              >
                {theme.groupLabel} · {theme.languageLabel}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Đã nắm vững{' '}
              <strong className="font-mono text-[#0B2242] tabular-nums">
                {summary.masteredCount}/{summary.totalSkills}
              </strong>{' '}
              kỹ năng ({summary.overallPercent}%)
              {summary.weakCount > 0 && (
                <>
                  {' · '}
                  <span className="font-semibold text-rose-700 tabular-nums">
                    {summary.weakCount} kỹ năng cần củng cố
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!readOnlyForParent && onPracticeKnowledge && (
            <button
              type="button"
              onClick={onPracticeKnowledge}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0B2242] hover:border-sky-300 hover:bg-sky-50 transition-colors cursor-pointer"
            >
              Ôn theo chuyên đề
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {expanded ? (
              <>
                Thu gọn
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            ) : (
              <>
                Xem đủ {summary.totalSkills} kỹ năng
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Next Recommended Step / Parent Friendly Highlights */}
      <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
        {readOnlyForParent ? (
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-xl border border-emerald-200/80 bg-white px-3.5 py-2.5">
              <p className="font-bold text-emerald-800">Con đang làm vững ở</p>
              <p className="mt-1 text-slate-700 leading-relaxed">
                {summary.strongSkills.length > 0
                  ? summary.strongSkills.map((s) => s.skill.name).join(' · ')
                  : 'Con mới bắt đầu hành trình — sau 1–2 đề đầu tiên hệ thống sẽ hiển thị điểm mạnh rõ ràng.'}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200/80 bg-white px-3.5 py-2.5">
              <p className="font-bold text-amber-800">Gợi ý đồng hành tuần này</p>
              <p className="mt-1 text-slate-700 leading-relaxed">
                {summary.weakSkills.length > 0
                  ? `Nên ôn nhẹ lại: ${summary.weakSkills
                      .slice(0, 2)
                      .map((s) => s.skill.name)
                      .join(', ')}.`
                  : summary.recommendedNext.length > 0
                  ? `Kỹ năng nên khám phá tiếp: ${summary.recommendedNext
                      .slice(0, 2)
                      .map((s) => s.name)
                      .join(', ')}.`
                  : 'Con đã hoàn thành tốt các kỹ năng nền, duy trì 15 phút mỗi ngày để giữ phong độ.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-[#0B2242]">Gợi ý học tiếp theo:</span>
              {summary.recommendedNext.length > 0 ? (
                summary.recommendedNext.map((sk) => (
                  <span
                    key={sk.id}
                    className={`rounded-lg border px-2.5 py-1 font-semibold ${theme.badgeClass}`}
                  >
                    {sk.name}
                  </span>
                ))
              ) : (
                <span className="font-medium text-emerald-800">
                  Bạn đã làm chủ toàn bộ kỹ năng cốt lõi của {theme.groupLabel}!
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Vững
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> Đang rèn
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Cần ôn
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Expandable Full Skill Nodes Grid */}
      {expanded && (
        <div
          className={`grid gap-2.5 p-4 sm:p-5 ${
            isCompact
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {summary.nodes.map((node, index) => {
            const meta = STATUS_META[node.status];
            const Icon = meta.icon;
            return (
              <div
                key={node.skill.id}
                className={`rounded-xl border border-slate-200/90 bg-white ${
                  isCompact ? 'p-3' : 'p-3.5'
                } flex flex-col justify-between gap-2.5`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-bold text-slate-400 tabular-nums">
                      #{String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="text-xs sm:text-[13px] font-bold leading-snug text-[#0B2242]">
                      {node.skill.name}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${meta.pillClass}`}
                  >
                    <Icon className="h-3 w-3" aria-hidden="true" />
                    {meta.label}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span>
                      {node.attemptsCount > 0
                        ? `${node.correctCount}/${node.attemptsCount} câu đúng`
                        : 'Chưa có lượt làm'}
                    </span>
                    <span className="font-mono font-bold text-slate-700">
                      {node.attemptsCount > 0 ? `${node.masteryPercent}%` : '—'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${meta.barClass}`}
                      style={{
                        width: `${node.attemptsCount > 0 ? Math.max(8, node.masteryPercent) : 0}%`,
                      }}
                    />
                  </div>
                </div>

                {node.prerequisiteNames.length > 0 && node.status === 'locked' && (
                  <p className="text-[11px] leading-snug text-slate-500">
                    Nên vững trước: {node.prerequisiteNames[0]}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
