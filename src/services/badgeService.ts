import { db } from '../db/database';
import { BADGE_CATALOG, BadgeDefinition } from '../data/badgesCatalog';
import { computeKentReadiness } from './masteryEngine';
import { awardBrainSparks } from './studioService';
import {
  BadgeId,
  MistakeQueueItem,
  QuestionAttempt,
  SkillMasteryRecord,
  StudySession,
  UnlockedBadgeRecord,
} from '../types/domain';

export interface BadgeEvaluationSnapshot {
  sessions: StudySession[];
  attempts: QuestionAttempt[];
  masteryRecords: SkillMasteryRecord[];
  mistakeQueue: MistakeQueueItem[];
  currentSession?: StudySession;
  currentSessionAttempts?: QuestionAttempt[];
  bounceBackAcedThisSession?: boolean;
}

export interface BadgeProgressInfo {
  current: number;
  target: number;
  percent: number;
  label: string;
}

export function computeBadgeProgress(
  badgeId: BadgeId,
  snapshot: BadgeEvaluationSnapshot
): BadgeProgressInfo {
  const completedSessions = snapshot.sessions.filter((s) => Boolean(s.completedAt));
  const clearedMistakes = snapshot.mistakeQueue.filter((m) => m.status === 'cleared').length;
  const smartHintWins = snapshot.attempts.filter((a) => a.isCorrect && a.hintsUsed > 0).length;
  const maxSkillLevel = snapshot.masteryRecords.reduce(
    (max, r) => Math.max(max, r.difficultyLevel),
    1
  );
  const nvrMatrixLvl =
    snapshot.masteryRecords.find((r) => r.subSkillId === 'nvr_matrices')?.difficultyLevel ?? 1;
  const pillarsPractised = new Set(snapshot.attempts.map((a) => a.pillar)).size;
  const readiness = computeKentReadiness(snapshot.masteryRecords);
  const pillarsAbove75 = readiness.pillars.filter((p) => p.hasData && !p.belowBenchmark).length;

  switch (badgeId) {
    case 'first_spark': {
      const c = Math.min(1, completedSessions.length);
      return { current: c, target: 1, percent: c * 100, label: `${c} / 1 session` };
    }
    case 'steady_thinker': {
      const curAns = (snapshot.currentSessionAttempts ?? []).filter((a) => a.chosenLabel !== null);
      const curZeroRush = curAns.length >= 5 && curAns.every((a) => a.errorType !== 'rushing');
      // Also check any past completed session
      let achieved = curZeroRush;
      if (!achieved && snapshot.attempts.length > 0) {
        const bySession = new Map<number, QuestionAttempt[]>();
        for (const a of snapshot.attempts) {
          if (a.chosenLabel !== null) {
            const list = bySession.get(a.sessionId) ?? [];
            list.push(a);
            bySession.set(a.sessionId, list);
          }
        }
        for (const list of bySession.values()) {
          if (list.length >= 5 && list.every((a) => a.errorType !== 'rushing')) {
            achieved = true;
            break;
          }
        }
      }
      const c = achieved ? 1 : 0;
      return { current: c, target: 1, percent: c * 100, label: achieved ? 'Achieved!' : '0 / 1 calm session' };
    }
    case 'bounce_back_hero': {
      const c = snapshot.bounceBackAcedThisSession ? 1 : 0;
      return {
        current: c,
        target: 1,
        percent: c * 100,
        label: c ? '3/3 Step-Up Aced!' : 'Ace 3/3 after a Mini-Lesson',
      };
    }
    case 'mistake_crusher': {
      const c = Math.min(5, clearedMistakes);
      return { current: c, target: 5, percent: Math.round((c / 5) * 100), label: `${c} / 5 mistakes cleared` };
    }
    case 'hint_strategist': {
      const c = Math.min(3, smartHintWins);
      return { current: c, target: 3, percent: Math.round((c / 3) * 100), label: `${c} / 3 hint-assisted wins` };
    }
    case 'level_climber': {
      const hasLevelUp =
        maxSkillLevel >= 2 || snapshot.sessions.some((s) => s.levelUps.length > 0);
      const c = hasLevelUp ? 1 : 0;
      return { current: c, target: 1, percent: c * 100, label: hasLevelUp ? 'Levelled up!' : 'Reach Level 2 in any skill' };
    }
    case 'nvr_detective': {
      const c = Math.min(4, nvrMatrixLvl);
      return { current: c, target: 4, percent: Math.round((c / 4) * 100), label: `Level ${nvrMatrixLvl} / 4 in Matrices` };
    }
    case 'all_rounder': {
      const c = Math.min(3, pillarsPractised);
      return { current: c, target: 3, percent: Math.round((c / 3) * 100), label: `${c} / 3 pillars tried` };
    }
    case 'exam_finisher': {
      const examDone = completedSessions.some((s) => {
        if (s.mode !== 'exam_sim' || s.totalQuestions === 0) return false;
        const sAtt = snapshot.attempts.filter(
          (a) => a.sessionId === s.id && a.chosenLabel !== null
        );
        return sAtt.length >= Math.ceil(s.totalQuestions / 2);
      });
      const curExamDone =
        snapshot.currentSession?.mode === 'exam_sim' &&
        (snapshot.currentSessionAttempts ?? []).filter((a) => a.chosenLabel !== null).length >=
          Math.ceil((snapshot.currentSession.totalQuestions || 1) / 2);
      const c = examDone || curExamDone ? 1 : 0;
      return { current: c, target: 1, percent: c * 100, label: c ? 'Exam completed!' : '0 / 1 timed exam' };
    }
    case 'kent_shield_keeper': {
      const c = Math.min(3, pillarsAbove75);
      return { current: c, target: 3, percent: Math.round((c / 3) * 100), label: `${c} / 3 pillars ≥75%` };
    }
  }
}

export function evaluateEligibleNewBadges(
  existingBadges: UnlockedBadgeRecord[],
  snapshot: BadgeEvaluationSnapshot
): BadgeDefinition[] {
  const owned = new Set(existingBadges.map((b) => b.id));
  const newlyEarned: BadgeDefinition[] = [];

  for (const badge of BADGE_CATALOG) {
    if (owned.has(badge.id)) continue;
    const progress = computeBadgeProgress(badge.id, snapshot);
    if (progress.current >= progress.target) {
      newlyEarned.push(badge);
    }
  }
  return newlyEarned;
}

/**
 * Evaluates all resilience badges against IndexedDB + current session,
 * saves newly unlocked badges onto StudentProfile, and awards bonus Brain Sparks!
 */
export async function checkAndAwardResilienceBadges(params: {
  currentSession: StudySession;
  currentSessionAttempts: QuestionAttempt[];
  bounceBackAcedThisSession: boolean;
}): Promise<{ newlyUnlocked: BadgeDefinition[]; bonusSparksAwarded: number }> {
  const [profile, sessions, attempts, masteryRecords, mistakeQueue] = await Promise.all([
    db.profiles.toCollection().first(),
    db.sessions.toArray(),
    db.attempts.toArray(),
    db.skillMastery.toArray(),
    db.mistakeQueue.toArray(),
  ]);

  if (!profile || profile.id == null) {
    return { newlyUnlocked: [], bonusSparksAwarded: 0 };
  }

  const existing = profile.unlockedBadges ?? [];
  const newlyUnlocked = evaluateEligibleNewBadges(existing, {
    sessions,
    attempts,
    masteryRecords,
    mistakeQueue,
    currentSession: params.currentSession,
    currentSessionAttempts: params.currentSessionAttempts,
    bounceBackAcedThisSession: params.bounceBackAcedThisSession,
  });

  if (newlyUnlocked.length === 0) {
    return { newlyUnlocked: [], bonusSparksAwarded: 0 };
  }

  const now = new Date().toISOString();
  const nextBadges: UnlockedBadgeRecord[] = [
    ...existing,
    ...newlyUnlocked.map((b) => ({ id: b.id, unlockedAt: now })),
  ];

  await db.profiles.update(profile.id, {
    unlockedBadges: nextBadges,
    updatedAt: now,
  });

  const bonusSparksAwarded = newlyUnlocked.reduce((sum, b) => sum + b.bonusSparks, 0);
  await awardBrainSparks(bonusSparksAwarded);

  return { newlyUnlocked, bonusSparksAwarded };
}
