import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeExamSplitPlan,
  getRecommendedDurationMinutes,
  HKICO_STANDARD_DURATION_MINUTES,
  HKICO_STANDARD_QUESTIONS_PER_EXAM,
  sliceExtractedTextForPart,
} from './docQuizBatchPlan';

describe('docQuizBatchPlan', () => {
  it('splits 100 questions into 5 HKICO standard exams (20 Qs · 60 min each) across PDF pages', () => {
    const plan = computeExamSplitPlan({
      baseTitle: 'HKICO Blockly Practice 100',
      totalTargetQuestions: 100,
      questionsPerExam: HKICO_STANDARD_QUESTIONS_PER_EXAM,
      startPage: 2,
      endPage: 51,
      totalPages: 51,
    });

    assert.equal(plan.length, 5);
    assert.equal(plan.reduce((sum, p) => sum + p.questionCount, 0), 100);
    for (const item of plan) {
      assert.equal(item.questionCount, 20);
      assert.equal(item.durationMinutes, HKICO_STANDARD_DURATION_MINUTES);
    }
    assert.equal(plan[0].startPage, 2);
    assert.equal(plan[0].endPage, 11);
    assert.equal(plan[4].endPage, 51);
    assert.match(plan[0].suggestedTitle, /Đề 1\/5 \(Câu 1–20 · Trang 2–11\)/);
  });

  it('splits 200 questions into 10 HKICO standard exams (20 Qs each) and 50 questions into 20+20+10', () => {
    const plan200 = computeExamSplitPlan({
      baseTitle: 'Bộ đề 200 câu Python',
      totalTargetQuestions: 200,
      questionsPerExam: 20,
      startPage: 1,
      endPage: 80,
      totalPages: 80,
    });
    assert.equal(plan200.length, 10);
    assert.equal(plan200.reduce((sum, p) => sum + p.questionCount, 0), 200);
    assert.equal(plan200[9].questionRangeLabel, 'Câu 181–200');

    const plan50 = computeExamSplitPlan({
      baseTitle: 'Blockly Vol.3',
      totalTargetQuestions: 50,
      questionsPerExam: 20,
      startPage: 2,
      endPage: 26,
      totalPages: 26,
    });
    assert.equal(plan50.length, 3);
    assert.deepEqual(
      plan50.map((p) => p.questionCount),
      [20, 20, 10]
    );
    assert.deepEqual(
      plan50.map((p) => p.durationMinutes),
      [60, 60, 20]
    );
  });

  it('returns 60 minutes for 20-question standard exams and proportional time for quick quizzes', () => {
    assert.equal(getRecommendedDurationMinutes(20), 60);
    assert.equal(getRecommendedDurationMinutes(10), 20);
    assert.equal(getRecommendedDurationMinutes(5), 10);
  });

  it('slices extracted PDF text strictly by [Trang N] markers when available and evenly otherwise', () => {
    const pagedText = [
      '[Trang 1] Bìa sách và mục lục',
      '[Trang 2] Câu 101 vòng lặp',
      '[Trang 3] Câu 105 biến số',
      '[Trang 4] Câu 110 danh sách',
    ].join('\n\n');

    const slice = sliceExtractedTextForPart({
      fullText: pagedText,
      partIndex: 1,
      totalParts: 2,
      startPage: 2,
      endPage: 3,
    });
    assert.match(slice, /Trang 2/);
    assert.match(slice, /Trang 3/);
    assert.doesNotMatch(slice, /Trang 1/);
    assert.doesNotMatch(slice, /Trang 4/);

    const plainText = 'A'.repeat(300) + 'B'.repeat(300);
    const part2 = sliceExtractedTextForPart({
      fullText: plainText,
      partIndex: 2,
      totalParts: 2,
    });
    assert.ok(part2.startsWith('B'));
  });
});
