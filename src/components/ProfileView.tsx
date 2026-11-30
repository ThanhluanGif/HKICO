import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Code2,
  Flame,
  GraduationCap,
  Layers,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  Save,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  AvatarId,
  ClassGroup,
  ClassMember,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  StudentProfile,
  SUBJECT_INFO,
  SUBJECT_ORDER,
  TopicPerformance,
} from '../types/exam';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  formatSchoolYearLabel,
  GRADE_OPTIONS,
  isStaffRole,
  normalizeAvatarId,
  resolveCurrentGrade,
  validatePhone,
} from '../utils/accountValidation';
import { calculateStudyStreak, filterAttemptsBySubject } from '../utils/scoring';
import { AchievementSummary } from '../utils/achievements';
import { AchievementProfileSection } from './AchievementShowcase';
import { AVATAR_CATALOG, StudentAvatar } from './StudentAvatar';
import { APP_VISUALS } from '../utils/visualAssets';

interface ProfileViewProps {
  profile: StudentProfile;
  attempts: ExamAttempt[];
  exams: ExamPaper[];
  topicPerformance: TopicPerformance[];
  selectedSubject: CourseSubject;
  allowedSubjects: CourseSubject[];
  myClass: ClassGroup | null;
  myClassmates: ClassMember[];
  achievementSummary: AchievementSummary;
  onUpdateProfile: (next: StudentProfile) => void;
  onSelectSubjectAndGo: (subject: CourseSubject) => void;
  onGoToExams: () => void;
  onOpenHistory: () => void;
  onOpenLeaderboard: () => void;
  onOpenChatbot: (initialTab?: 'chat' | 'message') => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  attempts,
  exams,
  topicPerformance,
  selectedSubject,
  allowedSubjects,
  myClass,
  myClassmates,
  achievementSummary,
  onUpdateProfile,
  onSelectSubjectAndGo,
  onGoToExams,
  onOpenHistory,
  onOpenLeaderboard,
  onOpenChatbot,
}) => {
  const isAdmin = isStaffRole(profile.role);
  const currentAvatar = normalizeAvatarId(profile.avatarId);
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [school, setSchool] = useState(profile.school);
  const [grade, setGrade] = useState(profile.grade);
  const [targetAward, setTargetAward] = useState(profile.targetAward);
  const [savedNotice, setSavedNotice] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const currentSchoolYearLabel = formatSchoolYearLabel();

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
    const phoneCheck = validatePhone(phone);
    if (!phoneCheck.valid) {
      setFormError(phoneCheck.errorVi ?? 'Số điện thoại không hợp lệ.');
      return;
    }
    setFormError(null);
    onUpdateProfile({
      ...profile,
      name: name.trim(),
      phone: phoneCheck.phone,
      school: school.trim(),
      grade: isAdmin ? grade.trim() || profile.grade : profile.grade,
      targetAward: targetAward.trim() || 'Huy chương Vàng HKICO',
      avatarId: currentAvatar,
    });
    setPhone(phoneCheck.phone);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const renderCourseIcon = (subject: CourseSubject) => {
    if (subject === 'scratch') {
      return <Sparkles className="h-4 w-4 text-orange-600" aria-hidden="true" />;
    }
    if (subject === 'python') {
      return <Code2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />;
    }
    return <Layers className="h-4 w-4 text-blue-700" aria-hidden="true" />;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Unified Identity Header + Integrated 4-KPI Bar */}
      <section className="surface-card rounded-2xl overflow-hidden">
        <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <StudentAvatar avatarId={currentAvatar} size="xl" />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-bold text-blue-700">
                  {profile.studentCode || 'TE-HOCSINH'}
                </span>
                {myClass && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono font-semibold text-slate-700">
                      Lớp {myClass.classCode}
                    </span>
                  </>
                )}
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{profile.grade}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{profile.school}</span>
                {profile.phone && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono text-slate-600">{profile.phone}</span>
                  </>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Hồ sơ số: {profile.name}
              </h1>
              <p className="text-sm text-slate-600">
                Mục tiêu hiện tại:{' '}
                <strong className="text-slate-900">{profile.targetAward}</strong>
                <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                <span className="font-mono text-xs font-bold text-blue-700 tabular-nums">
                  {achievementSummary.unlockedCount}/{achievementSummary.totalCount} huy hiệu số
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onGoToExams}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              Vào luyện đề {SUBJECT_INFO[selectedSubject].label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenHistory}
              className="rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Lịch sử bài thi
            </button>
          </div>
        </div>

        {/* Integrated 4-KPI Divider Strip */}
        <div
          aria-label="Tổng quan thành tích hồ sơ số"
          className="border-t border-slate-100 bg-slate-50/55 grid grid-cols-2 lg:grid-cols-4 divide-x-0 sm:divide-x divide-slate-200/70"
        >
          <div className="p-4 sm:px-6 sm:py-4.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Lượt bài đã hoàn thành</span>
              <BookOpen className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
              {attempts.length}{' '}
              <span className="text-xs font-sans font-semibold text-slate-500">lượt</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Đã thử {uniqueExamsCompleted}/{exams.length} đề chuẩn
            </p>
          </div>

          <div className="p-4 sm:px-6 sm:py-4.5 border-l border-slate-200/70 sm:border-l-0">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Điểm cao nhất</span>
              <Award className="h-4 w-4 text-amber-500" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
              {bestAttempt
                ? `${bestAttempt.score.finalScore}/${bestAttempt.score.maxScore}`
                : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500 truncate">
              {bestAttempt ? bestAttempt.examTitle : 'Chưa có bài nộp'}
            </p>
          </div>

          <div className="p-4 sm:px-6 sm:py-4.5 border-t border-slate-200/70 lg:border-t-0">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Độ chính xác trung bình</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
              {avgAccuracy}%
            </p>
            <p className="mt-1 text-xs text-slate-500 truncate">
              {strongestTopic
                ? `Mạnh nhất: ${strongestTopic.label}`
                : 'Sẽ cập nhật sau bài đầu tiên'}
            </p>
          </div>

          <div className="p-4 sm:px-6 sm:py-4.5 border-t border-l border-slate-200/70 lg:border-t-0 lg:border-l-0">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Chuỗi ngày duy trì</span>
              <Flame className="h-4 w-4 text-amber-500" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
              {streak}{' '}
              <span className="text-xs font-sans font-semibold text-slate-500">ngày</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">Rèn luyện đều mỗi ngày</p>
          </div>
        </div>
      </section>

      {/* Achievement & Digital Badges Cabinet */}
      <AchievementProfileSection
        summary={achievementSummary}
        onGoToExams={onGoToExams}
        onOpenLeaderboard={onOpenLeaderboard}
      />

      {/* My Classroom & Classmates Section */}
      <section aria-labelledby="profile-classroom-heading" className="surface-card rounded-2xl overflow-hidden">
        <div className="relative h-32 sm:h-36 w-full bg-slate-900 overflow-hidden">
          <img
            src={APP_VISUALS.classroomHub.src}
            alt={APP_VISUALS.classroomHub.alt}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/70 to-slate-900/30"
          />
          <div className="absolute inset-0 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1 text-white">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-200">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Lớp học của tôi
              </div>
              <h2 id="profile-classroom-heading" className="text-lg sm:text-xl font-extrabold text-white">
                {myClass
                  ? `${myClass.className} (${myClass.classCode})`
                  : 'Chưa được gán vào lớp học'}
              </h2>
            </div>

            {myClass && (
              <button
                type="button"
                onClick={() => onSelectSubjectAndGo(myClass.subject)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-end cursor-pointer shadow-xs"
              >
                Vào đề {SUBJECT_INFO[myClass.subject].label} của lớp
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="border-b border-slate-100 pb-4">
            {myClass ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-600">
                <span>
                  Môn học:{' '}
                  <strong className="text-slate-900">
                    {SUBJECT_INFO[myClass.subject].shortTitle}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>
                  Giáo viên: <strong className="text-slate-900">{myClass.teacherName}</strong>
                </span>
                {myClass.schedule && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {myClass.schedule}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-slate-500">
                Giáo viên hoặc Quản trị viên sẽ thêm mã học sinh của bạn vào đúng lớp học để bạn xem danh sách bạn cùng lớp và lịch học tại đây.
              </p>
            )}
            {myClass?.description && (
              <p className="text-xs text-slate-500 pt-1">{myClass.description}</p>
            )}
          </div>

        {myClass &&
          (myClassmates.length === 0 ? (
            <p className="text-xs text-slate-500">
              Chưa có học sinh nào trong lớp {myClass.classCode}.
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-500">
                Danh sách học sinh trong lớp ({myClassmates.length} bạn)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {myClassmates.map((member) => {
                  const isSelf =
                    Boolean(profile.studentCode) &&
                    member.studentCode === profile.studentCode;
                  return (
                    <div
                      key={member.accountId}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-xs transition-colors ${
                        isSelf
                          ? 'bg-blue-50/80 ring-1 ring-blue-200/90'
                          : 'bg-slate-50/85 hover:bg-slate-100/75'
                      }`}
                    >
                      <StudentAvatar avatarId={member.avatarId} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-900 truncate">
                          {member.fullName}
                          {isSelf && (
                            <span className="ml-1.5 font-bold text-blue-700">(Bạn)</span>
                          )}
                        </div>
                        <div className="text-slate-500 truncate mt-0.5">
                          <span className="font-mono font-medium text-slate-700">
                            {member.studentCode}
                          </span>
                          {' · '}
                          {resolveCurrentGrade(member.grade, member.gradeBaseYear, member.joinedAt)}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {member.school}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Avatar Picker & Editable Profile Details */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Avatar Selector */}
        <div className="lg:col-span-6 surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Chọn Avatar cá nhân hóa
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Avatar sẽ hiển thị trên Hồ sơ số, Danh sách lớp học và Bảng xếp hạng.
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
                  className={`flex flex-col items-center text-center gap-2 rounded-xl border p-3 transition-all cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50/75 ring-2 ring-blue-600/20'
                      : 'border-slate-200/90 bg-white hover:bg-slate-50 hover:border-slate-300'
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
          className="lg:col-span-6 surface-card rounded-2xl p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Thông tin học sinh & Phụ huynh theo dõi
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Học sinh có thể cập nhật Họ và tên, Số điện thoại và Trường học. Khối lớp tự động tăng theo từng năm học mới và gắn với môn học nên không tự chỉnh sửa.
            </p>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-semibold text-red-700">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="digital-profile-name"
                className="text-xs font-semibold text-slate-700 block"
              >
                Họ và tên học sinh
              </label>
              <input
                id="digital-profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 rounded-xl border border-slate-300/90 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="digital-profile-phone"
                className="text-xs font-semibold text-slate-700 block"
              >
                Số điện thoại liên hệ
              </label>
              <div className="relative">
                <Phone
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="digital-profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ví dụ: 0912 345 678"
                  className="w-full h-10 rounded-xl border border-slate-300/90 pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="digital-profile-school"
                className="text-xs font-semibold text-slate-700 block"
              >
                Trường học
              </label>
              <input
                id="digital-profile-school"
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className="w-full h-10 rounded-xl border border-slate-300/90 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="digital-profile-code"
                className="text-xs font-semibold text-slate-700 block"
              >
                Mã học sinh & Mã lớp (cấp bởi Admin)
              </label>
              <input
                id="digital-profile-code"
                type="text"
                readOnly
                value={
                  myClass
                    ? `${profile.studentCode || 'ADMIN'} · Lớp ${myClass.classCode}`
                    : profile.studentCode || 'ADMIN'
                }
                className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm font-semibold text-slate-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="digital-profile-grade"
                className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
              >
                <span>Khối lớp (Năm học {currentSchoolYearLabel})</span>
                {!isAdmin && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
              </label>
              {isAdmin ? (
                <select
                  id="digital-profile-grade"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-300/90 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {GRADE_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                  <option value="Quản trị viên">Quản trị viên</option>
                </select>
              ) : (
                <>
                  <input
                    id="digital-profile-grade"
                    type="text"
                    readOnly
                    value={profile.grade}
                    className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-700 cursor-not-allowed"
                  />
                  <p className="text-[11px] text-slate-500">
                    Tự động lên lớp mỗi năm học mới (tháng 8). Liên hệ giáo viên nếu cần điều chỉnh.
                  </p>
                </>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="digital-profile-target"
                className="text-xs font-semibold text-slate-700 block"
              >
                Mục tiêu giải thưởng HKICO
              </label>
              <input
                id="digital-profile-target"
                type="text"
                value={targetAward}
                onChange={(e) => setTargetAward(e.target.value)}
                className="w-full h-10 rounded-xl border border-slate-300/90 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4.5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-blue-800 transition-colors cursor-pointer"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Lưu thay đổi hồ sơ
            </button>
          </div>
        </form>
      </section>

      {/* Course Access & Roadmap: Scratch, Blockly, Python */}
      <section aria-labelledby="course-roadmap-heading" className="space-y-4">
        <div>
          <h2 id="course-roadmap-heading" className="text-xl font-extrabold text-slate-900">
            {allowedSubjects.length === 1
              ? `Khóa học HKICO được cấp quyền (${SUBJECT_INFO[allowedSubjects[0]].label})`
              : 'Tiến độ 3 nhóm môn học lập trình HKICO'}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {allowedSubjects.length === 1
              ? 'Tài khoản học sinh chỉ mở đúng khóa học đã được giáo viên gán. Các khóa khác sẽ được mở khi đăng ký lớp tương ứng.'
              : 'Theo dõi số đề đã thử và lượt làm bài trên cả 3 môn Scratch (Lớp 2–4), Blockly (Lớp 5–7) và Python (Lớp 8–12).'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SUBJECT_ORDER.map((subj) => {
            const info = SUBJECT_INFO[subj];
            const isAllowed = allowedSubjects.includes(subj);
            const subjExams = exams.filter((e) => e.subject === subj);
            const subjAttempts = filterAttemptsBySubject(attempts, subj);
            const subjUniqueDone = new Set(
              subjAttempts
                .map((a) => a.examId)
                .filter((id): id is number => typeof id === 'number')
            ).size;
            const isCurrent = selectedSubject === subj;

            if (!isAllowed) {
              return (
                <article
                  key={subj}
                  className="rounded-2xl border border-slate-200/80 bg-slate-100/60 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-32 w-full bg-slate-200 overflow-hidden">
                      <img
                        src={APP_VISUALS.courses[subj].src}
                        alt={APP_VISUALS.courses[subj].alt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover grayscale opacity-60"
                      />
                      <div className="absolute inset-0 bg-slate-900/35 flex items-center justify-center">
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white">
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          Chưa mở khóa
                        </span>
                      </div>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
                          {renderCourseIcon(subj)}
                          {info.shortTitle}
                        </span>
                        <span className="font-mono text-slate-400">{info.gradeRange}</span>
                      </div>

                      <div>
                        <h3 className="text-lg font-bold text-slate-700">{info.title}</h3>
                        <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                          Khóa học này chưa được gán cho tài khoản của bạn. Vui lòng liên hệ giáo viên nếu cần mở thêm khóa học.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-400 cursor-not-allowed"
                    >
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Chưa được cấp quyền
                    </button>
                  </div>
                </article>
              );
            }

            return (
              <article
                key={subj}
                className={`surface-card rounded-2xl overflow-hidden flex flex-col justify-between ${
                  isCurrent ? 'ring-2 ring-blue-600/20 border-blue-300' : ''
                }`}
              >
                <div>
                  <div className="relative h-32 w-full bg-slate-100 overflow-hidden border-b border-slate-100">
                    <img
                      src={APP_VISUALS.courses[subj].src}
                      alt={APP_VISUALS.courses[subj].alt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                        {renderCourseIcon(subj)}
                        {info.shortTitle}
                      </span>
                      <span className="font-mono font-semibold text-emerald-700">
                        Đang mở · {info.examCount} đề
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {info.title} ({info.questionCount} câu)
                      </h3>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        {info.subtitle}
                      </p>
                    </div>

                    <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400 block">Tiến độ đề thi</span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {subjUniqueDone}/{subjExams.length || info.examCount} đề đã thử
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Tổng lượt làm</span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {subjAttempts.length} lượt nộp
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => onSelectSubjectAndGo(subj)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-blue-700 text-white hover:bg-blue-800 shadow-xs'
                        : 'border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    Vào luyện {info.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Admin Contact Card (No email copy button) */}
      <section className="surface-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 shrink-0">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Liên hệ Giáo viên / Quản trị viên hỗ trợ
            </h2>
            <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">
              Phụ huynh và học sinh cần hỗ trợ về tài khoản, mật khẩu, xếp lớp hoặc lộ trình ôn thi vui lòng liên hệ qua email:{' '}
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Nhắn qua Chatbot
          </button>
          <a
            href={`mailto:${BOOTSTRAPPED_ADMIN_EMAIL}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Gửi email
          </a>
        </div>
      </section>
    </div>
  );
};
