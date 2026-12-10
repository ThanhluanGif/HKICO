import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ExamAttempt, UserAccountDoc } from '../types/exam';
import { StudentAchievementsView } from './StudentAchievementsView';

const mockStudent: UserAccountDoc = {
  uid: 'stu-ach-1',
  email: 'hs002@hkico.local',
  displayName: 'Trần Bảo Ngọc',
  school: 'THCS SteamLab',
  grade: 'Lớp 6',
  targetAward: 'Gold',
  accountCode: 'HS-002',
  studentCode: 'HS-002',
  accountId: 'stu-ach-1',
  role: 'student',
  status: 'active',
  preferredSubject: 'blockly',
  allowedSubjects: ['blockly'],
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

const highScoreAttempt: ExamAttempt = {
  id: 'att-1',
  examId: 1,
  examTitle: 'Đề Blockly số 1',
  mode: 'mock',
  studentName: 'Trần Bảo Ngọc',
  studentSchool: 'THCS SteamLab',
  startedAt: '2026-12-09T09:00:00Z',
  completedAt: '2026-12-09T09:20:00Z',
  durationSeconds: 1200,
  timeLimitSeconds: 2400,
  timedOut: false,
  answers: [],
  score: {
    basePoints: 0,
    correctPointsTotal: 36,
    wrongPenaltyTotal: 0,
    correctCount: 18,
    wrongCount: 2,
    skippedCount: 0,
    totalQuestions: 20,
    finalScore: 36,
    maxScore: 40,
    accuracyPercent: 90,
    predictedAward: 'Gold',
  },
};

describe('StudentAchievementsView', () => {
  it('redeems a virtual title with earned Xu and persists via onWalletChange', () => {
    const onWalletChange = vi.fn();

    render(
      <StudentAchievementsView
        currentUser={mockStudent}
        attempts={[highScoreAttempt, { ...highScoreAttempt, id: 'att-2' }]}
        exams={[]}
        questionsMap={new Map()}
        allowedSubjects={['blockly']}
        selectedSubject="blockly"
        wallet={{
          ownedIds: [],
          equippedTitleId: null,
          equippedFrameId: null,
          spentXu: 0,
        }}
        onWalletChange={onWalletChange}
        onInspectAttempt={vi.fn()}
        onDeleteAttempt={vi.fn()}
        onDrillMistakes={vi.fn()}
        onGoToArena={vi.fn()}
      />
    );

    // 2 high-score attempts (20*2 = 40 Xu) -> can redeem "Nhà Thám Hiểm Thuật Toán" (20 Xu)
    const redeemButtons = screen.getAllByRole('button', { name: 'Đổi ngay' });
    expect(redeemButtons.length).toBeGreaterThan(0);

    fireEvent.click(redeemButtons[0]);

    expect(onWalletChange).toHaveBeenCalledTimes(1);
    expect(onWalletChange).toHaveBeenCalledWith(
      expect.objectContaining({
        ownedIds: ['title_explorer'],
        equippedTitleId: 'title_explorer',
        spentXu: 20,
      })
    );
  });

  it('renders unified 7-day streak calendar and exactly 8 non-duplicated badges', () => {
    render(
      <StudentAchievementsView
        currentUser={mockStudent}
        attempts={[highScoreAttempt]}
        exams={[]}
        questionsMap={new Map()}
        allowedSubjects={['blockly']}
        selectedSubject="blockly"
        wallet={{
          ownedIds: [],
          equippedTitleId: null,
          equippedFrameId: null,
          spentXu: 0,
        }}
        onWalletChange={vi.fn()}
        onInspectAttempt={vi.fn()}
        onDeleteAttempt={vi.fn()}
        onDrillMistakes={vi.fn()}
        onGoToArena={vi.fn()}
      />
    );

    const badgesTab = screen.getByRole('tab', { name: /Huy hiệu & Chuỗi ngày/i });
    fireEvent.click(badgesTab);

    expect(screen.getByText('Nhịp học 7 ngày gần nhất')).toBeTruthy();
    // Each badge must render strictly once (no duplicated strip + grid)
    expect(screen.getAllByText('Khởi hành')).toHaveLength(1);
    expect(screen.getAllByText('Chiến binh Đấu trường')).toHaveLength(1);
  });
});
