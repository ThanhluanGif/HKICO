import assert from 'node:assert/strict';
import test from 'node:test';
import { ExamAttempt } from '../types/exam';
import {
  buildDeterministicFallbackRoadmap,
  buildTelemetrySummaryForRoadmap,
  sanitizeRoadmapDraft,
  validateKnowledgeResourceInput,
  validateSaveRoadmapMeta,
} from './knowledgeRoadmapUtils';

test('validateKnowledgeResourceInput rejects invalid inputs and accepts clean payloads', () => {
  const shortTitle = validateKnowledgeResourceInput({
    title: 'A',
    subject: 'blockly',
    category: 'lesson_note',
    contentText: 'Nội dung đủ dài để kiểm tra xác thực.',
    scope: 'subject',
  });
  assert.equal(shortTitle.ok, false);

  const shortContent = validateKnowledgeResourceInput({
    title: 'Giáo án chuẩn',
    subject: 'scratch',
    category: 'exam_tip',
    contentText: 'Ngắn',
    scope: 'subject',
  });
  assert.equal(shortContent.ok, false);

  const missingClass = validateKnowledgeResourceInput({
    title: 'Phiếu bài tập tuần 1',
    subject: 'python',
    category: 'practice_sheet',
    contentText: 'Nội dung chi tiết hướng dẫn vòng lặp for trong Python 3.',
    scope: 'class',
    classId: '',
  });
  assert.equal(missingClass.ok, false);

  const badImg = validateKnowledgeResourceInput({
    title: 'Ghi chú có ảnh lỗi',
    subject: 'blockly',
    category: 'worked_example',
    contentText: 'Nội dung chi tiết về phép chia lấy dư trong Blockly.',
    scope: 'subject',
    diagramDataUrl: 'javascript:alert(1)',
  });
  assert.equal(badImg.ok, false);

  const valid = validateKnowledgeResourceInput({
    title: '  Bẫy vòng lặp Scratch HKICO  ',
    subject: 'scratch',
    category: 'exam_tip',
    contentText: 'Lưu ý sự khác biệt giữa repeat until và repeat số lần cố định.',
    scope: 'class',
    classId: 'scratch-001',
    classCode: 'scratch-001',
    topics: ['loops', 'logic', 'loops'],
    diagramDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.title, 'Bẫy vòng lặp Scratch HKICO');
    assert.equal(valid.value.classId, 'SCRATCH-001');
    assert.deepEqual(valid.value.topics, ['loops', 'logic']);
    assert.ok(valid.value.summary.length > 0);
  }
});

test('buildTelemetrySummaryForRoadmap aggregates real attempt accuracy and weak topics by subject', () => {
  const attempts: ExamAttempt[] = [
    {
      id: 'att_1',
      examId: 101, // scratch
      examTitle: 'Scratch Đề 1',
      mode: 'mock',
      studentName: 'Minh An',
      studentSchool: 'TH Thực Nghiệm',
      startedAt: '2026-03-01T08:00:00.000Z',
      completedAt: '2026-03-01T08:30:00.000Z',
      durationSeconds: 1800,
      timeLimitSeconds: 2400,
      timedOut: false,
      score: {
        correctCount: 12,
        wrongCount: 4,
        skippedCount: 0,
        totalQuestions: 16,
        basePoints: 16,
        correctPointsTotal: 24,
        wrongPenaltyTotal: 4,
        finalScore: 36,
        maxScore: 48,
        accuracyPercent: 75,
        predictedAward: 'Huy chương Bạc',
      },
      answers: [
        {
          questionId: 'sc1-q1',
          examId: 101,
          questionNumber: 1,
          topic: 'loops',
          selectedOption: 'A',
          correctOption: 'B',
          isCorrect: false,
          isSkipped: false,
        },
        {
          questionId: 'sc1-q2',
          examId: 101,
          questionNumber: 2,
          topic: 'loops',
          selectedOption: 'C',
          correctOption: 'D',
          isCorrect: false,
          isSkipped: false,
        },
        {
          questionId: 'sc1-q3',
          examId: 101,
          questionNumber: 3,
          topic: 'variables',
          selectedOption: 'A',
          correctOption: 'A',
          isCorrect: true,
          isSkipped: false,
        },
        {
          questionId: 'sc1-q4',
          examId: 101,
          questionNumber: 4,
          topic: 'variables',
          selectedOption: 'B',
          correctOption: 'B',
          isCorrect: true,
          isSkipped: false,
        },
      ],
    },
  ];

  const summary = buildTelemetrySummaryForRoadmap({
    subject: 'scratch',
    attempts,
    studentCountAnalyzed: 1,
  });

  assert.equal(summary.totalAttempts, 1);
  assert.equal(summary.averageAccuracyPercent, 75);
  assert.ok(summary.weakTopics.includes('loops'));
  assert.equal(summary.strongTopicDetails[0]?.topic, 'variables');

  const pythonEmpty = buildTelemetrySummaryForRoadmap({
    subject: 'python',
    attempts,
    studentCountAnalyzed: 1,
  });
  assert.equal(pythonEmpty.totalAttempts, 0);
});

test('sanitizeRoadmapDraft normalizes malformed AI output into firestore-safe structure', () => {
  const sanitized = sanitizeRoadmapDraft(
    {
      title: '   ',
      summaryVi: 'Tóm tắt ngắn gọn',
      weakTopics: ['loops', 'unknown_topic_xyz'],
      weeks: [
        {
          weekNumber: 99,
          title: 'Tuần bứt tốc',
          objective: 'Sửa triệt để lỗi vòng lặp',
          focusTopics: ['loops', 'invalid'],
          recommendedResources: ['Giáo án vòng lặp'],
          practiceDrill: {
            blueprintId: 'invalid_bp',
            difficultyPreset: 'ultra_bad',
            topics: ['loops'],
            note: 'Làm 10 câu phản xạ',
          },
          teacherActionNote: 'Chữa bài trên lớp',
        },
      ],
    },
    {
      targetLabel: 'Lớp BLK-01',
      subject: 'blockly',
      durationWeeks: 4,
      fallbackWeakTopics: ['logic'],
    }
  );

  assert.ok(sanitized.title.includes('Lớp BLK-01'));
  assert.deepEqual(sanitized.weakTopics, ['loops']);
  assert.equal(sanitized.weeks.length, 1);
  assert.equal(sanitized.weeks[0].weekNumber, 12);
  assert.equal(sanitized.weeks[0].practiceDrill.blueprintId, 'quick_reflex');
  assert.equal(sanitized.weeks[0].practiceDrill.difficultyPreset, 'standard');

  const metaCheck = validateSaveRoadmapMeta({
    targetType: 'student',
    classId: '',
    studentAccountId: '',
    subject: 'blockly',
    title: sanitized.title,
    weeks: sanitized.weeks,
  });
  assert.equal(metaCheck.ok, false);
});

test('buildDeterministicFallbackRoadmap integrates teacher resources and telemetry for class & student targets', () => {
  const draft = buildDeterministicFallbackRoadmap({
    subject: 'scratch',
    targetType: 'student',
    targetName: 'Nguyễn Minh An (HS001)',
    goal: 'Huy chương Vàng Chung kết',
    durationWeeks: 4,
    customInstructions: 'Ôn kỹ bài tập chuỗi và repeat until',
    telemetry: {
      totalAttempts: 3,
      studentCountAnalyzed: 1,
      averageAccuracyPercent: 68,
      averageScorePercent: 64,
      weakTopics: ['text', 'loops'],
      weakTopicDetails: [
        { topic: 'text', label: 'Chuỗi & Ký tự', accuracyPercent: 50, attempted: 6, wrong: 3 },
      ],
      strongTopicDetails: [
        { topic: 'variables', label: 'Biến số', accuracyPercent: 90, attempted: 10 },
      ],
      recentAttemptsBrief: [],
    },
    selectedResources: [
      {
        id: 'res_1',
        title: 'Giáo án Chuỗi & Repeat Until HKICO',
        topics: ['text', 'loops'],
        summary: 'Tổng hợp bẫy letter of và length of trong Scratch 3.',
      },
    ],
  });

  assert.equal(draft.weeks.length, 4);
  assert.equal(draft.generatedByModel, 'hkico-resource-synthesizer');
  assert.ok(draft.summaryVi.includes('Giáo án Chuỗi & Repeat Until HKICO'));
  assert.ok(draft.weeks[0].recommendedResources.includes('Giáo án Chuỗi & Repeat Until HKICO'));
  assert.equal(draft.weeks[3].practiceDrill.difficultyPreset, 'hardcore');
});
