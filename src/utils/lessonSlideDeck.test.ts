import test from 'node:test';
import assert from 'node:assert/strict';
import { SUBJECT_CURRICULUM_BUNDLES } from '../data/curriculumLibrary';
import { buildLessonDeckForChapter } from './lessonSlideDeck';

test('buildLessonDeckForChapter builds complete multi-slide decks for all 17 chapters across Scratch, Blockly, and Python', () => {
  let totalLessons = 0;
  let totalSlides = 0;

  for (const subject of ['scratch', 'blockly', 'python'] as const) {
    const bundle = SUBJECT_CURRICULUM_BUNDLES[subject];
    assert.ok(bundle.chapters.length >= 5, `Expected >= 5 chapters for ${subject}`);

    for (const ch of bundle.chapters) {
      const questions = bundle.chapterQuestionsMap[ch.id] ?? [];
      const deck = buildLessonDeckForChapter(ch, questions);
      totalLessons += 1;
      totalSlides += deck.slides.length;

      assert.equal(deck.chapterId, ch.id);
      assert.equal(deck.subject, subject);
      assert.ok(deck.slides.length >= 4, `Expected >= 4 slides for ${ch.id}`);
      assert.equal(deck.slides[0].kind, 'cover');
      assert.equal(deck.slides[1].kind, 'concepts');
      assert.equal(deck.slides[deck.slides.length - 1].kind, 'summary');

      // Slide indexes are strictly sequential 1..N
      deck.slides.forEach((sl, i) => {
        assert.equal(sl.index, i + 1);
        assert.ok(sl.teacherNote.trim().length > 10);
      });

      // If chapter has figures, at least 1 visual_example slide exists
      if (ch.figures.length > 0) {
        assert.ok(deck.slides.some((s) => s.kind === 'visual_example'));
      }
      // If chapter has questions, at least 1 interactive_quiz slide exists
      if (questions.length > 0) {
        assert.ok(deck.slides.some((s) => s.kind === 'interactive_quiz'));
      }
    }
  }

  assert.equal(totalLessons, 17);
  assert.ok(totalSlides >= 100, `Expected >= 100 generated slides, got ${totalSlides}`);
});
