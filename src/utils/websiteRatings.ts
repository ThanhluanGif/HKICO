import {
  RatingAutoReplyTemplates,
  StarRatingValue,
  TrafficVisitorRole,
  WebsiteRatingRecord,
  WebsiteRatingSummary,
} from '../types/exam';

export const DEFAULT_LOW_RATING_FOLLOW_UP_QUESTION =
  'Vì sao bạn đánh giá như vậy? Hãy chia sẻ chi tiết điều khiến bạn chưa hài lòng để Superadmin hỗ trợ và phục vụ bạn tận tâm hơn nhé!';

export const DEFAULT_RATING_AUTO_REPLIES: RatingAutoReplyTemplates = {
  1: 'Superadmin HKICO Arena chân thành xin lỗi vì trải nghiệm 1★ chưa làm bạn hài lòng! Vì sao bạn đánh giá 1★ như vậy? Xin hãy nhắn lại lý do (lỗi đăng nhập, đề thi, tốc độ hay giao diện) để đội ngũ hỗ trợ tận tâm khắc phục ngay cho bạn. Cảm ơn mọi học sinh và giáo viên đã luôn đồng hành và góp ý thẳng thắn cùng hệ thống!',
  2: 'Cảm ơn bạn đã góp ý 2★ cho HKICO Arena! Vì sao bạn đánh giá 2★ như vậy? Bạn đang gặp khó khăn ở điểm nào trong lúc ôn luyện hay giảng dạy? Hãy chia sẻ để Superadmin lắng nghe, cải thiện và phục vụ bạn tận tâm hơn nữa. Trân trọng cảm ơn mọi học sinh và quý thầy cô giáo đã đồng hành cùng hệ thống!',
  3: 'Cảm ơn bạn đã dành thời gian đánh giá 3★ cho HKICO Arena! Hệ thống rất trân trọng sự đồng hành của mọi học sinh và quý thầy cô giáo. Nếu có tính năng hay nội dung nào cần hoàn thiện thêm để đạt 5★ trong lần tới, bạn hãy nhắn góp ý cho chúng mình nhé — đội ngũ luôn sẵn sàng phục vụ tận tâm!',
  4: 'Tuyệt vời! Xin cảm ơn bạn đã tin tưởng và đánh giá 4★ cho HKICO Arena. Sự nỗ lực của các bạn học sinh cùng tâm huyết của quý thầy cô giáo chính là động lực để hệ thống phục vụ ngày càng chu đáo hơn. Chúc bạn ôn thi thật hiệu quả và bứt phá huy chương!',
  5: 'Xin gửi lời cảm ơn chân thành nhất vì đánh giá 5★ tuyệt đối của bạn dành cho HKICO Arena! Sự yêu mến và đồng hành của mọi học sinh cùng quý thầy cô giáo là niềm tự hào lớn nhất giúp chúng mình tiếp tục phục vụ tận tâm và phát triển hệ thống ngày một tốt hơn. Chúc bạn chinh phục đỉnh cao HKICO!',
};

export const STAR_RATING_LABELS: Record<
  StarRatingValue,
  { title: string; subtitle: string; badgeClass: string }
> = {
  1: {
    title: '1 sao · Rất chưa hài lòng',
    subtitle: 'Superadmin sẽ hỏi thăm ngay để hỗ trợ tận tâm',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  2: {
    title: '2 sao · Cần cải thiện thêm',
    subtitle: 'Superadmin sẽ hỏi thăm lý do để phục vụ tốt hơn',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
  },
  3: {
    title: '3 sao · Khá ổn',
    subtitle: 'Ghi nhận góp ý để nâng chất lượng lên 5 sao',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  4: {
    title: '4 sao · Hài lòng',
    subtitle: 'Cảm ơn đã đồng hành cùng HKICO Arena',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  5: {
    title: '5 sao · Tuyệt vời!',
    subtitle: 'Tri ân học sinh & giáo viên luôn đồng hành',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
};

export const LOW_RATING_QUICK_REASONS: readonly string[] = [
  'Khó đăng nhập / Lỗi tài khoản',
  'Đề thi hoặc lời giải chưa rõ',
  'Giao diện khó thao tác trên điện thoại',
  'Tốc độ tải trang hơi chậm',
  'Cần thêm hướng dẫn cho học sinh / giáo viên',
];

export function normalizeStarRating(raw: unknown): StarRatingValue | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1 || num > 5) return null;
  return num as StarRatingValue;
}

export function isLowRatingCareNeeded(stars: StarRatingValue): boolean {
  return stars < 3;
}

export function sanitizeRatingAutoReplyTemplates(raw: unknown): RatingAutoReplyTemplates {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<string, unknown>>;
  const next: RatingAutoReplyTemplates = { ...DEFAULT_RATING_AUTO_REPLIES };
  ([1, 2, 3, 4, 5] as const).forEach((star) => {
    const val = obj[String(star)] ?? obj[star];
    if (typeof val === 'string' && val.trim().length >= 5) {
      next[star] = val.trim().slice(0, 600);
    }
  });
  return next;
}

export function formatRoleLabelVi(role: TrafficVisitorRole): string {
  switch (role) {
    case 'superadmin':
      return 'Superadmin';
    case 'teacher':
      return 'Giáo viên';
    case 'student':
      return 'Học sinh';
    default:
      return 'Khách trải nghiệm';
  }
}

export function resolveAutoReplyMessage(params: {
  stars: StarRatingValue;
  templates?: Partial<RatingAutoReplyTemplates> | null;
  userName?: string;
  userRole?: TrafficVisitorRole;
}): {
  message: string;
  requiresFollowUp: boolean;
  followUpQuestion: string;
} {
  const templates = sanitizeRatingAutoReplyTemplates(params.templates);
  const rawTemplate = templates[params.stars] || DEFAULT_RATING_AUTO_REPLIES[params.stars];
  const safeName = (params.userName ?? '').trim();
  const roleLabel = formatRoleLabelVi(params.userRole ?? 'guest');

  const greetingPrefix = safeName
    ? `Thân gửi ${roleLabel.toLowerCase()} ${safeName}: `
    : '';
  const message = rawTemplate
    .replace(/\{name\}/gi, safeName || roleLabel)
    .replace(/\{role\}/gi, roleLabel);

  const finalMessage =
    safeName && !rawTemplate.includes('{name}') && !message.startsWith('Thân gửi ')
      ? `${greetingPrefix}${message}`
      : message;

  const requiresFollowUp = isLowRatingCareNeeded(params.stars);
  return {
    message: finalMessage,
    requiresFollowUp,
    followUpQuestion: requiresFollowUp ? DEFAULT_LOW_RATING_FOLLOW_UP_QUESTION : '',
  };
}

export function computeWebsiteRatingSummary(
  ratings: readonly WebsiteRatingRecord[]
): WebsiteRatingSummary {
  const distribution: Record<StarRatingValue, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  let sum = 0;
  let lowRatingCount = 0;
  let followUpAnsweredCount = 0;
  let superadminRepliedCount = 0;

  for (const r of ratings) {
    const s = normalizeStarRating(r.stars);
    if (!s) continue;
    distribution[s] += 1;
    sum += s;
    if (s < 3) lowRatingCount += 1;
    if (r.followUpAnswer && r.followUpAnswer.trim().length > 0) followUpAnsweredCount += 1;
    if (r.superadminReply && r.superadminReply.trim().length > 0) superadminRepliedCount += 1;
  }

  const totalCount =
    distribution[1] + distribution[2] + distribution[3] + distribution[4] + distribution[5];
  const averageStars = totalCount > 0 ? Math.round((sum / totalCount) * 10) / 10 : 0;

  return {
    totalCount,
    averageStars,
    lowRatingCount,
    followUpAnsweredCount,
    superadminRepliedCount,
    distribution,
  };
}
