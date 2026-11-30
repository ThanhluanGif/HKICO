import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { EXAM_FIGURE_MANIFEST, getQuestionPdfFigures } from './examFigureManifest';
import { ALL_EXAMS } from './exams';

describe('examFigureManifest integrity', () => {
  const validQuestionIds = new Set(
    ALL_EXAMS.flatMap((exam) => exam.questions.map((q) => q.id))
  );

  it('every manifest key matches an actual question ID in ALL_EXAMS', () => {
    const unknownKeys = Object.keys(EXAM_FIGURE_MANIFEST).filter(
      (id) => !validQuestionIds.has(id)
    );
    assert.deepEqual(unknownKeys, []);
  });

  it('every referenced figure and optionImage exists on disk under public/', () => {
    const missingFiles: string[] = [];
    for (const [qId, entry] of Object.entries(EXAM_FIGURE_MANIFEST)) {
      for (const rel of entry.figures ?? []) {
        const diskPath = path.join(process.cwd(), 'public', rel.replace(/^\//, ''));
        if (!fs.existsSync(diskPath)) {
          missingFiles.push(`${qId}: ${rel}`);
        }
      }
      for (const [letter, rel] of Object.entries(entry.optionImages ?? {})) {
        if (!rel) continue;
        const diskPath = path.join(process.cwd(), 'public', rel.replace(/^\//, ''));
        if (!fs.existsSync(diskPath)) {
          missingFiles.push(`${qId}[${letter}]: ${rel}`);
        }
      }
    }
    assert.deepEqual(missingFiles, []);
  });

  it('covers all three subjects (Scratch, Blockly, Python) and aligns inline Python option images', () => {
    const keys = Object.keys(EXAM_FIGURE_MANIFEST);
    const scratchCount = keys.filter((k) => k.startsWith('sc')).length;
    const blocklyCount = keys.filter((k) => k.startsWith('e')).length;
    const pythonCount = keys.filter((k) => k.startsWith('py')).length;

    assert.ok(scratchCount >= 100, `Expected >=100 Scratch figure questions, got ${scratchCount}`);
    assert.ok(blocklyCount >= 100, `Expected >=100 Blockly figure questions, got ${blocklyCount}`);
    assert.ok(pythonCount >= 80, `Expected >=80 Python figure questions, got ${pythonCount}`);

    const py1q1 = getQuestionPdfFigures('py1-q1');
    assert.ok(py1q1, 'py1-q1 should have PDF figures');
    assert.equal(py1q1.figures.length, 1);
    assert.equal(py1q1.optionImages?.A, '/assets/exam-figures/python/img_88.png');
    assert.equal(py1q1.optionImages?.C, '/assets/exam-figures/python/img_89.png');
  });
});
