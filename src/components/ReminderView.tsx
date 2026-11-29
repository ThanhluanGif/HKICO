import React, { useState } from 'react';
import { Bell, Calendar, CheckCircle2, Flame, Play, Target } from 'lucide-react';
import {
  ExamAttempt,
  ReminderSettings,
  SmartRecommendation,
} from '../types/exam';
import { calculateStudyStreak, countQuestionsDoneToday } from '../utils/scoring';

interface ReminderViewProps {
  settings: ReminderSettings;
  attempts: ExamAttempt[];
  recommendations: SmartRecommendation[];
  onSaveSettings: (next: ReminderSettings) => void;
  onStartWeakDrill: (rec: SmartRecommendation) => void;
}

const WEEKDAYS: Array<{ id: number; short: string; label: string }> = [
  { id: 1, short: 'T2', label: 'Thứ 2' },
  { id: 2, short: 'T3', label: 'Thứ 3' },
  { id: 3, short: 'T4', label: 'Thứ 4' },
  { id: 4, short: 'T5', label: 'Thứ 5' },
  { id: 5, short: 'T6', label: 'Thứ 6' },
  { id: 6, short: 'T7', label: 'Thứ 7' },
  { id: 0, short: 'CN', label: 'Chủ nhật' },
];

export const ReminderView: React.FC<ReminderViewProps> = ({
  settings,
  attempts,
  recommendations,
  onSaveSettings,
  onStartWeakDrill,
}) => {
  const [savedBanner, setSavedBanner] = useState(false);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const doneToday = countQuestionsDoneToday(attempts);
  const streak = calculateStudyStreak(attempts);
  const progressPct = Math.min(
    100,
    Math.round((doneToday / Math.max(1, settings.dailyQuestionGoal)) * 100)
  );

  const toggleDay = (dayId: number) => {
    const exists = settings.daysOfWeek.includes(dayId);
    const nextDays = exists
      ? settings.daysOfWeek.filter((d) => d !== dayId)
      : [...settings.daysOfWeek, dayId];
    if (nextDays.length === 0) return;
    onSaveSettings({ ...settings, daysOfWeek: nextDays });
    setSavedBanner(true);
  };

  const handleRequestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifFeedback('Trình duyệt hiện tại không hỗ trợ thông báo đẩy, hệ thống sẽ nhắc ngay trong ứng dụng.');
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        onSaveSettings({ ...settings, browserNotifications: true });
        setNotifFeedback('Đã bật thông báo trình duyệt thành công!');
      } else {
        onSaveSettings({ ...settings, browserNotifications: false });
        setNotifFeedback('Bạn đã từ chối thông báo trình duyệt; nhắc nhở vẫn hiển thị trực tiếp trong ứng dụng.');
      }
    } catch {
      setNotifFeedback('Không thể kích hoạt thông báo trình duyệt; hệ thống vẫn nhắc trong ứng dụng.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Nhắc nhở học tập & Kế hoạch ôn thi thông minh
        </h1>
        <p className="text-sm text-slate-600">
          Thiết lập khung giờ nhắc nhở cố định hàng ngày, mục tiêu số câu và tự động đính kèm bài tập yếu cần ưu tiên.
        </p>
      </header>

      {/* Today's Goal & Streak */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700 inline-flex items-center gap-2">
              <Target className="h-4 w-4 text-blue-700" aria-hidden="true" />
              Tiến độ mục tiêu hôm nay
            </span>
            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {doneToday}/{settings.dailyQuestionGoal} câu ({progressPct}%)
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-blue-700 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-xs text-slate-500">
            {doneToday >= settings.dailyQuestionGoal
              ? 'Tuyệt vời! Bạn đã hoàn thành mục tiêu ôn tập hôm nay.'
              : `Còn ${settings.dailyQuestionGoal - doneToday} câu nữa để hoàn thành mục tiêu hôm nay.`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-sm font-semibold text-slate-700 inline-flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber-600" aria-hidden="true" />
              Chuỗi ngày duy trì ôn tập
            </span>
            <p className="text-xs text-slate-500">
              Hoàn thành ít nhất 1 bài luyện tập mỗi ngày để giữ chuỗi.
            </p>
          </div>
          <div className="font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
            {streak} ngày
          </div>
        </div>
      </section>

      {/* Reminder Settings Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-blue-700" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Cấu hình nhắc giờ học</h2>
              <p className="text-xs text-slate-500">
                Hệ thống tự động kiểm tra và nhắc khi đến giờ mà bạn chưa đủ mục tiêu ngày.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => {
                onSaveSettings({
                  ...settings,
                  enabled: e.target.checked,
                  lastDismissedDate: null,
                });
                setSavedBanner(true);
              }}
              className="h-4 w-4 rounded border-slate-300 text-blue-700"
            />
            <span className="text-sm font-semibold text-slate-900">
              {settings.enabled ? 'Đang bật' : 'Đang tắt'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1.5">
            <label htmlFor="reminder-time" className="text-xs font-semibold text-slate-700 block">
              Khung giờ nhắc mỗi ngày
            </label>
            <input
              id="reminder-time"
              type="time"
              value={settings.timeOfDay}
              onChange={(e) => {
                onSaveSettings({
                  ...settings,
                  timeOfDay: e.target.value,
                  lastDismissedDate: null,
                });
                setSavedBanner(true);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="daily-goal" className="text-xs font-semibold text-slate-700 block">
              Mục tiêu số câu mỗi ngày (1 đề = 16–20 câu)
            </label>
            <input
              id="daily-goal"
              type="number"
              min={5}
              max={100}
              step={5}
              value={settings.dailyQuestionGoal}
              onChange={(e) => {
                const val = Math.max(5, Math.min(100, Number(e.target.value) || 20));
                onSaveSettings({ ...settings, dailyQuestionGoal: val });
                setSavedBanner(true);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Các ngày ôn tập trong tuần
          </span>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((day) => {
              const active = settings.daysOfWeek.includes(day.id);
              return (
                <button
                  key={day.id}
                  type="button"
                  aria-pressed={active}
                  aria-label={day.label}
                  onClick={() => toggleDay(day.id)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {day.short}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-4">
          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.focusWeakTopicReminder}
              onChange={(e) => {
                onSaveSettings({
                  ...settings,
                  focusWeakTopicReminder: e.target.checked,
                });
                setSavedBanner(true);
              }}
              className="h-4 w-4 rounded border-slate-300 text-blue-700"
            />
            <span>Tự động gợi ý chuyên đề yếu nhất kèm theo lời nhắc học tập</span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleRequestBrowserNotifications}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {settings.browserNotifications
                ? 'Đã bật thông báo trình duyệt'
                : 'Bật thông báo đẩy trên trình duyệt'}
            </button>

            {savedBanner && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Đã lưu lịch nhắc nhở tự động
              </span>
            )}
          </div>

          {notifFeedback && (
            <p className="text-xs text-slate-600">{notifFeedback}</p>
          )}
        </div>
      </section>

      {/* Recommended Weak-Topic Plan for Today */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Kế hoạch khắc phục điểm yếu đề xuất cho buổi học hôm nay
        </h2>
        <div className="divide-y divide-slate-100">
          {recommendations.map((rec) => (
            <div
              key={rec.topic}
              className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-slate-900">
                  {rec.label}{' '}
                  <span className="font-mono text-xs font-normal text-slate-500">
                    ({rec.totalAttempted > 0 ? `${rec.accuracyPercent}% đúng` : 'Chưa làm'})
                  </span>
                </h3>
                <p className="text-xs text-slate-600">{rec.reasonVi}</p>
              </div>
              <button
                type="button"
                onClick={() => onStartWeakDrill(rec)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Luyện ngay ({rec.suggestedQuestionIds.length} câu)
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
