import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Code2,
  Coins,
  Crown,
  Flame,
  GraduationCap,
  KeyRound,
  Layers,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  Save,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AvatarId,
  ChatConversation,
  ClassGroup,
  ClassMember,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  ProvisionedStudentAccount,
  StudentProfile,
  SUBJECT_INFO,
  SUBJECT_ORDER,
  TeacherAccount,
  TopicPerformance,
  UserAccountDoc,
  UserRole,
} from '../types/exam';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  formatSchoolYearLabel,
  normalizeAvatarId,
  resolveCurrentGrade,
  validatePhone,
} from '../utils/accountValidation';
import { calculateStudyStreak, filterAttemptsBySubject } from '../utils/scoring';
import { AchievementSummary } from '../utils/achievements';
import { AchievementProfileSection } from './AchievementShowcase';
import {
  AVATAR_CATALOG,
  getDefaultAvatarForRole,
  getRecommendedAvatarsForRole,
  StudentAvatar,
} from './StudentAvatar';
import { APP_VISUALS } from '../utils/visualAssets';
import { ResilientImage } from './ResilientImage';
import type { MessagingLaunchTarget } from './MessagingHub';
import type { StoreTabId } from './ArenaStoreModal';
import {
  getSubjectPassRemainingLabel,
  isAvatarUnlocked,
  isSubjectPassActive,
} from '../utils/monetization';
import { changeStudentOwnPassword } from '../services/accountService';

interface ProfileViewProps {
  profile: StudentProfile;
  accountDoc?: UserAccountDoc | null;
  attempts: ExamAttempt[];
  exams: ExamPaper[];
  topicPerformance: TopicPerformance[];
  selectedSubject: CourseSubject;
  allowedSubjects: CourseSubject[];
  myClass: ClassGroup | null;
  myClassmates: ClassMember[];
  teachers?: TeacherAccount[];
  classes?: ClassGroup[];
  studentAccounts?: ProvisionedStudentAccount[];
  conversations?: ChatConversation[];
  achievementSummary: AchievementSummary;
  onUpdateProfile: (next: StudentProfile) => void;
  onSelectSubjectAndGo: (subject: CourseSubject) => void;
  onGoToExams: () => void;
  onOpenHistory: () => void;
  onOpenLeaderboard: () => void;
  onOpenChatbot: (initialTab?: 'chat' | 'message') => void;
  onOpenAdminPanel?: () => void;
  onOpenMessaging?: (target?: MessagingLaunchTarget) => void;
  onOpenStore?: (tab?: StoreTabId) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  accountDoc,
  attempts,
  exams,
  topicPerformance,
  selectedSubject,
  allowedSubjects,
  myClass,
  myClassmates,
  teachers = [],
  classes = [],
  studentAccounts = [],
  conversations = [],
  achievementSummary,
  onUpdateProfile,
  onSelectSubjectAndGo,
  onGoToExams,
  onOpenHistory,
  onOpenLeaderboard,
  onOpenChatbot,
  onOpenAdminPanel,
  onOpenMessaging,
  onOpenStore,
}) => {
  const role: UserRole = accountDoc?.role ?? profile.role ?? 'student';
  const isSuperadmin = role === 'superadmin';
  const isTeacher = role === 'teacher';
  const isStudent = role === 'student';

  const currentAvatar: AvatarId = profile.avatarId
    ? normalizeAvatarId(profile.avatarId)
    : getDefaultAvatarForRole(role);

  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [school, setSchool] = useState(profile.school);
  const [targetAward, setTargetAward] = useState(profile.targetAward);
  const [showAllAvatars, setShowAllAvatars] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [oldPwInput, setOldPwInput] = useState('');
  const [newPwInput, setNewPwInput] = useState('');
  const [confirmPwInput, setConfirmPwInput] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwNotice, setPwNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const currentSchoolYearLabel = formatSchoolYearLabel();

  useEffect(() => {
    setName(profile.name);
    setPhone(profile.phone ?? '');
    setSchool(profile.school);
    setTargetAward(profile.targetAward);
  }, [profile.name, profile.phone, profile.school, profile.targetAward]);

  const myTeacherRecord = isTeacher
    ? teachers.find(
        (t) =>
          t.id === (accountDoc?.teacherId || accountDoc?.accountId) ||
          (accountDoc?.email && t.email.toLowerCase() === accountDoc.email.toLowerCase())
      )
    : undefined;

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

  // Role-specific KPI metrics
  const activeTeachersCount = teachers.filter((t) => t.status === 'active').length;
  const activeClassesCount = classes.filter((c) => c.status === 'active').length;
  const pendingClassesCount = classes.filter((c) => c.status === 'pending_approval').length;
  const pendingPermissionReqs = conversations.filter(
    (c) => c.type === 'teacher_superadmin' && c.requestStatus === 'pending'
  ).length;

  const recommendedAvatars = getRecommendedAvatarsForRole(role);
  const rolePrimaryAvatars = recommendedAvatars.filter((a) => a.roles.includes(role));
  const displayedAvatars = showAllAvatars ? recommendedAvatars : rolePrimaryAvatars;
  const unlockedAvatars = accountDoc?.unlockedAvatars ?? profile.unlockedAvatars ?? [];
  const coinBalance = accountDoc?.coinBalance ?? profile.coinBalance ?? 0;

  const handleSelectAvatar = (avatarId: AvatarId) => {
    if (!isAvatarUnlocked(avatarId, unlockedAvatars, role)) {
      if (onOpenStore) {
        onOpenStore('avatars');
      }
      return;
    }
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
      setFormError('Vui lòng nhập đầy đủ Họ và tên và Đơn vị / Trường học.');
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
      grade: profile.grade,
      targetAward:
        targetAward.trim() ||
        (isSuperadmin
          ? 'Điều phối chuẩn HKICO Quốc tế'
          : isTeacher
          ? 'Đồng hành đội tuyển HKICO'
          : 'Huy chương Vàng HKICO'),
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

  const roleHeaderBadge = isSuperadmin
    ? {
        label: 'ROOT SUPERADMIN · Toàn quyền hệ thống',
        className: 'bg-slate-900 text-amber-300 border-slate-800',
        Icon: Crown,
      }
    : isTeacher
    ? {
        label: 'GIÁO VIÊN CHUYÊN MÔN HKICO',
        className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        Icon: GraduationCap,
      }
    : {
        label: 'HỒ SƠ THÍ SINH HKICO',
        className: 'bg-blue-50 text-blue-800 border-blue-200',
        Icon: UserCheck,
      };

  const HeaderBadgeIcon = roleHeaderBadge.Icon;
  const activeAvatarMeta = AVATAR_CATALOG.find((a) => a.id === currentAvatar);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Unified Role-Aware Identity Header + 4-KPI Bar */}
      <section className="surface-card rounded-2xl overflow-hidden">
        <div
          aria-hidden="true"
          className={`h-1.5 w-full bg-gradient-to-r ${
            isSuperadmin
              ? 'from-[#0B2545] via-amber-500 to-indigo-600'
              : isTeacher
              ? 'from-emerald-600 via-teal-500 to-sky-500'
              : 'from-blue-700 via-sky-500 to-amber-500'
          }`}
        />
        <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0">
            <StudentAvatar avatarId={currentAvatar} role={role} size="xl" />
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${roleHeaderBadge.className}`}
                >
                  <HeaderBadgeIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {roleHeaderBadge.label}
                </span>
                {activeAvatarMeta && (
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    3D Model: {activeAvatarMeta.label}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight truncate">
                {profile.name}
              </h1>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                {isSuperadmin && (
                  <>
                    <span className="font-mono font-semibold text-slate-800">
                      {accountDoc?.email || BOOTSTRAPPED_ADMIN_EMAIL}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span>{profile.school}</span>
                  </>
                )}

                {isTeacher && (
                  <>
                    <span className="font-mono font-bold text-emerald-700">
                      {profile.studentCode || myTeacherRecord?.teacherCode || 'GV-HKICO'}
                    </span>
                    {accountDoc?.email && (
                      <>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-mono text-slate-700">{accountDoc.email}</span>
                      </>
                    )}
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span>{profile.school}</span>
                  </>
                )}

                {isStudent && (
                  <>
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
                  </>
                )}

                {profile.phone && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono text-slate-600">{profile.phone}</span>
                  </>
                )}
              </div>

              <p className="text-sm text-slate-600">
                {isSuperadmin ? (
                  <>
                    Phương châm điều hành:{' '}
                    <strong className="text-slate-900">{profile.targetAward}</strong>
                  </>
                ) : isTeacher ? (
                  <>
                    Chuyên môn phụ trách:{' '}
                    <strong className="text-slate-900">
                      {allowedSubjects.map((s) => SUBJECT_INFO[s].label).join(' · ')}
                    </strong>
                    <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                    <span className="text-slate-700">{profile.targetAward}</span>
                  </>
                ) : (
                  <>
                    Mục tiêu hiện tại:{' '}
                    <strong className="text-slate-900">{profile.targetAward}</strong>
                    <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                    <span className="font-mono text-xs font-bold text-blue-700 tabular-nums">
                      {achievementSummary.unlockedCount}/{achievementSummary.totalCount} huy hiệu số
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Primary Actions per Role */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isSuperadmin && onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4 text-amber-300" aria-hidden="true" />
                Mở Bảng điều hành Superadmin
              </button>
            )}

            {isTeacher && onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                Quản lý Lớp & Học sinh
              </button>
            )}

            {isStudent && (
              <button
                type="button"
                onClick={onGoToExams}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                Vào luyện đề {SUBJECT_INFO[selectedSubject].label}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {onOpenMessaging && (
              <button
                type="button"
                onClick={() => onOpenMessaging()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Trung tâm Tin nhắn
              </button>
            )}

            {isStudent && (
              <button
                type="button"
                onClick={onOpenHistory}
                className="rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                Lịch sử bài thi
              </button>
            )}
          </div>
        </div>

        {/* Role-Specific 4-KPI Strip */}
        {isSuperadmin ? (
          <div
            aria-label="Chỉ số điều hành hệ thống Superadmin"
            className="border-t border-slate-100 bg-slate-50/60 grid grid-cols-2 lg:grid-cols-4 divide-x-0 sm:divide-x divide-slate-200/70"
          >
            <div className="p-4 sm:px-6">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Giáo viên hệ thống</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {activeTeachersCount}
                <span className="text-sm font-semibold text-slate-400">/{teachers.length}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">Tài khoản giáo viên đang mở</p>
            </div>

            <div className="p-4 sm:px-6 border-l border-slate-200/70 sm:border-l-0">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Lớp học & Duyệt lớp</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700 shrink-0">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {activeClassesCount}
                <span className="text-sm font-semibold text-slate-400">/{classes.length}</span>
              </p>
              <p className={`mt-1 text-xs font-semibold ${pendingClassesCount > 0 ? 'text-amber-700' : 'text-slate-500'}`}>
                {pendingClassesCount > 0
                  ? `${pendingClassesCount} lớp đang chờ phê duyệt`
                  : 'Không có lớp chờ duyệt'}
              </p>
            </div>

            <div className="p-4 sm:px-6 border-t border-slate-200/70 lg:border-t-0">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Tổng thí sinh ghi danh</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 shrink-0">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {studentAccounts.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">Tài khoản học sinh toàn học viện</p>
            </div>

            <div className="p-4 sm:px-6 border-t border-l border-slate-200/70 lg:border-t-0 lg:border-l-0">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Đề xuất cấp quyền từ GV</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 text-rose-700 shrink-0">
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {pendingPermissionReqs}
              </p>
              <p className="mt-1 text-xs text-slate-500">Yêu cầu đang chờ xử lý</p>
            </div>
          </div>
        ) : isTeacher ? (
          <div
            aria-label="Chỉ số chuyên môn Giáo viên"
            className="border-t border-slate-100 bg-slate-50/60 grid grid-cols-2 lg:grid-cols-4 divide-x-0 sm:divide-x divide-slate-200/70"
          >
            <div className="p-4 sm:px-6">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Lớp đang phụ trách</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {activeClassesCount}
                <span className="text-sm font-semibold text-slate-400">/{classes.length}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {pendingClassesCount > 0
                  ? `${pendingClassesCount} lớp chờ Superadmin duyệt`
                  : 'Tất cả lớp đã được duyệt'}
              </p>
            </div>

            <div className="p-4 sm:px-6 border-l border-slate-200/70 sm:border-l-0">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Học sinh đang giảng dạy</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700 shrink-0">
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {studentAccounts.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">Thí sinh thuộc lớp phụ trách</p>
            </div>

            <div className="p-4 sm:px-6 border-t border-slate-200/70 lg:border-t-0">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Môn được phân công</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 shrink-0">
                  <Code2 className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {allowedSubjects.length}
                <span className="text-xs font-sans font-semibold text-slate-500"> môn</span>
              </p>
              <p className="mt-1 text-xs text-slate-500 truncate">
                {allowedSubjects.map((s) => SUBJECT_INFO[s].label).join(', ')}
              </p>
            </div>

            <div className="p-4 sm:px-6 border-t border-l border-slate-200/70 lg:border-t-0 lg:border-l-0">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Quyền nghiệp vụ</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-100 text-teal-700 shrink-0">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 text-sm font-bold text-slate-900">
                {(myTeacherRecord?.canAutoApproveClasses ?? accountDoc?.canAutoApproveClasses)
                  ? 'Mở lớp trực tiếp'
                  : (myTeacherRecord?.canCreateClasses ?? accountDoc?.canCreateClasses ?? true)
                  ? 'Mở lớp (cần duyệt)'
                  : 'Chỉ xem lớp'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {(myTeacherRecord?.canManageStudents ?? accountDoc?.canManageStudents ?? true)
                  ? 'Được tạo & xếp lớp học sinh'
                  : 'Chưa mở quyền tạo HS'}
              </p>
            </div>
          </div>
        ) : (
          <div
            aria-label="Tổng quan thành tích hồ sơ số"
            className="border-t border-slate-100 bg-slate-50/55 grid grid-cols-2 lg:grid-cols-4 divide-x-0 sm:divide-x divide-slate-200/70"
          >
            <div className="p-4 sm:px-6">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Lượt bài đã hoàn thành</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700 shrink-0">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {attempts.length}{' '}
                <span className="text-xs font-sans font-semibold text-slate-500">lượt</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Đã thử {uniqueExamsCompleted}/{exams.length} đề chuẩn
              </p>
            </div>

            <div className="p-4 sm:px-6 border-l border-slate-200/70 sm:border-l-0">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Điểm cao nhất</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 shrink-0">
                  <Award className="h-4 w-4" aria-hidden="true" />
                </span>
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

            <div className="p-4 sm:px-6 border-t border-slate-200/70 lg:border-t-0">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Độ chính xác trung bình</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </span>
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

            <div className="p-4 sm:px-6 border-t border-l border-slate-200/70 lg:border-t-0 lg:border-l-0">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Chuỗi ngày duy trì</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 text-orange-700 shrink-0">
                  <Flame className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {streak}{' '}
                <span className="text-xs font-sans font-semibold text-slate-500">ngày</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">Rèn luyện đều mỗi ngày</p>
            </div>
          </div>
        )}
      </section>

      {/* Role-Specific Context Section */}
      {isStudent && (
        <>
          <AchievementProfileSection
            summary={achievementSummary}
            onGoToExams={onGoToExams}
            onOpenLeaderboard={onOpenLeaderboard}
          />

          <section aria-labelledby="profile-classroom-heading" className="surface-card rounded-2xl overflow-hidden">
            <div className="relative h-32 sm:h-36 w-full bg-slate-900 overflow-hidden">
              <ResilientImage
                src={APP_VISUALS.classroomHub.src}
                alt={APP_VISUALS.classroomHub.alt}
                width={1280}
                height={853}
                loading="eager"
                decoding="async"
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

                <div className="flex flex-wrap items-center gap-2">
                  {myClass && myClass.teacherId && onOpenMessaging && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenMessaging({
                          nonce: Date.now(),
                          kind: 'student_teacher',
                          peerId: myClass.teacherId,
                          peerLabel: myClass.teacherName,
                          classId: myClass.classCode,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap cursor-pointer shadow-xs"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      Nhắn Giáo viên
                    </button>
                  )}
                  {myClass && (
                    <button
                      type="button"
                      onClick={() => onSelectSubjectAndGo(myClass.subject)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                    >
                      Vào đề {SUBJECT_INFO[myClass.subject].label}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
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
                            <StudentAvatar avatarId={member.avatarId} role="student" size="sm" />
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
        </>
      )}

      {isTeacher && (
        <section aria-labelledby="teacher-overview-heading" className="surface-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 id="teacher-overview-heading" className="text-lg font-extrabold text-slate-900">
                Hồ sơ Nghiệp vụ Giáo viên & Lớp học phụ trách
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {myTeacherRecord?.canAutoApproveClasses
                  ? 'Quyền giảng dạy do Superadmin cấp phép. Bạn có quyền mở lớp hoạt động ngay không cần chờ duyệt.'
                  : 'Quyền giảng dạy do Superadmin cấp phép. Lớp học mới tạo sẽ gửi Superadmin phê duyệt trước khi mở hoạt động.'}
              </p>
            </div>
            {onOpenMessaging && (
              <button
                type="button"
                onClick={() =>
                  onOpenMessaging({
                    nonce: Date.now(),
                    kind: 'teacher_superadmin',
                    peerId: 'SUPERADMIN',
                    peerLabel: 'Superadmin HKICO',
                    requestCategory: 'subject_access',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <MessageSquare className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                Nhắn Superadmin xin cấp quyền
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200/85 bg-slate-50/70 p-4 space-y-2.5">
              <p className="text-xs font-bold text-slate-700">Phạm vi môn & quyền hạn được cấp</p>
              <div className="flex flex-wrap gap-1.5">
                {allowedSubjects.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                  >
                    {renderCourseIcon(s)}
                    {SUBJECT_INFO[s].shortTitle}
                  </span>
                ))}
              </div>
              <div className="pt-1 space-y-1 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>
                    Quyền tạo &amp; mở lớp học:{' '}
                    <strong className="text-slate-900">
                      {(myTeacherRecord?.canAutoApproveClasses ?? accountDoc?.canAutoApproveClasses)
                        ? 'Mở lớp trực tiếp (hoạt động ngay)'
                        : (myTeacherRecord?.canCreateClasses ?? accountDoc?.canCreateClasses ?? true)
                        ? 'Đã mở (chờ Superadmin duyệt)'
                        : 'Chưa bật'}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>
                    Quyền tạo & xếp lớp học sinh:{' '}
                    <strong className="text-slate-900">
                      {(myTeacherRecord?.canManageStudents ?? accountDoc?.canManageStudents ?? true)
                        ? 'Đã mở'
                        : 'Chưa bật'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/85 bg-slate-50/70 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-700">
                  Danh sách lớp đang giảng dạy ({classes.length})
                </p>
                {onOpenAdminPanel && (
                  <button
                    type="button"
                    onClick={onOpenAdminPanel}
                    className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    Xem chi tiết
                  </button>
                )}
              </div>
              {classes.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Bạn chưa tạo lớp học nào. Vào mục Quản lý Lớp & HS để đề xuất mở lớp mới.
                </p>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {classes.map((cls) => (
                    <div
                      key={cls.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {cls.className}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {cls.classCode} · {SUBJECT_INFO[cls.subject].label}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                          cls.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : cls.status === 'pending_approval'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {cls.status === 'active'
                          ? 'Đang hoạt động'
                          : cls.status === 'pending_approval'
                          ? 'Chờ duyệt'
                          : 'Từ chối'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {isSuperadmin && (
        <section aria-labelledby="superadmin-control-heading" className="surface-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 id="superadmin-control-heading" className="text-lg font-extrabold text-slate-900">
                Hồ sơ Điều hành Root Superadmin
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tài khoản quản trị tối cao điều phối giáo viên, phê duyệt lớp học và giám sát toàn bộ dữ liệu học tập HKICO.
              </p>
            </div>
            {onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer shrink-0"
              >
                Vào Quản trị Hệ thống
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="rounded-xl border border-slate-200/85 bg-slate-50/80 p-4 space-y-1.5">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Cấp tài khoản Giáo viên
              </div>
              <p className="text-slate-600 leading-relaxed">
                Khởi tạo tài khoản Google cho giáo viên mới, gán môn giảng dạy (`Scratch`, `Blockly`, `Python`) và kiểm soát quyền tạo lớp.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/85 bg-slate-50/80 p-4 space-y-1.5">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-blue-600" aria-hidden="true" />
                Phê duyệt Lớp học
              </div>
              <p className="text-slate-600 leading-relaxed">
                Kiểm duyệt các lớp học do giáo viên gửi lên. Hiện có{' '}
                <strong className="text-slate-900">{pendingClassesCount} lớp</strong> đang chờ duyệt.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/85 bg-slate-50/80 p-4 space-y-1.5">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Kênh Giáo viên & Học sinh
              </div>
              <p className="text-slate-600 leading-relaxed">
                Tiếp nhận yêu cầu mở khóa môn học / cấp quyền từ giáo viên và theo dõi Phòng Giáo viên.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 3D Model Avatar Studio & Editable Role Profile Form */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Bộ Avatar Mô hình 3D ({isSuperadmin ? 'Superadmin' : isTeacher ? 'Giáo viên' : 'Học sinh'})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Chọn nhân vật mô hình 3D hoặc dùng Xu HKICO để sưu tầm Avatar 3D độc quyền.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onOpenStore && (
                <button
                  type="button"
                  onClick={() => onOpenStore('rewards')}
                  title="Mở Cửa hàng Xu, Điểm danh 7 ngày & Linh vật Mascot 3D"
                  className="inline-flex items-center gap-1 rounded-xl bg-amber-100 border border-amber-300/80 px-2.5 py-1 text-[11px] font-extrabold text-amber-900 hover:bg-amber-200/75 cursor-pointer"
                >
                  <Coins className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  {coinBalance.toLocaleString('vi-VN')} Xu · Điểm danh 7 ngày
                </button>
              )}
              {savedNotice && (
                <span
                  aria-live="polite"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Đã lưu
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {displayedAvatars.map((item) => {
              const selected = currentAvatar === item.id;
              const unlocked = isAvatarUnlocked(item.id, unlockedAvatars, role);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleSelectAvatar(item.id)}
                  className={`flex flex-col items-center text-center gap-2 rounded-xl border p-3 transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50/75 ring-2 ring-blue-600/20'
                      : !unlocked
                      ? 'border-amber-200/80 bg-amber-50/35 hover:bg-amber-50/70'
                      : 'border-slate-200/90 bg-white hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <StudentAvatar
                    avatarId={item.id}
                    role={role}
                    size="lg"
                    interactive3D={unlocked}
                    locked={!unlocked}
                  />
                  <div className="min-w-0 w-full">
                    <div className="text-xs font-bold text-slate-900 truncate">{item.label}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {!unlocked && item.priceCoins ? `${item.priceCoins} Xu · Mở khóa` : item.tagline}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-slate-400">
              Hiển thị {displayedAvatars.length}/{AVATAR_CATALOG.length} mẫu mô hình 3D
            </span>
            <button
              type="button"
              onClick={() => setShowAllAvatars((v) => !v)}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              {showAllAvatars ? 'Thu gọn theo vai trò' : 'Xem toàn bộ mẫu 3D'}
            </button>
          </div>
        </div>

        {/* Role-Aware Editable Profile Form */}
        <form
          onSubmit={handleSaveDetails}
          className="lg:col-span-6 surface-card rounded-2xl p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              {isSuperadmin
                ? 'Thông tin tài khoản Superadmin'
                : isTeacher
                ? 'Thông tin hồ sơ Giáo viên'
                : 'Thông tin học sinh & Phụ huynh theo dõi'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              {isSuperadmin
                ? 'Cập nhật tên hiển thị quản trị, số điện thoại liên hệ và đơn vị chủ quản.'
                : isTeacher
                ? 'Cập nhật tên hiển thị giảng viên, số điện thoại liên lạc và đơn vị công tác.'
                : 'Học sinh có thể cập nhật Họ và tên, Số điện thoại và Trường học. Khối lớp tự động tăng theo từng năm học mới.'}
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
                {isSuperadmin ? 'Tên quản trị viên' : isTeacher ? 'Họ và tên giáo viên' : 'Họ và tên học sinh'}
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
                  placeholder="Ví dụ: 0912 345 678…"
                  className="w-full h-10 rounded-xl border border-slate-300/90 pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="digital-profile-school"
                className="text-xs font-semibold text-slate-700 block"
              >
                {isStudent ? 'Trường học' : 'Đơn vị / Học viện'}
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
                {isSuperadmin
                  ? 'Email Google Root'
                  : isTeacher
                  ? 'Mã Giáo viên & Email liên kết'
                  : 'Mã học sinh & Mã lớp'}
              </label>
              <input
                id="digital-profile-code"
                type="text"
                readOnly
                value={
                  isSuperadmin
                    ? accountDoc?.email || BOOTSTRAPPED_ADMIN_EMAIL
                    : isTeacher
                    ? `${profile.studentCode || 'GV'} · ${accountDoc?.email || ''}`
                    : myClass
                    ? `${profile.studentCode || 'TE'} · Lớp ${myClass.classCode}`
                    : profile.studentCode || 'TE'
                }
                className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-xs sm:text-sm font-semibold text-slate-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {isStudent && (
              <div className="space-y-1.5">
                <label
                  htmlFor="digital-profile-grade"
                  className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                >
                  <span>Khối lớp (Năm học {currentSchoolYearLabel})</span>
                  <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                </label>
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
              </div>
            )}

            <div className={`space-y-1.5 ${!isStudent ? 'sm:col-span-2' : ''}`}>
              <label
                htmlFor="digital-profile-target"
                className="text-xs font-semibold text-slate-700 block"
              >
                {isSuperadmin
                  ? 'Phương châm điều hành học viện'
                  : isTeacher
                  ? 'Mục tiêu & Ghi chú giảng dạy'
                  : 'Mục tiêu giải thưởng HKICO'}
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

      {isStudent && accountDoc?.accountId && accountDoc?.studentCode && (
        <section
          aria-labelledby="student-change-password-heading"
          className="surface-card rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-start gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800 shrink-0">
              <KeyRound className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="student-change-password-heading"
                className="text-base font-extrabold text-slate-900"
              >
                Đổi mật khẩu đăng nhập ({accountDoc.studentCode})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Học sinh có thể tự đổi mật khẩu riêng (4–64 ký tự) sau khi xác nhận mật khẩu hiện tại.
              </p>
            </div>
          </div>

          {pwNotice && (
            <div
              role={pwNotice.type === 'error' ? 'alert' : 'status'}
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                pwNotice.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {pwNotice.text}
            </div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setPwNotice(null);
              if (newPwInput !== confirmPwInput) {
                setPwNotice({
                  type: 'error',
                  text: 'Mật khẩu mới và Xác nhận mật khẩu chưa khớp nhau.',
                });
                return;
              }
              setPwBusy(true);
              const res = await changeStudentOwnPassword({
                accountId: accountDoc.accountId,
                studentCode: accountDoc.studentCode,
                oldPassword: oldPwInput,
                newPassword: newPwInput,
              });
              setPwBusy(false);
              if (!res.ok) {
                setPwNotice({ type: 'error', text: res.errorVi });
                return;
              }
              setOldPwInput('');
              setNewPwInput('');
              setConfirmPwInput('');
              setPwNotice({
                type: 'success',
                text: `Đổi mật khẩu thành công! Từ lần đăng nhập sau, hãy dùng mã ${accountDoc.studentCode} kèm mật khẩu mới của bạn.`,
              });
            }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <label className="space-y-1 text-xs block">
              <span className="font-semibold text-slate-700">Mật khẩu hiện tại</span>
              <input
                type="password"
                value={oldPwInput}
                onChange={(e) => setOldPwInput(e.target.value)}
                required
                minLength={4}
                placeholder="Nhập mật khẩu cũ..."
                className="w-full h-10 rounded-xl border border-slate-300/90 px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs block">
              <span className="font-semibold text-slate-700">Mật khẩu mới</span>
              <input
                type="password"
                value={newPwInput}
                onChange={(e) => setNewPwInput(e.target.value)}
                required
                minLength={4}
                maxLength={64}
                placeholder="Tối thiểu 4 ký tự..."
                className="w-full h-10 rounded-xl border border-slate-300/90 px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
              <label className="space-y-1 text-xs block flex-1">
                <span className="font-semibold text-slate-700">Nhập lại mật khẩu mới</span>
                <input
                  type="password"
                  value={confirmPwInput}
                  onChange={(e) => setConfirmPwInput(e.target.value)}
                  required
                  minLength={4}
                  maxLength={64}
                  placeholder="Nhập lại..."
                  className="w-full h-10 rounded-xl border border-slate-300/90 px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={pwBusy}
                className="h-10 rounded-xl bg-amber-500 px-4 text-xs font-extrabold text-slate-950 hover:bg-amber-400 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {pwBusy ? 'Đang đổi...' : 'Đổi mật khẩu'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Course Access & Roadmap: Scratch, Blockly, Python */}
      <section aria-labelledby="course-roadmap-heading" className="space-y-4">
        <div>
          <h2 id="course-roadmap-heading" className="text-xl font-extrabold text-slate-900">
            {isSuperadmin
              ? 'Toàn cảnh 3 bộ đề chuẩn HKICO trên hệ thống'
              : isTeacher
              ? 'Bộ đề 3 phân hệ HKICO phục vụ giảng dạy'
              : allowedSubjects.length === 1
              ? `Khóa học HKICO được cấp quyền (${SUBJECT_INFO[allowedSubjects[0]].label})`
              : 'Tiến độ 3 nhóm môn học lập trình HKICO'}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {isStudent && allowedSubjects.length === 1
              ? 'Tài khoản học sinh chỉ mở đúng khóa học đã được giáo viên gán. Các khóa khác sẽ được mở khi đăng ký lớp tương ứng.'
              : 'Theo dõi ngân hàng đề chuẩn Scratch (Lớp 1–4), Blockly (Lớp 5–7) và Python (Lớp 8–12).'}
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
                    <div className={`relative h-32 w-full flex items-center justify-center p-5 overflow-hidden ${APP_VISUALS.courses[subj].logoBgClass}`}>
                      <ResilientImage
                        src={APP_VISUALS.courses[subj].src}
                        alt={APP_VISUALS.courses[subj].alt}
                        width={160}
                        height={88}
                        loading="eager"
                        decoding="async"
                        className="h-18 w-auto max-w-full object-contain grayscale opacity-55"
                        fallback={<span className="font-display text-base font-bold text-slate-600">{info.label}</span>}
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
                          {isTeacher
                            ? 'Môn học này chưa được Superadmin phân quyền. Bạn có thể nhắn Superadmin xin mở thêm.'
                            : 'Khóa học này chưa được gán cho tài khoản của bạn. Vui lòng liên hệ giáo viên nếu cần mở thêm.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    {onOpenStore ? (
                      <button
                        type="button"
                        onClick={() => onOpenStore('courses')}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
                      >
                        <Coins className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                        Mở khóa bằng Xu HKICO
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-400 cursor-not-allowed"
                      >
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        Chưa được cấp quyền
                      </button>
                    )}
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
                  <div className={`relative h-32 w-full flex items-center justify-center p-5 overflow-hidden border-b border-slate-100 ${APP_VISUALS.courses[subj].logoBgClass}`}>
                    <ResilientImage
                      src={APP_VISUALS.courses[subj].src}
                      alt={APP_VISUALS.courses[subj].alt}
                      width={160}
                      height={88}
                      loading="eager"
                      decoding="async"
                      className="h-20 w-auto max-w-full object-contain"
                      fallback={<span className="font-display text-base font-bold text-[#0B2242]">{info.label}</span>}
                    />
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                        {renderCourseIcon(subj)}
                        {info.shortTitle}
                      </span>
                      {(() => {
                        const passActive = isSubjectPassActive(accountDoc?.subjectPasses, subj);
                        const rem = getSubjectPassRemainingLabel(accountDoc?.subjectPasses, subj);
                        return passActive && rem ? (
                          <span className="font-mono font-semibold text-sky-700 truncate">
                            Thẻ luyện · Còn {rem}
                          </span>
                        ) : (
                          <span className="font-mono font-semibold text-emerald-700">
                            Đang mở · {info.examCount} đề
                          </span>
                        );
                      })()}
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
                    Vào luyện / xem đề {info.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Contact / Escalation Footer Card */}
      <section className="surface-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 shrink-0">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              {isSuperadmin
                ? 'Kênh hỗ trợ & Email quản trị viên'
                : isTeacher
                ? 'Liên hệ Superadmin hỗ trợ phân quyền'
                : 'Liên hệ Giáo viên / Quản trị viên hỗ trợ'}
            </h2>
            <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">
              {isTeacher
                ? 'Khi cần duyệt lớp học gấp, mở thêm môn giảng dạy hoặc xử lý tài khoản học sinh, liên hệ trực tiếp Root Superadmin:'
                : 'Cần hỗ trợ tài khoản, mật khẩu, xếp lớp hoặc lộ trình ôn thi vui lòng liên hệ:'}{' '}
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
          {onOpenMessaging ? (
            <button
              type="button"
              onClick={() => onOpenMessaging()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Mở Trung tâm Tin nhắn
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenChatbot('chat')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Nhắn qua Chatbot
            </button>
          )}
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
