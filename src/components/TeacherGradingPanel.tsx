import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Eye,
  FileCheck2,
  Heart,
  Loader2,
  MessageSquare,
  PenLine,
  RefreshCw,
  Search,
  Send,
} from 'lucide-react';
import {
  AttemptReviewDoc,
  ClassGroup,
  CodingLabSubmissionDoc,
  ExamAttempt,
  getTopicLabelForSubject,
  Question,
  SUBJECT_INFO,
  UserAccountDoc,
} from '../types/exam';
import { loadStudentsAttemptsBatch } from '../services/accountService';
import { sendStudentKudo } from '../services/kudosService';
import { sendDirectMessage } from '../services/messagingService';
import {
  fetchAttemptReviewsForStudents,
  fetchCodingLabSubmissionsForStudents,
  saveAttemptReview,
} from '../services/sprint3Service';
import type { ChatParticipantProfile } from '../utils/messagingLogic';
import {
  buildRecentStudentSubmissions,
  resolveLinkedStudentUids,
  TeacherSubmissionRow,
} from '../utils/roleHubLogic';
import { formatDuration, getSubjectByExamId } from '../utils/scoring';

interface TeacherGradingPanelProps {
  currentUser: UserAccountDoc;
  users: UserAccountDoc[];
  classes: ClassGroup[];
  chatDirectory: ChatParticipantProfile[];
  questionsMap?: Map<string, Question>;
  onInspectAttempt: (attempt: ExamAttempt) => void;
  onOpenMessages?: () => void;
}

const QUICK_PARENT_TEMPLATES = [
  'Con hoàn thành bài tốt, cần chú ý đọc kỹ đề ở các câu logic rẽ nhánh để đạt điểm tối đa.',
  'Con làm bài rất tập trung và có tiến bộ rõ rệt! Ba Mẹ động viên con giữ đều chuỗi học nhé.',
  'Con còn nhầm một vài câu vòng lặp/biến số. Thầy/Cô đã ghi nhận và sẽ cho con ôn kỹ hơn buổi tới.',
];

type GradingTabMode = 'exams' | 'code_lab';

export const TeacherGradingPanel: React.FC<TeacherGradingPanelProps> = ({
  currentUser,
  users,
  classes,
  chatDirectory,
  questionsMap,
  onInspectAttempt,
  onOpenMessages,
}) => {
  const [gradingTab, setGradingTab] = useState<GradingTabMode>('exams');
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyNeedsReview, setOnlyNeedsReview] = useState(false);
  const [attemptsMap, setAttemptsMap] = useState<Record<string, ExamAttempt[]>>({});
  const [codeSubmissions, setCodeSubmissions] = useState<CodingLabSubmissionDoc[]>([]);
  const [reviewsList, setReviewsList] = useState<AttemptReviewDoc[]>([]);
  const [loading, setLoading] = useState(false);

  const [selectedRow, setSelectedRow] = useState<TeacherSubmissionRow | null>(null);
  const [selectedCodeSub, setSelectedCodeSub] = useState<CodingLabSubmissionDoc | null>(null);
  const [showMistakesPreview, setShowMistakesPreview] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [sendToParent, setSendToParent] = useState(true);
  const [sendKudoToStudent, setSendKudoToStudent] = useState(true);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const students = useMemo(
    () =>
      users.filter(
        (u) =>
          u.role === 'student' &&
          (selectedClassId === 'ALL' || (u.classId || '') === selectedClassId)
      ),
    [users, selectedClassId]
  );

  const parents = useMemo(() => users.filter((u) => u.role === 'parent'), [users]);

  const parentByStudentUid = useMemo(() => {
    const map = new Map<string, UserAccountDoc>();
    for (const p of parents) {
      for (const stuUid of resolveLinkedStudentUids(p)) {
        map.set(stuUid, p);
      }
    }
    return map;
  }, [parents]);

  const reviewByTargetKey = useMemo(() => {
    const map = new Map<string, AttemptReviewDoc>();
    for (const r of reviewsList) {
      map.set(`${r.targetType}:${r.studentUid}:${r.attemptId}`, r);
    }
    return map;
  }, [reviewsList]);

  const loadAllData = async (forceRefresh = false) => {
    const uids = students.map((s) => s.uid);
    if (uids.length === 0) {
      setAttemptsMap({});
      setCodeSubmissions([]);
      setReviewsList([]);
      return;
    }
    setLoading(true);
    try {
      const [map, codeSubs, reviews] = await Promise.all([
        loadStudentsAttemptsBatch(uids, 80),
        fetchCodingLabSubmissionsForStudents(uids, forceRefresh).catch(() => []),
        fetchAttemptReviewsForStudents(uids, forceRefresh).catch(() => []),
      ]);
      setAttemptsMap(map);
      setCodeSubmissions(codeSubs);
      setReviewsList(reviews);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAllData(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClassId, students.length]);

  const submissions = useMemo(() => {
    const rows = students.map((student) => ({
      student,
      attempts: attemptsMap[student.uid] ?? [],
    }));
    const flat = buildRecentStudentSubmissions(rows, 80);
    const q = searchTerm.trim().toLowerCase();
    return flat.filter((row) => {
      if (onlyNeedsReview) {
        const reviewed = reviewByTargetKey.has(`exam:${row.studentUid}:${row.attempt.id}`);
        if (reviewed) return false;
      }
      if (!q) return true;
      return (
        row.studentName.toLowerCase().includes(q) ||
        row.studentCode.toLowerCase().includes(q) ||
        row.attempt.examTitle.toLowerCase().includes(q)
      );
    });
  }, [students, attemptsMap, searchTerm, onlyNeedsReview, reviewByTargetKey]);

  const filteredCodeSubs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return codeSubmissions.filter((sub) => {
      if (onlyNeedsReview) {
        const reviewed = reviewByTargetKey.has(`code_lab:${sub.studentUid}:${sub.id}`);
        if (reviewed) return false;
      }
      if (!q) return true;
      return (
        sub.studentName.toLowerCase().includes(q) ||
        sub.studentCode.toLowerCase().includes(q) ||
        sub.exerciseTitle.toLowerCase().includes(q)
      );
    });
  }, [codeSubmissions, searchTerm, onlyNeedsReview, reviewByTargetKey]);

  const activeTarget =
    gradingTab === 'exams'
      ? selectedRow
        ? {
            targetType: 'exam' as const,
            attemptId: selectedRow.attempt.id,
            studentUid: selectedRow.studentUid,
            studentName: selectedRow.studentName,
            classId: selectedRow.classId,
            title: selectedRow.attempt.examTitle,
            scoreSummary: `${selectedRow.attempt.score.finalScore}/${selectedRow.attempt.score.maxScore} điểm (${selectedRow.attempt.score.accuracyPercent}%)`,
            isHighScore: selectedRow.attempt.score.accuracyPercent >= 80,
          }
        : null
      : selectedCodeSub
      ? {
          targetType: 'code_lab' as const,
          attemptId: selectedCodeSub.id,
          studentUid: selectedCodeSub.studentUid,
          studentName: selectedCodeSub.studentName,
          classId: selectedCodeSub.classId,
          title: `Code Lab: ${selectedCodeSub.exerciseTitle}`,
          scoreSummary: `${selectedCodeSub.passedChecks}/${selectedCodeSub.totalChecks} kiểm thử đạt`,
          isHighScore: selectedCodeSub.passed,
        }
      : null;

  const selectedParent = activeTarget
    ? parentByStudentUid.get(activeTarget.studentUid) ?? null
    : null;

  const existingReview = activeTarget
    ? reviewByTargetKey.get(
        `${activeTarget.targetType}:${activeTarget.studentUid}:${activeTarget.attemptId}`
      ) ?? null
    : null;

  const selectedWrongAnswers = useMemo(() => {
    if (gradingTab !== 'exams' || !selectedRow) return [];
    return (selectedRow.attempt.answers ?? []).filter((a) => !a.isCorrect);
  }, [gradingTab, selectedRow]);

  const handleInsertMistakeSummary = () => {
    if (!selectedRow || selectedWrongAnswers.length === 0) return;
    const subj =
      typeof selectedRow.attempt.examId === 'number'
        ? getSubjectByExamId(selectedRow.attempt.examId)
        : 'blockly';
    const topicLabels = Array.from(
      new Set(
        selectedWrongAnswers.map((a) => getTopicLabelForSubject(a.topic, subj))
      )
    ).slice(0, 3);
    const nums = selectedWrongAnswers
      .slice(0, 5)
      .map((a) => `Câu ${a.questionNumber}`)
      .join(', ');
    const snippet = `Con cần xem lại ${selectedWrongAnswers.length} câu (${nums}) tập trung ở chuyên đề: ${topicLabels.join(', ')}.`;
    setCommentText((prev) => (prev.trim() ? `${prev.trim()}\n${snippet}` : snippet));
  };

  const handleSendFeedback = async () => {
    if (!activeTarget) return;
    const clean = commentText.trim();
    if (!clean) {
      setStatusMsg({ type: 'err', text: 'Vui lòng nhập nội dung nhận xét trước khi gửi.' });
      return;
    }

    setSending(true);
    setStatusMsg(null);
    const sentTargets: string[] = [];
    const errors: string[] = [];
    let parentDelivered = false;
    let kudoDelivered = false;

    try {
      if (sendToParent && selectedParent) {
        const actorProfile: ChatParticipantProfile = {
          uid: currentUser.uid,
          fullName: currentUser.displayName,
          role: currentUser.role,
          accountCode: currentUser.accountCode || currentUser.studentCode || 'GV',
          avatarId: currentUser.avatarId,
          teacherUid: currentUser.teacherUid,
          classId: currentUser.classId,
        };
        const targetProfile: ChatParticipantProfile =
          chatDirectory.find((p) => p.uid === selectedParent.uid) ?? {
            uid: selectedParent.uid,
            fullName: selectedParent.displayName,
            role: 'parent',
            accountCode: selectedParent.accountCode || 'PH',
            avatarId: selectedParent.avatarId,
            linkedStudentUid: activeTarget.studentUid,
            classId: activeTarget.classId,
          };

        const fullMessage = `[Nhận xét "${activeTarget.title}" — ${activeTarget.studentName} (${activeTarget.scoreSummary})]\n${clean}`;
        const res = await sendDirectMessage({
          actor: actorProfile,
          target: targetProfile,
          allProfiles: chatDirectory,
          classes,
          text: fullMessage,
        });
        if (res.ok) {
          parentDelivered = true;
          sentTargets.push(`Phụ huynh ${selectedParent.displayName}`);
        } else {
          errors.push(`Gửi phụ huynh: ${res.errorVi}`);
        }
      }

      if (sendKudoToStudent) {
        const kudoRes = await sendStudentKudo({
          studentUid: activeTarget.studentUid,
          senderUid: currentUser.uid,
          senderName: currentUser.displayName,
          senderRole: currentUser.role,
          emoji: activeTarget.isHighScore ? '🌟' : '💪',
          message: clean.slice(0, 220),
        });
        if (kudoRes.ok) {
          kudoDelivered = true;
          sentTargets.push(`Học sinh ${activeTarget.studentName}`);
        } else {
          errors.push(`Gửi lời khen HS: ${kudoRes.errorVi}`);
        }
      }

      // Persist permanent attempt review history so it shows as "Đã nhận xét" and on Parent/Student screens
      const revRes = await saveAttemptReview({
        attemptId: activeTarget.attemptId,
        targetType: activeTarget.targetType,
        studentUid: activeTarget.studentUid,
        studentName: activeTarget.studentName,
        examTitle: activeTarget.title,
        teacherUid: currentUser.uid,
        teacherName: currentUser.displayName,
        comment: clean,
        sentToParent: parentDelivered,
        sentKudo: kudoDelivered,
      });
      if (revRes.ok) {
        setReviewsList((prev) => [
          revRes.review,
          ...prev.filter((item) => item.id !== revRes.review.id),
        ]);
        sentTargets.push('Lịch sử nhận xét');
      }

      if (sentTargets.length > 0) {
        setStatusMsg({
          type: 'ok',
          text: `Đã lưu & gửi nhận xét tới: ${sentTargets.join(' · ')}.`,
        });
        setCommentText('');
      } else if (errors.length > 0) {
        setStatusMsg({ type: 'err', text: errors.join(' | ') });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-5">
      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-0.5 text-xs font-bold text-amber-800">
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            Chấm bài thi &amp; Bài thực hành Code Lab
          </div>
          <h1 className="text-xl font-extrabold text-[#0B2242]">
            Chấm &amp; Nhận xét bài làm học sinh
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Theo dõi bài nào đã/chưa nhận xét, kiểm tra nhanh câu sai hoặc mã Code Lab và gửi nhận xét đồng bộ tới Phụ huynh &amp; Học sinh.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onOpenMessages && (
            <button
              type="button"
              onClick={onOpenMessages}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-[#0B2242] cursor-pointer"
            >
              <MessageSquare className="h-4 w-4 text-sky-600" aria-hidden="true" />
              Mở Hộp thư
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadAllData(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] hover:bg-[#13427A] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Tải lại bài nộp
          </button>
        </div>
      </section>

      {/* Mode Switch + Filter Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setGradingTab('exams');
                setStatusMsg(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                gradingTab === 'exams'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:text-[#0B2242]'
              }`}
            >
              <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              Bài thi ({submissions.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setGradingTab('code_lab');
                setStatusMsg(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                gradingTab === 'code_lab'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:text-[#0B2242]'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              Bài Code Lab ({filteredCodeSubs.length})
            </button>
          </div>

          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            aria-label="Lọc theo lớp"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#0B2242]"
          >
            <option value="ALL">Tất cả lớp ({students.length} HS)</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.classCode} — {c.className}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên HS, mã HS hoặc tên bài..."
              className="w-56 rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs sm:text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyNeedsReview}
            onChange={(e) => setOnlyNeedsReview(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-sky-600"
          />
          Chỉ hiện bài chưa nhận xét
        </label>
      </section>

      {/* Main Split: Submission List + Feedback Composer */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-100 px-4 py-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#0B2242]">
              {gradingTab === 'exams'
                ? `Bài thi gần đây (${submissions.length})`
                : `Bài thực hành Code Lab đã nộp (${filteredCodeSubs.length})`}
            </h2>
            {loading && <Loader2 className="h-4 w-4 animate-spin text-sky-600" />}
          </div>

          {gradingTab === 'exams' ? (
            submissions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {loading
                  ? 'Đang tải danh sách bài nộp của lớp...'
                  : 'Chưa có bài thi nào khớp bộ lọc.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[580px] overflow-y-auto">
                {submissions.map((row) => {
                  const isSelected = selectedRow?.attempt.id === row.attempt.id;
                  const hasParent = parentByStudentUid.has(row.studentUid);
                  const reviewed = reviewByTargetKey.has(
                    `exam:${row.studentUid}:${row.attempt.id}`
                  );
                  return (
                    <div
                      key={`${row.studentUid}_${row.attempt.id}`}
                      onClick={() => {
                        setSelectedRow(row);
                        setStatusMsg(null);
                      }}
                      className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:text-sm cursor-pointer transition-colors ${
                        isSelected ? 'bg-sky-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-[#0B2242]">{row.studentName}</span>
                          <span className="font-mono text-[11px] text-slate-500">
                            {row.studentCode}
                          </span>
                          {hasParent && (
                            <span className="rounded bg-teal-50 border border-teal-200 px-1.5 py-0 text-[10px] font-bold text-teal-800">
                              Có PH
                            </span>
                          )}
                          {reviewed && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0 text-[10px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                              Đã nhận xét
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-slate-700 truncate">
                          {row.attempt.examTitle}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {new Date(row.attempt.completedAt).toLocaleString('vi-VN')} ·{' '}
                          {formatDuration(row.attempt.durationSeconds)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="text-right">
                          <div className="font-mono text-sm font-extrabold text-[#0B2242] tabular-nums">
                            {row.attempt.score.accuracyPercent}%
                          </div>
                          <div
                            className={`text-[11px] font-semibold tabular-nums ${
                              row.wrongCount > 0 ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {row.wrongCount > 0 ? `${row.wrongCount} câu sai` : 'Đúng hết'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectAttempt(row.attempt);
                          }}
                          title="Xem chi tiết bài làm"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:text-sky-700 cursor-pointer"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : filteredCodeSubs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              {loading
                ? 'Đang tải bài nộp Code Lab...'
                : 'Chưa có bài thực hành Code Lab nào được học sinh nộp.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[580px] overflow-y-auto">
              {filteredCodeSubs.map((sub) => {
                const isSelected = selectedCodeSub?.id === sub.id;
                const reviewed = reviewByTargetKey.has(
                  `code_lab:${sub.studentUid}:${sub.id}`
                );
                return (
                  <div
                    key={sub.id}
                    onClick={() => {
                      setSelectedCodeSub(sub);
                      setStatusMsg(null);
                    }}
                    className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:text-sm cursor-pointer transition-colors ${
                      isSelected ? 'bg-sky-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-extrabold text-[#0B2242]">{sub.studentName}</span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {sub.studentCode}
                        </span>
                        <span className="rounded bg-sky-50 border border-sky-200 px-1.5 py-0 text-[10px] font-bold text-sky-800">
                          {SUBJECT_INFO[sub.subject].label}
                        </span>
                        {reviewed && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0 text-[10px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                            Đã nhận xét
                          </span>
                        )}
                      </div>
                      <div className="font-semibold text-slate-700 truncate">
                        {sub.exerciseTitle}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Nộp lúc {new Date(sub.updatedAt).toLocaleString('vi-VN')}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-lg border px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${
                        sub.passed
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {sub.passedChecks}/{sub.totalChecks} đạt
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Pane: Feedback & Direct Parent Messenger */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Send className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <h2 className="text-sm font-extrabold text-[#0B2242]">
              Viết nhận xét &amp; Gửi phụ huynh
            </h2>
          </div>

          {!activeTarget ? (
            <p className="rounded-xl bg-slate-50 p-5 text-center text-xs text-slate-500 leading-relaxed">
              Chọn một {gradingTab === 'exams' ? 'bài thi' : 'bài Code Lab'} bên trái để xem nhanh chi tiết và gửi nhận xét cho Phụ huynh / Học sinh.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-[#0B2242]">{activeTarget.studentName}</span>
                  <span className="font-mono font-bold text-sky-700 tabular-nums">
                    {activeTarget.scoreSummary}
                  </span>
                </div>
                <div className="text-slate-600">{activeTarget.title}</div>
                <div className="text-[11px] text-slate-500">
                  Phụ huynh liên kết:{' '}
                  <strong className="text-[#0B2242]">
                    {selectedParent
                      ? `${selectedParent.displayName} (${selectedParent.accountCode})`
                      : 'Chưa có tài khoản Phụ huynh liên kết'}
                  </strong>
                </div>
              </div>

              {/* Previously saved review banner */}
              {existingReview && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2 font-bold text-emerald-900">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      Nhận xét đã lưu ({existingReview.teacherName})
                    </span>
                    <span className="text-[10px] font-medium text-emerald-700">
                      {new Date(existingReview.updatedAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                    {existingReview.comment}
                  </p>
                </div>
              )}

              {/* Code Lab Snapshot Viewer */}
              {gradingTab === 'code_lab' && selectedCodeSub && (
                <div className="rounded-xl border border-slate-200 bg-slate-900 text-slate-100 p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-sky-300 font-bold">
                    <span>Lời giải Code Lab ({SUBJECT_INFO[selectedCodeSub.subject].label})</span>
                    <span className="font-mono">
                      {selectedCodeSub.passed ? 'PASS' : 'IN PROGRESS'}
                    </span>
                  </div>
                  <pre className="max-h-44 overflow-auto font-mono text-[11px] leading-relaxed text-slate-200 whitespace-pre-wrap break-all">
                    {selectedCodeSub.codeSnapshot.slice(0, 2000)}
                  </pre>
                </div>
              )}

              {/* Inline Wrong-Questions Quick Accordion (Exam Mode) */}
              {gradingTab === 'exams' && selectedWrongAnswers.length > 0 && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/40 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowMistakesPreview((p) => !p)}
                    aria-expanded={showMistakesPreview}
                    className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-bold text-rose-900 hover:bg-rose-50 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                      Tóm tắt câu làm sai ({selectedWrongAnswers.length} câu)
                    </span>
                    {showMistakesPreview ? (
                      <ChevronUp className="h-4 w-4 text-rose-600" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-rose-600" />
                    )}
                  </button>
                  {showMistakesPreview && (
                    <div className="border-t border-rose-200/70 bg-white px-3.5 py-2.5 space-y-2 max-h-48 overflow-y-auto">
                      {selectedWrongAnswers.slice(0, 8).map((ans) => {
                        const q = questionsMap?.get(ans.questionId);
                        const subj =
                          typeof ans.examId === 'number'
                            ? getSubjectByExamId(ans.examId)
                            : 'blockly';
                        return (
                          <div
                            key={`${ans.questionId}_${ans.questionNumber}`}
                            className="rounded-lg border border-slate-100 bg-slate-50/70 p-2 text-[11px] space-y-1"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="font-bold text-[#0B2242]">
                                Câu {ans.questionNumber} · {getTopicLabelForSubject(ans.topic, subj)}
                              </span>
                              <span className="font-mono text-[10px]">
                                <span className="text-rose-700 font-bold">
                                  HS: {ans.selectedOption ?? 'Bỏ trống'}
                                </span>{' '}
                                ·{' '}
                                <span className="text-emerald-700 font-bold">
                                  Đúng: {ans.correctOption}
                                </span>
                              </span>
                            </div>
                            {q?.prompt && (
                              <p className="text-slate-600 line-clamp-2 leading-snug">{q.prompt}</p>
                            )}
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        onClick={handleInsertMistakeSummary}
                        className="w-full rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 py-1.5 text-[11px] font-bold text-rose-800 transition-colors cursor-pointer"
                      >
                        + Chèn tóm tắt câu sai vào khung nhận xét
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-500">Mẫu nhận xét nhanh:</p>
                <div className="flex flex-col gap-1.5">
                  {QUICK_PARENT_TEMPLATES.map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCommentText(tpl)}
                      className="rounded-lg border border-slate-200 bg-white hover:bg-sky-50 hover:border-sky-200 px-2.5 py-1.5 text-left text-[11px] text-slate-700 transition-colors cursor-pointer"
                    >
                      {tpl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="teacher-grading-comment"
                  className="block text-xs font-bold text-[#0B2242]"
                >
                  Nội dung nhận xét
                </label>
                <textarea
                  id="teacher-grading-comment"
                  rows={4}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Nhập nhận xét chi tiết về bài làm, điểm mạnh và phần cần ôn thêm..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs sm:text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div className="space-y-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendToParent && Boolean(selectedParent)}
                    disabled={!selectedParent}
                    onChange={(e) => setSendToParent(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-sky-600"
                  />
                  <span className={selectedParent ? 'font-semibold text-slate-700' : 'text-slate-400'}>
                    Gửi tin nhắn trực tiếp tới Phụ huynh
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendKudoToStudent}
                    onChange={(e) => setSendKudoToStudent(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-sky-600"
                  />
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                    <Heart className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                    Đồng thời gửi Lời khen lên Trang chủ Học sinh
                  </span>
                </label>
              </div>

              {statusMsg && (
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    statusMsg.type === 'ok'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-rose-200 bg-rose-50 text-rose-800'
                  }`}
                >
                  {statusMsg.type === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                  <span>{statusMsg.text}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => void handleSendFeedback()}
                disabled={sending || !commentText.trim()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2242] hover:bg-[#13427A] disabled:opacity-50 px-4 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {sending ? 'Đang lưu & gửi...' : 'Lưu & Gửi nhận xét ngay'}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
