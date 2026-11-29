import {
  ExamAttempt,
  LeaderboardEntry,
  ReminderSettings,
  StudentProfile,
} from '../types/exam';
import { ALL_EXAMS } from './exams';
import { buildAnswerRecords, calculateHkicoScore } from '../utils/scoring';

export const DEFAULT_PROFILE: StudentProfile = {
  name: 'Nguyễn Minh Quân',
  school: 'THCS FPT Cầu Giấy, Hà Nội',
  grade: 'Lớp 6',
  targetAward: 'Huy chương Vàng Vòng Chung kết QG',
};

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: true,
  timeOfDay: '19:30',
  daysOfWeek: [1, 2, 3, 4, 5, 6],
  dailyQuestionGoal: 20,
  soundAlert: true,
  browserNotifications: false,
  focusWeakTopicReminder: true,
  lastDismissedDate: null,
};

export const SEED_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'lb-1',
    studentName: 'Phạm Vũ Duy Khoa',
    school: 'PTLC Vinschool Times City, Hà Nội',
    examId: 6,
    examTitle: 'Đề số 6 (Chung kết QG 2021–2022)',
    mode: 'mock',
    score: 95,
    maxScore: 100,
    accuracyPercent: 95,
    durationSeconds: 1940,
    completedAt: '2026-11-24T09:15:00.000Z',
  },
  {
    id: 'lb-2',
    studentName: 'Trần Khánh Linh',
    school: 'THCS Chu Văn An Long Biên, Hà Nội',
    examId: 6,
    examTitle: 'Đề số 6 (Chung kết QG 2021–2022)',
    mode: 'mock',
    score: 90,
    maxScore: 100,
    accuracyPercent: 90,
    durationSeconds: 2110,
    completedAt: '2026-11-25T14:20:00.000Z',
  },
  {
    id: 'lb-3',
    studentName: 'Lê Hoàng Nam',
    school: 'TH, THCS, THPT Sky-Line, Đà Nẵng',
    examId: 1,
    examTitle: 'Đề số 1',
    mode: 'mock',
    score: 90,
    maxScore: 100,
    accuracyPercent: 90,
    durationSeconds: 1850,
    completedAt: '2026-11-26T16:40:00.000Z',
  },
  {
    id: 'lb-4',
    studentName: 'Vũ Gia Bảo',
    school: 'TH & THCS FPT Cầu Giấy, Hà Nội',
    examId: 5,
    examTitle: 'Đề số 5 (Vòng loại QG 2021–2022)',
    mode: 'mock',
    score: 45,
    maxScore: 48,
    accuracyPercent: 94,
    durationSeconds: 1420,
    completedAt: '2026-11-26T08:10:00.000Z',
  },
  {
    id: 'lb-5',
    studentName: 'Đặng Thảo My',
    school: 'Vinschool Gardenia, Hà Nội',
    examId: 8,
    examTitle: 'Đề số 8 (Chung kết QG 2020–2021)',
    mode: 'mock',
    score: 85,
    maxScore: 100,
    accuracyPercent: 85,
    durationSeconds: 2490,
    completedAt: '2026-11-25T19:05:00.000Z',
  },
  {
    id: 'lb-6',
    studentName: 'Nguyễn Đức Thịnh',
    school: 'Học viện Công nghệ VNNext, TP.HCM',
    examId: 2,
    examTitle: 'Đề số 2',
    mode: 'mock',
    score: 80,
    maxScore: 100,
    accuracyPercent: 80,
    durationSeconds: 2010,
    completedAt: '2026-11-27T10:30:00.000Z',
  },
  {
    id: 'lb-7',
    studentName: 'Hoàng Minh Châu',
    school: 'TH-THCS Pascal, Hà Nội',
    examId: 7,
    examTitle: 'Đề số 7 (Vòng loại QG 2020–2021)',
    mode: 'mock',
    score: 54,
    maxScore: 60,
    accuracyPercent: 90,
    durationSeconds: 1680,
    completedAt: '2026-11-27T13:50:00.000Z',
  },
  {
    id: 'lb-8',
    studentName: 'Bùi Quang Huy',
    school: 'TH-THCS Tesla, TP.HCM',
    examId: 9,
    examTitle: 'Đề số 9 (Chung kết QG 2019–2020)',
    mode: 'mock',
    score: 75,
    maxScore: 100,
    accuracyPercent: 75,
    durationSeconds: 2630,
    completedAt: '2026-11-26T20:15:00.000Z',
  },
];

function createSeedAttempt(
  examId: number,
  wrongQuestionNumbers: number[],
  skippedQuestionNumbers: number[],
  daysAgo: number,
  durationSeconds: number,
  mode: 'mock' | 'practice'
): ExamAttempt {
  const exam = ALL_EXAMS.find((e) => e.id === examId)!;
  const selectedAnswers: Record<string, string | null> = {};
  for (const q of exam.questions) {
    if (skippedQuestionNumbers.includes(q.number)) {
      selectedAnswers[q.id] = null;
    } else if (wrongQuestionNumbers.includes(q.number)) {
      const wrongAlt = q.options.find((o) => o.letter !== q.correctAnswer)?.letter ?? 'E';
      selectedAnswers[q.id] = wrongAlt;
    } else {
      selectedAnswers[q.id] = q.correctAnswer;
    }
  }

  const score = calculateHkicoScore(exam.questions, selectedAnswers, {
    correctPoints: exam.correctPoints,
    wrongPenalty: exam.wrongPenalty,
    basePoints: exam.basePoints,
    roundType: exam.roundType,
  });

  const answers = buildAnswerRecords(exam.questions, selectedAnswers);
  const completedDate = new Date();
  completedDate.setDate(completedDate.getDate() - daysAgo);
  completedDate.setHours(18, 20, 0, 0);
  const startedDate = new Date(completedDate.getTime() - durationSeconds * 1000);

  return {
    id: `seed-att-${examId}-${daysAgo}`,
    examId: exam.id,
    examTitle: exam.title,
    mode,
    studentName: DEFAULT_PROFILE.name,
    studentSchool: DEFAULT_PROFILE.school,
    startedAt: startedDate.toISOString(),
    completedAt: completedDate.toISOString(),
    durationSeconds,
    timeLimitSeconds: mode === 'mock' ? exam.durationMinutes * 60 : null,
    timedOut: false,
    score,
    answers,
  };
}

export const SEED_ATTEMPTS: ExamAttempt[] = [
  createSeedAttempt(5, [8, 13, 14], [15], 1, 1620, 'mock'),
  createSeedAttempt(1, [6, 8, 9, 15, 16, 20], [17], 2, 2340, 'practice'),
];
