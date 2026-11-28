import { db } from '../db/database';
import { KENT_BENCHMARK_PERCENT, PILLARS, SUB_SKILLS, SUB_SKILL_MAP } from '../data/curriculum';
import {
  DifficultyLevel,
  ErrorClassification,
  MasteryState,
  PillarId,
  Question,
  QuestionAttempt,
  SkillMasteryRecord,
  SubSkillId,
} from '../types/domain';

/**
 * Classify a single wrong attempt as 'rushing' vs 'conceptual'
 */
export function classifyAttemptError(
  subSkillId: SubSkillId,
  isCorrect: boolean,
  timeSeconds: number,
  hintsUsed: number
): ErrorClassification {
  if (isCorrect) return 'none';
  const def = SUB_SKILL_MAP[subSkillId];
  // Very fast wrong answer with no hints -> rushing / careless slip
  if (timeSeconds <= def.rushingThresholdSeconds && hintsUsed === 0) {
    return 'rushing';
  }
  // Slow or struggled even with hints -> conceptual gap
  return 'conceptual';
}

export interface MasteryUpdateResult {
  updatedRecord: SkillMasteryRecord;
  promotedFrom?: DifficultyLevel;
  demotedFromMastered?: boolean;
  needsIntervention: boolean;
}

/**
 * Closed-loop skill mastery update after each question attempt:
 * - Tracks rolling window of last 8 attempts per sub-skill
 * - Auto-promotes difficultyLevel (1 -> 5) when achieving >=80% accuracy WITHOUT hints
 *   across the recent >=3 unassisted attempts at this level
 * - Handles spaced-repetition check-in slip (mastered -> building)
 * - Flags `needs_help` when accuracy < 55% or 2+ recent misses
 */
export async function recordAttemptAndUpdateMastery(
  attempt: Omit<QuestionAttempt, 'id'>,
  question: Question
): Promise<MasteryUpdateResult> {
  await db.attempts.add(attempt);

  const existing = await db.skillMastery.get(attempt.subSkillId);
  const record: SkillMasteryRecord = existing ?? {
    subSkillId: attempt.subSkillId,
    pillar: attempt.pillar,
    difficultyLevel: 1,
    masteryState: 'building',
    recentAccuracy: 0,
    avgTimeSeconds: 0,
    totalAttempts: 0,
    correctAttempts: 0,
    streakNoHints: 0,
    recentResults: [],
    lastPracticedAt: null,
  };

  const recentResults = [
    ...record.recentResults,
    {
      correct: attempt.isCorrect,
      hintsUsed: attempt.hintsUsed,
      timeSeconds: attempt.timeSeconds,
      timestamp: attempt.timestamp,
    },
  ].slice(-8);

  const totalAttempts = record.totalAttempts + 1;
  const correctAttempts = record.correctAttempts + (attempt.isCorrect ? 1 : 0);
  const recentAccuracy = Math.round(
    (recentResults.filter((r) => r.correct).length / recentResults.length) * 100
  );
  const avgTimeSeconds = Math.round(
    recentResults.reduce((sum, r) => sum + r.timeSeconds, 0) / recentResults.length
  );

  let difficultyLevel: DifficultyLevel = record.difficultyLevel;
  let masteryState: MasteryState = record.masteryState;
  let streakNoHints =
    attempt.isCorrect && attempt.hintsUsed === 0 ? record.streakNoHints + 1 : 0;

  let promotedFrom: DifficultyLevel | undefined;
  let demotedFromMastered = false;

  // Spaced repetition check-in slip
  if (attempt.isCheckIn && !attempt.isCorrect && record.masteryState === 'mastered') {
    masteryState = 'building';
    demotedFromMastered = true;
  } else {
    // Evaluate promotion rule: >=80% accuracy WITHOUT hints over last 4+ (or 3 consecutive no-hint)
    const noHintWindow = recentResults.slice(-5);
    const noHintCorrectCount = noHintWindow.filter((r) => r.correct && r.hintsUsed === 0).length;
    const noHintRate = noHintWindow.length > 0 ? noHintCorrectCount / noHintWindow.length : 0;

    if (
      (noHintWindow.length >= 4 && noHintRate >= 0.8 && attempt.isCorrect && attempt.hintsUsed === 0) ||
      streakNoHints >= 4
    ) {
      if (difficultyLevel < 5) {
        promotedFrom = difficultyLevel;
        difficultyLevel = (difficultyLevel + 1) as DifficultyLevel;
        streakNoHints = 0;
        masteryState = difficultyLevel >= 4 ? 'proficient' : 'building';
      } else {
        masteryState = 'mastered';
      }
    } else {
      // Standard state classification
      const lastTwo = recentResults.slice(-2);
      const lastTwoWrong = lastTwo.length === 2 && lastTwo.every((r) => !r.correct);

      if (lastTwoWrong || (recentResults.length >= 3 && recentAccuracy < 55)) {
        masteryState = 'needs_help';
      } else if (difficultyLevel >= 4 && recentAccuracy >= 85 && recentResults.length >= 4) {
        masteryState = 'mastered';
      } else if (recentAccuracy >= 75 && recentResults.length >= 3) {
        masteryState = 'proficient';
      } else {
        masteryState = 'building';
      }
    }
  }

  const updatedRecord: SkillMasteryRecord = {
    ...record,
    difficultyLevel,
    masteryState,
    recentAccuracy,
    avgTimeSeconds,
    totalAttempts,
    correctAttempts,
    streakNoHints,
    recentResults,
    lastPracticedAt: attempt.timestamp,
  };

  await db.skillMastery.put(updatedRecord);

  // Manage local Mistake Queue
  if (!attempt.isCorrect) {
    // Check if an open mistake for this exact question exists
    const existingMistake = await db.mistakeQueue
      .where('subSkillId')
      .equals(attempt.subSkillId)
      .filter((m) => m.status === 'pending' && m.originalQuestion.prompt === question.prompt)
      .first();

    if (existingMistake && existingMistake.id != null) {
      await db.mistakeQueue.update(existingMistake.id, {
        timesMissed: existingMistake.timesMissed + 1,
        chosenWrongLabel: attempt.chosenLabel,
        errorType: attempt.errorType,
        lastReviewedAt: attempt.timestamp,
      });
    } else {
      await db.mistakeQueue.add({
        subSkillId: attempt.subSkillId,
        pillar: attempt.pillar,
        difficultyLevel: attempt.difficultyLevel,
        originalQuestion: question,
        chosenWrongLabel: attempt.chosenLabel,
        errorType: attempt.errorType,
        timesMissed: 1,
        timesCleared: 0,
        status: 'pending',
        createdAt: attempt.timestamp,
        lastReviewedAt: null,
      });
    }
  } else if (question.mistakeQueueId != null && attempt.hintsUsed === 0) {
    // Student conquered a mistake variation without hints!
    const item = await db.mistakeQueue.get(question.mistakeQueueId);
    if (item && item.id != null) {
      await db.mistakeQueue.update(item.id, {
        timesCleared: item.timesCleared + 1,
        status: 'cleared',
        lastReviewedAt: attempt.timestamp,
      });
    }
  } else if (question.mistakeQueueId != null && attempt.hintsUsed > 0) {
    // Solved with hints: update reviewed timestamp, keep pending until solved independently
    await db.mistakeQueue.update(question.mistakeQueueId, {
      lastReviewedAt: attempt.timestamp,
    });
  }

  return {
    updatedRecord,
    promotedFrom,
    demotedFromMastered,
    needsIntervention: updatedRecord.masteryState === 'needs_help',
  };
}

export interface PillarReadiness {
  pillar: PillarId;
  name: string;
  accuracyPercent: number;
  avgLevel: number;
  practicedSkills: number;
  totalSkills: number;
  belowBenchmark: boolean;
  hasData: boolean;
}

export function computeKentReadiness(records: SkillMasteryRecord[]): {
  pillars: PillarReadiness[];
  anyPillarBelowBenchmark: boolean;
  overallReady: boolean;
} {
  const pillars: PillarReadiness[] = PILLARS.map((p) => {
    const skillsForPillar = SUB_SKILLS.filter((s) => s.pillar === p.id);
    const matching = records.filter((r) => r.pillar === p.id);
    const practiced = matching.filter((r) => r.totalAttempts > 0);
    const hasData = practiced.length > 0;

    const accuracyPercent = hasData
      ? Math.round(practiced.reduce((sum, r) => sum + r.recentAccuracy, 0) / practiced.length)
      : 0;

    const avgLevel = hasData
      ? Number(
          (practiced.reduce((sum, r) => sum + r.difficultyLevel, 0) / practiced.length).toFixed(1)
        )
      : 1;

    return {
      pillar: p.id,
      name: p.name,
      accuracyPercent,
      avgLevel,
      practicedSkills: practiced.length,
      totalSkills: skillsForPillar.length,
      belowBenchmark: hasData && accuracyPercent < KENT_BENCHMARK_PERCENT,
      hasData,
    };
  });

  const anyPillarBelowBenchmark = pillars.some((p) => p.belowBenchmark);
  const allHaveData = pillars.every((p) => p.hasData);
  const overallReady = allHaveData && !anyPillarBelowBenchmark;

  return { pillars, anyPillarBelowBenchmark, overallReady };
}

/**
 * Selects the highest-priority weak sub-skills for Guided Improvement Mode
 */
export function rankWeakestSubSkills(records: SkillMasteryRecord[], limit = 3): SkillMasteryRecord[] {
  const stateWeight: Record<MasteryState, number> = {
    needs_help: 0,
    building: 1,
    proficient: 2,
    mastered: 3,
  };

  return [...records]
    .sort((a, b) => {
      const sw = stateWeight[a.masteryState] - stateWeight[b.masteryState];
      if (sw !== 0) return sw;
      // Unpracticed skills get early baseline attention
      if (a.totalAttempts === 0 && b.totalAttempts > 0) return -1;
      if (b.totalAttempts === 0 && a.totalAttempts > 0) return 1;
      if (a.recentAccuracy !== b.recentAccuracy) return a.recentAccuracy - b.recentAccuracy;
      return a.difficultyLevel - b.difficultyLevel;
    })
    .slice(0, limit);
}

/**
 * Selects 1-2 previously mastered (or proficient) sub-skills due for spaced-repetition check-in
 */
export function selectRetentionCheckInSkills(
  records: SkillMasteryRecord[],
  excludeIds: Set<SubSkillId>,
  maxCount = 2
): SkillMasteryRecord[] {
  const candidates = records
    .filter(
      (r) =>
        !excludeIds.has(r.subSkillId) &&
        (r.masteryState === 'mastered' || r.masteryState === 'proficient') &&
        r.totalAttempts >= 2
    )
    .sort((a, b) => {
      // Oldest practiced first (spaced repetition!)
      const ta = a.lastPracticedAt ? new Date(a.lastPracticedAt).getTime() : 0;
      const tb = b.lastPracticedAt ? new Date(b.lastPracticedAt).getTime() : 0;
      return ta - tb;
    });

  return candidates.slice(0, maxCount);
}
