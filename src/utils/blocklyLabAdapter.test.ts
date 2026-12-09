import test from 'node:test';
import assert from 'node:assert/strict';
import { CODING_LAB_EXERCISES } from './codingLabEngine';
import {
  blocklyBlocksToBlocklyState,
  executeBlocklyWorkspaceState,
  executeScratchWorkspaceState,
  scratchBlocksToBlocklyState,
  type BlocklyWorkspaceState,
} from './blocklyLabAdapter';

test('All 5 Scratch reference solutions round-trip through Blockly JSON state and pass 100% of checks', () => {
  const scratchExercises = CODING_LAB_EXERCISES.filter((e) => e.subject === 'scratch');
  assert.equal(scratchExercises.length, 5);

  for (const ex of scratchExercises) {
    const state = scratchBlocksToBlocklyState(ex.solutionScratch ?? []);
    assert.equal(state.blocks?.blocks[0]?.type, 'scratch_when_flag');
    const res = executeScratchWorkspaceState(state);
    assert.equal(res.ok, true, `${ex.id} failed to run: ${res.errorVi}`);
    const checks = ex.evaluateScratch!(res);
    assert.ok(checks.length > 0);
    for (const c of checks) {
      assert.equal(c.passed, true, `${ex.id} check failed: ${c.label} (${c.detail})`);
    }
  }
});

test('All 5 Blockly reference solutions round-trip through authentic Blockly JSON state and pass 100% of checks', () => {
  const blocklyExercises = CODING_LAB_EXERCISES.filter((e) => e.subject === 'blockly');
  assert.equal(blocklyExercises.length, 5);

  for (const ex of blocklyExercises) {
    const state = blocklyBlocksToBlocklyState(ex.solutionBlockly ?? []);
    assert.ok((state.blocks?.blocks.length ?? 0) > 0, `${ex.id} should produce blocks`);
    const res = executeBlocklyWorkspaceState(state);
    assert.equal(res.ok, true, `${ex.id} failed to run: ${res.errorVi}`);
    const checks = ex.evaluateBlockly!(res);
    assert.ok(checks.length > 0);
    for (const c of checks) {
      assert.equal(c.passed, true, `${ex.id} check failed: ${c.label} (${c.detail})`);
    }
  }
});

test('Blockly AST evaluator supports if/else, text ops, lists, and stops infinite while loops safely', () => {
  const logicState: BlocklyWorkspaceState = {
    variables: [{ id: 'var_n', name: 'n' }],
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'variables_set',
          fields: { VAR: { id: 'var_n' } },
          inputs: { VALUE: { block: { type: 'math_number', fields: { NUM: 7 } } } },
          next: {
            block: {
              type: 'controls_if',
              extraState: { hasElse: true },
              inputs: {
                IF0: {
                  block: {
                    type: 'math_number_property',
                    fields: { PROPERTY: 'PRIME' },
                    inputs: {
                      NUMBER_TO_CHECK: {
                        block: { type: 'variables_get', fields: { VAR: { id: 'var_n' } } },
                      },
                    },
                  },
                },
                DO0: {
                  block: {
                    type: 'text_print',
                    inputs: {
                      TEXT: {
                        block: {
                          type: 'text_reverse',
                          inputs: {
                            TEXT: { block: { type: 'text', fields: { TEXT: 'HKICO' } } },
                          },
                        },
                      },
                    },
                  },
                },
                ELSE: {
                  block: {
                    type: 'text_print',
                    inputs: { TEXT: { block: { type: 'text', fields: { TEXT: 'NO' } } } },
                  },
                },
              },
            },
          },
        },
      ],
    },
  };

  const res = executeBlocklyWorkspaceState(logicState);
  assert.equal(res.ok, true);
  assert.deepEqual(res.outputs, ['OCIKH']);

  const infiniteWhile: BlocklyWorkspaceState = {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'controls_whileUntil',
          fields: { MODE: 'WHILE' },
          inputs: {
            BOOL: { block: { type: 'logic_boolean', fields: { BOOL: 'TRUE' } } },
          },
        },
      ],
    },
  };

  const infRes = executeBlocklyWorkspaceState(infiniteWhile);
  assert.equal(infRes.ok, false);
  assert.match(infRes.errorVi ?? '', /2\.500/);
});
