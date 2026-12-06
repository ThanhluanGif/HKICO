import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { SUBJECT_CURRICULUM_BUNDLES } from '../data/curriculumLibrary';
import { ALL_EXAMS } from '../data/exams';
import { CourseSubject } from '../types/exam';
import {
  renderBlockStacksToSvgDataUrl,
  renderCodeToExamSheetSvgDataUrl,
  renderOptionBlocksToAuthenticImageUrl,
  renderOptionCodeToAuthenticImageUrl,
} from './authenticBlockImageRenderer';
import { mixHkicoExam } from './examMixerAndGenerator';
import { generateSubjectReflexExam } from './subjectReflexGenerators';

test('authenticBlockImageRenderer renders valid SVG data URLs for Blockly, Scratch 3.0, and Python 3', () => {
  const blocklyUrl = renderBlockStacksToSvgDataUrl(
    [
      [
        {
          color: 'loops',
          parts: [
            { type: 'label', text: 'repeat' },
            { type: 'num', text: '4' },
            { type: 'label', text: 'times' },
          ],
          children: [
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print' },
                { type: 'str', text: 'A < B & C' },
              ],
            },
          ],
        },
      ],
    ],
    { theme: 'blockly' }
  );
  assert.ok(blocklyUrl.startsWith('data:image/svg+xml;charset=utf-8,'));
  const decodedBlockly = decodeURIComponent(blocklyUrl.split(',')[1]);
  assert.ok(decodedBlockly.includes('<svg'));
  assert.ok(decodedBlockly.includes('A &lt; B &amp; C'));

  const scratchUrl = renderBlockStacksToSvgDataUrl(
    [
      [
        {
          color: 'scratch_events',
          shape: 'hat',
          parts: [{ type: 'label', text: 'when ⚑ clicked' }],
        },
        {
          color: 'scratch_motion',
          parts: [
            { type: 'label', text: 'move' },
            { type: 'num', text: '20' },
            { type: 'label', text: 'steps' },
          ],
        },
      ],
    ],
    { theme: 'scratch' }
  );
  assert.ok(scratchUrl.startsWith('data:image/svg+xml;charset=utf-8,'));
  assert.ok(decodeURIComponent(scratchUrl.split(',')[1]).includes('move'));

  const pythonUrl = renderCodeToExamSheetSvgDataUrl(
    'total = 0\nfor i in range(1, 5):\n    total += i\nprint(total)',
    { language: 'python' }
  );
  assert.ok(pythonUrl.startsWith('data:image/svg+xml;charset=utf-8,'));
  const decodedPy = decodeURIComponent(pythonUrl.split(',')[1]);
  assert.ok(decodedPy.includes('for'));
  assert.ok(decodedPy.includes('print'));

  const optCodeUrl = renderOptionCodeToAuthenticImageUrl('print(2 ** 3)', 'python');
  assert.ok(optCodeUrl.startsWith('data:image/svg+xml;charset=utf-8,'));
  assert.ok(decodeURIComponent(optCodeUrl.split(',')[1]).includes('print'));

  const optBlocksUrl = renderOptionBlocksToAuthenticImageUrl([
    { color: 'scratch_motion', parts: [{ type: 'label', text: 'move' }, { type: 'num', text: '10' }] },
  ]);
  assert.ok(optBlocksUrl?.startsWith('data:image/svg+xml;charset=utf-8,'));
});

test('generateSubjectReflexExam produces image-backed verified questions for Scratch, Blockly, and Python', () => {
  const subjects: CourseSubject[] = ['scratch', 'blockly', 'python'];

  for (const subject of subjects) {
    for (const sourceMode of ['real_images_only', 'hybrid_real_images', 'pure_variants'] as const) {
      const result = generateSubjectReflexExam({
        subject,
        blueprintId: 'quick_reflex',
        difficultyPreset: 'standard',
        sourceMode,
        officialExams: ALL_EXAMS,
        seed: 202604,
      });

      assert.equal(
        result.questions.length,
        10,
        `${subject} (${sourceMode}) must produce 10 questions`
      );
      assert.equal(
        result.questions.filter((q) => q.difficulty === 'basic').length,
        3
      );
      assert.equal(
        result.questions.filter((q) => q.difficulty === 'intermediate').length,
        4
      );
      assert.equal(
        result.questions.filter((q) => q.difficulty === 'advanced').length,
        3
      );

      for (const q of result.questions) {
        const hasAuthenticVisual =
          (Array.isArray(q.figureUrls) && q.figureUrls.length > 0) ||
          Boolean(q.visual) ||
          q.options.some((o) => Boolean(o.imageUrl || (o.blocks && o.blocks.length > 0)));
        assert.ok(
          hasAuthenticVisual,
          `Question ${q.id} (${subject}/${sourceMode}) must carry figureUrls, option imageUrl, or authentic visual`
        );
        assert.ok(
          q.options.length >= 4,
          `Question ${q.id} must have at least 4 options`
        );
        assert.ok(
          q.options.some((o) => o.letter === q.correctAnswer),
          `Question ${q.id} correctAnswer must exist in options`
        );
      }
    }
  }
});

test('mixHkicoExam includes Scratch extra curriculum bank when includeCurriculumBank is true', () => {
  const res = mixHkicoExam({
    subject: 'scratch',
    exams: ALL_EXAMS,
    selectedExamIds: [],
    includeCurriculumBank: true,
    blueprintId: 'quick_reflex',
    difficultyPreset: 'standard',
    seed: 12345,
  });
  assert.equal(res.questions.length, 10);
  assert.ok(res.poolCounts.total >= 140);
});

test('All curriculum figure files and study PDFs across Scratch, Blockly, and Python exist on disk', () => {
  const publicDir = path.resolve(process.cwd(), 'public');
  const subjects: CourseSubject[] = ['scratch', 'blockly', 'python'];

  for (const subject of subjects) {
    const bundle = SUBJECT_CURRICULUM_BUNDLES[subject];
    assert.ok(bundle.chapters.length >= 5, `${subject} must have at least 5 chapters`);

    for (const pdf of bundle.studyPdfs) {
      const diskPath = path.join(publicDir, pdf.url.replace(/^\/+/, ''));
      assert.ok(fs.existsSync(diskPath), `Missing PDF file: ${diskPath}`);
    }

    for (const chap of bundle.chapters) {
      assert.ok(
        chap.figures.length >= 1,
        `Chapter ${chap.id} (${subject}) must have at least 1 figure`
      );
      for (const fig of chap.figures) {
        const diskPath = path.join(publicDir, fig.imageUrl.replace(/^\/+/, ''));
        assert.ok(fs.existsSync(diskPath), `Missing figure image: ${diskPath}`);
      }
    }
  }
});
