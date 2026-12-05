import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Calendar,
  Clock,
  Download,
  Filter,
  HeartHandshake,
  MessageSquareHeart,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  SlidersHorizontal,
  Star,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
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
import {
  fetchSuperadminTrafficReport,
  fetchSuperadminWebsiteRatings,
  saveSuperadminRatingTemplates,
  sendSuperadminReplyToRating,
} from '../services/accountService';
import {
  RatingAutoReplyTemplates,
  StarRatingValue,
  TrafficAnalyticsReport,
  TrafficVisitorRole,
  WebsiteRatingRecord,
  WebsiteRatingSummary,
} from '../types/exam';
import { formatTrafficReportCsv, getGmt7TrafficParts } from '../utils/trafficAnalytics';
import {
  computeRatingSatisfactionTrends,
  computeWebsiteRatingSummary,
  DEFAULT_RATING_AUTO_REPLIES,
  formatRoleLabelVi,
  STAR_RATING_LABELS,
} from '../utils/websiteRatings';

type TrafficViewScope = 'daily_hourly' | 'monthly' | 'yearly';

function renderDeltaBadge(delta: number | null, comparisonLabel: string) {
  if (delta === null) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
        Chưa có dữ liệu {comparisonLabel}
      </span>
    );
  }
  if (delta > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
        <TrendingUp className="h-3 w-3" aria-hidden="true" />+{delta}% {comparisonLabel}
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800">
        <TrendingDown className="h-3 w-3" aria-hidden="true" />
        {delta}% {comparisonLabel}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
      0% {comparisonLabel}
    </span>
  );
}

const ROLE_BADGE_CLASS: Record<TrafficVisitorRole, string> = {
  student: 'bg-blue-100 text-blue-800',
  teacher: 'bg-emerald-100 text-emerald-800',
  guest: 'bg-amber-100 text-amber-900',
  superadmin: 'bg-slate-900 text-amber-300',
};

export const SuperadminTrafficPanel: React.FC = () => {
  const initialParts = useMemo(() => getGmt7TrafficParts(new Date()), []);
  const [selectedDate, setSelectedDate] = useState(initialParts.dateKey);
  const [selectedMonth, setSelectedMonth] = useState(initialParts.monthKey);
  const [selectedYear, setSelectedYear] = useState(initialParts.yearKey);
  const [scope, setScope] = useState<TrafficViewScope>('daily_hourly');

  const [report, setReport] = useState<TrafficAnalyticsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const res = await fetchSuperadminTrafficReport({
      date: selectedDate,
      month: selectedMonth,
      year: selectedYear,
    });
    if (!res.ok) {
      setErrorMsg(res.errorVi);
    } else {
      setReport(res.report);
    }
    setLoading(false);
  }, [selectedDate, selectedMonth, selectedYear]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const handleExportCsv = () => {
    if (!report) return;
    const csv = formatTrafficReportCsv(report);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hkico-traffic-${report.selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const summary = report?.summary;
  const activeRoles =
    scope === 'monthly' ? report?.selectedMonthRoles : report?.selectedDateRoles;

  return (
    <section
      aria-labelledby="superadmin-traffic-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6 shadow-xs"
    >
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-700 shrink-0">
            <Activity className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="superadmin-traffic-heading" className="text-base sm:text-lg font-extrabold text-slate-900">
              Thống kê Lượng truy cập &amp; Tăng trưởng Website (GMT+7)
            </h2>
            <p className="text-xs text-slate-500">
              Theo dõi chi tiết lượt truy cập mỗi ngày theo 24 khung giờ, theo ngày trong tháng và theo năm để đánh giá tốc độ phát triển hệ thống.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadReport()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Làm mới
          </button>
          <button
            type="button"
            disabled={!report}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2545] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#133868] disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Xuất CSV
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Ngày {report?.selectedDate ?? selectedDate}</span>
            <Clock className="h-4 w-4 text-blue-600" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
            {summary?.selectedDateVisits ?? 0}{' '}
            <span className="text-xs font-semibold text-slate-500">lượt</span>
          </p>
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600">
            <span>{summary?.selectedDateUniqueVisitors ?? 0} người duy nhất</span>
            {renderDeltaBadge(summary?.selectedDateDeltaPercent ?? null, 'so với hôm trước')}
          </div>
        </div>

        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-indigo-800">
            <span>Khung giờ cao điểm</span>
            <BarChart3 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          </div>
          <p className="font-mono text-xl font-extrabold text-indigo-950 tabular-nums">
            {summary?.peakHourLabel ?? 'Chưa có'}
          </p>
          <p className="text-[11px] text-indigo-800/80">
            Đạt <strong>{summary?.peakHourVisits ?? 0}</strong> lượt trong giờ cao điểm ngày chọn
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
            <span>Tháng {report?.selectedMonth ?? selectedMonth}</span>
            <Calendar className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-extrabold text-emerald-950 tabular-nums">
            {summary?.selectedMonthVisits ?? 0}{' '}
            <span className="text-xs font-semibold text-emerald-700">lượt</span>
          </p>
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-emerald-900">
            <span>{summary?.selectedMonthUniqueVisitors ?? 0} người</span>
            {renderDeltaBadge(summary?.selectedMonthDeltaPercent ?? null, 'so với tháng trước')}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200/90 bg-amber-50/60 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-900">
            <span>Năm {report?.selectedYear ?? selectedYear} · Toàn thời gian</span>
            <Users className="h-4 w-4 text-amber-700" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-extrabold text-amber-950 tabular-nums">
            {summary?.selectedYearVisits ?? 0}{' '}
            <span className="text-xs font-semibold text-amber-800">
              / {summary?.totalAllTimeVisits ?? 0} tổng
            </span>
          </p>
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-amber-900">
            <span>{summary?.selectedYearUniqueVisitors ?? 0} người trong năm</span>
            {renderDeltaBadge(summary?.selectedYearDeltaPercent ?? null, 'so với năm trước')}
          </div>
        </div>
      </div>

      {/* Period Selectors & Scope Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'daily_hourly', label: 'Theo ngày & Khung giờ (0h–23h)' },
              { id: 'monthly', label: 'Theo tháng (Từng ngày)' },
              { id: 'yearly', label: 'Theo năm (12 tháng & So sánh năm)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScope(item.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                scope === item.id
                  ? 'bg-blue-700 text-white shadow-2xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {scope === 'daily_hourly' && (
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
              <span>Chọn ngày:</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val) {
                    setSelectedDate(val);
                    setSelectedMonth(val.slice(0, 7));
                    setSelectedYear(val.slice(0, 4));
                  }
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
              />
            </label>
          )}
          {scope === 'monthly' && (
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
              <span>Chọn tháng:</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val) {
                    setSelectedMonth(val);
                    setSelectedYear(val.slice(0, 4));
                  }
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
              />
            </label>
          )}
          {scope === 'yearly' && (
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
              <span>Chọn năm:</span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
              >
                {(report?.availableYears ?? [selectedYear]).map((yr) => (
                  <option key={yr} value={yr}>
                    Năm {yr}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Main Chart Area */}
      {report && (
        <div className="space-y-5">
          {scope === 'daily_hourly' && (
            <>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Biểu đồ truy cập 24 giờ ngày {report.selectedDate}
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Cột xanh: Tổng lượt truy cập · Đường ngọc: Người dùng duy nhất
                  </span>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={report.hourlySeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="hourLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 12,
                          border: '1px solid #E2E8F0',
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="visits" name="Lượt truy cập" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                      <Line
                        type="monotone"
                        dataKey="uniqueVisitors"
                        name="Người duy nhất"
                        stroke="#059669"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 4 Time-of-day Slots Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {report.timeSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-slate-900">{slot.label}</span>
                      <span className="font-mono text-[11px] font-bold text-blue-700">
                        {slot.sharePercent}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono">{slot.rangeLabel}</p>
                    <p className="font-mono text-lg font-extrabold text-slate-900 tabular-nums">
                      {slot.visits} lượt
                    </p>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{ width: `${slot.sharePercent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {scope === 'monthly' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Biểu đồ truy cập từng ngày trong Tháng {report.selectedMonth}
                </h3>
                <span className="text-[11px] text-slate-500">
                  Tổng tháng: <strong>{report.summary.selectedMonthVisits}</strong> lượt ·{' '}
                  <strong>{report.summary.selectedMonthUniqueVisitors}</strong> người duy nhất
                </span>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={report.monthlyDailySeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="dayLabel" tick={{ fontSize: 10, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #E2E8F0',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="visits" name="Lượt truy cập" fill="#0284C7" radius={[5, 5, 0, 0]} />
                    <Line
                      type="monotone"
                      dataKey="uniqueVisitors"
                      name="Người duy nhất"
                      stroke="#D97706"
                      strokeWidth={2}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {scope === 'yearly' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Tăng trưởng 12 tháng trong Năm {report.selectedYear}
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Tổng năm: <strong>{report.summary.selectedYearVisits}</strong> lượt
                  </span>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={report.yearlyMonthlySeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 12,
                          border: '1px solid #E2E8F0',
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="visits" name="Lượt truy cập" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                      <Line
                        type="monotone"
                        dataKey="uniqueVisitors"
                        name="Người duy nhất"
                        stroke="#10B981"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Multi-year comparison table */}
              <div className="rounded-2xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-bold">Năm</th>
                      <th className="px-4 py-3 font-bold">Tổng lượt truy cập</th>
                      <th className="px-4 py-3 font-bold">Người duy nhất</th>
                      <th className="px-4 py-3 font-bold">Số ngày hoạt động</th>
                      <th className="px-4 py-3 font-bold">TB lượt/ngày</th>
                      <th className="px-4 py-3 font-bold">Tăng trưởng YoY</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.yearlyComparison.map((yr) => (
                      <tr key={yr.yearKey} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono font-extrabold text-slate-900">{yr.yearKey}</td>
                        <td className="px-4 py-3 font-mono font-bold text-blue-700">{yr.visits}</td>
                        <td className="px-4 py-3 font-mono">{yr.uniqueVisitors}</td>
                        <td className="px-4 py-3 font-mono">{yr.activeDays} ngày</td>
                        <td className="px-4 py-3 font-mono">{yr.avgDailyVisits}</td>
                        <td className="px-4 py-3">{renderDeltaBadge(yr.growthPercent, 'YoY')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Role Breakdown & Recent Visitors */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Cơ cấu người truy cập ({scope === 'monthly' ? `Tháng ${report.selectedMonth}` : `Ngày ${report.selectedDate}`})
              </h3>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {(
                  [
                    { role: 'student', label: 'Học sinh', val: activeRoles?.student ?? 0 },
                    { role: 'teacher', label: 'Giáo viên', val: activeRoles?.teacher ?? 0 },
                    { role: 'guest', label: 'Khách thử', val: activeRoles?.guest ?? 0 },
                    { role: 'superadmin', label: 'Superadmin', val: activeRoles?.superadmin ?? 0 },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.role}
                    className="rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between"
                  >
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${ROLE_BADGE_CLASS[item.role]}`}>
                      {item.label}
                    </span>
                    <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                      {item.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Nhật ký truy cập gần nhất ({report.recentVisits.length})
              </h3>
              {report.recentVisits.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa có lượt truy cập nào được ghi nhận.</p>
              ) : (
                <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {report.recentVisits.slice(0, 20).map((vis) => (
                    <div key={vis.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`rounded-md px-2 py-0.5 text-[10.5px] font-bold shrink-0 ${ROLE_BADGE_CLASS[vis.role]}`}>
                          {formatRoleLabelVi(vis.role)}
                        </span>
                        <span className="font-semibold text-slate-800 truncate">{vis.actorLabel}</span>
                        <span className="text-slate-400 truncate">· {vis.view}</span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 shrink-0">
                        {vis.dateKey} {String(vis.hour).padStart(2, '0')}h
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export const SuperadminRatingsPanel: React.FC = () => {
  const [ratings, setRatings] = useState<WebsiteRatingRecord[]>([]);
  const [summary, setSummary] = useState<WebsiteRatingSummary>(() => computeWebsiteRatingSummary([]));
  const [templates, setTemplates] = useState<RatingAutoReplyTemplates>({ ...DEFAULT_RATING_AUTO_REPLIES });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showTemplateEditor, setShowTemplateEditor] = useState(false);
  const [savingTemplates, setSavingTemplates] = useState(false);
  const [templateSaveMsg, setTemplateSaveMsg] = useState<string | null>(null);

  const [starFilter, setStarFilter] = useState<'all' | 'low' | StarRatingValue>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | TrafficVisitorRole>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replySendingId, setReplySendingId] = useState<string | null>(null);
  const [replyFeedbackById, setReplyFeedbackById] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const res = await fetchSuperadminWebsiteRatings();
    if (!res.ok) {
      setErrorMsg(res.errorVi);
    } else {
      setRatings(res.ratings);
      setSummary(res.summary);
      setTemplates(res.templates);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveTemplates = async (resetDefaults = false) => {
    setSavingTemplates(true);
    setTemplateSaveMsg(null);
    const res = await saveSuperadminRatingTemplates(
      resetDefaults ? { resetDefaults: true } : { templates }
    );
    if (!res.ok) {
      setTemplateSaveMsg(`Lỗi: ${res.errorVi}`);
    } else {
      setTemplates(res.templates);
      setTemplateSaveMsg(
        resetDefaults
          ? '✓ Đã khôi phục 5 mẫu câu trả lời tự động (1★–5★) mặc định!'
          : '✓ Đã lưu cấu hình câu nhắn tự động theo từng mức sao (1★–5★)!'
      );
    }
    setSavingTemplates(false);
  };

  const handleSendManualReply = async (ratingId: string) => {
    const draft = (replyDrafts[ratingId] ?? '').trim();
    if (draft.length < 2) return;
    setReplySendingId(ratingId);
    const res = await sendSuperadminReplyToRating({ ratingId, replyText: draft });
    if (!res.ok) {
      setReplyFeedbackById((prev) => ({ ...prev, [ratingId]: `Lỗi: ${res.errorVi}` }));
    } else {
      setRatings((prev) => prev.map((r) => (r.id === res.rating.id ? res.rating : r)));
      if (res.summary) setSummary(res.summary);
      setReplyDrafts((prev) => ({ ...prev, [ratingId]: '' }));
      setReplyFeedbackById((prev) => ({
        ...prev,
        [ratingId]: '✓ Đã lưu phản hồi trực tiếp tới người đánh giá!',
      }));
    }
    setReplySendingId(null);
  };

  const trendSummary = useMemo(
    () => computeRatingSatisfactionTrends(ratings),
    [ratings]
  );

  const filteredRatings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ratings.filter((r) => {
      if (starFilter === 'low' && r.stars >= 3) return false;
      if (typeof starFilter === 'number' && r.stars !== starFilter) return false;
      if (roleFilter !== 'all' && r.userRole !== roleFilter) return false;
      if (!q) return true;
      const haystack = `${r.userName} ${r.userCode} ${r.userEmail} ${r.comment} ${r.followUpAnswer}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [ratings, starFilter, roleFilter, searchQuery]);

  return (
    <section
      aria-labelledby="superadmin-ratings-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6 shadow-xs"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-amber-600 shrink-0">
            <Star className="h-5 w-5 fill-amber-400 text-amber-500" aria-hidden="true" />
          </div>
          <div>
            <h2 id="superadmin-ratings-heading" className="text-base sm:text-lg font-extrabold text-slate-900">
              Hệ thống Đánh giá Sao (1★–5★) &amp; Chăm sóc Tự động
            </h2>
            <p className="text-xs text-slate-500">
              Ghi nhận đánh giá từ Học sinh, Giáo viên &amp; Khách · Tự động nhắn tin theo từng mức 1★–5★ (dưới 3★ tự động hỏi thăm vì sao để phục vụ tận tâm).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowTemplateEditor((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer transition-colors ${
              showTemplateEditor
                ? 'border-blue-700 bg-blue-700 text-white'
                : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            {showTemplateEditor ? 'Ẩn cấu hình câu nhắn 1★–5★' : 'Cấu hình câu nhắn tự động (1★–5★)'}
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Làm mới
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* KPI Strip + 1-5 Star Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-1">
            <span className="text-[11px] font-bold text-amber-900">Điểm trung bình</span>
            <div className="flex items-center gap-1.5 font-mono text-2xl font-extrabold text-amber-950">
              <span>{summary.averageStars.toFixed(1)}</span>
              <Star className="h-5 w-5 fill-amber-400 text-amber-500" aria-hidden="true" />
            </div>
            <p className="text-[11px] text-amber-800">Tổng {summary.totalCount} lượt đánh giá</p>
          </div>

          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 space-y-1">
            <span className="text-[11px] font-bold text-rose-900">Dưới 3 sao (Cần hỏi thăm)</span>
            <p className="font-mono text-2xl font-extrabold text-rose-900 tabular-nums">
              {summary.lowRatingCount}
            </p>
            <p className="text-[11px] text-rose-800">
              {summary.followUpAnsweredCount} đã trả lời lý do
            </p>
          </div>

          <div className="col-span-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 flex items-center justify-between text-xs">
            <span className="font-bold text-emerald-900 flex items-center gap-1.5">
              <HeartHandshake className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Đã phản hồi trực tiếp thêm từ Superadmin
            </span>
            <span className="font-mono text-sm font-extrabold text-emerald-950">
              {summary.superadminRepliedCount}/{summary.totalCount}
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
            Phân bổ đánh giá từ 5 sao xuống 1 sao
          </h3>
          <div className="space-y-1.5">
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const count = summary.distribution[star] ?? 0;
              const pct = summary.totalCount > 0 ? Math.round((count / summary.totalCount) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2.5 text-xs">
                  <span className="w-10 font-mono font-bold text-slate-800 shrink-0">{star} ★</span>
                  <div className="flex-1 h-2.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        star < 3 ? 'bg-rose-500' : star === 3 ? 'bg-amber-400' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-16 text-right font-mono text-[11px] text-slate-600 tabular-nums">
                    {count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Periodic Satisfaction Trend & Repeat-Rater Analytics */}
      <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/50 via-white to-sky-50/40 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-indigo-700" aria-hidden="true" />
              Biến động Mức độ Hài lòng định kỳ (Chu kỳ tự động 7–14 ngày)
            </h3>
            <p className="text-[11.5px] text-slate-600">
              Hệ thống tự mời học sinh đánh giá sau mốc trải nghiệm thực tế và mời cập nhật lại mỗi 14 ngày (hoặc 7 ngày nếu trước đó ≤3★) để đo tiến triển hài lòng.
            </p>
          </div>
          {trendSummary.avgDelta !== null && (
            <span
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1 text-xs font-extrabold font-mono ${
                trendSummary.avgDelta > 0
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : trendSummary.avgDelta < 0
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              {trendSummary.avgDelta > 0 ? (
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : trendSummary.avgDelta < 0 ? (
                <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : null}
              {trendSummary.avgDelta > 0
                ? `+${trendSummary.avgDelta.toFixed(1)}★ so với 30 ngày trước`
                : trendSummary.avgDelta < 0
                ? `${trendSummary.avgDelta.toFixed(1)}★ so với 30 ngày trước`
                : 'Ổn định so với 30 ngày trước'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
              30 ngày gần nhất
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-xl font-extrabold text-slate-900">
                {trendSummary.recent30dCount > 0 ? `${trendSummary.recent30dAvg.toFixed(1)}★` : '—'}
              </span>
              <span className="text-[11px] text-slate-500">
                ({trendSummary.recent30dCount} lượt)
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              30 ngày trước đó:{' '}
              <strong className="font-mono text-slate-700">
                {trendSummary.previous30dCount > 0
                  ? `${trendSummary.previous30dAvg.toFixed(1)}★ (${trendSummary.previous30dCount} lượt)`
                  : 'Chưa có dữ liệu'}
              </strong>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
              Người đánh giá định kỳ (&ge;2 lần)
            </span>
            <p className="font-mono text-xl font-extrabold text-indigo-900 tabular-nums">
              {trendSummary.repeatRatersCount}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <span className="rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-emerald-800">
                ↑ Tăng: {trendSummary.improvedCount}
              </span>
              <span className="rounded-md bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-slate-700">
                = Ổn định: {trendSummary.steadyCount}
              </span>
              <span className="rounded-md bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-rose-800">
                ↓ Giảm: {trendSummary.declinedCount}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
              Quy tắc mời tự động
            </span>
            <ul className="text-[11px] text-slate-600 space-y-0.5 leading-snug">
              <li>• Lần đầu: sau 3 phút học hoặc 1 bài luyện</li>
              <li>• Nhắc lại định kỳ: 14 ngày (4–5★) · 7 ngày (≤3★)</li>
              <li>• Không cắt ngang lúc đang làm bài thi</li>
            </ul>
          </div>
        </div>

        {trendSummary.repeatJourneys.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Hành trình thay đổi hài lòng của học viên đánh giá nhiều lần
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
              {trendSummary.repeatJourneys.slice(0, 12).map((journey) => (
                <div
                  key={journey.userKey}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{journey.displayName}</p>
                    <p className="text-[10.5px] text-slate-500">
                      {formatRoleLabelVi(journey.userRole)} · {journey.totalRatings} lần ·{' '}
                      <span className="font-mono text-slate-700">
                        {journey.historyStars.map((s) => `${s}★`).join(' → ')}
                      </span>
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-lg border px-2 py-0.5 font-mono text-[11px] font-extrabold ${
                      journey.deltaStars > 0
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : journey.deltaStars < 0
                        ? 'border-rose-200 bg-rose-50 text-rose-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {journey.deltaStars > 0
                      ? `+${journey.deltaStars}★`
                      : journey.deltaStars < 0
                      ? `${journey.deltaStars}★`
                      : '0★'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Auto-Reply Template Configurator (1★ - 5★) */}
      {showTemplateEditor && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <MessageSquareHeart className="h-4 w-4 text-blue-700" aria-hidden="true" />
                Mẫu tin nhắn phản hồi tự động theo từng mức sao (1★ đến 5★)
              </h3>
              <p className="text-xs text-slate-600">
                Mức dưới 3 sao (1★, 2★) tự động kèm câu hỏi thăm vì sao để phục vụ tận tâm; các mức 3★–5★ gửi lời cảm ơn học sinh &amp; giáo viên đồng hành.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={savingTemplates}
                onClick={() => void handleSaveTemplates(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Khôi phục mặc định
              </button>
              <button
                type="button"
                disabled={savingTemplates}
                onClick={() => void handleSaveTemplates(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                {savingTemplates ? 'Đang lưu...' : 'Lưu tất cả mẫu 1★–5★'}
              </button>
            </div>
          </div>

          {templateSaveMsg && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
              {templateSaveMsg}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {([1, 2, 3, 4, 5] as const).map((star) => {
              const meta = STAR_RATING_LABELS[star];
              return (
                <div
                  key={star}
                  className={`rounded-xl border bg-white p-3.5 space-y-2 ${
                    star < 3 ? 'border-rose-200' : 'border-slate-200'
                  } ${star === 5 ? 'md:col-span-2' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}>
                      {meta.title}
                    </span>
                    {star < 3 && (
                      <span className="text-[10.5px] font-bold text-rose-700">
                        Tự động hỏi thăm lý do
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    value={templates[star]}
                    onChange={(e) =>
                      setTemplates((prev) => ({
                        ...prev,
                        [star]: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/60 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên, mã HS/GV, email hoặc nội dung góp ý..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            Lọc:
          </span>
          {(
            [
              { id: 'all', label: `Tất cả (${ratings.length})` },
              { id: 'low', label: `Dưới 3★ (${summary.lowRatingCount})` },
              { id: 5, label: '5★' },
              { id: 4, label: '4★' },
              { id: 3, label: '3★' },
              { id: 2, label: '2★' },
              { id: 1, label: '1★' },
            ] as const
          ).map((pill) => {
            const active = starFilter === pill.id;
            return (
              <button
                key={String(pill.id)}
                type="button"
                onClick={() => setStarFilter(pill.id)}
                className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                  active
                    ? pill.id === 'low'
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
          <select
            aria-label="Lọc theo vai trò"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | TrafficVisitorRole)}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="all">Mọi vai trò</option>
            <option value="student">Học sinh</option>
            <option value="teacher">Giáo viên</option>
            <option value="guest">Khách</option>
          </select>
        </div>
      </div>

      {/* Ratings List */}
      {filteredRatings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center space-y-2">
          <Star className="h-7 w-7 text-amber-400 mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-700">
            Chưa có đánh giá sao nào khớp bộ lọc hiện tại.
          </p>
          <p className="text-xs text-slate-500">
            Khi học sinh, giáo viên hoặc khách gửi đánh giá 1–5 sao, hệ thống tự động phản hồi và hiển thị tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredRatings.map((item) => {
            const isLow = item.stars < 3;
            const draft = replyDrafts[item.id] ?? '';
            const feedback = replyFeedbackById[item.id];
            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
                  isLow
                    ? 'border-rose-200 bg-rose-50/35'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`rounded-md px-2 py-0.5 font-bold ${ROLE_BADGE_CLASS[item.userRole]}`}>
                      {formatRoleLabelVi(item.userRole)}
                    </span>
                    <span className="font-bold text-slate-900 text-sm">{item.userName}</span>
                    {item.userCode && (
                      <span className="font-mono font-bold text-blue-700">({item.userCode})</span>
                    )}
                    {item.userEmail && <span className="text-slate-500">· {item.userEmail}</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-4 w-4 ${
                            n <= item.stars ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {new Date(item.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>
                </div>

                {item.comment && (
                  <p className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-800">
                    {item.comment}
                  </p>
                )}

                <div className="rounded-xl border border-blue-200/70 bg-white px-3.5 py-2.5 text-xs text-slate-700 space-y-1">
                  <span className="font-bold text-blue-800">
                    Tin nhắn tự động đã gửi ({item.stars}★):
                  </span>
                  <p className="leading-relaxed">{item.autoReplyMessage}</p>
                </div>

                {isLow && (
                  <div className="rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-xs space-y-1">
                    <span className="font-bold text-rose-800">
                      Câu hỏi thăm tự động: &ldquo;{item.followUpQuestion}&rdquo;
                    </span>
                    {item.followUpAnswer ? (
                      <p className="text-slate-900 font-medium pt-1">
                        → Người dùng trả lời: <span className="text-rose-900">{item.followUpAnswer}</span>
                      </p>
                    ) : (
                      <p className="text-slate-500 italic">Đang chờ người dùng chia sẻ thêm lý do.</p>
                    )}
                  </div>
                )}

                {item.superadminReply && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-950 space-y-1">
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span>Phản hồi trực tiếp của Superadmin:</span>
                      {item.superadminRepliedAt && (
                        <span className="font-mono text-[10.5px]">
                          {new Date(item.superadminRepliedAt).toLocaleString('vi-VN')}
                        </span>
                      )}
                    </div>
                    <p>{item.superadminReply}</p>
                  </div>
                )}

                {/* Manual Reply Composer */}
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({
                        ...prev,
                        [item.id]: e.target.value,
                      }))
                    }
                    placeholder={
                      item.superadminReply
                        ? 'Cập nhật lời nhắn chăm sóc trực tiếp từ Superadmin...'
                        : 'Nhắn thêm lời cảm ơn / hỗ trợ trực tiếp tới người đánh giá...'
                    }
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={replySendingId === item.id || draft.trim().length < 2}
                    onClick={() => void handleSendManualReply(item.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {replySendingId === item.id ? 'Đang gửi...' : 'Gửi lời nhắn'}
                  </button>
                </div>
                {feedback && (
                  <p className="text-[11px] font-semibold text-emerald-700">{feedback}</p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
