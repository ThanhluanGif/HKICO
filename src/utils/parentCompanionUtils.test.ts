import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateHomeConversationPrompts,
  sanitizeKudoInput,
} from './parentCompanionUtils';

test('sanitizeKudoInput validates bounds and whitelists emojis safely', () => {
  const bad = sanitizeKudoInput(' ', '🌟');
  assert.equal(bad.ok, false);

  const ok = sanitizeKudoInput('  Con làm   tốt lắm!  ', 'invalid-emoji');
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.message, 'Con làm tốt lắm!');
    assert.equal(ok.emoji, '🌟');
  }

  const rocket = sanitizeKudoInput('Siêu tuyệt vời!', '🚀');
  assert.equal(rocket.ok, true);
  if (rocket.ok) {
    assert.equal(rocket.emoji, '🚀');
  }
});

test('generateHomeConversationPrompts returns 3 parent-friendly code-free prompts', () => {
  const loopPrompts = generateHomeConversationPrompts({
    weakTopic: 'loops',
    subject: 'blockly',
  });
  assert.equal(loopPrompts.length, 3);
  assert.ok(loopPrompts[0].includes('Vòng lặp'));

  const genericPrompts = generateHomeConversationPrompts({
    weakTopic: null,
    subject: 'scratch',
  });
  assert.equal(genericPrompts.length, 3);
  assert.ok(genericPrompts[0].includes('Scratch'));
});
