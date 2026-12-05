import { AvatarId, CourseSubject, ExamAttempt, LeaderboardEntry } from '../types/exam';
import { getSubjectByExamId } from './scoring';

export type HonorAwardCategory =
  | 'olympiad_gold'
  | 'weekly_star'
  | 'rising_star'
  | 'accuracy_master'
  | 'diligent_streak';

export interface HonorCategoryMeta {
  id: HonorAwardCategory;
  label: string;
  shortLabel: string;
  accentClass: string;
  borderClass: string;
  description: string;
}

export const HONOR_CATEGORY_META: Record<HonorAwardCategory, HonorCategoryMeta> = {
  olympiad_gold: {
    id: 'olympiad_gold',
    label: 'Huy chương Vàng HKICO',
    shortLabel: 'Vàng HKICO',
    accentClass: 'bg-amber-100 text-amber-900',
    borderClass: 'border-amber-300',
    description: 'Thành tích xuất sắc dẫn đầu kỳ thi & luyện đề chuẩn Quốc tế',
  },
  weekly_star: {
    id: 'weekly_star',
    label: 'Học sinh Tiêu biểu Tuần',
    shortLabel: 'Tiêu biểu Tuần',
    accentClass: 'bg-sky-100 text-sky-900',
    borderClass: 'border-sky-300',
    description: 'Gương mặt nổi bật được Thầy/Cô & Hệ thống tuyên dương trong tuần',
  },
  accuracy_master: {
    id: 'accuracy_master',
    label: 'Thần đồng Chính xác',
    shortLabel: 'Siêu Chính xác',
    accentClass: 'bg-emerald-100 text-emerald-900',
    borderClass: 'border-emerald-300',
    description: 'Độ chính xác bài thi từ 90% trở lên với tư duy lập trình sắc bén',
  },
  rising_star: {
    id: 'rising_star',
    label: 'Ngôi sao Tiến bộ',
    shortLabel: 'Tiến bộ vượt bậc',
    accentClass: 'bg-violet-100 text-violet-900',
    borderClass: 'border-violet-300',
    description: 'Nỗ lực bền bỉ, cải thiện điểm số & khắc phục điểm yếu ấn tượng',
  },
  diligent_streak: {
    id: 'diligent_streak',
    label: 'Kiện tướng Chăm chỉ',
    shortLabel: 'Chuỗi Chăm chỉ',
    accentClass: 'bg-orange-100 text-orange-900',
    borderClass: 'border-orange-300',
    description: 'Duy trì thói quen đăng nhập & rèn luyện đều đặn mỗi ngày',
  },
};

export interface HonorRollRecord {
  id: string;
  studentName: string;
  studentCode?: string;
  school: string;
  grade: string;
  subject: CourseSubject;
  avatarId?: AvatarId | string;
  category: HonorAwardCategory;
  awardTitle: string;
  achievementDetail: string;
  commendationNote: string;
  scoreLabel?: string;
  nominatedByName: string;
  nominatedByRole: 'superadmin' | 'teacher' | 'system';
  applauseCount: number;
  featured: boolean;
  createdAt: string;
}

export interface HonorPodiumEntry {
  rank: 1 | 2 | 3;
  studentName: string;
  school: string;
  avatarId?: string;
  subject: CourseSubject;
  score: number;
  maxScore: number;
  scorePercent: number;
  accuracyPercent: number;
  examTitle: string;
  isCurrentUser?: boolean;
}

export function buildHonorPodium(
  entries: readonly LeaderboardEntry[],
  userAttempts: readonly ExamAttempt[],
  filterSubject: 'all' | CourseSubject = 'all'
): HonorPodiumEntry[] {
  const combined: Array<{
    studentName: string;
    school: string;
    avatarId?: string;
    subject: CourseSubject;
    score: number;
    maxScore: number;
    accuracyPercent: number;
    durationSeconds: number;
    examTitle: string;
    isCurrentUser?: boolean;
  }> = [];

  for (const e of entries) {
    const subj = e.subject ?? getSubjectByExamId(e.examId);
    if (filterSubject !== 'all' && subj !== filterSubject) continue;
    combined.push({
      studentName: e.studentName,
      school: e.school || 'SteamLab TL',
      avatarId: e.avatarId,
      subject: subj,
      score: e.score,
      maxScore: Math.max(1, e.maxScore),
      accuracyPercent: e.accuracyPercent,
      durationSeconds: e.durationSeconds,
      examTitle: e.examTitle,
      isCurrentUser: e.isCurrentUser,
    });
  }

  for (const att of userAttempts) {
    if (typeof att.examId !== 'number') continue;
    const subj = getSubjectByExamId(att.examId);
    if (filterSubject !== 'all' && subj !== filterSubject) continue;
    combined.push({
      studentName: att.studentName,
      school: att.studentSchool || 'SteamLab TL',
      subject: subj,
      score: att.score.finalScore,
      maxScore: Math.max(1, att.score.maxScore),
      accuracyPercent: att.score.accuracyPercent,
      durationSeconds: att.durationSeconds,
      examTitle: att.examTitle,
      isCurrentUser: true,
    });
  }

  // Keep best attempt per student (normalized name) so podium always shows 3 distinct stars
  const bestByStudent = new Map<string, (typeof combined)[number]>();
  for (const item of combined) {
    const key = `${item.studentName.trim().toLowerCase()}__${item.school.trim().toLowerCase()}`;
    const prev = bestByStudent.get(key);
    const ratio = item.score / item.maxScore;
    const prevRatio = prev ? prev.score / prev.maxScore : -1;
    if (
      !prev ||
      ratio > prevRatio ||
      (ratio === prevRatio && item.accuracyPercent > prev.accuracyPercent) ||
      (ratio === prevRatio &&
        item.accuracyPercent === prev.accuracyPercent &&
        item.durationSeconds < prev.durationSeconds)
    ) {
      bestByStudent.set(key, item);
    }
  }

  const sorted = Array.from(bestByStudent.values()).sort((a, b) => {
    const ra = a.score / a.maxScore;
    const rb = b.score / b.maxScore;
    if (rb !== ra) return rb - ra;
    if (b.accuracyPercent !== a.accuracyPercent) return b.accuracyPercent - a.accuracyPercent;
    return a.durationSeconds - b.durationSeconds;
  });

  return sorted.slice(0, 3).map((item, idx) => ({
    rank: (idx + 1) as 1 | 2 | 3,
    studentName: item.studentName,
    school: item.school,
    avatarId: item.avatarId,
    subject: item.subject,
    score: item.score,
    maxScore: item.maxScore,
    scorePercent: Math.round((item.score / item.maxScore) * 100),
    accuracyPercent: item.accuracyPercent,
    examTitle: item.examTitle,
    isCurrentUser: item.isCurrentUser,
  }));
}

export function sanitizeHonorRollRecord(raw: unknown): HonorRollRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<HonorRollRecord>;
  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 64) : '';
  const studentName =
    typeof obj.studentName === 'string' && obj.studentName.trim()
      ? obj.studentName.trim().slice(0, 80)
      : '';
  if (!id || !studentName) return null;

  const subject: CourseSubject =
    obj.subject === 'scratch' || obj.subject === 'blockly' || obj.subject === 'python'
      ? obj.subject
      : 'blockly';
  const category: HonorAwardCategory =
    obj.category && obj.category in HONOR_CATEGORY_META ? obj.category : 'weekly_star';

  return {
    id,
    studentName,
    studentCode:
      typeof obj.studentCode === 'string' ? obj.studentCode.trim().slice(0, 32) : undefined,
    school:
      typeof obj.school === 'string' && obj.school.trim()
        ? obj.school.trim().slice(0, 120)
        : 'SteamLab TL Academy',
    grade:
      typeof obj.grade === 'string' && obj.grade.trim()
        ? obj.grade.trim().slice(0, 32)
        : 'Khối HKICO',
    subject,
    avatarId: typeof obj.avatarId === 'string' ? obj.avatarId.trim().slice(0, 32) : 'kid_phoenix_3d',
    category,
    awardTitle:
      typeof obj.awardTitle === 'string' && obj.awardTitle.trim()
        ? obj.awardTitle.trim().slice(0, 100)
        : HONOR_CATEGORY_META[category].label,
    achievementDetail:
      typeof obj.achievementDetail === 'string'
        ? obj.achievementDetail.trim().slice(0, 180)
        : '',
    commendationNote:
      typeof obj.commendationNote === 'string'
        ? obj.commendationNote.trim().slice(0, 260)
        : '',
    scoreLabel:
      typeof obj.scoreLabel === 'string' && obj.scoreLabel.trim()
        ? obj.scoreLabel.trim().slice(0, 40)
        : undefined,
    nominatedByName:
      typeof obj.nominatedByName === 'string' && obj.nominatedByName.trim()
        ? obj.nominatedByName.trim().slice(0, 80)
        : 'Hội đồng SteamLab TL',
    nominatedByRole:
      obj.nominatedByRole === 'superadmin' || obj.nominatedByRole === 'teacher'
        ? obj.nominatedByRole
        : 'system',
    applauseCount:
      typeof obj.applauseCount === 'number' && Number.isFinite(obj.applauseCount)
        ? Math.max(0, Math.min(999_999, Math.round(obj.applauseCount)))
        : 0,
    featured: Boolean(obj.featured),
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
  };
}

export const DEFAULT_SEED_HONOR_ROLL: HonorRollRecord[] = [
  {
    id: 'honor_seed_1',
    studentName: 'Nguyễn Minh Khang',
    school: 'THCS Đoàn Thị Điểm · Hà Nội',
    grade: 'Lớp 6',
    subject: 'blockly',
    avatarId: 'holo_champion_3d',
    category: 'olympiad_gold',
    awardTitle: 'Quán quân Huy chương Vàng HKICO Blockly',
    achievementDetail: 'Đạt 98/100 điểm đề Chung kết Quốc gia · Độ chính xác 96%',
    commendationNote: 'Tư duy vòng lặp và xử lý danh sách cực kỳ sắc bén, tốc độ hoàn thành đề top 1 hệ thống.',
    scoreLabel: '98/100đ · 96%',
    nominatedByName: 'Ban Chuyên môn SteamLab TL',
    nominatedByRole: 'superadmin',
    applauseCount: 28,
    featured: true,
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'honor_seed_2',
    studentName: 'Trần Bảo Ngọc',
    school: 'Tiểu học Vinschool · TP.HCM',
    grade: 'Lớp 4',
    subject: 'scratch',
    avatarId: 'kid_unicorn_3d',
    category: 'weekly_star',
    awardTitle: 'Học sinh Tiêu biểu Tuần — Khối Tiểu học',
    achievementDetail: 'Hoàn thành 5 đề luyện tập Scratch liên tiếp · Đạt chuỗi 7 ngày điểm danh',
    commendationNote: 'Luôn chăm chỉ ôn tập đúng giờ, sáng tạo xuất sắc các bài toán tọa độ & bút vẽ Pen.',
    scoreLabel: '94/100đ · 95%',
    nominatedByName: 'Ban Chuyên môn SteamLab TL',
    nominatedByRole: 'superadmin',
    applauseCount: 21,
    featured: true,
    createdAt: '2026-12-02T09:30:00.000Z',
  },
  {
    id: 'honor_seed_3',
    studentName: 'Lê Hoàng Anh',
    school: 'THCS Cầu Giấy · Hà Nội',
    grade: 'Lớp 8',
    subject: 'python',
    avatarId: 'dragon_coder_3d',
    category: 'accuracy_master',
    awardTitle: 'Thần đồng Chính xác HKICO Python',
    achievementDetail: 'Đạt 100% chính xác chuyên đề Cấu trúc dữ liệu & Đệ quy',
    commendationNote: 'Phân tích từng dòng code cẩn thận, không mắc bẫy sai sót dấu âm trong phần thi thử.',
    scoreLabel: '96/100đ · 100%',
    nominatedByName: 'Ban Chuyên môn SteamLab TL',
    nominatedByRole: 'superadmin',
    applauseCount: 19,
    featured: true,
    createdAt: '2026-12-03T10:15:00.000Z',
  },
  {
    id: 'honor_seed_4',
    studentName: 'Phạm Gia Huy',
    school: 'Tiểu học Archimedes · Hà Nội',
    grade: 'Lớp 3',
    subject: 'scratch',
    avatarId: 'kid_dino_3d',
    category: 'diligent_streak',
    awardTitle: 'Kiện tướng Chăm chỉ & Sưu tầm Rồng Vàng',
    achievementDetail: 'Duy trì 14 ngày học liên tục & chinh phục trọn bộ 7 ngày điểm danh tuần',
    commendationNote: 'Tinh thần tự giác đáng khen ngợi, là tấm gương luyện tập đều đặn cho cả lớp!',
    scoreLabel: '14 ngày Streak',
    nominatedByName: 'Ban Chuyên môn SteamLab TL',
    nominatedByRole: 'superadmin',
    applauseCount: 15,
    featured: false,
    createdAt: '2026-12-03T14:00:00.000Z',
  },
];
