import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
  assert.equal(SCRATCH_EXAMS.length, 12);
  assert.equal(BLOCKLY_EXAMS.length, 17);
  assert.equal(PYTHON_EXAMS.length, 9);
  assert.equal(ALL_EXAMS.length, 38);

  const scratchQuestions = SCRATCH_EXAMS.reduce((sum, e) => sum + e.questions.length, 0);
  const blocklyQuestions = BLOCKLY_EXAMS.reduce((sum, e) => sum + e.questions.length, 0);
  const pythonQuestions = PYTHON_EXAMS.reduce((sum, e) => sum + e.questions.length, 0);

  assert.equal(scratchQuestions, 240);
  assert.equal(blocklyQuestions, 326);
  assert.equal(pythonQuestions, 176);
  assert.equal(ALL_QUESTIONS_MAP.size, 742);

  const examIds = new Set(ALL_EXAMS.map((e) => e.id));
  assert.equal(examIds.size, 38);
});

test('Every exam has matching questionCount, sequential numbers, valid options, explanations & existing media assets', () => {
  const rootDir = process.cwd();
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
      for (const rel of q.figureUrls ?? []) {
        const diskPath = path.join(rootDir, 'public', rel.replace(/^\//, ''));
        assert.equal(fs.existsSync(diskPath), true, `Missing figureUrl for ${q.id}: ${rel}`);
      }
      for (const opt of q.options) {
        if (opt.imageUrl) {
          const diskPath = path.join(rootDir, 'public', opt.imageUrl.replace(/^\//, ''));
          assert.equal(fs.existsSync(diskPath), true, `Missing option imageUrl for ${q.id}[${opt.letter}]: ${opt.imageUrl}`);
        }
      }
    });
  }
});

test('Subject lookup helpers and official Scratch/Python answer keys match PDFs', () => {
  assert.equal(getExamsBySubject('scratch').length, 12);
  assert.equal(getExamsBySubject('blockly').length, 17);
  assert.equal(getExamsBySubject('python').length, 9);
  assert.equal(getExamSubject(101), 'scratch');
  assert.equal(getExamSubject(110), 'scratch');
  assert.equal(getExamSubject(1), 'blockly');
  assert.equal(getExamSubject(14), 'blockly');
  assert.equal(getExamSubject(15), 'blockly');
  assert.equal(getExamSubject(17), 'blockly');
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

  const blocklyExam9 = getExamById(9);
  assert.ok(blocklyExam9, 'Missing Blockly Exam 9');
  const qByNum = new Map(blocklyExam9.questions.map((q) => [q.number, q]));
  assert.equal(qByNum.get(5)?.correctAnswer, 'E');
  assert.equal(qByNum.get(17)?.correctAnswer, 'D');
  assert.equal(qByNum.get(18)?.correctAnswer, 'B');
  assert.equal(qByNum.get(20)?.correctAnswer, 'B');

  const blocklyVol3Keys: Record<number, string> = {
    15: 'DABEDDCCDDEEBAEBCABA',
    16: 'ECCDACAECBDAEAABEDEA',
    17: 'EBCCBBDBCD',
  };
  for (const [idStr, expected] of Object.entries(blocklyVol3Keys)) {
    const exam = getExamById(Number(idStr));
    assert.ok(exam, `Missing Blockly Vol.3 exam ${idStr}`);
    const actual = exam.questions.map((q) => q.correctAnswer).join('');
    assert.equal(actual, expected, `Blockly Vol.3 exam ${idStr} key mismatch`);
  }
});
