import { AppFeatureSettings, AuditLogAction } from '../types/exam';

export const DEFAULT_APP_FEATURE_SETTINGS: AppFeatureSettings = {
  spacedReviewEnabled: true,
  streakAndBadgesEnabled: true,
  weeklyReportZaloEnabled: true,
  weeklyQuestEnabled: true,
  questionReportEnabled: true,
  anonymizeContestNames: false,
  defaultWeeklyQuestCount: 10,
};

export function sanitizeAppFeatureSettings(raw: unknown): AppFeatureSettings {
  const source =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawCount = Number(source.defaultWeeklyQuestCount);
  const clampedCount = Number.isFinite(rawCount)
    ? Math.min(20, Math.max(5, Math.round(rawCount)))
    : DEFAULT_APP_FEATURE_SETTINGS.defaultWeeklyQuestCount;

  return {
    spacedReviewEnabled:
      typeof source.spacedReviewEnabled === 'boolean'
        ? source.spacedReviewEnabled
        : DEFAULT_APP_FEATURE_SETTINGS.spacedReviewEnabled,
    streakAndBadgesEnabled:
      typeof source.streakAndBadgesEnabled === 'boolean'
        ? source.streakAndBadgesEnabled
        : DEFAULT_APP_FEATURE_SETTINGS.streakAndBadgesEnabled,
    weeklyReportZaloEnabled:
      typeof source.weeklyReportZaloEnabled === 'boolean'
        ? source.weeklyReportZaloEnabled
        : DEFAULT_APP_FEATURE_SETTINGS.weeklyReportZaloEnabled,
    weeklyQuestEnabled:
      typeof source.weeklyQuestEnabled === 'boolean'
        ? source.weeklyQuestEnabled
        : DEFAULT_APP_FEATURE_SETTINGS.weeklyQuestEnabled,
    questionReportEnabled:
      typeof source.questionReportEnabled === 'boolean'
        ? source.questionReportEnabled
        : DEFAULT_APP_FEATURE_SETTINGS.questionReportEnabled,
    anonymizeContestNames:
      typeof source.anonymizeContestNames === 'boolean'
        ? source.anonymizeContestNames
        : DEFAULT_APP_FEATURE_SETTINGS.anonymizeContestNames,
    defaultWeeklyQuestCount: clampedCount,
    ...(typeof source.updatedByUid === 'string' && source.updatedByUid
      ? { updatedByUid: source.updatedByUid }
      : {}),
    ...(typeof source.updatedAt === 'string' && source.updatedAt
      ? { updatedAt: source.updatedAt }
      : {}),
  };
}

export function formatAuditActionLabel(action: AuditLogAction): string {
  const labels: Record<AuditLogAction, string> = {
    role_change: 'Đổi vai trò tài khoản',
    class_delete: 'Xóa lớp học',
    password_reset: 'Đặt lại mật khẩu',
    feature_toggle: 'Cập nhật công tắc tính năng',
    question_approve: 'Duyệt câu hỏi dùng chung',
    question_reject: 'Từ chối câu hỏi dùng chung',
    report_resolve: 'Xử lý báo lỗi câu hỏi/AI',
  };
  return labels[action] ?? action;
}

export function maskStudentDisplayName(
  fullName: string,
  studentCode: string | undefined,
  anonymize: boolean
): string {
  if (!anonymize) return fullName;
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const lastToken = parts.length > 0 ? parts[parts.length - 1] : 'HS';
  const codeTail = (studentCode || '').trim().slice(-4);
  return codeTail ? `${lastToken} #${codeTail}` : lastToken;
}
