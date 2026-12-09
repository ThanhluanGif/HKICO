import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { UserAccountDoc } from '../types/exam';
import { ParentDashboardView } from './ParentDashboardView';

const makeChild = (uid: string, name: string, code: string): UserAccountDoc => ({
  uid,
  email: `${code.toLowerCase()}@hkico.local`,
  displayName: name,
  school: 'SteamLab TL',
  grade: 'Lớp 5',
  targetAward: 'Gold',
  accountCode: code,
  studentCode: code,
  accountId: uid,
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
});

describe('ParentDashboardView', () => {
  it('renders multi-child switcher and invokes onSelectChild when switching children', () => {
    const childA = makeChild('stu-a', 'Bé Minh Khôi', 'HS-101');
    const childB = makeChild('stu-b', 'Bé Gia Hân', 'HS-102');
    const onSelectChild = vi.fn();

    render(
      <ParentDashboardView
        section="overview"
        parentUid="par-1"
        parentName="Chị Thanh Hương"
        linkedStudent={childA}
        linkedChildren={[childA, childB]}
        onSelectChild={onSelectChild}
        studentClass={null}
        attempts={[]}
        assignedExams={[]}
        exams={[]}
        onRefresh={vi.fn()}
      />
    );

    expect(screen.getByText(/Tổng quan học tập của Bé Minh Khôi/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Bé Gia Hân \(HS-102\)/i }));
    expect(onSelectChild).toHaveBeenCalledWith('stu-b');
  });

  it('saves parent study reminder preference on schedule section', () => {
    const childA = makeChild('stu-a', 'Bé Minh Khôi', 'HS-101');
    const onSaveReminderPref = vi.fn();

    render(
      <ParentDashboardView
        section="schedule"
        parentUid="par-1"
        parentName="Chị Thanh Hương"
        linkedStudent={childA}
        linkedChildren={[childA]}
        studentClass={null}
        attempts={[]}
        assignedExams={[]}
        exams={[]}
        reminderPref={{
          dailyStudyTime: '19:30',
          notifyOnMissedDay: true,
          notifyBeforeDueExam: true,
        }}
        onSaveReminderPref={onSaveReminderPref}
        onRefresh={vi.fn()}
      />
    );

    const checkbox = screen.getByLabelText(/Nhắc giữ chuỗi ngày/i);
    fireEvent.click(checkbox);
    expect(onSaveReminderPref).toHaveBeenCalledWith({
      dailyStudyTime: '19:30',
      notifyOnMissedDay: false,
      notifyBeforeDueExam: true,
    });
  });
});
