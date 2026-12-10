import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ActiveExamSession, ExamPaper, UserAccountDoc } from '../types/exam';
import type { SpacedReviewSummary } from '../utils/spacedReview';
import { StudentHomeView } from './StudentHomeView';

const mockStudent: UserAccountDoc = {
  uid: 'stu-test-1',
  email: 'hs001@hkico.local',
  displayName: 'Nguyễn Minh An',
  school: 'Tiểu học SteamLab',
  grade: 'Lớp 3',
  targetAward: 'Gold',
  accountCode: 'HS-001',
  studentCode: 'HS-001',
  accountId: 'stu-test-1',
  role: 'student',
  status: 'active',
  preferredSubject: 'scratch',
  allowedSubjects: ['scratch'],
  reminderSettings: {
    enabled: true,
    timeOfDay: '19:30',
    daysOfWeek: [1, 2, 3, 4, 5],
    dailyQuestionGoal: 20,
    soundAlert: true,
    browserNotifications: false,
    focusWeakTopicReminder: true,
    lastDismissedDate: null,
  },
};

const emptySpaced: SpacedReviewSummary = {
  dueItems: [],
  upcomingItems: [],
  totalPendingCount: 0,
  masteredCount: 0,
  skippedFlaggedCount: 0,
};

const mockExam: ExamPaper = {
  id: 101,
  subject: 'scratch',
  title: 'Đề Scratch số 1',
  subtitle: 'Đề luyện Scratch cơ bản',
  yearLabel: '2024',
  roundType: 'preliminary',
  durationMinutes: 45,
  questionCount: 20,
  basePoints: 0,
  correctPoints: 2,
  wrongPenalty: 0,
  maxScore: 40,
  pdfStartPage: 1,
  questions: [],
};

describe('StudentHomeView', () => {
  it('shows active unfinished session CTA first and calls onResumeSession on 1-click', () => {
    const onResumeSession = vi.fn();
    const activeSession: ActiveExamSession = {
      examId: 101,
      examTitle: 'Đề Scratch số 1 (đang làm dở)',
      mode: 'mock',
      questionIds: ['s1-q1'],
      currentIndex: 0,
      answers: {},
      checkedInPractice: {},
      flaggedIds: [],
      startedAt: '2026-12-10T01:00:00Z',
      remainingSeconds: 1800,
      totalLimitSeconds: 2700,
    };

    render(
      <StudentHomeView
        currentUser={mockStudent}
        selectedSubject="scratch"
        allowedSubjects={['scratch']}
        onSelectSubject={vi.fn()}
        exams={[mockExam]}
        attempts={[]}
        activeSession={activeSession}
        myClass={null}
        assignedExams={[]}
        spacedReview={emptySpaced}
        kudos={[]}
        onResumeSession={onResumeSession}
        onDiscardSession={vi.fn()}
        onStartExam={vi.fn()}
        onStartAssignedExam={vi.fn()}
        onStartSpacedReview={vi.fn()}
        onNavigateTab={vi.fn()}
      />
    );

    expect(screen.getByText('Đề Scratch số 1 (đang làm dở)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục bài thi/i }));
    expect(onResumeSession).toHaveBeenCalledTimes(1);
  });

  it('launches spaced review when no active session or assignment exists', () => {
    const onStartSpacedReview = vi.fn();
    const dueSpaced: SpacedReviewSummary = {
      ...emptySpaced,
      dueItems: [
        {
          questionId: 's1-q3',
          topic: 'loops',
          stageDays: 1,
          wrongCount: 2,
          lastAnsweredAt: '2026-12-08T00:00:00Z',
          dueAt: '2026-12-09T00:00:00Z',
          dueAtMs: Date.parse('2026-12-09T00:00:00Z'),
          isDueNow: true,
        },
      ],
      totalPendingCount: 1,
    };

    render(
      <StudentHomeView
        currentUser={mockStudent}
        selectedSubject="scratch"
        allowedSubjects={['scratch']}
        onSelectSubject={vi.fn()}
        exams={[mockExam]}
        attempts={[]}
        activeSession={null}
        myClass={null}
        assignedExams={[]}
        spacedReview={dueSpaced}
        kudos={[]}
        onResumeSession={vi.fn()}
        onDiscardSession={vi.fn()}
        onStartExam={vi.fn()}
        onStartAssignedExam={vi.fn()}
        onStartSpacedReview={onStartSpacedReview}
        onNavigateTab={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Ôn ngay câu sai/i }));
    expect(onStartSpacedReview).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Nhiệm vụ ngày hôm nay/i)).toBeInTheDocument();
  });
});
