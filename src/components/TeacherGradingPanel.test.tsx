import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ExamAttempt, Question, UserAccountDoc } from '../types/exam';

const mockAttempt: ExamAttempt = {
  id: 'att-grade-1',
  examId: 1,
  examTitle: 'Đề Blockly số 1',
  mode: 'mock',
  studentName: 'Đặng Bảo Sơn',
  studentSchool: 'THCS SteamLab',
  startedAt: '2026-12-09T10:00:00Z',
  completedAt: '2026-12-09T10:25:00Z',
  durationSeconds: 1500,
  timeLimitSeconds: 2400,
  timedOut: false,
  answers: [
    {
      questionId: 'e1-q4',
      examId: 1,
      questionNumber: 4,
      topic: 'loops',
      selectedOption: 'C',
      correctOption: 'A',
      isCorrect: false,
      isSkipped: false,
    },
  ],
  score: {
    basePoints: 0,
    correctPointsTotal: 38,
    wrongPenaltyTotal: 0,
    correctCount: 19,
    wrongCount: 1,
    skippedCount: 0,
    totalQuestions: 20,
    finalScore: 38,
    maxScore: 40,
    accuracyPercent: 95,
    predictedAward: 'Gold',
  },
};

vi.mock('../services/accountService', () => ({
  loadStudentsAttemptsBatch: vi.fn(async () => ({
    'stu-son': [mockAttempt],
  })),
}));

vi.mock('../services/messagingService', () => ({
  sendDirectMessage: vi.fn(async () => ({ ok: true, threadId: 't1' })),
}));

vi.mock('../services/kudosService', () => ({
  sendStudentKudo: vi.fn(async () => ({ ok: true })),
}));

vi.mock('../services/sprint3Service', () => ({
  fetchCodingLabSubmissionsForStudents: vi.fn(async () => []),
  fetchAttemptReviewsForStudents: vi.fn(async () => []),
  saveAttemptReview: vi.fn(async () => ({ ok: true })),
}));

import { TeacherGradingPanel } from './TeacherGradingPanel';

const teacherUser: UserAccountDoc = {
  uid: 'gv-1',
  email: 'gv001@hkico.local',
  displayName: 'Thầy Thành Luân',
  school: 'SteamLab TL',
  grade: '',
  targetAward: '',
  accountCode: 'GV-001',
  studentCode: 'GV-001',
  accountId: 'gv-1',
  role: 'teacher',
  status: 'active',
  reminderSettings: {
    enabled: false,
    timeOfDay: '19:30',
    daysOfWeek: [1],
    dailyQuestionGoal: 20,
    soundAlert: false,
    browserNotifications: false,
    focusWeakTopicReminder: false,
    lastDismissedDate: null,
  },
};

const studentUser: UserAccountDoc = {
  ...teacherUser,
  uid: 'stu-son',
  displayName: 'Đặng Bảo Sơn',
  accountCode: 'TE-001',
  studentCode: 'TE-001',
  accountId: 'stu-son',
  role: 'student',
  classId: 'cls-1',
};

describe('TeacherGradingPanel', () => {
  it('shows inline wrong-question preview and inserts summary into feedback box', async () => {
    const qMap = new Map<string, Question>([
      [
        'e1-q4',
        {
          id: 'e1-q4',
          examId: 1,
          number: 4,
          topic: 'loops',
          difficulty: 'intermediate',
          prompt: 'Vòng lặp lặp lại bao nhiêu bước?',
          options: [],
          correctAnswer: 'A',
          explanationVi: '...',
          commonMistakeVi: '...',
        },
      ],
    ]);

    render(
      <TeacherGradingPanel
        currentUser={teacherUser}
        users={[teacherUser, studentUser]}
        classes={[]}
        chatDirectory={[]}
        questionsMap={qMap}
        onInspectAttempt={vi.fn()}
      />
    );

    const rowTitle = await waitFor(() => screen.getByText('Đề Blockly số 1'));
    fireEvent.click(rowTitle);

    expect(screen.getByText(/Tóm tắt câu làm sai \(1 câu\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Vòng lặp lặp lại bao nhiêu bước\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Chèn tóm tắt câu sai/i }));
    const textarea = screen.getByLabelText(/Nội dung nhận xét/i) as HTMLTextAreaElement;
    expect(textarea.value).toContain('Câu 4');
  });
});
