import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALL_EXAMS } from '../data/exams';
import { validateChatMessageInput } from './accountValidation';
import {
  buildLastMessagePreview,
  canRevealQuestionAnswer,
  CHAT_MEDIA_LIMITS,
  formatAudioDuration,
  resolveAttachedQuestionRecord,
  validateChatMediaPayload,
} from './chatMedia';

describe('chatMedia validation & question attachment resolution', () => {
  it('accepts valid compressed image and audio Data URLs and rejects invalid/oversized payloads', () => {
    const validPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const imgRes = validateChatMediaPayload({
      mediaType: 'image',
      mediaDataUrl: validPng,
      mediaMimeType: 'image/png',
      mediaFileName: 'bai-tap.png',
    });
    assert.equal(imgRes.valid, true);
    assert.equal(imgRes.sanitized?.mediaType, 'image');
    assert.equal(imgRes.sanitized?.mediaDurationSec, 0);

    const validAudio = 'data:audio/webm;codecs=opus;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQ==';
    const audioRes = validateChatMediaPayload({
      mediaType: 'audio',
      mediaDataUrl: validAudio,
      mediaMimeType: 'audio/webm;codecs=opus',
      mediaDurationSec: 14.6,
      mediaFileName: 'voice.webm',
    });
    assert.equal(audioRes.valid, true);
    assert.equal(audioRes.sanitized?.mediaType, 'audio');
    assert.equal(audioRes.sanitized?.mediaDurationSec, 15);

    const quotedAudio = validateChatMediaPayload({
      mediaType: 'audio',
      mediaDataUrl: 'data:audio/mp4;codecs="mp4a.40.2";base64,GkXfo59ChoEBQveBAULygQ==',
      mediaMimeType: 'audio/mp4;codecs="mp4a.40.2"',
      mediaDurationSec: 5,
    });
    assert.equal(quotedAudio.valid, true);

    const mp3Audio = validateChatMediaPayload({
      mediaType: 'audio',
      mediaDataUrl: 'data:audio/mp3;base64,SUQzAwAAAAAAFlRJVDIAAA==',
      mediaMimeType: 'audio/mp3',
      mediaDurationSec: 3,
    });
    assert.equal(mp3Audio.valid, true);

    // Accept large compressed JPEG (~300KB) within Firestore cap
    const largeJpeg = validateChatMediaPayload({
      mediaType: 'image',
      mediaDataUrl: `data:image/jpeg;base64,${'A'.repeat(290_000)}`,
      mediaMimeType: 'image/jpeg',
    });
    assert.equal(largeJpeg.valid, true);

    // Reject script / SVG data URL disguised as image
    const svgRes = validateChatMediaPayload({
      mediaType: 'image',
      mediaDataUrl: 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+',
    });
    assert.equal(svgRes.valid, false);

    // Reject oversized data URL above Firestore cap
    const hugeRes = validateChatMediaPayload({
      mediaType: 'image',
      mediaDataUrl: `data:image/jpeg;base64,${'A'.repeat(CHAT_MEDIA_LIMITS.maxDataUrlLength + 10)}`,
    });
    assert.equal(hugeRes.valid, false);
  });

  it('builds clean Vietnamese last-message previews for image, voice, and attached question messages', () => {
    assert.equal(
      buildLastMessagePreview({ text: '', mediaType: 'image' }),
      '[Hình ảnh]'
    );
    assert.equal(
      buildLastMessagePreview({
        text: '',
        mediaType: 'audio',
        mediaDurationSec: 12,
      }),
      '[Tin nhắn thoại 0:12]'
    );
    assert.equal(
      buildLastMessagePreview({
        text: 'Thầy xem giúp em câu này ạ',
        attachmentType: 'question',
        attachmentLabel: 'Đề số 1 · Câu 5',
      }),
      '[Câu hỏi: Đề số 1 · Câu 5] Thầy xem giúp em câu này ạ'
    );
    assert.equal(formatAudioDuration(65), '1:05');
  });

  it('allows empty caption when an image, voice clip, or question is attached, and blocks blank messages without attachments', () => {
    assert.equal(validateChatMessageInput('   ').valid, false);
    assert.equal(
      validateChatMessageInput('   ', { hasAttachment: true }).valid,
      true
    );
  });

  it('resolves attached HKICO questions across Scratch, Blockly, and Python and gates answers by role/completion', () => {
    const sampleScratch = ALL_EXAMS.find((e) => e.subject === 'scratch')!.questions[0];
    const sampleBlockly = ALL_EXAMS.find((e) => e.subject === 'blockly')!.questions[0];
    const samplePython = ALL_EXAMS.find((e) => e.subject === 'python')!.questions[0];

    for (const q of [sampleScratch, sampleBlockly, samplePython]) {
      const rec = resolveAttachedQuestionRecord(q.id);
      assert.ok(rec, `Expected record for ${q.id}`);
      assert.equal(rec.question.id, q.id);
      assert.equal(rec.question.number, q.number);
    }

    assert.equal(resolveAttachedQuestionRecord('non_existent_id'), null);

    // Teachers and Superadmin can inspect official answers for any attached question
    assert.equal(
      canRevealQuestionAnswer({ role: 'teacher', questionId: sampleBlockly.id }),
      true
    );
    assert.equal(
      canRevealQuestionAnswer({ role: 'superadmin', questionId: samplePython.id }),
      true
    );

    // Students only see official answer if completed
    assert.equal(
      canRevealQuestionAnswer({
        role: 'student',
        questionId: sampleBlockly.id,
        completedQuestionIds: [],
      }),
      false
    );
    assert.equal(
      canRevealQuestionAnswer({
        role: 'student',
        questionId: sampleBlockly.id,
        completedQuestionIds: [sampleBlockly.id],
      }),
      true
    );
  });
});
