import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTrafficAnalyticsReport,
  createEmptyTrafficState,
  formatTrafficReportCsv,
  getGmt7TrafficParts,
  recordVisitInState,
  sanitizeTrafficState,
} from './trafficAnalytics';

test('getGmt7TrafficParts converts UTC timestamp to GMT+7 date, hour, month, and year', () => {
  // 2026-12-04T18:30:00.000Z -> GMT+7 is 2026-12-05 01:30:00
  const parts = getGmt7TrafficParts(new Date('2026-12-04T18:30:00.000Z'));
  assert.equal(parts.dateKey, '2026-12-05');
  assert.equal(parts.monthKey, '2026-12');
  assert.equal(parts.yearKey, '2026');
  assert.equal(parts.hour, 1);
});

test('recordVisitInState tracks hourly, daily, monthly, yearly visits and deduplicates rapid repeats', () => {
  const state = createEmptyTrafficState();
  const morningTs = new Date('2026-12-04T02:15:00.000Z'); // 09:15 GMT+7
  const eveningTs = new Date('2026-12-04T13:45:00.000Z'); // 20:45 GMT+7

  const r1 = recordVisitInState(state, {
    visitorKey: 'uid:stu_1',
    role: 'student',
    actorLabel: 'Nguyễn An',
    now: morningTs,
    dedupWindowMs: 60_000,
  });
  assert.equal(r1.recorded, true);
  assert.equal(r1.hour, 9);

  // Duplicate ping 20s later should be deduplicated
  const rDup = recordVisitInState(state, {
    visitorKey: 'uid:stu_1',
    role: 'student',
    now: new Date(morningTs.getTime() + 20_000),
    dedupWindowMs: 60_000,
  });
  assert.equal(rDup.recorded, false);

  // Different user same morning hour
  recordVisitInState(state, {
    visitorKey: 'uid:tch_1',
    role: 'teacher',
    actorLabel: 'Cô Mai',
    now: new Date(morningTs.getTime() + 30_000),
    dedupWindowMs: 60_000,
  });

  // Same student returns in evening (20:45 GMT+7) -> counted as new visit, same unique visitor for the day
  recordVisitInState(state, {
    visitorKey: 'uid:stu_1',
    role: 'student',
    actorLabel: 'Nguyễn An',
    now: eveningTs,
    dedupWindowMs: 60_000,
  });

  const report = buildTrafficAnalyticsReport(state, {
    dateKey: '2026-12-04',
    monthKey: '2026-12',
    yearKey: '2026',
    now: eveningTs,
  });

  assert.equal(report.summary.selectedDateVisits, 3);
  assert.equal(report.summary.selectedDateUniqueVisitors, 2);
  assert.equal(report.summary.peakHour, 9);
  assert.equal(report.summary.peakHourVisits, 2);
  assert.equal(report.selectedDateRoles.student, 2);
  assert.equal(report.selectedDateRoles.teacher, 1);

  const morningSlot = report.timeSlots.find((s) => s.id === 'morning');
  const eveningSlot = report.timeSlots.find((s) => s.id === 'evening');
  assert.equal(morningSlot?.visits, 2);
  assert.equal(eveningSlot?.visits, 1);
  assert.equal(morningSlot?.sharePercent, 67);
});

test('buildTrafficAnalyticsReport computes monthly MoM and yearly YoY growth accurately', () => {
  const state = createEmptyTrafficState();

  // Year 2025 Nov: 1 visit; Year 2026 Nov: 1 visit; Year 2026 Dec: 3 visits
  recordVisitInState(state, {
    visitorKey: 'vis:a',
    role: 'guest',
    now: new Date('2025-11-10T03:00:00.000Z'), // 10:00 GMT+7
    dedupWindowMs: 0,
  });
  recordVisitInState(state, {
    visitorKey: 'vis:b',
    role: 'student',
    now: new Date('2026-11-15T04:00:00.000Z'),
    dedupWindowMs: 0,
  });
  recordVisitInState(state, {
    visitorKey: 'vis:b',
    role: 'student',
    now: new Date('2026-12-01T04:00:00.000Z'),
    dedupWindowMs: 0,
  });
  recordVisitInState(state, {
    visitorKey: 'vis:c',
    role: 'teacher',
    now: new Date('2026-12-02T05:00:00.000Z'),
    dedupWindowMs: 0,
  });
  recordVisitInState(state, {
    visitorKey: 'vis:d',
    role: 'guest',
    now: new Date('2026-12-04T06:00:00.000Z'),
    dedupWindowMs: 0,
  });

  const report = buildTrafficAnalyticsReport(state, {
    dateKey: '2026-12-04',
    monthKey: '2026-12',
    yearKey: '2026',
    now: new Date('2026-12-04T06:00:00.000Z'),
  });

  assert.equal(report.summary.selectedMonthVisits, 3);
  assert.equal(report.summary.selectedMonthDeltaPercent, 200); // 1 -> 3 = +200%
  assert.equal(report.summary.selectedYearVisits, 4);
  assert.equal(report.summary.selectedYearDeltaPercent, 300); // 1 -> 4 = +300%
  assert.deepEqual(report.availableYears, ['2025', '2026']);
  assert.equal(report.yearlyMonthlySeries.length, 12);
  assert.equal(report.yearlyMonthlySeries[10].visits, 1); // T11
  assert.equal(report.yearlyMonthlySeries[11].visits, 3); // T12

  const csv = formatTrafficReportCsv(report);
  assert.ok(csv.includes('TheoGio_2026-12-04,13h,1,1'));
  assert.ok(csv.includes('TheoNam,2026,4,3'));

  // Round-trip sanitize
  const sanitized = sanitizeTrafficState(JSON.parse(JSON.stringify(state)));
  assert.equal(sanitized.totalAllTimeVisits, 5);
});
