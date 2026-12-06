import React, { useMemo, useState } from 'react';
import { Award, ChevronDown, ChevronUp, Clock, Flame, Shield, Users } from 'lucide-react';
import { ClassGroup, ExamAttempt, UserAccountDoc } from '../types/exam';
import {
  buildClassClanStandings,
  buildProgressLeaderboardRows,
  computeRetentionAndImpactMetrics,
} from '../utils/seasonProgressLeaderboard';

interface RetentionAndClanPanelProps {
  classes: ClassGroup[];
  selectedClassId: string;
  allStudents: UserAccountDoc[];
  attemptsMap: Record<string, ExamAttempt[]>;
  openReportsCount: number;
  anonymizeNames: boolean;
}

export const RetentionAndClanPanel: React.FC<RetentionAndClanPanelProps> = ({
  classes,
  selectedClassId,
  allStudents,
  attemptsMap,
  openReportsCount,
  anonymizeNames,
}) => {
  const [expanded, setExpanded] = useState(false);

  const classStudents = useMemo(
    () => allStudents.filter((s) => (s.classId || '') === selectedClassId),
    [allStudents, selectedClassId]
  );

  const metrics = useMemo(
    () =>
      computeRetentionAndImpactMetrics({
        students: classStudents,
        attemptsMap,
        openReportsCount,
      }),
    [classStudents, attemptsMap, openReportsCount]
  );

  const progressRows = useMemo(
    () =>
      buildProgressLeaderboardRows({
        students: classStudents,
        attemptsMap,
        anonymizeNames,
      }).slice(0, 8),
    [classStudents, attemptsMap, anonymizeNames]
  );

  const clanStandings = useMemo(
    () =>
      buildClassClanStandings({
        classes,
        students: allStudents,
        attemptsMap,
      }).slice(0, 6),
    [classes, allStudents, attemptsMap]
  );

  if (!selectedClassId) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((p) => !p)}
        className="w-full flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-left hover:bg-slate-50 cursor-pointer"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Award className="h-4 w-4 text-indigo-600" />
          <span className="text-sm font-bold text-slate-900">
            BXH Tiến bộ cá nhân, Đội/Clan lớp &amp; Chỉ số Giữ chân (Mục 6)
          </span>
          <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
            Hoạt động 7 ngày: {metrics.retentionRate7dPercent}%
          </span>
        </div>
        <div className="flex items-center gap-1 text-xs font-semibold text-slate-500">
          <span>{expanded ? 'Thu gọn' : 'Xem chi tiết'}</span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 p-5 space-y-5 bg-slate-50/40">
          {/* Mục 6: 4 Compact Impact Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center justify-between text-slate-500">
                <span>Giữ chân 7 ngày (lớp)</span>
                <Users className="h-3.5 w-3.5 text-blue-600" />
              </div>
              <div className="mt-1 font-mono text-lg font-extrabold text-slate-900">
                {metrics.retentionRate7dPercent}%
              </div>
              <div className="text-[11px] text-slate-500">
                {metrics.activeLast7DaysCount}/{metrics.totalActiveStudents} học sinh tham gia
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center justify-between text-slate-500">
                <span>Câu lỗi đã làm chủ</span>
                <Flame className="h-3.5 w-3.5 text-emerald-600" />
              </div>
              <div className="mt-1 font-mono text-lg font-extrabold text-emerald-700">
                {metrics.masteredWrongQuestionsCount}
              </div>
              <div className="text-[11px] text-slate-500">Qua lịch ôn 1–3–7 ngày</div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center justify-between text-slate-500">
                <span>Thời gian GV tiết kiệm</span>
                <Clock className="h-3.5 w-3.5 text-indigo-600" />
              </div>
              <div className="mt-1 font-mono text-lg font-extrabold text-indigo-700">
                ~{metrics.estimatedTeacherMinutesSaved} phút
              </div>
              <div className="text-[11px] text-slate-500">Chấm bài &amp; phiếu tuần tự động</div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center justify-between text-slate-500">
                <span>Báo lỗi câu/AI mở</span>
                <Shield className="h-3.5 w-3.5 text-rose-600" />
              </div>
              <div className="mt-1 font-mono text-lg font-extrabold text-slate-900">
                {metrics.openReportsCount}
              </div>
              <div className="text-[11px] text-slate-500">Cần giáo viên duyệt</div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Personal Progress Leaderboard */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Bảng xếp hạng Tiến bộ cá nhân (không so sánh tuyệt đối)
              </h4>
              {progressRows.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  Chưa có học sinh hoặc dữ liệu điểm trong lớp này.
                </p>
              ) : (
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-slate-100 text-slate-500">
                    <tr>
                      <th className="py-1.5">#</th>
                      <th className="py-1.5">Học sinh</th>
                      <th className="py-1.5 text-right">Tiến bộ</th>
                      <th className="py-1.5 text-right">Điểm thi đua</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {progressRows.map((row, idx) => (
                      <tr key={row.studentUid}>
                        <td className="py-1.5 font-bold text-slate-600">{idx + 1}</td>
                        <td className="py-1.5 font-medium text-slate-900">
                          {row.displayLabel}
                        </td>
                        <td className="py-1.5 text-right font-mono">
                          <span
                            className={
                              row.deltaPercent > 0
                                ? 'text-emerald-700 font-bold'
                                : 'text-slate-600'
                            }
                          >
                            {row.deltaPercent > 0 ? `+${row.deltaPercent}%` : `${row.deltaPercent}%`}
                          </span>
                        </td>
                        <td className="py-1.5 text-right font-mono font-bold text-indigo-700">
                          {row.progressPoints}đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Class / Clan Team Standing */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Xếp hạng Đội / Clan theo lớp (tính theo chuyên cần &amp; tiến bộ chung)
              </h4>
              {clanStandings.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  Chưa có lớp học nào.
                </p>
              ) : (
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-slate-100 text-slate-500">
                    <tr>
                      <th className="py-1.5">#</th>
                      <th className="py-1.5">Đội / Lớp</th>
                      <th className="py-1.5 text-right">Tham gia 7d</th>
                      <th className="py-1.5 text-right">Điểm Đội</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {clanStandings.map((c, idx) => (
                      <tr
                        key={c.classId}
                        className={c.classId === selectedClassId ? 'bg-indigo-50/50' : ''}
                      >
                        <td className="py-1.5 font-bold text-slate-600">{idx + 1}</td>
                        <td className="py-1.5 font-medium text-slate-900">
                          {c.classCode} — {c.className}
                        </td>
                        <td className="py-1.5 text-right font-mono text-slate-700">
                          {c.active7dCount}/{c.memberCount} ({c.activeRatePercent}%)
                        </td>
                        <td className="py-1.5 text-right font-mono font-bold text-emerald-700">
                          {c.teamProgressPoints}đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
