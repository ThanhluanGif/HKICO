import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_EXAMS,
  ALL_QUESTIONS_MAP,
  BLOCKLY_EXAMS,
  PYTHON_EXAMS,
  SCRATCH_EXAMS,
  getExamById,
  getExamSubject,
  getExamsBySubject,
} from './exams';

test('Multi-subject exam bank counts and unique IDs', () => {
  assert.equal(SCRATCH_EXAMS.length, 9);
  assert.equal(BLOCKLY_EXAMS.length, 9);
  assert.equal(PYTHON_EXAMS.length, 9);
  assert.equal(ALL_EXAMS.length, 27);

  const scratchQuestions = SCRATCH_EXAMS.reduce((sum, e) => sum + e.questions.length, 0);
  const blocklyQuestions = BLOCKLY_EXAMS.reduce((sum, e) => sum + e.questions.length, 0);
  const pythonQuestions = PYTHON_EXAMS.reduce((sum, e) => sum + e.questions.length, 0);

  assert.equal(scratchQuestions, 176);
  assert.equal(blocklyQuestions, 176);
  assert.equal(pythonQuestions, 176);
  assert.equal(ALL_QUESTIONS_MAP.size, 528);

  const examIds = new Set(ALL_EXAMS.map((e) => e.id));
  assert.equal(examIds.size, 27);
});

test('Every exam has matching questionCount, sequential numbers, valid options & explanations', () => {
  for (const exam of ALL_EXAMS) {
    assert.equal(exam.questions.length, exam.questionCount, `Exam ${exam.id} questionCount mismatch`);
    exam.questions.forEach((q, idx) => {
      assert.equal(q.examId, exam.id, `Question ${q.id} examId mismatch`);
      assert.equal(q.number, idx + 1, `Question ${q.id} number mismatch`);
      assert.ok(q.prompt.trim().length > 0, `Question ${q.id} empty prompt`);
      assert.ok(q.explanationVi.trim().length > 0, `Question ${q.id} empty explanationVi`);
      assert.ok(q.commonMistakeVi.trim().length > 0, `Question ${q.id} empty commonMistakeVi`);
      const letters = q.options.map((o) => o.letter);
      assert.ok(
        letters.includes(q.correctAnswer),
        `Question ${q.id} correctAnswer ${q.correctAnswer} not in options`
      );
    });
  }
});

test('Subject lookup helpers and official Scratch/Python answer keys match PDFs', () => {
  assert.equal(getExamsBySubject('scratch').length, 9);
  assert.equal(getExamsBySubject('blockly').length, 9);
  assert.equal(getExamsBySubject('python').length, 9);
  assert.equal(getExamSubject(101), 'scratch');
  assert.equal(getExamSubject(1), 'blockly');
  assert.equal(getExamSubject(201), 'python');

  const scratchKeys: Record<number, string> = {
    101: 'AACDDACDCCBDDCCACEAA',
    102: 'DECDCEDCCCDBBDDCBBBC',
    103: 'ADCDCADDBDCBDCCCCDBD',
    104: 'BACDEADCBEBCADEDCEAB',
    105: 'ABBCDABBDCADAACE',
    106: 'BDDDADCDADBDCDBABBDC',
    107: 'EBACCACEBBDCDBBAECBC',
    108: 'AAEBACDBABDACCBABDCD',
    109: 'ACADEECDDDABDEDCBECC',
  };

  for (const [idStr, expected] of Object.entries(scratchKeys)) {
    const exam = getExamById(Number(idStr));
    assert.ok(exam, `Missing Scratch exam ${idStr}`);
    const actual = exam.questions.map((q) => q.correctAnswer).join('');
    assert.equal(actual, expected, `Scratch exam ${idStr} key mismatch`);
  }

  const pythonKeys: Record<number, string> = {
    201: 'CABBACACCADCABAEACCB',
    202: 'DDBEBBCCDBACDAACACDB',
    203: 'DACAEECDDBEBADACCBDC',
    204: 'BCDCDCDCCEDAADDCEDBD',
    205: 'CABBBACEACDDAAEA',
    206: 'BABADBCADCAEEDDCBEBE',
    207: 'ACCEDBBCCEDACDCEABED',
    208: 'CADBAEDDBDCBEACABBEC',
    209: 'CEEBDBCCBCBCEEEBACDD',
  };

  for (const [idStr, expected] of Object.entries(pythonKeys)) {
    const exam = getExamById(Number(idStr));
    assert.ok(exam, `Missing Python exam ${idStr}`);
    const actual = exam.questions.map((q) => q.correctAnswer).join('');
    assert.equal(actual, expected, `Python exam ${idStr} key mismatch`);
  }
});
