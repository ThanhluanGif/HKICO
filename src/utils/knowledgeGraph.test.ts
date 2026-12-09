import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ALL_EXAMS } from '../data/exams';
import {
  KNOWLEDGE_GRAPH_EDGES,
  KNOWLEDGE_GRAPH_SKILLS,
  KNOWLEDGE_TOPICS,
} from '../data/knowledgeGraphSeed';
import {
  buildReviewQueueDocId,
  buildStudentSkillDocId,
  computeDraftDifficulty1to5,
  generateQuestionSkillDraftReport,
  getHkicoGroupBySubject,
  getPrerequisiteSkillIds,
  getSubjectByHkicoGroup,
  recommendNextSkills,
  resolveHkico2026GroupByGrade,
  validateKnowledgeGraph,
} from './knowledgeGraph';
import type { SkillEdge } from '../types/knowledgeGraph';

test('HKICO 2026 subject <-> group mapping is bijective across A/B/C', () => {
  assert.equal(getHkicoGroupBySubject('scratch'), 'A');
  assert.equal(getHkicoGroupBySubject('blockly'), 'B');
  assert.equal(getHkicoGroupBySubject('python'), 'C');

  assert.equal(getSubjectByHkicoGroup('A'), 'scratch');
  assert.equal(getSubjectByHkicoGroup('B'), 'blockly');
  assert.equal(getSubjectByHkicoGroup('C'), 'python');
});

test('resolveHkico2026GroupByGrade enforces HKICO 2026 grade boundaries (Lớp 1 outside rule, 2-4 A, 5-7 B, 8-12 C)', () => {
  const g1 = resolveHkico2026GroupByGrade('Lớp 1');
  assert.equal(g1.group, null);
  assert.equal(g1.isEligibleHkico2026, false);

  for (const label of ['Lớp 2', '3A1', '4']) {
    const res = resolveHkico2026GroupByGrade(label);
    assert.equal(res.group, 'A');
    assert.equal(res.isEligibleHkico2026, true);
    assert.equal(res.densityVariant, 'standard');
  }

  for (const label of ['Lớp 5', 'Lớp 6', '7B']) {
    const res = resolveHkico2026GroupByGrade(label);
    assert.equal(res.group, 'B');
    assert.equal(res.isEligibleHkico2026, true);
    assert.equal(res.densityVariant, 'standard');
  }

  const g8 = resolveHkico2026GroupByGrade('Lớp 8');
  assert.equal(g8.group, 'C');
  assert.equal(g8.isEligibleHkico2026, true);
  assert.equal(g8.densityVariant, 'standard');

  for (const label of ['Lớp 10', '11A2', 'Lớp 12']) {
    const res = resolveHkico2026GroupByGrade(label);
    assert.equal(res.group, 'C');
    assert.equal(res.isEligibleHkico2026, true);
    assert.equal(res.densityVariant, 'compact');
  }
});

test('KNOWLEDGE_GRAPH_SKILLS & EDGES pass integrity, cover all 4 edge types, and have acyclic prerequisites', () => {
  assert.equal(KNOWLEDGE_TOPICS.length, 9);
  assert.ok(KNOWLEDGE_GRAPH_SKILLS.length >= 30);

  const result = validateKnowledgeGraph(
    KNOWLEDGE_GRAPH_SKILLS,
    KNOWLEDGE_GRAPH_EDGES
  );
  assert.equal(result.valid, true, result.errors.join('\n'));

  const edgeTypes = new Set(KNOWLEDGE_GRAPH_EDGES.map((e) => e.type));
  assert.deepEqual(
    [...edgeTypes].sort(),
    ['extends', 'prerequisite', 'reinforces', 'sibling']
  );

  // Kiểm tra hàm validateKnowledgeGraph bắt được chu trình prerequisite
  const cyclicEdges: SkillEdge[] = [
    ...KNOWLEDGE_GRAPH_EDGES,
    {
      id: 'edge_cycle_test',
      from: 'blk_loop_nested',
      to: 'blk_core_workspace',
      type: 'prerequisite',
    },
  ];
  const cycleCheck = validateKnowledgeGraph(KNOWLEDGE_GRAPH_SKILLS, cyclicEdges);
  assert.equal(cycleCheck.valid, false);
  assert.ok(cycleCheck.errors.some((e) => e.includes('chu trình')));
});

test('recommendNextSkills traverses prerequisite edges accurately for Group B (Blockly)', () => {
  // Khi chưa học gì, kỹ năng gốc của nhóm B (không có prerequisite) là blk_core_workspace
  const initial = recommendNextSkills({
    group: 'B',
    masteryBySkillId: {},
  });
  assert.deepEqual(
    initial.map((s) => s.id),
    ['blk_core_workspace']
  );

  // Khi đã vững blk_core_workspace, mở khóa blk_code_equiv và blk_var_trace
  const afterCore = recommendNextSkills({
    group: 'B',
    masteryBySkillId: { blk_core_workspace: 0.9 },
  });
  assert.deepEqual(
    afterCore.map((s) => s.id),
    ['blk_code_equiv', 'blk_var_trace']
  );

  // Kiểm tra getPrerequisiteSkillIds
  assert.deepEqual(getPrerequisiteSkillIds('blk_loop_nested'), ['blk_loop_count']);
});

test('docId builders produce deterministic Firestore keys matching security rules', () => {
  assert.equal(
    buildStudentSkillDocId('uid_hs_001', 'blk_loop_count'),
    'uid_hs_001_blk_loop_count'
  );
  assert.equal(
    buildReviewQueueDocId('uid_hs_001', 'e1-q3'),
    'uid_hs_001_e1-q3'
  );
});

test('generateQuestionSkillDraftReport tags all 692 questions with valid skillIds, difficulty 1-5, and group A/B/C without approving', () => {
  const report = generateQuestionSkillDraftReport(
    ALL_EXAMS,
    '2026-12-09T00:00:00.000Z'
  );

  assert.equal(report.status, 'draft_pending_review');
  assert.equal(report.sourceBankTotals.exams, 35);
  assert.equal(report.sourceBankTotals.questions, 692);
  assert.equal(report.items.length, 692);

  assert.deepEqual(report.summary.byGroup, {
    A: 240,
    B: 276,
    C: 176,
  });

  const validSkillIds = new Set(KNOWLEDGE_GRAPH_SKILLS.map((s) => s.id));
  const seenQuestionIds = new Set<string>();

  for (const item of report.items) {
    assert.equal(seenQuestionIds.has(item.questionId), false);
    seenQuestionIds.add(item.questionId);
    assert.equal(item.approved, false);
    assert.ok(['A', 'B', 'C'].includes(item.group));
    assert.ok(
      Number.isInteger(item.difficulty) &&
        item.difficulty >= 1 &&
        item.difficulty <= 5
    );
    assert.ok(item.skillIds.length >= 1 && item.skillIds.length <= 2);
    for (const sid of item.skillIds) {
      assert.equal(
        validSkillIds.has(sid),
        true,
        `Invalid skillId "${sid}" on ${item.questionId}`
      );
    }
  }

  // Tất cả 33 kỹ năng trong catalog đều có ít nhất 1 câu hỏi phủ tới
  assert.equal(
    report.summary.skillsCoveredCount,
    KNOWLEDGE_GRAPH_SKILLS.length
  );

  // Kiểm tra computeDraftDifficulty1to5 phủ đủ các bậc 1..5
  for (const level of [1, 2, 3, 4, 5] as const) {
    assert.ok(
      report.summary.byDifficulty[level] > 0,
      `Expected questions at difficulty level ${level}`
    );
  }

  // Kiểm tra 1 mẫu đơn lẻ
  const sampleExam = ALL_EXAMS[0];
  const sampleDiff = computeDraftDifficulty1to5(
    sampleExam.questions[0],
    sampleExam
  );
  assert.ok(sampleDiff >= 1 && sampleDiff <= 5);
});

test('exported draft files exist in data-drafts/ and match 692 questions', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'data-drafts/question_skill_tags_draft.json'
  );
  const csvPath = path.resolve(
    process.cwd(),
    'data-drafts/question_skill_tags_draft.csv'
  );

  assert.equal(fs.existsSync(jsonPath), true);
  assert.equal(fs.existsSync(csvPath), true);

  const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  assert.equal(parsed.status, 'draft_pending_review');
  assert.equal(parsed.items.length, 692);
  assert.equal(parsed.skillsCatalog.length, KNOWLEDGE_GRAPH_SKILLS.length);
  assert.equal(parsed.skillEdgesCatalog.length, KNOWLEDGE_GRAPH_EDGES.length);

  const csvLines = fs
    .readFileSync(csvPath, 'utf8')
    .trim()
    .split(/\r?\n/);
  // 1 header + 692 rows
  assert.equal(csvLines.length, 693);
});
