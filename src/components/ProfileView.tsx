import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Code2,
  Copy,
  Flame,
  GraduationCap,
  Layers,
  Mail,
  MessageSquare,
  Save,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  AvatarId,
  ExamAttempt,
  ExamPaper,
  StudentProfile,
  TopicPerformance,
} from '../types/exam';
import { BOOTSTRAPPED_ADMIN_EMAIL, normalizeAvatarId } from '../utils/accountValidation';
import { calculateStudyStreak } from '../utils/scoring';
import { AVATAR_CATALOG, StudentAvatar } from './StudentAvatar';

interface ProfileViewProps {
  profile: StudentProfile;
  attempts: ExamAttempt[];
  exams: ExamPaper[];
  topicPerformance: TopicPerformance[];
  onUpdateProfile: (next: StudentProfile) => void;
  onGoToExams: () => void;
  onOpenHistory: () => void;
  onOpenChatbot: (initialTab?: 'chat' | 'message') => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  attempts,
  exams,
  topicPerformance,
  onUpdateProfile,
  onGoToExams,
  onOpenHistory,
  onOpenChatbot,
}) => {
  const currentAvatar = normalizeAvatarId(profile.avatarId);
  const [name, setName] = useState(profile.name);
  const [school, setSchool] = useState(profile.school);
  const [grade, setGrade] = useState(profile.grade);
  const [targetAward, setTargetAward] = useState(profile.targetAward);
  const [savedNotice, setSavedNotice] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedContact, setCopiedContact] = useState(false);

  const streak = calculateStudyStreak(attempts);
  const uniqueExamsCompleted = new Set(
    attempts
      .map((a) => a.examId)
      .filter((id): id is number => typeof id === 'number')
  ).size;

  const bestAttempt =
    attempts.length > 0
      ? [...attempts].sort(
          (a, b) =>
            (b.score.maxScore > 0 ? b.score.finalScore / b.score.maxScore : 0) -
            (a.score.maxScore > 0 ? a.score.finalScore / a.score.maxScore : 0)
        )[0]
      : null;

  const avgAccuracy =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + a.score.accuracyPercent, 0) / attempts.length
        )
      : 0;

  const attemptedTopics = topicPerformance.filter((t) => t.totalAttempted > 0);
  const strongestTopic =
    attemptedTopics.length > 0
      ? [...attemptedTopics].sort((a, b) => b.accuracyPercent - a.accuracyPercent)[0]
      : null;

  const handleSelectAvatar = (avatarId: AvatarId) => {
    onUpdateProfile({
      ...profile,
      avatarId,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !school.trim()) {
      setFormError('Vui lòng nhập đầy đủ Họ và tên và Trường học.');
      return;
    }
    setFormError(null);
    onUpdateProfile({
      ...profile,
      name: name.trim(),
      school: school.trim(),
      grade: grade.trim() || 'Lớp 6',
      targetAward: targetAward.trim() || 'Huy chương Vàng HKICO',
      avatarId: currentAvatar,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleCopyAdminEmail = async () => {
    try {
      await navigator.clipboard.writeText(BOOTSTRAPPED_ADMIN_EMAIL);
      setCopiedContact(true);
      window.setTimeout(() => setCopiedContact(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-8">
      {/* Header Identity Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <StudentAvatar avatarId={currentAvatar} size="xl" />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-bold text-blue-700">
                {profile.studentCode || 'TE-HOCSINH'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{profile.grade}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.school}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Hồ sơ số: {profile.name}
            </h1>
            <p className="text-sm text-slate-600">
              Mục tiêu hiện tại: <strong className="text-slate-900">{profile.targetAward}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onGoToExams}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
          >
            Vào luyện đề Blockly
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            Xem lịch sử bài thi
          </button>
        </div>
      </section>

      {/* Summary KPI Strip */}
      <section aria-label="Tổng quan thành tích hồ sơ số" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Lượt bài đã hoàn thành</span>
            <BookOpen className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {attempts.length} lượt
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Đã thử {uniqueExamsCompleted}/{exams.length} đề chuẩn
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Điểm cao nhất</span>
            <Award className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {bestAttempt
              ? `${bestAttempt.score.finalScore}/${bestAttempt.score.maxScore}`
              : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {bestAttempt ? bestAttempt.examTitle : 'Chưa có bài nộp'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Độ chính xác trung bình</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {avgAccuracy}%
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {strongestTopic
              ? `Mạnh nhất: ${strongestTopic.label}`
              : 'Sẽ cập nhật sau bài đầu tiên'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Chuỗi ngày duy trì</span>
            <Flame className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {streak} ngày
          </p>
          <p className="mt-1 text-xs text-slate-500">Rèn luyện đều mỗi ngày</p>
        </div>
      </section>

      {/* Avatar Picker & Editable Profile Details */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Avatar Selector */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Chọn Avatar cá nhân hóa
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Avatar sẽ hiển thị trên Hồ sơ số và Bảng xếp hạng cùng các bạn.
              </p>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Đã lưu
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {AVATAR_CATALOG.map((item) => {
              const selected = currentAvatar === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleSelectAvatar(item.id)}
                  className={`flex flex-col items-center text-center gap-2 rounded-xl border p-3 transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <StudentAvatar avatarId={item.id} size="lg" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">{item.label}</div>
                    <div className="text-[11px] text-slate-500">{item.tagline}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Profile Form */}
        <form
          onSubmit={handleSaveDetails}
          className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Thông tin học sinh & Phụ huynh theo dõi
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cập nhật họ tên, trường hoặc mục tiêu giải thưởng hiển thị trong hồ sơ.
            </p>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-semibold text-red-700">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="digital-profile-name" className="text-xs font-semibold text-slate-700 block">
                Họ và tên học sinh
              </label>
              <input
                id="digital-profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="digital-profile-code" className="text-xs font-semibold text-slate-700 block">
                Mã học sinh (cấp bởi Admin)
              </label>
              <input
                id="digital-profile-code"
                type="text"
                readOnly
                value={profile.studentCode || 'ADMIN'}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-semibold text-slate-600"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="digital-profile-school" className="text-xs font-semibold text-slate-700 block">
                Trường học
              </label>
              <input
                id="digital-profile-school"
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="digital-profile-grade" className="text-xs font-semibold text-slate-700 block">
                Khối lớp
              </label>
              <select
                id="digital-profile-grade"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="Lớp 5">Lớp 5</option>
                <option value="Lớp 6">Lớp 6</option>
                <option value="Lớp 7">Lớp 7</option>
                <option value="Quản trị viên">Quản trị viên</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="digital-profile-target" className="text-xs font-semibold text-slate-700 block">
              Mục tiêu giải thưởng HKICO
            </label>
            <input
              id="digital-profile-target"
              type="text"
              value={targetAward}
              onChange={(e) => setTargetAward(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Lưu thay đổi hồ sơ
            </button>
          </div>
        </form>
      </section>

      {/* Multi-Course History & Roadmap: Blockly, Scratch, Python */}
      <section aria-labelledby="course-roadmap-heading" className="space-y-4">
        <div>
          <h2 id="course-roadmap-heading" className="text-xl font-bold text-slate-900">
            Lịch sử & Lộ trình khóa học lập trình HKICO
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Theo dõi tiến trình học tập hiện tại với Blockly và các lộ trình Scratch, Python đang được thầy cô chuẩn bị tài liệu bổ sung dần.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Course 1: Blockly (Active) */}
          <article className="rounded-2xl border border-blue-200 bg-white p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  Đang học · Học kỳ hiện tại
                </span>
                <span className="font-mono font-semibold text-emerald-700">Đang mở</span>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Blockly — Tư duy & Luyện thi HKICO
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Trọn bộ {exams.length} đề thi chuẩn (176 câu hỏi), luyện phần yếu theo 9 chuyên đề và thi thử tính giờ thực.
                </p>
              </div>

              <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Tiến độ đề thi</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {uniqueExamsCompleted}/{exams.length} đề đã thử
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Tổng lượt làm</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {attempts.length} lượt nộp
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToExams}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              Tiếp tục học Blockly
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </article>

          {/* Course 2: Scratch (Upcoming) */}
          <article className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Lộ trình tiếp theo
                </span>
                <span className="font-medium text-slate-500">Sắp ra mắt</span>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Scratch — Lập trình Khối Sáng tạo
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Luyện tập nhân vật, sự kiện, biến số, nhân bản (Clone) và bộ đề thi thử HKICO bảng Scratch.
                </p>
              </div>

              <div className="border-t border-slate-200/80 pt-3 text-xs text-slate-500 space-y-1">
                <p className="font-medium text-slate-700">Trạng thái: Đang cập nhật tài liệu</p>
                <p>Học liệu và ngân hàng đề Scratch sẽ tự động mở trên hồ sơ này khi thầy cô bổ sung xong.</p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-center text-xs font-medium text-slate-500">
              Chưa có tài liệu · Đang chuẩn bị
            </div>
          </article>

          {/* Course 3: Python (Upcoming) */}
          <article className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-teal-700">
                  <Code2 className="h-4 w-4" aria-hidden="true" />
                  Lộ trình nâng cao
                </span>
                <span className="font-medium text-slate-500">Sắp ra mắt</span>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Python — Thuật toán & Olympic
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Rèn kỹ năng đọc vết mã nguồn (Code Tracing), danh sách, đệ quy và các bài thi HKICO bảng Python.
                </p>
              </div>

              <div className="border-t border-slate-200/80 pt-3 text-xs text-slate-500 space-y-1">
                <p className="font-medium text-slate-700">Trạng thái: Đang cập nhật tài liệu</p>
                <p>Lộ trình Python sẽ lưu nối tiếp lịch sử học tập sau khi hoàn thành Blockly và Scratch.</p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-center text-xs font-medium text-slate-500">
              Chưa có tài liệu · Đang chuẩn bị
            </div>
          </article>
        </div>
      </section>

      {/* Admin Contact Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 shrink-0">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Liên hệ Giáo viên / Quản trị viên hỗ trợ
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Phụ huynh và học sinh cần hỗ trợ về tài khoản, mật khẩu hoặc lộ trình ôn thi vui lòng liên hệ qua email:{' '}
              <a
                href={`mailto:${BOOTSTRAPPED_ADMIN_EMAIL}`}
                className="font-semibold text-blue-700 hover:underline"
              >
                {BOOTSTRAPPED_ADMIN_EMAIL}
              </a>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenChatbot('chat')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Nhắn qua Chatbot
          </button>
          <a
            href={`mailto:${BOOTSTRAPPED_ADMIN_EMAIL}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Gửi email
          </a>
          <button
            type="button"
            onClick={() => void handleCopyAdminEmail()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            {copiedContact ? 'Đã sao chép' : 'Sao chép email'}
          </button>
        </div>
      </section>
    </div>
  );
};
