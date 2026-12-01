import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  BLOCKLY_CURRICULUM_CHAPTERS,
  BLOCKLY_CURRICULUM_QUESTIONS,
} from '../data/blocklyCurriculum';
import {
  SCRATCH_CURRICULUM_QUESTIONS,
  SUBJECT_CURRICULUM_BUNDLES,
} from '../data/curriculumLibrary';
import { ALL_EXAMS } from '../data/exams';
import { generateSubjectReflexExam } from './subjectReflexGenerators';
import {
  generateBlocklyReflexExam,
  HKICO_BLUEPRINTS,
  mixHkicoExam,
  normalizeDifficultyDistribution,
} from './examMixerAndGenerator';

test('Blockly curriculum: all 6 chapters and 36 questions reference existing PNG screenshots on disk', () => {
  assert.equal(BLOCKLY_CURRICULUM_CHAPTERS.length, 6);
  assert.equal(BLOCKLY_CURRICULUM_QUESTIONS.length, 36);

  const publicRoot = path.resolve(process.cwd(), 'public');
  const seenIds = new Set<string>();

  for (const chap of BLOCKLY_CURRICULUM_CHAPTERS) {
    assert.ok(chap.figures.length >= 4, `Chapter ${chap.id} should have >=4 figures`);
    for (const fig of chap.figures) {
      const diskPath = path.join(publicRoot, fig.imageUrl.replace(/^\//, ''));
      assert.ok(fs.existsSync(diskPath), `Missing chapter figure on disk: ${fig.imageUrl}`);
    }
  }

  let questionsWithPromptFigures = 0;
  let questionsWithOptionFigures = 0;

  for (const q of BLOCKLY_CURRICULUM_QUESTIONS) {
    assert.ok(!seenIds.has(q.id), `Duplicate curriculum question id: ${q.id}`);
    seenIds.add(q.id);
    assert.equal(q.options.length, 4, `Question ${q.id} should have 4 options`);
    assert.ok(
      q.options.some((o) => o.letter === q.correctAnswer),
      `Question ${q.id} correctAnswer ${q.correctAnswer} not in options`
    );

    if (q.figureUrls && q.figureUrls.length > 0) {
      questionsWithPromptFigures += 1;
      for (const url of q.figureUrls) {
        const diskPath = path.join(publicRoot, url.replace(/^\//, ''));
        assert.ok(fs.existsSync(diskPath), `Missing prompt figure for ${q.id}: ${url}`);
      }
    }
    const optImgs = q.options.filter((o) => Boolean(o.imageUrl));
    if (optImgs.length > 0) {
      questionsWithOptionFigures += 1;
      for (const o of optImgs) {
        const diskPath = path.join(publicRoot, (o.imageUrl ?? '').replace(/^\//, ''));
        assert.ok(fs.existsSync(diskPath), `Missing option figure for ${q.id}/${o.letter}: ${o.imageUrl}`);
      }
    }
    assert.ok(
      (q.figureUrls && q.figureUrls.length > 0) || optImgs.length > 0,
      `Every curriculum question (${q.id}) must include an authentic PDF screenshot`
    );
  }

  assert.ok(questionsWithPromptFigures >= 25);
  assert.ok(questionsWithOptionFigures >= 7);
});

test('normalizeDifficultyDistribution always sums exactly to totalCount', () => {
  const res1 = normalizeDifficultyDistribution({ basic: 3, intermediate: 5, advanced: 2 }, 16);
  assert.equal(res1.basic + res1.intermediate + res1.advanced, 16);

  const res2 = normalizeDifficultyDistribution({ basic: 15, intermediate: 10, advanced: 10 }, 20);
  assert.equal(res2.basic + res2.intermediate + res2.advanced, 20);
  assert.ok(res2.basic >= 0 && res2.intermediate >= 0 && res2.advanced >= 0);
});

test('mixHkicoExam respects Preliminary (16q: 5/7/4) and National Final (20q: 6/8/6) blueprints with unique questions', () => {
  const blocklyExams = ALL_EXAMS.filter((e) => e.subject === 'blockly');

  const prelim = mixHkicoExam({
    subject: 'blockly',
    exams: ALL_EXAMS,
    selectedExamIds: blocklyExams.map((e) => e.id),
    includeCurriculumBank: true,
    blueprintId: 'preliminary',
    difficultyPreset: 'standard',
    seed: 12345,
  });

  assert.equal(prelim.questions.length, 16);
  assert.deepEqual(prelim.achievedDistribution, HKICO_BLUEPRINTS.preliminary.presets.standard);
  assert.equal(new Set(prelim.questions.map((q) => q.id)).size, 16);
  assert.equal(prelim.scoringConfig.correctPoints, 2);
  assert.equal(prelim.scoringConfig.maxScore, 48);

  const finalHardcore = mixHkicoExam({
    subject: 'blockly',
    exams: ALL_EXAMS,
    selectedExamIds: blocklyExams.map((e) => e.id),
    includeCurriculumBank: true,
    blueprintId: 'national_final',
    difficultyPreset: 'hardcore',
    seed: 98765,
  });

  assert.equal(finalHardcore.questions.length, 20);
  assert.deepEqual(
    finalHardcore.achievedDistribution,
    HKICO_BLUEPRINTS.national_final.presets.hardcore
  );
  assert.equal(new Set(finalHardcore.questions.map((q) => q.id)).size, 20);
  assert.equal(finalHardcore.scoringConfig.correctPoints, 4);
  assert.equal(finalHardcore.scoringConfig.maxScore, 100);
});

test('generateBlocklyReflexExam generates deterministic, valid, distinct-option exams across 20 seeds', () => {
  for (let seed = 1001; seed <= 1020; seed += 1) {
    const blueprintId =
      seed % 3 === 0 ? 'preliminary' : seed % 3 === 1 ? 'national_final' : 'quick_reflex';
    const preset =
      seed % 2 === 0 ? 'standard' : 'hardcore';
    const result = generateBlocklyReflexExam({
      blueprintId,
      difficultyPreset: preset,
      seed,
    });

    const expectedTotal = HKICO_BLUEPRINTS[blueprintId].questionCount;
    assert.equal(result.questions.length, expectedTotal);

    const basicCount = result.questions.filter((q) => q.difficulty === 'basic').length;
    const medCount = result.questions.filter((q) => q.difficulty === 'intermediate').length;
    const hardCount = result.questions.filter((q) => q.difficulty === 'advanced').length;
    assert.deepEqual(
      { basic: basicCount, intermediate: medCount, advanced: hardCount },
      HKICO_BLUEPRINTS[blueprintId].presets[preset]
    );

    const ids = new Set<string>();
    for (const q of result.questions) {
      assert.ok(!ids.has(q.id), `Duplicate generated id ${q.id}`);
      ids.add(q.id);
      assert.equal(q.options.length, 4);
      assert.ok(q.options.some((o) => o.letter === q.correctAnswer));
      // Ensure all 4 options are distinct (either distinct text or distinct blocks)
      const signatures = q.options.map((o) =>
        o.text ? `t:${o.text}` : `b:${JSON.stringify(o.blocks)}`
      );
      assert.equal(
        new Set(signatures).size,
        4,
        `Seed ${seed}, question ${q.id} produced duplicate options: ${signatures.join(' | ')}`
      );
      assert.ok(q.explanationVi.length > 15);
      assert.ok(q.commonMistakeVi.length > 10);
    }
  }

  // Verify determinism for same seed and variation for different seeds
  const runA = generateBlocklyReflexExam({
    blueprintId: 'preliminary',
    difficultyPreset: 'standard',
    seed: 77777,
  });
  const runB = generateBlocklyReflexExam({
    blueprintId: 'preliminary',
    difficultyPreset: 'standard',
    seed: 77777,
  });
  const runC = generateBlocklyReflexExam({
    blueprintId: 'preliminary',
    difficultyPreset: 'standard',
    seed: 88888,
  });
  assert.deepEqual(
    runA.questions.map((q) => q.prompt),
    runB.questions.map((q) => q.prompt)
  );
  assert.notDeepEqual(
    runA.questions.map((q) => q.prompt),
    runC.questions.map((q) => q.prompt)
  );
});

test('Scratch curriculum real-image questions and study PDFs exist on disk and real_images_only uses 100% real PNG/JPG exam screenshots across all subjects', () => {
  const publicRoot = path.resolve(process.cwd(), 'public');
  assert.ok(SCRATCH_CURRICULUM_QUESTIONS.length >= 25);
  for (const subj of ['scratch', 'blockly', 'python'] as const) {
    assert.ok(SUBJECT_CURRICULUM_BUNDLES[subj].studyPdfs.length >= 1);
    for (const pdf of SUBJECT_CURRICULUM_BUNDLES[subj].studyPdfs) {
      const diskPath = path.join(publicRoot, pdf.url.replace(/^\//, ''));
      assert.ok(fs.existsSync(diskPath), `Missing study PDF on disk: ${pdf.url}`);
      assert.ok(fs.statSync(diskPath).size > 50_000, `Unexpectedly tiny study PDF: ${pdf.url}`);
    }
  }
  assert.ok(SUBJECT_CURRICULUM_BUNDLES.scratch.studyPdfs.length >= 6);
  for (const q of SCRATCH_CURRICULUM_QUESTIONS) {
    assert.ok(q.figureUrls && q.figureUrls.length > 0, `Missing figureUrls on ${q.id}`);
    for (const url of q.figureUrls) {
      const diskPath = path.join(publicRoot, url.replace(/^\//, ''));
      assert.ok(fs.existsSync(diskPath), `Missing Scratch curriculum figure on disk: ${url}`);
    }
  }

  for (const subject of ['blockly', 'scratch', 'python'] as const) {
    const generated = generateSubjectReflexExam({
      subject,
      blueprintId: 'national_final',
      difficultyPreset: 'hardcore',
      sourceMode: 'real_images_only',
      officialExams: ALL_EXAMS,
      seed: 424242,
    });

    assert.equal(generated.questions.length, 20);
    for (const q of generated.questions) {
      const hasRealPrompt = (q.figureUrls ?? []).some((u) => u.startsWith('/assets/'));
      const hasRealOpt = q.options.some((o) => Boolean(o.imageUrl?.startsWith('/assets/')));
      assert.ok(
        hasRealPrompt || hasRealOpt,
        `Subject ${subject} question ${q.id} in real_images_only fell back to synthetic SVG instead of /assets/ image`
      );
    }
  }
});
