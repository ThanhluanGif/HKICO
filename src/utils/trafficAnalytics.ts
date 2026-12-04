import {
  TrafficAnalyticsReport,
  TrafficDailyPoint,
  TrafficHourlyPoint,
  TrafficMonthlyPoint,
  TrafficRecentVisit,
  TrafficRoleCounts,
  TrafficTimeSlotSummary,
  TrafficVisitorRole,
  TrafficYearlyPoint,
} from '../types/exam';

const GMT7_OFFSET_MS = 7 * 60 * 60 * 1000;
const MAX_UNIQUE_KEYS_PER_DAY = 5000;
const MAX_UNIQUE_KEYS_PER_HOUR = 2000;
const MAX_RECENT_VISITS = 80;
const DEDUP_WINDOW_MS = 60_000;

export interface TrafficDailyBucket {
  totalVisits: number;
  hourlyVisits: number[];
  hourlyUniqueKeys: Record<string, string[]>;
  uniqueVisitorKeys: string[];
  byRole: TrafficRoleCounts;
}

export interface TrafficStoreState {
  totalAllTimeVisits: number;
  byDate: Record<string, TrafficDailyBucket>;
  recentVisits: TrafficRecentVisit[];
  lastHitByVisitor?: Record<string, number>;
}

export function createEmptyRoleCounts(): TrafficRoleCounts {
  return {
    guest: 0,
    student: 0,
    teacher: 0,
    superadmin: 0,
  };
}

export function createEmptyDailyBucket(): TrafficDailyBucket {
  return {
    totalVisits: 0,
    hourlyVisits: Array.from({ length: 24 }, () => 0),
    hourlyUniqueKeys: {},
    uniqueVisitorKeys: [],
    byRole: createEmptyRoleCounts(),
  };
}

export function createEmptyTrafficState(): TrafficStoreState {
  return {
    totalAllTimeVisits: 0,
    byDate: {},
    recentVisits: [],
    lastHitByVisitor: {},
  };
}

export function getGmt7TrafficParts(date: Date = new Date()): {
  dateKey: string;
  monthKey: string;
  yearKey: string;
  hour: number;
  dayOfMonth: number;
} {
  const shifted = new Date(date.getTime() + GMT7_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hour = shifted.getUTCHours();

  const yearKey = String(year);
  const monthKey = `${yearKey}-${String(month).padStart(2, '0')}`;
  const dateKey = `${monthKey}-${String(day).padStart(2, '0')}`;

  return {
    dateKey,
    monthKey,
    yearKey,
    hour,
    dayOfMonth: day,
  };
}

export function normalizeTrafficRole(raw: unknown): TrafficVisitorRole {
  if (raw === 'student' || raw === 'teacher' || raw === 'superadmin') {
    return raw;
  }
  return 'guest';
}

export function sanitizeTrafficState(raw: unknown): TrafficStoreState {
  const base = createEmptyTrafficState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<TrafficStoreState>;
  base.totalAllTimeVisits =
    typeof obj.totalAllTimeVisits === 'number' && Number.isFinite(obj.totalAllTimeVisits)
      ? Math.max(0, Math.round(obj.totalAllTimeVisits))
      : 0;

  if (obj.byDate && typeof obj.byDate === 'object') {
    for (const [dateKey, rawBucket] of Object.entries(obj.byDate)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !rawBucket || typeof rawBucket !== 'object') {
        continue;
      }
      const bucket = createEmptyDailyBucket();
      bucket.totalVisits = Math.max(0, Math.round(Number(rawBucket.totalVisits) || 0));
      if (Array.isArray(rawBucket.hourlyVisits)) {
        for (let h = 0; h < 24; h += 1) {
          bucket.hourlyVisits[h] = Math.max(0, Math.round(Number(rawBucket.hourlyVisits[h]) || 0));
        }
      }
      if (rawBucket.hourlyUniqueKeys && typeof rawBucket.hourlyUniqueKeys === 'object') {
        for (const [hrKey, keys] of Object.entries(rawBucket.hourlyUniqueKeys)) {
          const hrNum = Number(hrKey);
          if (!Number.isInteger(hrNum) || hrNum < 0 || hrNum > 23 || !Array.isArray(keys)) {
            continue;
          }
          bucket.hourlyUniqueKeys[String(hrNum)] = Array.from(
            new Set(keys.map((k) => String(k).trim()).filter(Boolean))
          ).slice(0, MAX_UNIQUE_KEYS_PER_HOUR);
        }
      }
      if (Array.isArray(rawBucket.uniqueVisitorKeys)) {
        bucket.uniqueVisitorKeys = Array.from(
          new Set(rawBucket.uniqueVisitorKeys.map((k) => String(k).trim()).filter(Boolean))
        ).slice(0, MAX_UNIQUE_KEYS_PER_DAY);
      }
      if (rawBucket.byRole && typeof rawBucket.byRole === 'object') {
        bucket.byRole = {
          guest: Math.max(0, Math.round(Number(rawBucket.byRole.guest) || 0)),
          student: Math.max(0, Math.round(Number(rawBucket.byRole.student) || 0)),
          teacher: Math.max(0, Math.round(Number(rawBucket.byRole.teacher) || 0)),
          superadmin: Math.max(0, Math.round(Number(rawBucket.byRole.superadmin) || 0)),
        };
      }
      base.byDate[dateKey] = bucket;
    }
  }

  if (Array.isArray(obj.recentVisits)) {
    base.recentVisits = obj.recentVisits
      .filter((v): v is TrafficRecentVisit => Boolean(v && typeof v.id === 'string'))
      .slice(0, MAX_RECENT_VISITS);
  }

  return base;
}

export function recordVisitInState(
  state: TrafficStoreState,
  params: {
    visitorKey: string;
    role?: unknown;
    actorLabel?: string;
    view?: string;
    now?: Date;
    dedupWindowMs?: number;
  }
): { recorded: boolean; dateKey: string; hour: number } {
  const now = params.now ?? new Date();
  const nowMs = now.getTime();
  const parts = getGmt7TrafficParts(now);
  const role = normalizeTrafficRole(params.role);
  const cleanVisitorKey =
    String(params.visitorKey ?? '')
      .trim()
      .replace(/[^a-zA-Z0-9_:@.\-]/g, '')
      .slice(0, 96) || `anon_${nowMs}`;
  const cleanView = String(params.view ?? 'dashboard')
    .trim()
    .slice(0, 48) || 'dashboard';
  const cleanActorLabel = String(params.actorLabel ?? '')
    .trim()
    .slice(0, 80) || (role === 'guest' ? 'Khách trải nghiệm' : role);

  const dedupKey = `${cleanVisitorKey}::${role}::${parts.dateKey}::${parts.hour}`;
  const dedupMs = params.dedupWindowMs ?? DEDUP_WINDOW_MS;
  if (!state.lastHitByVisitor) {
    state.lastHitByVisitor = {};
  }
  const prevMs = state.lastHitByVisitor[dedupKey] ?? 0;
  if (dedupMs > 0 && nowMs - prevMs < dedupMs) {
    return { recorded: false, dateKey: parts.dateKey, hour: parts.hour };
  }
  state.lastHitByVisitor[dedupKey] = nowMs;

  // Prune dedup map if large
  const dedupEntries = Object.entries(state.lastHitByVisitor);
  if (dedupEntries.length > 3000) {
    const cutoff = nowMs - Math.max(dedupMs * 2, 300_000);
    const nextMap: Record<string, number> = {};
    for (const [k, ts] of dedupEntries) {
      if (ts >= cutoff) nextMap[k] = ts;
    }
    state.lastHitByVisitor = nextMap;
  }

  let bucket = state.byDate[parts.dateKey];
  if (!bucket) {
    bucket = createEmptyDailyBucket();
    state.byDate[parts.dateKey] = bucket;
  }

  state.totalAllTimeVisits += 1;
  bucket.totalVisits += 1;
  bucket.hourlyVisits[parts.hour] = (bucket.hourlyVisits[parts.hour] ?? 0) + 1;
  bucket.byRole[role] = (bucket.byRole[role] ?? 0) + 1;

  if (
    bucket.uniqueVisitorKeys.length < MAX_UNIQUE_KEYS_PER_DAY &&
    !bucket.uniqueVisitorKeys.includes(cleanVisitorKey)
  ) {
    bucket.uniqueVisitorKeys.push(cleanVisitorKey);
  }

  const hrKey = String(parts.hour);
  const hrUniques = bucket.hourlyUniqueKeys[hrKey] ?? [];
  if (hrUniques.length < MAX_UNIQUE_KEYS_PER_HOUR && !hrUniques.includes(cleanVisitorKey)) {
    hrUniques.push(cleanVisitorKey);
    bucket.hourlyUniqueKeys[hrKey] = hrUniques;
  }

  state.recentVisits.unshift({
    id: `vis_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now.toISOString(),
    dateKey: parts.dateKey,
    hour: parts.hour,
    role,
    actorLabel: cleanActorLabel,
    view: cleanView,
  });
  if (state.recentVisits.length > MAX_RECENT_VISITS) {
    state.recentVisits = state.recentVisits.slice(0, MAX_RECENT_VISITS);
  }

  return { recorded: true, dateKey: parts.dateKey, hour: parts.hour };
}

function calcDeltaPercent(current: number, previous: number): number | null {
  if (previous <= 0) return current > 0 ? 100 : null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = new Date(Date.UTC(y, (m || 1) - 1, d || 1) - 86_400_000);
  return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, '0')}-${String(
    utc.getUTCDate()
  ).padStart(2, '0')}`;
}

function getPreviousMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  if (m === 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, '0')}`;
}

function getDaysInMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

function sumRoleCounts(buckets: TrafficDailyBucket[]): TrafficRoleCounts {
  const out = createEmptyRoleCounts();
  for (const b of buckets) {
    out.guest += b.byRole.guest ?? 0;
    out.student += b.byRole.student ?? 0;
    out.teacher += b.byRole.teacher ?? 0;
    out.superadmin += b.byRole.superadmin ?? 0;
  }
  return out;
}

function countUniqueVisitorsAcrossBuckets(buckets: TrafficDailyBucket[]): number {
  const set = new Set<string>();
  for (const b of buckets) {
    for (const k of b.uniqueVisitorKeys) {
      set.add(k);
    }
  }
  return set.size;
}

export function buildTrafficAnalyticsReport(
  state: TrafficStoreState,
  options?: {
    dateKey?: string;
    monthKey?: string;
    yearKey?: string;
    now?: Date;
  }
): TrafficAnalyticsReport {
  const todayParts = getGmt7TrafficParts(options?.now ?? new Date());
  const selectedDate =
    options?.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(options.dateKey)
      ? options.dateKey
      : todayParts.dateKey;
  const selectedMonth =
    options?.monthKey && /^\d{4}-\d{2}$/.test(options.monthKey)
      ? options.monthKey
      : selectedDate.slice(0, 7);
  const selectedYear =
    options?.yearKey && /^\d{4}$/.test(options.yearKey)
      ? options.yearKey
      : selectedMonth.slice(0, 4);

  const todayBucket = state.byDate[todayParts.dateKey] ?? createEmptyDailyBucket();
  const dateBucket = state.byDate[selectedDate] ?? createEmptyDailyBucket();
  const prevDateBucket = state.byDate[getPreviousDateKey(selectedDate)] ?? createEmptyDailyBucket();

  // Hourly 0..23
  const hourlySeries: TrafficHourlyPoint[] = [];
  let peakHour: number | null = null;
  let peakHourVisits = 0;
  for (let h = 0; h < 24; h += 1) {
    const visits = dateBucket.hourlyVisits[h] ?? 0;
    const uniqueVisitors = (dateBucket.hourlyUniqueKeys[String(h)] ?? []).length;
    if (visits > peakHourVisits) {
      peakHourVisits = visits;
      peakHour = h;
    }
    hourlySeries.push({
      hour: h,
      hourLabel: `${String(h).padStart(2, '0')}h`,
      visits,
      uniqueVisitors,
    });
  }

  // 4 Time slots
  const slotDefs: Array<{
    id: TrafficTimeSlotSummary['id'];
    label: string;
    rangeLabel: string;
    hours: number[];
  }> = [
    { id: 'night_early', label: 'Đêm & Sáng sớm', rangeLabel: '00:00 – 05:59', hours: [0, 1, 2, 3, 4, 5] },
    { id: 'morning', label: 'Buổi sáng', rangeLabel: '06:00 – 11:59', hours: [6, 7, 8, 9, 10, 11] },
    { id: 'afternoon', label: 'Buổi chiều', rangeLabel: '12:00 – 17:59', hours: [12, 13, 14, 15, 16, 17] },
    { id: 'evening', label: 'Buổi tối', rangeLabel: '18:00 – 23:59', hours: [18, 19, 20, 21, 22, 23] },
  ];

  const timeSlots: TrafficTimeSlotSummary[] = slotDefs.map((slot) => {
    const visits = slot.hours.reduce((sum, h) => sum + (dateBucket.hourlyVisits[h] ?? 0), 0);
    return {
      id: slot.id,
      label: slot.label,
      rangeLabel: slot.rangeLabel,
      visits,
      sharePercent:
        dateBucket.totalVisits > 0 ? Math.round((visits / dateBucket.totalVisits) * 100) : 0,
    };
  });

  // Monthly daily series
  const [selYNum, selMNum] = selectedMonth.split('-').map(Number);
  const daysCount = getDaysInMonth(selYNum || 2026, selMNum || 1);
  const monthlyDailySeries: TrafficDailyPoint[] = [];
  const monthBuckets: TrafficDailyBucket[] = [];
  for (let d = 1; d <= daysCount; d += 1) {
    const dk = `${selectedMonth}-${String(d).padStart(2, '0')}`;
    const b = state.byDate[dk];
    if (b) monthBuckets.push(b);
    monthlyDailySeries.push({
      dateKey: dk,
      dayLabel: `${String(d).padStart(2, '0')}/${String(selMNum).padStart(2, '0')}`,
      visits: b?.totalVisits ?? 0,
      uniqueVisitors: b?.uniqueVisitorKeys.length ?? 0,
    });
  }

  const prevMonthKey = getPreviousMonthKey(selectedMonth);
  const prevMonthBuckets = Object.entries(state.byDate)
    .filter(([k]) => k.startsWith(`${prevMonthKey}-`))
    .map(([, v]) => v);
  const selectedMonthVisits = monthBuckets.reduce((s, b) => s + b.totalVisits, 0);
  const selectedMonthUniqueVisitors = countUniqueVisitorsAcrossBuckets(monthBuckets);
  const prevMonthVisits = prevMonthBuckets.reduce((s, b) => s + b.totalVisits, 0);

  // Yearly 12-month series
  const yearlyMonthlySeries: TrafficMonthlyPoint[] = [];
  const yearBuckets: TrafficDailyBucket[] = [];
  for (let m = 1; m <= 12; m += 1) {
    const mk = `${selectedYear}-${String(m).padStart(2, '0')}`;
    const mBuckets = Object.entries(state.byDate)
      .filter(([k]) => k.startsWith(`${mk}-`))
      .map(([, v]) => v);
    yearBuckets.push(...mBuckets);
    const visits = mBuckets.reduce((s, b) => s + b.totalVisits, 0);
    const uniqueVisitors = countUniqueVisitorsAcrossBuckets(mBuckets);
    const prevVisits = m > 1 ? yearlyMonthlySeries[m - 2].visits : 0;
    yearlyMonthlySeries.push({
      monthKey: mk,
      monthNumber: m,
      monthLabel: `T${m}`,
      visits,
      uniqueVisitors,
      growthPercent: m > 1 ? calcDeltaPercent(visits, prevVisits) : null,
    });
  }

  const prevYearKey = String((Number(selectedYear) || 2026) - 1);
  const prevYearVisits = Object.entries(state.byDate)
    .filter(([k]) => k.startsWith(`${prevYearKey}-`))
    .reduce((s, [, b]) => s + b.totalVisits, 0);
  const selectedYearVisits = yearBuckets.reduce((s, b) => s + b.totalVisits, 0);
  const selectedYearUniqueVisitors = countUniqueVisitorsAcrossBuckets(yearBuckets);

  // Available years & multi-year comparison
  const yearsSet = new Set<string>([todayParts.yearKey, selectedYear]);
  for (const dk of Object.keys(state.byDate)) {
    yearsSet.add(dk.slice(0, 4));
  }
  const availableYears = Array.from(yearsSet).sort((a, b) => a.localeCompare(b));

  const yearlyComparison: TrafficYearlyPoint[] = availableYears.map((yk, idx) => {
    const entries = Object.entries(state.byDate).filter(([k]) => k.startsWith(`${yk}-`));
    const buckets = entries.map(([, v]) => v);
    const visits = buckets.reduce((s, b) => s + b.totalVisits, 0);
    const activeDays = entries.filter(([, b]) => b.totalVisits > 0).length;
    const prevVisits =
      idx > 0
        ? Object.entries(state.byDate)
            .filter(([k]) => k.startsWith(`${availableYears[idx - 1]}-`))
            .reduce((s, [, b]) => s + b.totalVisits, 0)
        : 0;
    return {
      yearKey: yk,
      visits,
      uniqueVisitors: countUniqueVisitorsAcrossBuckets(buckets),
      activeDays,
      avgDailyVisits: activeDays > 0 ? Math.round((visits / activeDays) * 10) / 10 : 0,
      growthPercent: idx > 0 ? calcDeltaPercent(visits, prevVisits) : null,
    };
  });

  return {
    selectedDate,
    selectedMonth,
    selectedYear,
    availableYears,
    summary: {
      totalAllTimeVisits: state.totalAllTimeVisits,
      todayVisits: todayBucket.totalVisits,
      todayUniqueVisitors: todayBucket.uniqueVisitorKeys.length,
      selectedDateVisits: dateBucket.totalVisits,
      selectedDateUniqueVisitors: dateBucket.uniqueVisitorKeys.length,
      selectedDateDeltaPercent: calcDeltaPercent(dateBucket.totalVisits, prevDateBucket.totalVisits),
      peakHour,
      peakHourLabel:
        peakHour === null
          ? 'Chưa có'
          : `${String(peakHour).padStart(2, '0')}:00 – ${String(peakHour).padStart(2, '0')}:59`,
      peakHourVisits,
      selectedMonthVisits,
      selectedMonthUniqueVisitors,
      selectedMonthDeltaPercent: calcDeltaPercent(selectedMonthVisits, prevMonthVisits),
      selectedYearVisits,
      selectedYearUniqueVisitors,
      selectedYearDeltaPercent: calcDeltaPercent(selectedYearVisits, prevYearVisits),
    },
    selectedDateRoles: { ...dateBucket.byRole },
    selectedMonthRoles: sumRoleCounts(monthBuckets),
    hourlySeries,
    timeSlots,
    monthlyDailySeries,
    yearlyMonthlySeries,
    yearlyComparison,
    recentVisits: state.recentVisits.slice(0, 40),
  };
}

export function formatTrafficReportCsv(report: TrafficAnalyticsReport): string {
  const lines: string[] = [
    'PhanLoai,MocThoiGian,LuotTruyCap,NguoiDungDuyNhat',
    ...report.hourlySeries.map(
      (h) => `TheoGio_${report.selectedDate},${h.hourLabel},${h.visits},${h.uniqueVisitors}`
    ),
    ...report.monthlyDailySeries.map(
      (d) => `TheoNgay_${report.selectedMonth},${d.dateKey},${d.visits},${d.uniqueVisitors}`
    ),
    ...report.yearlyMonthlySeries.map(
      (m) => `TheoThang_${report.selectedYear},${m.monthKey},${m.visits},${m.uniqueVisitors}`
    ),
    ...report.yearlyComparison.map(
      (y) => `TheoNam,${y.yearKey},${y.visits},${y.uniqueVisitors}`
    ),
  ];
  return lines.join('\n');
}
