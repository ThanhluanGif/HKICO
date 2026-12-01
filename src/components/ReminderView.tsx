import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  ExamAttempt,
  ReminderSettings,
  SmartRecommendation,
} from '../types/exam';
import {
  calculateStudyStreak,
  countQuestionsDoneToday,
  getWeeklyStudyStatus,
} from '../utils/scoring';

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

const GOAL_PRESETS: Array<{ count: number; label: string }> = [
  { count: 10, label: '10 câu · Nhẹ nhàng' },
  { count: 20, label: '20 câu · Chuẩn 1 đề' },
  { count: 30, label: '30 câu · Tăng tốc' },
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
  const weeklyStatus = getWeeklyStudyStatus(attempts);
  const completedThisWeek = weeklyStatus.filter((d) => d.completed).length;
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
      setNotifFeedback(
        'Trình duyệt hiện tại không hỗ trợ thông báo đẩy, hệ thống sẽ nhắc ngay trong ứng dụng.'
      );
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        onSaveSettings({ ...settings, browserNotifications: true });
        setNotifFeedback('Đã bật thông báo trình duyệt thành công!');
      } else {
        onSaveSettings({ ...settings, browserNotifications: false });
        setNotifFeedback(
          'Bạn đã từ chối thông báo trình duyệt; nhắc nhở vẫn hiển thị trực tiếp trong ứng dụng.'
        );
      }
    } catch {
      setNotifFeedback(
        'Không thể kích hoạt thông báo trình duyệt; hệ thống vẫn nhắc trong ứng dụng.'
      );
    }
  };

  const motivationText =
    doneToday >= settings.dailyQuestionGoal
      ? 'Xuất sắc! Bạn đã hoàn thành mục tiêu hôm nay — giữ vững phong độ nhé!'
      : doneToday > 0
      ? `Bạn đã khởi động được ${doneToday} câu rồi, chỉ còn ${
          settings.dailyQuestionGoal - doneToday
        } câu nữa thôi!`
      : 'Chỉ 15 phút mỗi ngày với 1 bài luyện nhỏ sẽ giúp bạn tiến bộ vượt bậc trước kỳ thi.';

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <header className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Nhắc nhở & Nhịp học tập mỗi ngày
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Xây dựng thói quen ôn luyện nhẹ nhàng nhưng đều đặn, theo dõi tuần học và hoàn thành nhiệm vụ phần còn yếu.
        </p>
      </header>

      {/* Unified Goal + Streak + Weekly 7-Day Rhythm Card */}
      <section className="surface-card rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-100">
          <div className="md:col-span-7 p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-extrabold text-slate-900 inline-flex items-center gap-2">
                <Target className="h-4 w-4 text-blue-700" aria-hidden="true" />
                Mục tiêu hôm nay
              </span>
              <span className="font-mono text-base font-extrabold text-blue-700 tabular-nums">
                {doneToday}/{settings.dailyQuestionGoal} câu ({progressPct}%)
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  progressPct >= 100 ? 'bg-emerald-600' : 'bg-blue-700'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {motivationText}
            </p>
          </div>

          <div className="md:col-span-5 p-6 flex items-center justify-between gap-4 bg-slate-50/40">
            <div className="space-y-1.5">
              <span className="text-sm font-extrabold text-slate-900 inline-flex items-center gap-2">
                <Flame className="h-4 w-4 text-amber-500" aria-hidden="true" />
                Chuỗi ngày chăm chỉ
              </span>
              <p className="text-xs text-slate-600 leading-relaxed">
                {streak >= 7
                  ? 'Tuyệt vời! Bạn đã giữ nhịp học trên 1 tuần liên tiếp.'
                  : streak >= 3
                  ? 'Phong độ rất tốt! Tiếp tục duy trì mỗi ngày nhé.'
                  : 'Hoàn thành 1 bài luyện hôm nay để nối dài chuỗi ngày học.'}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono text-4xl font-extrabold text-slate-900 tabular-nums leading-none">
                {streak}
              </div>
              <div className="text-xs font-medium text-slate-500 mt-1">ngày liên tiếp</div>
            </div>
          </div>
        </div>

        {/* 7-Day Weekly Rhythm Strip */}
        <div className="border-t border-slate-100 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <h2 className="text-sm font-extrabold text-slate-900">
                Nhật ký rèn luyện tuần này
              </h2>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
              Đã học {completedThisWeek}/7 ngày
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {weeklyStatus.map((day) => {
              const isPlanned = settings.daysOfWeek.includes(day.dayId);
              return (
                <div
                  key={day.dateKey}
                  className={`flex flex-col items-center justify-center rounded-xl py-3 px-1 text-center transition-colors ${
                    day.completed
                      ? 'bg-emerald-50/90 text-emerald-900 ring-1 ring-emerald-200/80'
                      : day.isToday
                      ? 'bg-blue-50/80 text-blue-900 ring-1 ring-blue-300'
                      : 'bg-slate-50/80 text-slate-600'
                  }`}
                >
                  <span className="text-xs font-bold">{day.short}</span>
                  <div className="mt-2">
                    {day.completed ? (
                      <CheckCircle2
                        className="h-5 w-5 text-emerald-600"
                        aria-label={`Đã học ${day.short}`}
                      />
                    ) : (
                      <span
                        className={`inline-block h-5 w-5 rounded-full border-2 ${
                          day.isToday
                            ? 'border-blue-600 bg-white'
                            : isPlanned
                            ? 'border-slate-300 bg-white'
                            : 'border-dashed border-slate-200'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <span className="mt-1.5 text-[10px] font-medium">
                    {day.completed
                      ? 'Hoàn thành'
                      : day.isToday
                      ? 'Hôm nay'
                      : isPlanned
                      ? 'Lịch học'
                      : 'Nghỉ'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Reminder Settings Form */}
      <section className="surface-card rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700 shrink-0">
              <Bell className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Cài đặt khung giờ nhắc học
              </h2>
              <p className="text-xs text-slate-500">
                Chọn giờ cố định phù hợp với lịch sinh hoạt để hệ thống nhắc khi chưa đủ mục tiêu ngày.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-2 hover:bg-slate-100/70 transition-colors">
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
            <span className="text-xs sm:text-sm font-semibold text-slate-900">
              {settings.enabled ? 'Đang bật nhắc giờ' : 'Đang tạm tắt'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label
              htmlFor="reminder-time"
              className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Giờ nhắc nhở mỗi ngày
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
              className="w-full h-11 rounded-xl border border-slate-300/90 px-3.5 font-mono text-sm text-slate-900 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="daily-goal" className="text-xs font-semibold text-slate-700 block">
              Mục tiêu số câu mỗi ngày
            </label>
            <div className="flex flex-wrap gap-2">
              {GOAL_PRESETS.map((preset) => {
                const active = settings.dailyQuestionGoal === preset.count;
                return (
                  <button
                    key={preset.count}
                    type="button"
                    onClick={() => {
                      onSaveSettings({ ...settings, dailyQuestionGoal: preset.count });
                      setSavedBanner(true);
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'border-blue-700 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
              <input
                id="daily-goal"
                type="number"
                min={5}
                max={100}
                step={5}
                aria-label="Tùy chỉnh số câu mục tiêu mỗi ngày"
                value={settings.dailyQuestionGoal}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === '') return;
                  const parsed = Number(raw);
                  if (!Number.isFinite(parsed)) return;
                  const val = Math.max(5, Math.min(100, Math.round(parsed)));
                  onSaveSettings({ ...settings, dailyQuestionGoal: val });
                  setSavedBanner(true);
                }}
                className="w-20 rounded-xl border border-slate-300/90 px-2.5 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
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
                  className={`rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'border-blue-700 bg-blue-700 text-white shadow-xs'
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
            <span>Tự động gợi ý chuyên đề còn yếu kèm theo lời nhắc học tập</span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleRequestBrowserNotifications}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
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

          {notifFeedback && <p className="text-xs text-slate-600">{notifFeedback}</p>}
        </div>
      </section>

      {/* Daily Missions: Smart Weak-Topic Plan */}
      <section className="surface-card rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Nhiệm vụ gợi ý cho buổi học hôm nay
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Chọn một nhiệm vụ ngắn bên dưới để củng cố đúng phần bạn còn hay nhầm nhất.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recommendations.map((rec, idx) => (
            <article
              key={rec.topic}
              className="rounded-xl bg-slate-50/85 p-4.5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-blue-700">
                    Nhiệm vụ #{idx + 1}
                  </span>
                  <span className="font-mono font-semibold text-slate-500 tabular-nums">
                    {rec.totalAttempted > 0 ? `${rec.accuracyPercent}% đúng` : 'Mới'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{rec.label}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{rec.reasonVi}</p>
              </div>
              <button
                type="button"
                onClick={() => onStartWeakDrill(rec)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Luyện ngay ({rec.suggestedQuestionIds.length} câu)
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
