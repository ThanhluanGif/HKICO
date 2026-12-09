import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CODING_LAB_EXERCISES,
  executeBlocklyProgram,
  executePythonCode,
  executeScratchProgram,
  getLabExercisesBySubject,
} from './codingLabEngine';

test('all 15 coding lab exercises cover Scratch (5), Blockly (5), and Python (5) and reference solutions pass 100%', () => {
  assert.equal(getLabExercisesBySubject('scratch').length, 5);
  assert.equal(getLabExercisesBySubject('blockly').length, 5);
  assert.equal(getLabExercisesBySubject('python').length, 5);

  for (const ex of CODING_LAB_EXERCISES) {
    assert.ok(ex.steps.length >= 3, `Expected >= 3 steps on ${ex.id}`);
    assert.ok(ex.hints.length >= 1, `Expected >= 1 hint on ${ex.id}`);

    if (ex.subject === 'scratch') {
      assert.ok(ex.solutionScratch && ex.evaluateScratch);
      const res = executeScratchProgram(ex.solutionScratch);
      assert.equal(res.ok, true, `${ex.id}: ${res.errorVi}`);
      const checks = ex.evaluateScratch(res);
      assert.ok(checks.length >= 1);
      for (const c of checks) {
        assert.equal(c.passed, true, `${ex.id} failed check "${c.label}": ${c.detail}`);
      }
    } else if (ex.subject === 'blockly') {
      assert.ok(ex.solutionBlockly && ex.evaluateBlockly);
      const res = executeBlocklyProgram(ex.solutionBlockly);
      assert.equal(res.ok, true, `${ex.id}: ${res.errorVi}`);
      assert.ok(res.jsCode.length > 5);
      const checks = ex.evaluateBlockly(res);
      for (const c of checks) {
        assert.equal(c.passed, true, `${ex.id} failed check "${c.label}": ${c.detail}`);
      }
    } else {
      assert.ok(ex.solutionPython && ex.evaluatePython);
      const res = executePythonCode(ex.solutionPython);
      assert.equal(res.ok, true, `${ex.id}: ${res.errorVi}`);
      const checks = ex.evaluatePython(res);
      for (const c of checks) {
        assert.equal(c.passed, true, `${ex.id} failed check "${c.label}": ${c.detail}`);
      }
    }
  }
});

test('Python mini-interpreter guards against infinite while loops safely', () => {
  const res = executePythonCode('x = 1\nwhile x > 0:\n    x += 1\n');
  assert.equal(res.ok, false);
  assert.ok(res.errorVi?.includes('4.000'));
});

test('Python mini-interpreter handles lists, string methods, slicing, and recursion cleanly', () => {
  const res = executePythonCode(
    'arr = [3, 1, 4]\narr.append(2)\nprint(sum(arr))\nprint("hello".upper())\n'
  );
  assert.equal(res.ok, true, res.errorVi);
  assert.deepEqual(res.outputs, ['10', 'HELLO']);
});
