import React, { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, BarChart3, TrendingDown, TrendingUp } from 'lucide-react';
import { CourseSubject, ExamAttempt, SUBJECT_INFO } from '../types/exam';
import {
  buildStudentProgressSeries,
  ProgressChartPoint,
  ProgressChartRange,
  ProgressSubjectScope,
} from '../utils/progressChart';

interface StudentProgressChartProps {
  attempts: ExamAttempt[];
  selectedSubject: CourseSubject;
  canSwitchAllSubjects: boolean;
  onStartPractice: () => void;
}

interface CustomTooltipPayloadItem {
  payload?: ProgressChartPoint;
}

const ProgressChartTooltip: React.FC<{
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}> = ({ active, payload }) => {
  const point = active && payload && payload.length > 0 ? payload[0]?.payload : undefined;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg text-xs text-slate-700 space-y-1.5 min-w-[200px]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-1.5">
        <span className="font-bold text-slate-900">Ngày {point.fullDateLabel}</span>
        <span className="font-mono tabular-nums text-[11px] text-slate-500">
          +{point.examsOnDay} đề trong ngày
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">Tổng đề đã làm:</span>
        <span className="font-mono font-bold tabular-nums text-blue-700">
          {point.cumulativeExams} đề
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">Điểm TB tích lũy:</span>
        <span className="font-mono font-bold tabular-nums text-emerald-700">
          {point.cumulativeAvgScorePercent}%
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">Điểm TB trong ngày:</span>
        <span className="font-mono font-semibold tabular-nums text-amber-700">
          {point.dailyAvgScorePercent}%
        </span>
      </div>
      {point.sampleExamTitle && (
        <p className="pt-1 border-t border-slate-100 text-[11px] text-slate-500 truncate max-w-[230px]">
          Gần nhất: {point.sampleExamTitle}
        </p>
      )}
    </div>
  );
};

export const StudentProgressChart: React.FC<StudentProgressChartProps> = ({
  attempts,
  selectedSubject,
  canSwitchAllSubjects,
  onStartPractice,
}) => {
  const [range, setRange] = useState<ProgressChartRange>('30d');
  const [scope, setScope] = useState<ProgressSubjectScope>('selected');

  const effectiveScope: ProgressSubjectScope = canSwitchAllSubjects ? scope : 'selected';
  const subjectMeta = SUBJECT_INFO[selectedSubject];

  const summary = useMemo(
    () =>
      buildStudentProgressSeries(attempts, {
        range,
        scope: effectiveScope,
        selectedSubject,
      }),
    [attempts, range, effectiveScope, selectedSubject]
  );

  const deltaLabel =
    summary.scoreDeltaPercent === null
      ? 'Chưa đủ mốc so sánh'
      : summary.scoreDeltaPercent > 0
      ? `+${summary.scoreDeltaPercent}% so với ngày đầu`
      : summary.scoreDeltaPercent < 0
      ? `${summary.scoreDeltaPercent}% so với ngày đầu`
      : 'Ổn định 0% so với ngày đầu';

  return (
    <section
      aria-labelledby="student-progress-chart-heading"
      data-testid="student-progress-chart"
      className="surface-card rounded-2xl p-5 sm:p-6 space-y-5"
    >
      {/* Header + Segmented Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 border border-blue-200/80 text-blue-700 shrink-0 mt-0.5">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-blue-700">Biểu đồ tăng trưởng</span>
              <span aria-hidden="true">·</span>
              <span>
                {effectiveScope === 'all' ? 'Tất cả môn học' : `Môn ${subjectMeta.label}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{summary.activeDays} ngày ôn luyện</span>
            </div>
            <h2
              id="student-progress-chart-heading"
              className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5 text-balance"
            >
              Tổng số đề đã làm & Điểm trung bình theo thời gian
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canSwitchAllSubjects && (
            <div
              role="group"
              aria-label="Phạm vi môn học trên biểu đồ"
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1"
            >
              <button
                type="button"
                onClick={() => setScope('selected')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  effectiveScope === 'selected'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {subjectMeta.label}
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  effectiveScope === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả môn
              </button>
            </div>
          )}

          <div
            role="group"
            aria-label="Khoảng thời gian thống kê"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1"
          >
            {(
              [
                { id: '7d', label: '7 ngày' },
                { id: '30d', label: '30 ngày' },
                { id: 'all', label: 'Tất cả' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  range === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Compact Tabular KPI Strip (No Nested Card Borders) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-0.5">
          <p className="text-xs font-medium text-slate-500">Tổng đề đã làm</p>
          <p
            data-testid="progress-total-exams"
            className="font-mono text-2xl font-extrabold text-slate-900 tabular-nums"
          >
            {summary.totalExams}{' '}
            <span className="text-xs font-sans font-semibold text-slate-500">đề</span>
          </p>
        </div>

        <div className="space-y-0.5">
          <p className="text-xs font-medium text-slate-500">Điểm trung bình</p>
          <p
            data-testid="progress-avg-score"
            className="font-mono text-2xl font-extrabold text-emerald-700 tabular-nums"
          >
            {summary.latestCumulativeAvgScorePercent}%
          </p>
        </div>

        <div className="space-y-0.5">
          <p className="text-xs font-medium text-slate-500">Mức điểm cao nhất</p>
          <p className="font-mono text-2xl font-extrabold text-blue-700 tabular-nums">
            {summary.bestScorePercent}%
          </p>
        </div>

        <div className="space-y-0.5">
          <p className="text-xs font-medium text-slate-500">Đà tăng trưởng</p>
          <p
            className={`inline-flex items-center gap-1.5 text-sm font-bold pt-1 tabular-nums ${
              summary.scoreDeltaPercent !== null && summary.scoreDeltaPercent > 0
                ? 'text-emerald-700'
                : summary.scoreDeltaPercent !== null && summary.scoreDeltaPercent < 0
                ? 'text-amber-700'
                : 'text-slate-700'
            }`}
          >
            {summary.scoreDeltaPercent !== null && summary.scoreDeltaPercent < 0 ? (
              <TrendingDown className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{deltaLabel}</span>
          </p>
        </div>
      </div>

      {/* Recharts Visualization OR Empty State */}
      {summary.points.length === 0 ? (
        <div
          data-testid="progress-chart-empty"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-slate-50/90 px-5 py-6"
        >
          <div className="space-y-1 max-w-xl">
            <h3 className="text-sm font-bold text-slate-900">
              Chưa có dữ liệu biểu đồ trong khoảng thời gian này
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Hoàn thành bài thi đầu tiên môn {subjectMeta.label} để theo dõi biểu đồ tích lũy tổng số đề đã làm và đường điểm trung bình qua từng ngày ôn luyện.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartPractice}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Làm bài đầu tiên
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Clean Unboxed Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                <span className="inline-block h-2.5 w-2.5 rounded-xs bg-blue-600" aria-hidden="true" />
                Tổng đề đã làm (tích lũy)
              </span>
              <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                <span className="inline-block h-0.5 w-4 rounded-full bg-emerald-600" aria-hidden="true" />
                Điểm TB tích lũy (%)
              </span>
              <span className="inline-flex items-center gap-2 font-medium text-slate-600">
                <span
                  className="inline-block h-0.5 w-4 border-t-2 border-dashed border-amber-500"
                  aria-hidden="true"
                />
                Điểm TB từng ngày (%)
              </span>
            </div>
            <span className="text-[11px] text-slate-500">
              Di chuột lên cột hoặc điểm để xem chi tiết ngày
            </span>
          </div>

          <div className="w-full min-w-0 h-[270px] sm:h-[300px]" data-testid="progress-chart-canvas">
            <ResponsiveContainer width="100%" height="100%" minWidth={220}>
              <ComposedChart
                data={summary.points}
                margin={{ top: 10, right: 10, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="exams"
                  orientation="left"
                  allowDecimals={false}
                  tick={{ fill: '#1D4ED8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={38}
                />
                <YAxis
                  yAxisId="score"
                  orientation="right"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: '#047857', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip content={<ProgressChartTooltip />} />
                <Bar
                  yAxisId="exams"
                  dataKey="cumulativeExams"
                  name="Tổng đề đã làm"
                  fill="#2563EB"
                  fillOpacity={0.22}
                  stroke="#2563EB"
                  strokeWidth={1}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={40}
                />
                <Line
                  yAxisId="score"
                  type="monotone"
                  dataKey="dailyAvgScorePercent"
                  name="Điểm TB trong ngày (%)"
                  stroke="#D97706"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3.5, fill: '#D97706', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  yAxisId="score"
                  type="monotone"
                  dataKey="cumulativeAvgScorePercent"
                  name="Điểm TB tích lũy (%)"
                  stroke="#059669"
                  strokeWidth={2.75}
                  dot={{ r: 4, fill: '#FFFFFF', stroke: '#059669', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#059669', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  );
};
