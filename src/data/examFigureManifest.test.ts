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

  it('never leaks an optionImage into question figures or assigns images to meta-text options', () => {
    const questionMap = new Map(ALL_EXAMS.flatMap((e) => e.questions.map((q) => [q.id, q])));
    const leaked: string[] = [];
    const badMetaOpt: string[] = [];
    const dupPlainOpts: string[] = [];

    for (const [qId, entry] of Object.entries(EXAM_FIGURE_MANIFEST)) {
      const figSet = new Set(entry.figures ?? []);
      const q = questionMap.get(qId);
      for (const [letter, url] of Object.entries(entry.optionImages ?? {})) {
        if (!url) continue;
        if (figSet.has(url)) {
          leaked.push(`${qId}[${letter}]=${url}`);
        }
        const opt = q?.options.find((o) => o.letter === letter);
        const text = (opt?.text ?? '').trim();
        if (opt && /^(none|all)\s+of\s+the\s+above|^both\s+/i.test(text)) {
          badMetaOpt.push(`${qId}[${letter}] ("${text}") -> ${url}`);
        }
      }
    }

    for (const q of questionMap.values()) {
      const plain = q.options.filter(
        (o) => !o.code && (!o.blocks || o.blocks.length === 0)
      );
      const seen = new Set<string>();
      for (const o of plain) {
        const key = o.text ?? '';
        if (!key) continue;
        if (seen.has(key)) {
          dupPlainOpts.push(`${q.id}: "${key}"`);
        }
        seen.add(key);
      }
    }

    assert.deepEqual(leaked, []);
    assert.deepEqual(badMetaOpt, []);
    assert.deepEqual(dupPlainOpts, []);
  });
});
