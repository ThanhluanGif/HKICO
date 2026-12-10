import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { ActiveExamSession, ExamAttempt, SUBJECT_INFO } from '../types/exam';
import {
  buildCompletedQuestionLookup,
  getTrainedKnowledgeStats,
  resolveQuestionQueryFromKnowledgeBase,
} from './chatbotKnowledge';
import { generateLocalTutorReply } from './localTutorEngine';

describe('HKICO Trained 742-Question Knowledge Base & Unattempted Lock', () => {
  it('indexes all 38 exams and 742 official HKICO questions across Scratch, Blockly, and Python', () => {
    const stats = getTrainedKnowledgeStats();
    assert.equal(stats.totalExams, 38);
    assert.equal(stats.totalQuestions, 742);
    assert.equal(stats.bySubject.scratch, 240);
    assert.equal(stats.bySubject.blockly, 326);
    assert.equal(stats.bySubject.python, 176);
  });

  it('buildCompletedQuestionLookup includes answered submitted/checked questions and strictly excludes skipped or mock-in-progress questions', () => {
    const attempts: ExamAttempt[] = [
      {
        id: 'att_1',
        examId: 1,
        examTitle: 'Đề số 1',
        mode: 'practice',
        studentName: 'Minh An',
        studentSchool: 'THCS Cầu Giấy',
        startedAt: '2026-01-01T00:00:00Z',
        completedAt: '2026-01-01T00:30:00Z',
        durationSeconds: 1800,
        timeLimitSeconds: null,
        timedOut: false,
        score: {
          correctCount: 1,
          wrongCount: 1,
          skippedCount: 1,
          totalQuestions: 3,
          basePoints: 20,
          correctPointsTotal: 4,
          wrongPenaltyTotal: 1,
          finalScore: 23,
          maxScore: 100,
          accuracyPercent: 33,
          predictedAward: 'Tham gia',
        },
        answers: [
          {
            questionId: 'e1-q1',
            examId: 1,
            questionNumber: 1,
            topic: 'blockly_core',
            selectedOption: 'A',
            correctOption: 'C',
            isCorrect: false,
            isSkipped: false,
          },
          {
            questionId: 'e1-q2',
            examId: 1,
            questionNumber: 2,
            topic: 'blockly_core',
            selectedOption: null,
            correctOption: 'A',
            isCorrect: false,
            isSkipped: true,
          },
          {
            questionId: 'e1-q3',
            examId: 1,
            questionNumber: 3,
            topic: 'loops',
            selectedOption: 'B',
            correctOption: 'B',
            isCorrect: true,
            isSkipped: false,
          },
        ],
      },
    ];

    const practiceSession: ActiveExamSession = {
      examId: 2,
      examTitle: 'Đề số 2',
      mode: 'practice',
      questionIds: ['e2-q1', 'e2-q2'],
      currentIndex: 0,
      answers: { 'e2-q1': 'D', 'e2-q2': 'B' },
      checkedInPractice: { 'e2-q1': true, 'e2-q2': false },
      flaggedIds: [],
      startedAt: '2026-01-02T00:00:00Z',
      remainingSeconds: null,
      totalLimitSeconds: null,
    };

    const lookup = buildCompletedQuestionLookup(attempts, practiceSession);
    assert.ok(lookup.completedQuestionIds.includes('e1-q1'));
    assert.ok(lookup.completedQuestionIds.includes('e1-q3'));
    assert.ok(lookup.completedQuestionIds.includes('e2-q1'));
    assert.equal(lookup.completedQuestionIds.includes('e1-q2'), false, 'Skipped question must NOT be completed');
    assert.equal(lookup.completedQuestionIds.includes('e2-q2'), false, 'Unchecked practice question must NOT be completed');
    assert.equal(lookup.completedAnswersMap['e1-q1'], 'A');
    assert.equal(lookup.completedAnswersMap['e2-q1'], 'D');

    // Mock exam in progress must NEVER unlock answers before submission
    const mockSession: ActiveExamSession = {
      ...practiceSession,
      mode: 'mock',
      checkedInPractice: { 'e2-q1': true },
    };
    const mockLookup = buildCompletedQuestionLookup([], mockSession);
    assert.equal(mockLookup.completedQuestionIds.length, 0);
  });

  it('strictly refuses unattempted questions without leaking the answer or explanation', () => {
    const res = generateLocalTutorReply({
      userMessage: 'Giải thích Câu 1 Đề số 1 giúp em với',
      studentContext: {
        activeSubject: 'blockly',
        allowedSubjects: ['blockly'],
        isSignedIn: true,
        isAdmin: false,
        completedQuestionIds: ['e1-q3'],
        completedAnswersMap: { 'e1-q3': 'B' },
      },
    });

    assert.equal(res.blocked, true);
    assert.equal(res.source, 'guardrail');
    assert.match(res.reply, /chưa làm/i);
    assert.match(res.reply, /Câu 1/);
    assert.equal(res.reply.includes('Games'), false, 'Must NOT leak answer text');
    assert.equal(res.reply.includes('Colour'), false, 'Must NOT leak explanation text');
  });

  it('explains any completed question in detail when asked by exam and question number', () => {
    const res = generateLocalTutorReply({
      userMessage: 'Giải thích Câu 1 Đề số 1 vì sao em làm sai ạ?',
      studentContext: {
        activeSubject: 'blockly',
        allowedSubjects: ['blockly'],
        isSignedIn: true,
        isAdmin: false,
        completedQuestionIds: ['e1-q1'],
        completedAnswersMap: { 'e1-q1': 'A' },
      },
    });

    assert.equal(res.blocked, false);
    assert.equal(res.source, 'builtin_tutor');
    assert.match(res.reply, /Câu 1/);
    assert.match(res.reply, /Đề số 1/);
    assert.match(res.reply, /em chọn \*\*A\*\*/);
    assert.match(res.reply, /đáp án chuẩn HKICO là \*\*C\*\*/);
    assert.match(res.reply, /Games/);
  });

  it('resolves named round & year references across Scratch, Blockly, and Python', () => {
    // Scratch Đề số 1 Câu 1 (sc1-q1)
    const scratchCompleted = resolveQuestionQueryFromKnowledgeBase({
      userMessage: 'Giải thích Câu 1 Đề số 1',
      activeSubject: 'scratch',
      allowedSubjects: ['scratch'],
      isSignedIn: true,
      completedQuestionIds: ['sc1-q1'],
      completedAnswersMap: { 'sc1-q1': 'B' },
    });
    assert.equal(scratchCompleted.status, 'matched_completed');
    if (scratchCompleted.status === 'matched_completed') {
      assert.equal(scratchCompleted.question.id, 'sc1-q1');
      assert.equal(scratchCompleted.questionContext.selectedOption, 'B');
    }

    // Python Vòng loại 2021-2022 = Đề số 5, Câu 3 (py5-q3)
    const pythonPrelimLocked = resolveQuestionQueryFromKnowledgeBase({
      userMessage: 'Cho em đáp án Câu 3 đề vòng loại 2021-2022',
      activeSubject: 'python',
      allowedSubjects: ['python'],
      isSignedIn: true,
      completedQuestionIds: [],
    });
    assert.equal(pythonPrelimLocked.status, 'unattempted_locked');
    if (pythonPrelimLocked.status === 'unattempted_locked') {
      assert.equal(pythonPrelimLocked.question?.id, 'py5-q3');
    }

    const pythonPrelimDone = resolveQuestionQueryFromKnowledgeBase({
      userMessage: 'Giải thích Câu 3 đề vòng loại 2021-2022',
      activeSubject: 'python',
      allowedSubjects: ['python'],
      isSignedIn: true,
      completedQuestionIds: ['py5-q3'],
      completedAnswersMap: { 'py5-q3': 'A' },
    });
    assert.equal(pythonPrelimDone.status, 'matched_completed');
    if (pythonPrelimDone.status === 'matched_completed') {
      assert.equal(pythonPrelimDone.question.id, 'py5-q3');
    }
  });

  it('detects pasted question prompts and blocks unattempted copies while explaining completed ones', () => {
    const pastedBlocklyPrompt =
      'Which of the following block categories does not exist in Blockly? Giải giúp em với!';

    const blocked = generateLocalTutorReply({
      userMessage: pastedBlocklyPrompt,
      studentContext: {
        activeSubject: 'blockly',
        allowedSubjects: ['blockly'],
        isSignedIn: true,
        completedQuestionIds: [],
      },
    });
    assert.equal(blocked.blocked, true);
    assert.match(blocked.reply, /chưa làm/i);
    assert.equal(blocked.reply.includes('Games'), false);

    const allowed = generateLocalTutorReply({
      userMessage: pastedBlocklyPrompt,
      studentContext: {
        activeSubject: 'blockly',
        allowedSubjects: ['blockly'],
        isSignedIn: true,
        completedQuestionIds: ['e1-q1'],
        completedAnswersMap: { 'e1-q1': 'D' },
      },
    });
    assert.equal(allowed.blocked, false);
    assert.match(allowed.reply, /Games/);
  });

  it('enforces single-course isolation and signed-out guest lock, while allowing Admin teacher lookup', () => {
    // Scratch student trying to query Python question by ID
    const crossCourse = resolveQuestionQueryFromKnowledgeBase({
      userMessage: 'Giải thích py1-q1',
      activeSubject: 'scratch',
      allowedSubjects: ['scratch'],
      isSignedIn: true,
      isAdmin: false,
      completedQuestionIds: ['py1-q1'],
    });
    assert.equal(crossCourse.status, 'unauthorized_course');

    // Signed-out guest cannot unlock any question
    const guestAttempt = generateLocalTutorReply({
      userMessage: 'Cho em đáp án Câu 1 Đề số 1',
      studentContext: {
        isSignedIn: false,
        completedQuestionIds: ['e1-q1'],
      },
    });
    assert.equal(guestAttempt.blocked, true);
    assert.match(guestAttempt.reply, /đăng nhập/i);

    // Admin teacher bypass works across all 3 subjects
    const adminLookup = generateLocalTutorReply({
      userMessage: 'Giải thích Câu 1 Đề số 1 Python',
      studentContext: {
        isSignedIn: true,
        isAdmin: true,
        activeSubject: 'blockly',
        allowedSubjects: ['scratch', 'blockly', 'python'],
        completedQuestionIds: [],
      },
    });
    assert.equal(adminLookup.blocked, false);
    assert.match(adminLookup.reply, /Chế độ Giáo viên/);
    assert.match(adminLookup.reply, /Câu 1/);
  });

  it('handles out-of-range question numbers and does not false-block exam retry help', () => {
    const outOfRange = generateLocalTutorReply({
      userMessage: 'Giải thích Câu 19 Đề số 5',
      studentContext: {
        activeSubject: 'blockly',
        allowedSubjects: ['blockly'],
        isSignedIn: true,
        completedQuestionIds: [],
      },
    });
    assert.equal(outOfRange.blocked, false);
    assert.match(outOfRange.reply, /16 câu hỏi/);

    const retryHelp = generateLocalTutorReply({
      userMessage: 'Em muốn làm lại đề thi số 3 thì bấm ở đâu ạ?',
      studentContext: {
        activeSubject: 'blockly',
        allowedSubjects: ['blockly'],
        isSignedIn: true,
        completedQuestionIds: [],
      },
    });
    assert.equal(retryHelp.blocked, false);
    assert.match(retryHelp.reply, /Làm lại đề này/);
  });

  it('ships clean no-answer study PDFs under /assets/study-docs and removes old answer-key PDFs', () => {
    const rootDir = process.cwd();
    const expectedFiles: Record<string, string> = {
      scratch: '/assets/study-docs/hkico-scratch-on-tap.pdf',
      blockly: '/assets/study-docs/hkico-blockly-on-tap.pdf',
      python: '/assets/study-docs/hkico-python-on-tap.pdf',
    };

    for (const [subj, expectedUrl] of Object.entries(expectedFiles)) {
      const meta = SUBJECT_INFO[subj as keyof typeof SUBJECT_INFO];
      assert.equal(meta.pdfUrl, expectedUrl);
      const absPath = path.join(rootDir, 'public', expectedUrl.replace(/^\//, ''));
      assert.equal(fs.existsSync(absPath), true, `Missing clean PDF: ${absPath}`);
      assert.ok(fs.statSync(absPath).size > 1_000_000, `Clean PDF unexpectedly small: ${absPath}`);
    }

    const aistudioDir = path.join(rootDir, 'public', 'assets', 'aistudio');
    const allowedCurriculumPdfs = new Set(['GI_O__N_CHU_N_BLOCKLY_HKICO__048f446b.pdf']);
    const legacyAnswerPdfs = fs
      .readdirSync(aistudioDir)
      .filter((name) => name.toLowerCase().endsWith('.pdf') && !allowedCurriculumPdfs.has(name));
    assert.deepEqual(
      legacyAnswerPdfs,
      [],
      'Old answer-containing exam PDFs must be removed from public/assets/aistudio'
    );
  });

  it('indexes all 61 real-image curriculum questions and preserves figureUrls in matched questionContext', () => {
    const stats = getTrainedKnowledgeStats();
    assert.equal(stats.curriculumQuestionsCount, 61);

    const scratchCurr = resolveQuestionQueryFromKnowledgeBase({
      userMessage: 'Giải thích bài sc-curr-16 giúp em',
      activeSubject: 'scratch',
      allowedSubjects: ['scratch'],
      isSignedIn: true,
      completedQuestionIds: ['sc-curr-16'],
      completedAnswersMap: { 'sc-curr-16': 'A' },
    });
    assert.equal(scratchCurr.status, 'matched_completed');
    if (scratchCurr.status === 'matched_completed') {
      assert.ok(
        Array.isArray(scratchCurr.questionContext.figureUrls) &&
          scratchCurr.questionContext.figureUrls.length > 0
      );
    }

    const lockedBlocklyCurr = resolveQuestionQueryFromKnowledgeBase({
      userMessage: 'Giải thích bài blk_cur_c1_q1 giúp em',
      activeSubject: 'blockly',
      allowedSubjects: ['blockly'],
      isSignedIn: true,
      completedQuestionIds: [],
      completedAnswersMap: {},
    });
    assert.equal(lockedBlocklyCurr.status, 'unattempted_locked');
  });

  it('indexes new Blockly Practice Book (Đề 10–14) & Scratch International (Đề 10–12) exams and enforces unattempted lock', () => {
    // Blockly Đề 10 Câu 1 (e10-q1) locked when unattempted
    const lockedBlockly10 = resolveQuestionQueryFromKnowledgeBase({
      userMessage: 'Giải thích Câu 1 Đề số 10 giúp em',
      activeSubject: 'blockly',
      allowedSubjects: ['blockly'],
      isSignedIn: true,
      completedQuestionIds: [],
    });
    assert.equal(lockedBlockly10.status, 'unattempted_locked');
    if (lockedBlockly10.status === 'unattempted_locked') {
      assert.equal(lockedBlockly10.question?.id, 'e10-q1');
    }

    // Blockly Đề 14 Câu 20 (e14-q20) unlocked once completed
    const unlockedBlockly14 = resolveQuestionQueryFromKnowledgeBase({
      userMessage: 'Giải thích Câu 20 Đề số 14',
      activeSubject: 'blockly',
      allowedSubjects: ['blockly'],
      isSignedIn: true,
      completedQuestionIds: ['e14-q20'],
      completedAnswersMap: { 'e14-q20': 'A' },
    });
    assert.equal(unlockedBlockly14.status, 'matched_completed');
    if (unlockedBlockly14.status === 'matched_completed') {
      assert.equal(unlockedBlockly14.question.id, 'e14-q20');
      assert.equal(unlockedBlockly14.question.correctAnswer, 'D');
    }

    // Scratch Quốc tế 2 Câu 5 (sc11-q5) alias lookup + figureUrls preserved
    const scratchIntl2 = resolveQuestionQueryFromKnowledgeBase({
      userMessage: 'Giải thích Câu 5 Quốc tế 2',
      activeSubject: 'scratch',
      allowedSubjects: ['scratch'],
      isSignedIn: true,
      completedQuestionIds: ['sc11-q5'],
      completedAnswersMap: { 'sc11-q5': 'A' },
    });
    assert.equal(scratchIntl2.status, 'matched_completed');
    if (scratchIntl2.status === 'matched_completed') {
      assert.equal(scratchIntl2.question.id, 'sc11-q5');
      assert.ok((scratchIntl2.questionContext.figureUrls?.length ?? 0) > 0);
    }

    // Scratch Đề 12 Câu 19 (sc12-q19) direct ID lookup
    const scratchIntl12 = resolveQuestionQueryFromKnowledgeBase({
      userMessage: 'Giải thích sc12-q19',
      activeSubject: 'scratch',
      allowedSubjects: ['scratch'],
      isSignedIn: true,
      completedQuestionIds: ['sc12-q19'],
      completedAnswersMap: { 'sc12-q19': 'A' },
    });
    assert.equal(scratchIntl12.status, 'matched_completed');
    if (scratchIntl12.status === 'matched_completed') {
      assert.equal(scratchIntl12.question.id, 'sc12-q19');
      assert.equal(scratchIntl12.question.correctAnswer, 'B');
    }
  });
});
