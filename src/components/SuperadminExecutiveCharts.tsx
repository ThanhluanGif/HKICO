import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Coins,
  Download,
  GraduationCap,
  RefreshCw,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  fetchSuperadminTrafficReport,
  fetchSuperadminWebsiteRatings,
} from '../services/accountService';
import {
  ClassGroup,
  PaymentOrder,
  ProvisionedStudentAccount,
  SUBJECT_INFO,
  SUBJECT_ORDER,
  TeacherAccount,
  TrafficAnalyticsReport,
  WebsiteRatingSummary,
} from '../types/exam';
import { getSubjectByGrade } from '../utils/accountValidation';
import { computeRevenueReport } from '../utils/monetization';
import { getGmt7TrafficParts } from '../utils/trafficAnalytics';
import { computeWebsiteRatingSummary } from '../utils/websiteRatings';

interface SuperadminExecutiveChartsProps {
  teachers: TeacherAccount[];
  classes: ClassGroup[];
  accounts: ProvisionedStudentAccount[];
  paymentOrders: PaymentOrder[];
  pendingApprovalsCount: number;
  pendingPermissionCount: number;
  onNavigateTab: (tab: 'traffic' | 'ratings' | 'payments' | 'classes' | 'teachers') => void;
}

const STAR_BAR_COLORS: Record<number, string> = {
  1: '#E11D48',
  2: '#F97316',
  3: '#F59E0B',
  4: '#0284C7',
  5: '#10B981',
};

export const SuperadminExecutiveCharts: React.FC<SuperadminExecutiveChartsProps> = ({
  teachers,
  classes,
  accounts,
  paymentOrders,
  pendingApprovalsCount,
  pendingPermissionCount,
  onNavigateTab,
}) => {
  const [traffic, setTraffic] = useState<TrafficAnalyticsReport | null>(null);
  const [ratingSummary, setRatingSummary] = useState<WebsiteRatingSummary>(() =>
    computeWebsiteRatingSummary([])
  );
  const [loading, setLoading] = useState(true);

  const loadExecutiveTelemetry = useCallback(async () => {
    setLoading(true);
    const parts = getGmt7TrafficParts(new Date());
    const [tRes, rRes] = await Promise.all([
      fetchSuperadminTrafficReport({
        date: parts.dateKey,
        month: parts.monthKey,
        year: parts.yearKey,
      }),
      fetchSuperadminWebsiteRatings(),
    ]);
    if (tRes.ok) {
      setTraffic(tRes.report);
    }
    if (rRes.ok) {
      setRatingSummary(rRes.summary);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadExecutiveTelemetry();
  }, [loadExecutiveTelemetry]);

  const revenue = useMemo(
    () => computeRevenueReport(paymentOrders),
    [paymentOrders]
  );

  const revenueChartData = useMemo(() => {
    const year = revenue.selectedYear;
    const byMonth = new Map(revenue.monthlyBuckets.map((b) => [b.yearMonth, b]));
    return Array.from({ length: 12 }, (_, idx) => {
      const mm = String(idx + 1).padStart(2, '0');
      const ym = `${year}-${mm}`;
      const bucket = byMonth.get(ym);
      return {
        monthLabel: `T${idx + 1}`,
        revenueVnd: bucket?.revenueVnd ?? 0,
        orderCount: bucket?.orderCount ?? 0,
      };
    });
  }, [revenue]);

  const subjectChartData = useMemo(
    () =>
      SUBJECT_ORDER.map((subj) => {
        const subjClasses = classes.filter((c) => c.subject === subj);
        const subjAccounts = accounts.filter(
          (a) => (a.preferredSubject ?? getSubjectByGrade(a.grade)) === subj
        );
        const activatedCount = subjAccounts.filter((a) => Boolean(a.claimedUid)).length;
        return {
          subject: SUBJECT_INFO[subj].label,
          classesCount: subjClasses.length,
          studentsCount: subjAccounts.length,
          activatedCount,
        };
      }),
    [classes, accounts]
  );

  const ratingChartData = useMemo(
    () =>
      ([1, 2, 3, 4, 5] as const).map((star) => ({
        star,
        label: `${star} sao`,
        count: ratingSummary.distribution[star] ?? 0,
      })),
    [ratingSummary]
  );

  const activatedStudents = useMemo(
    () => accounts.filter((a) => Boolean(a.claimedUid)).length,
    [accounts]
  );
  const activationRate =
    accounts.length > 0 ? Math.round((activatedStudents / accounts.length) * 100) : 0;

  const handleExportExecutiveReport = () => {
    const lines = [
      'ChiSo,GiaTri,GhiChu',
      `DoanhThuThang_${revenue.selectedMonthKey},${revenue.selectedMonthVnd} VND,${revenue.selectedMonthCount} don`,
      `DoanhThuNam_${revenue.selectedYear},${revenue.yearVnd} VND,${revenue.yearCount} don`,
      `TruyCapHomNay,${traffic?.summary.todayVisits ?? 0},${traffic?.summary.todayUniqueVisitors ?? 0} nguoi duy nhat`,
      `TruyCapThang,${traffic?.summary.selectedMonthVisits ?? 0},${traffic?.summary.selectedMonthUniqueVisitors ?? 0} nguoi duy nhat`,
      `DanhGiaTrungBinh,${ratingSummary.averageStars},${ratingSummary.totalCount} luot (${ratingSummary.lowRatingCount} duoi 3 sao)`,
      `TongHocSinh,${accounts.length},${activatedStudents} da kich hoat (${activationRate}%)`,
      `TongLopHoc,${classes.length},${classes.filter((c) => c.status === 'active').length} dang hoat dong`,
      `GiaoVien,${teachers.length},${teachers.filter((t) => t.status === 'active').length} hoat dong`,
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hkico-executive-report-${getGmt7TrafficParts().dateKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Executive Command Header */}
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-r from-[#0B2545] via-[#103263] to-[#0F4C81] p-5 text-white shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Trung tâm Báo cáo &amp; Điều hành Superadmin</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
            Tổng quan Tăng trưởng Doanh thu, Lưu lượng &amp; Trải nghiệm Học tập
          </h2>
          <p className="text-xs text-sky-100/85">
            Số liệu thời gian thực phục vụ điều hành kinh doanh, chăm sóc học sinh/giáo viên và kiểm tra hồ sơ vận hành.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadExecutiveTelemetry()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Cập nhật số liệu
          </button>
          <button
            type="button"
            onClick={handleExportExecutiveReport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Xuất Báo cáo CSV
          </button>
        </div>
      </div>

      {/* 6 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('payments')}
          className="text-left surface-card rounded-2xl p-4 space-y-2 hover:border-emerald-300 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Doanh thu Năm {revenue.selectedYear}</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <Coins className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold text-emerald-700 tabular-nums">
            {revenue.yearVnd.toLocaleString('vi-VN')} ₫
          </p>
          <p className="text-[11px] text-slate-600">
            Tháng này: <strong>{revenue.selectedMonthVnd.toLocaleString('vi-VN')} ₫</strong> ({revenue.selectedMonthCount} đơn)
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('traffic')}
          className="text-left surface-card rounded-2xl p-4 space-y-2 hover:border-indigo-300 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Lượt truy cập Website</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold text-indigo-800 tabular-nums">
            {traffic?.summary.todayVisits ?? 0}{' '}
            <span className="text-xs font-semibold text-slate-500">hôm nay</span>
          </p>
          <p className="text-[11px] text-slate-600">
            Tháng: <strong>{traffic?.summary.selectedMonthVisits ?? 0}</strong> lượt · Giờ cao điểm:{' '}
            <strong>{traffic?.summary.peakHourLabel ?? '—'}</strong>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('ratings')}
          className="text-left surface-card rounded-2xl p-4 space-y-2 hover:border-amber-300 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Đánh giá Trải nghiệm Sao</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold text-amber-700 tabular-nums">
            {ratingSummary.averageStars.toFixed(1)} ★{' '}
            <span className="text-xs font-semibold text-slate-500">
              / 5 ({ratingSummary.totalCount} lượt)
            </span>
          </p>
          <p className="text-[11px] text-slate-600">
            {ratingSummary.lowRatingCount > 0 ? (
              <span className="font-bold text-rose-700">
                {ratingSummary.lowRatingCount} đánh giá &lt; 3★ cần chăm sóc
              </span>
            ) : (
              'Chưa có phản hồi dưới 3★'
            )}
          </p>
        </button>

        <div className="surface-card rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Học sinh &amp; Tỷ lệ Vào thi</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
            {accounts.length}{' '}
            <span className="text-xs font-semibold text-emerald-700">
              ({activationRate}% kích hoạt)
            </span>
          </p>
          <p className="text-[11px] text-slate-600">
            {activatedStudents} học sinh đã đăng nhập &amp; ôn thi
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('classes')}
          className="text-left surface-card rounded-2xl p-4 space-y-2 hover:border-teal-300 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Lớp học Trực tuyến</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold text-teal-800 tabular-nums">
            {classes.filter((c) => c.status === 'active').length}/{classes.length}
          </p>
          <p className="text-[11px] text-slate-600">
            {pendingApprovalsCount > 0
              ? `${pendingApprovalsCount} lớp đang chờ Superadmin duyệt`
              : 'Tất cả lớp đề xuất đã được xử lý'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('teachers')}
          className="text-left surface-card rounded-2xl p-4 space-y-2 hover:border-purple-300 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Đội ngũ Giáo viên</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold text-purple-900 tabular-nums">
            {teachers.filter((t) => t.status === 'active').length}/{teachers.length}
          </p>
          <p className="text-[11px] text-slate-600">
            {pendingPermissionCount > 0
              ? `${pendingPermissionCount} yêu cầu cấp quyền mới`
              : 'Không có yêu cầu cấp quyền tồn đọng'}
          </p>
        </button>
      </div>

      {/* 4 Professional Recharts Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 1: Monthly Revenue & Orders */}
        <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Coins className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Doanh thu &amp; Đơn hàng Năm {revenue.selectedYear}
              </h3>
              <p className="text-[11px] text-slate-500">
                Tổng hợp giao dịch VietQR / SePay đã xác nhận theo 12 tháng
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('payments')}
              className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer shrink-0"
            >
              Chi tiết →
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={revenueChartData} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  yAxisId="vnd"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                />
                <YAxis
                  yAxisId="orders"
                  orientation="right"
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: '#64748B' }}
                />
                <Tooltip
                  formatter={(value, name) =>
                    name === 'Doanh thu (VNĐ)'
                      ? [`${Number(value ?? 0).toLocaleString('vi-VN')} ₫`, String(name ?? '')]
                      : [Number(value ?? 0), String(name ?? '')]
                  }
                  contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  yAxisId="vnd"
                  dataKey="revenueVnd"
                  name="Doanh thu (VNĐ)"
                  fill="#059669"
                  radius={[5, 5, 0, 0]}
                />
                <Line
                  yAxisId="orders"
                  type="monotone"
                  dataKey="orderCount"
                  name="Số đơn thành công"
                  stroke="#1D4ED8"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Hourly Website Traffic Today */}
        <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Lưu lượng Truy cập 24 Giờ Hôm nay
              </h3>
              <p className="text-[11px] text-slate-500">
                Theo dõi khung giờ hoạt động của Học sinh, Giáo viên &amp; Khách (GMT+7)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('traffic')}
              className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer shrink-0"
            >
              Xem Ngày/Tháng/Năm →
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={traffic?.hourlySeries ?? []}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="execTrafficGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="hourLabel" tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area
                  type="monotone"
                  dataKey="visits"
                  name="Lượt truy cập"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  fill="url(#execTrafficGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="uniqueVisitors"
                  name="Người duy nhất"
                  stroke="#0284C7"
                  strokeWidth={2}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Classes & Students by Subject */}
        <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <BarChart3 className="h-4 w-4 text-blue-700" aria-hidden="true" />
                Cơ cấu Lớp &amp; Học sinh theo Môn học
              </h3>
              <p className="text-[11px] text-slate-500">
                So sánh số lớp, tổng học sinh và số tài khoản đã kích hoạt ôn thi
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="subject" tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="classesCount" name="Số lớp" fill="#F59E0B" radius={[5, 5, 0, 0]} />
                <Bar dataKey="studentsCount" name="Tổng học sinh" fill="#1D4ED8" radius={[5, 5, 0, 0]} />
                <Bar dataKey="activatedCount" name="Đã kích hoạt" fill="#10B981" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Website Star Ratings Distribution */}
        <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Award className="h-4 w-4 text-amber-600" aria-hidden="true" />
                Phân bổ Đánh giá Website (1★–5★)
              </h3>
              <p className="text-[11px] text-slate-500">
                Đánh giá dưới 3★ tự động hỏi thăm lý do để Superadmin hỗ trợ tận tâm
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('ratings')}
              className="text-[11px] font-bold text-amber-700 hover:underline cursor-pointer shrink-0"
            >
              Mở Hộp đánh giá →
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ratingChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="count" name="Lượt đánh giá" radius={[6, 6, 0, 0]}>
                  {ratingChartData.map((entry) => (
                    <Cell key={entry.star} fill={STAR_BAR_COLORS[entry.star] ?? '#1D4ED8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
