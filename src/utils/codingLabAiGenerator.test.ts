import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hydrateGeneratedExercise,
  SUBJECT_CODING_TOPICS,
  synthesizeParametricExercises,
  verifyGeneratedExercise,
  type GeneratedCodingExerciseDto,
} from './codingLabAiGenerator';
import {
  executeBlocklyProgram,
  executePythonCode,
  executeScratchProgram,
} from './codingLabEngine';
import {
  blocklyBlocksToBlocklyState,
  executeBlocklyWorkspaceState,
  executeScratchWorkspaceState,
  scratchBlocksToBlocklyState,
} from './blocklyLabAdapter';

test('Every Scratch, Blockly, and Python topic synthesizes 100% verified exercises compatible with Blockly/Python runtimes', () => {
  for (const subject of ['scratch', 'blockly', 'python'] as const) {
    for (const topic of SUBJECT_CODING_TOPICS[subject]) {
      const generated = synthesizeParametricExercises({
        subject,
        topicId: topic.id,
        count: 2,
        seed: 20260409,
      });
      assert.equal(generated.length, 2, `${subject}/${topic.id} should produce 2 exercises`);

      for (const dto of generated) {
        assert.equal(verifyGeneratedExercise(dto), true, `${dto.id} must verify cleanly`);
        const hydrated = hydrateGeneratedExercise(dto, 1);

        if (subject === 'scratch') {
          const direct = executeScratchProgram(hydrated.solutionScratch ?? []);
          assert.equal(direct.ok, true);
          assert.equal(hydrated.evaluateScratch!(direct).every((c) => c.passed), true);

          // Also verify via Google Blockly JSON workspace state!
          const wsState = scratchBlocksToBlocklyState(hydrated.solutionScratch ?? []);
          const wsRes = executeScratchWorkspaceState(wsState);
          assert.equal(wsRes.ok, true);
          assert.equal(
            hydrated.evaluateScratch!(wsRes).every((c) => c.passed),
            true,
            `${dto.id} failed Blockly-Scratch workspace evaluation`
          );
        } else if (subject === 'blockly') {
          const direct = executeBlocklyProgram(hydrated.solutionBlockly ?? []);
          assert.equal(direct.ok, true);
          assert.equal(hydrated.evaluateBlockly!(direct).every((c) => c.passed), true);

          const wsState = blocklyBlocksToBlocklyState(hydrated.solutionBlockly ?? []);
          const wsRes = executeBlocklyWorkspaceState(wsState);
          assert.equal(wsRes.ok, true);
          assert.equal(
            hydrated.evaluateBlockly!(wsRes).every((c) => c.passed),
            true,
            `${dto.id} failed Blockly JSON workspace evaluation`
          );
        } else {
          const res = executePythonCode(hydrated.solutionPython ?? '');
          assert.equal(res.ok, true);
          assert.equal(
            hydrated.evaluatePython!(res).every((c) => c.passed),
            true,
            `${dto.id} failed Python evaluation`
          );
        }
      }
    }
  }
});

test('verifyGeneratedExercise rejects unsolvable or broken AI payloads', () => {
  const brokenPython: GeneratedCodingExerciseDto = {
    id: 'bad-py',
    subject: 'python',
    topicId: 'py_math',
    topicLabel: 'Toán tử',
    chapterId: 'py_ch1',
    title: 'Bad test',
    difficulty: 'Cơ bản',
    goal: 'Print 99',
    steps: ['Step 1'],
    hints: ['Hint 1'],
    source: 'gemini',
    createdAt: Date.now(),
    starterPython: 'print(0)',
    solutionPython: 'print(42)',
    checks: [{ kind: 'python_output', label: 'Must be 99', index: 0, expected: '99' }],
  };
  assert.equal(verifyGeneratedExercise(brokenPython), false);
});
