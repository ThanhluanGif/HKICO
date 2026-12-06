import React, { useEffect, useState } from 'react';
import { History, RefreshCw, Save, ShieldCheck, Sliders } from 'lucide-react';
import { AppFeatureSettings, AuditLogEntry, UserAccountDoc } from '../types/exam';
import {
  fetchAuditLogs,
  saveAppFeatureSettings,
} from '../services/systemSettingsService';
import { formatAuditActionLabel } from '../utils/appSettingsUtils';

interface SystemGovernancePanelProps {
  currentUser: UserAccountDoc;
  featureSettings: AppFeatureSettings;
  onFeatureSettingsChange: (next: AppFeatureSettings) => void;
}

const TOGGLE_ITEMS: Array<{
  key: keyof Pick<
    AppFeatureSettings,
    | 'spacedReviewEnabled'
    | 'streakAndBadgesEnabled'
    | 'weeklyReportZaloEnabled'
    | 'weeklyQuestEnabled'
    | 'questionReportEnabled'
    | 'anonymizeContestNames'
  >;
  label: string;
  desc: string;
}> = [
  {
    key: 'spacedReviewEnabled',
    label: 'Ôn câu sai theo lịch (1–3–7 ngày)',
    desc: 'Hẹn lại câu học sinh làm sai theo mốc 1, 3, 7 ngày (tối đa 10 câu/ngày).',
  },
  {
    key: 'streakAndBadgesEnabled',
    label: 'Chuỗi ngày học & 8 huy hiệu ảo',
    desc: 'Tính tự động từ bài đã chấm, không nhận điểm số từ trình duyệt gửi lên.',
  },
  {
    key: 'weeklyReportZaloEnabled',
    label: 'Phiếu tuần rút gọn gửi Zalo & Phụ huynh',
    desc: 'Cho phép giáo viên xem trước, chỉnh lời nhận xét trước khi sao chép gửi Zalo.',
  },
  {
    key: 'weeklyQuestEnabled',
    label: 'Nhiệm vụ tuần (10 câu bù lỗ hổng)',
    desc: 'Chọn câu theo chủ đề yếu nhất để giáo viên duyệt trước khi giao lớp/học sinh.',
  },
  {
    key: 'questionReportEnabled',
    label: 'Báo lỗi câu hỏi & Giải thích AI',
    desc: 'Cho phép học sinh báo lỗi câu hỏi hoặc nội dung AI viết sai để giáo viên xử lý.',
  },
  {
    key: 'anonymizeContestNames',
    label: 'Biệt danh / Ẩn danh tên thật trên BXH',
    desc: 'Hiển thị tên rút gọn + mã số trên Bảng xếp hạng để bảo vệ riêng tư của trẻ.',
  },
];

export const SystemGovernancePanel: React.FC<SystemGovernancePanelProps> = ({
  currentUser,
  featureSettings,
  onFeatureSettingsChange,
}) => {
  const [draft, setDraft] = useState<AppFeatureSettings>(featureSettings);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [showPanel, setShowPanel] = useState(false);

  useEffect(() => {
    setDraft(featureSettings);
  }, [featureSettings]);

  const loadLogs = async (force = false) => {
    setLoadingLogs(true);
    const rows = await fetchAuditLogs(30, force);
    setLogs(rows);
    setLoadingLogs(false);
  };

  useEffect(() => {
    if (showPanel) {
      void loadLogs(false);
    }
  }, [showPanel]);

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    const res = await saveAppFeatureSettings({
      settings: draft,
      actorUid: currentUser.uid,
      actorName: currentUser.displayName,
      actorRole: currentUser.role,
    });
    setSaving(false);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.errorVi });
      return;
    }
    onFeatureSettingsChange(res.settings);
    setNotice({ type: 'ok', text: 'Đã lưu công tắc tính năng lên app_settings.' });
    void loadLogs(true);
  };

  if (currentUser.role !== 'superadmin') return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setShowPanel((p) => !p)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-indigo-600" />
          <span className="text-xs sm:text-sm font-bold text-slate-900">
            Công tắc tính năng (app_settings) &amp; Nhật ký thao tác nhạy cảm
          </span>
        </div>
        <span className="text-xs font-semibold text-indigo-600">
          {showPanel ? 'Thu gọn' : 'Mở cài đặt'}
        </span>
      </button>

      {showPanel && (
        <div className="border-t border-slate-100 p-4 space-y-5">
          {notice && (
            <div
              className={`rounded-xl px-3 py-2 text-xs font-medium ${
                notice.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {notice.text}
            </div>
          )}

          <div className="grid gap-2.5 sm:grid-cols-2">
            {TOGGLE_ITEMS.map((item) => {
              const checked = Boolean(draft[item.key]);
              return (
                <label
                  key={item.key}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        [item.key]: e.target.checked,
                      }))
                    }
                    className="mt-0.5 rounded border-slate-300 text-indigo-600"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">{item.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <span>Số câu mặc định Nhiệm vụ tuần:</span>
              <input
                type="number"
                min={5}
                max={20}
                value={draft.defaultWeeklyQuestCount}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultWeeklyQuestCount: Math.min(
                      20,
                      Math.max(5, Number(e.target.value) || 10)
                    ),
                  }))
                }
                className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-center font-mono font-bold text-slate-900"
              />
            </label>

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Đang lưu...' : 'Lưu công tắc tính năng'}
            </button>
          </div>

          {/* Audit Logs */}
          <div className="border-t border-slate-100 pt-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <History className="h-4 w-4 text-slate-600" />
                <span>Nhật ký thao tác nhạy cảm gần đây ({logs.length})</span>
              </div>
              <button
                type="button"
                disabled={loadingLogs}
                onClick={() => void loadLogs(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 ${loadingLogs ? 'animate-spin' : ''}`} />
                Làm mới log
              </button>
            </div>

            {logs.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center">
                Chưa có nhật ký thao tác nào được ghi nhận.
              </p>
            ) : (
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 text-xs">
                {logs.map((entry) => (
                  <div key={entry.id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                        <ShieldCheck className="h-3 w-3 text-indigo-600 shrink-0" />
                        {formatAuditActionLabel(entry.action)}
                      </span>{' '}
                      <span className="text-slate-600">→ {entry.targetLabel}</span>
                      <div className="text-[11px] text-slate-500 truncate max-w-2xl">
                        {entry.actorName}: {entry.detail}
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {new Date(entry.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
