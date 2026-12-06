import { ExamAttempt, TopicCategory } from '../types/exam';

const DAY_MS = 86_400_000;

export type SpacedStageDays = 1 | 3 | 7;

export interface SpacedReviewItem {
  questionId: string;
  topic: TopicCategory;
  stageDays: SpacedStageDays;
  wrongCount: number;
  lastAnsweredAt: string;
  dueAt: string;
  dueAtMs: number;
  isDueNow: boolean;
}

export interface SpacedReviewSummary {
  dueItems: SpacedReviewItem[];
  upcomingItems: SpacedReviewItem[];
  totalPendingCount: number;
  masteredCount: number;
  skippedFlaggedCount: number;
}

interface InternalTracker {
  questionId: string;
  topic: TopicCategory;
  stageDays: SpacedStageDays;
  mastered: boolean;
  wrongCount: number;
  lastAnsweredAtMs: number;
  dueAtMs: number;
}

export function buildSpacedReviewSummary(params: {
  attempts: ExamAttempt[];
  availableQuestionIds?: Set<string>;
  flaggedQuestionIds?: Set<string>;
  nowMs?: number;
  maxDaily?: number;
}): SpacedReviewSummary {
  const nowMs = params.nowMs ?? Date.now();
  const maxDaily = Math.min(20, Math.max(1, params.maxDaily ?? 10));
  const flagged = params.flaggedQuestionIds ?? new Set<string>();

  const chronological = [...params.attempts].sort(
    (a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt)
  );

  const trackers = new Map<string, InternalTracker>();

  for (const att of chronological) {
    const tMs = Date.parse(att.completedAt);
    if (!Number.isFinite(tMs)) continue;

    for (const ans of att.answers) {
      if (!ans.questionId || ans.isSkipped) continue;
      const existing = trackers.get(ans.questionId);

      if (!ans.isCorrect) {
        trackers.set(ans.questionId, {
          questionId: ans.questionId,
          topic: ans.topic,
          stageDays: 1,
          mastered: false,
          wrongCount: (existing?.wrongCount ?? 0) + 1,
          lastAnsweredAtMs: tMs,
          dueAtMs: tMs + 1 * DAY_MS,
        });
      } else if (existing && !existing.mastered) {
        if (existing.stageDays === 1) {
          existing.stageDays = 3;
          existing.lastAnsweredAtMs = tMs;
          existing.dueAtMs = tMs + 3 * DAY_MS;
        } else if (existing.stageDays === 3) {
          existing.stageDays = 7;
          existing.lastAnsweredAtMs = tMs;
          existing.dueAtMs = tMs + 7 * DAY_MS;
        } else {
          existing.mastered = true;
          existing.lastAnsweredAtMs = tMs;
        }
      }
    }
  }

  let masteredCount = 0;
  let skippedFlaggedCount = 0;
  const dueAll: SpacedReviewItem[] = [];
  const upcomingAll: SpacedReviewItem[] = [];

  for (const tr of trackers.values()) {
    if (tr.mastered) {
      masteredCount += 1;
      continue;
    }
    if (flagged.has(tr.questionId)) {
      skippedFlaggedCount += 1;
      continue;
    }
    if (params.availableQuestionIds && !params.availableQuestionIds.has(tr.questionId)) {
      continue;
    }

    const isDueNow = tr.dueAtMs <= nowMs;
    const item: SpacedReviewItem = {
      questionId: tr.questionId,
      topic: tr.topic,
      stageDays: tr.stageDays,
      wrongCount: tr.wrongCount,
      lastAnsweredAt: new Date(tr.lastAnsweredAtMs).toISOString(),
      dueAt: new Date(tr.dueAtMs).toISOString(),
      dueAtMs: tr.dueAtMs,
      isDueNow,
    };
    if (isDueNow) dueAll.push(item);
    else upcomingAll.push(item);
  }

  dueAll.sort((a, b) => a.dueAtMs - b.dueAtMs || b.wrongCount - a.wrongCount);
  upcomingAll.sort((a, b) => a.dueAtMs - b.dueAtMs);

  return {
    dueItems: dueAll.slice(0, maxDaily),
    upcomingItems: upcomingAll.slice(0, maxDaily),
    totalPendingCount: dueAll.length + upcomingAll.length,
    masteredCount,
    skippedFlaggedCount,
  };
}
