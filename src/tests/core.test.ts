import { describe, expect, it } from 'vitest';
import { SUB_SKILLS } from '../data/curriculum';
import { generateNvrQuestion, visualGlyphKey } from '../data/nvrGenerator';
import { getQuestionsForSubSkill } from '../data/starterBank';
import {
  classifyAttemptError,
  computeKentReadiness,
  rankWeakestSubSkills,
  selectRetentionCheckInSkills,
} from '../services/masteryEngine';
import { formatExamCountdown, getUpcomingKentSittings } from '../utils/examDate';
import { calculateSessionSparks, countAffordableNewUnlocks } from '../services/studioService';
import { evaluateEligibleNewBadges } from '../services/badgeService';
import { DifficultyLevel, MistakeQueueItem, QuestionAttempt, SkillMasteryRecord, StudentProfile, SubSkillId } from '../types/domain';

describe('Kent 11+ Domain & Question Bank', () => {
  it('delivers valid 5-option (A-E) questions for every single Kent 11+ sub-skill', () => {
    for (const skill of SUB_SKILLS) {
      const qs = getQuestionsForSubSkill(skill.id, 3, 2);
      expect(qs.length).toBeGreaterThanOrEqual(1);
      for (const q of qs) {
        expect(q.options).toHaveLength(5);
        expect(q.options.map((o) => o.label)).toEqual(['A', 'B', 'C', 'D', 'E']);
        expect(['A', 'B', 'C', 'D', 'E']).toContain(q.correctLabel);
        expect(q.hint1.length).toBeGreaterThan(5);
        expect(q.hint2.length).toBeGreaterThan(5);
        expect(q.explanation.length).toBeGreaterThan(5);
      }
    }
  });

  it('generates procedural NVR SVG questions across all 5 NVR sub-skills and Levels 1-5 with 5 visually distinct options', () => {
    const nvrSkills: SubSkillId[] = [
      'nvr_sequences',
      'nvr_rotations',
      'nvr_reflections',
      'nvr_odd_one_out',
      'nvr_matrices',
    ];
    for (const skill of nvrSkills) {
      for (const lvl of [1, 2, 3, 4, 5] as DifficultyLevel[]) {
        for (let iter = 0; iter < 15; iter++) {
          const q = generateNvrQuestion(skill, lvl);
          expect(q.nvrPrompt).toBeDefined();
          expect(q.options).toHaveLength(5);
          expect(q.options.every((o) => Boolean(o.nvrGlyph))).toBe(true);
          const keys = new Set(q.options.map((o) => visualGlyphKey(o.nvrGlyph!)));
          expect(keys.size).toBe(5);
        }
      }
    }
  });
});

describe('Closed-Loop Adaptive Mastery Engine', () => {
  it('distinguishes rushing errors from conceptual gaps', () => {
    // Very fast + wrong + 0 hints => rushing
    expect(classifyAttemptError('math_fdp', false, 4, 0)).toBe('rushing');
    // Slow + wrong => conceptual
    expect(classifyAttemptError('math_fdp', false, 42, 0)).toBe('conceptual');
    // Used hints + still wrong => conceptual
    expect(classifyAttemptError('math_fdp', false, 5, 1)).toBe('conceptual');
    // Correct => none
    expect(classifyAttemptError('math_fdp', true, 12, 0)).toBe('none');
  });

  it('flags Kent Readiness alert if even ONE pillar is below 75%', () => {
    const mockRecords: SkillMasteryRecord[] = [
      {
        subSkillId: 'eng_spag',
        pillar: 'english',
        difficultyLevel: 3,
        masteryState: 'proficient',
        recentAccuracy: 85,
        avgTimeSeconds: 20,
        totalAttempts: 6,
        correctAttempts: 5,
        streakNoHints: 2,
        recentResults: [],
        lastPracticedAt: '2026-11-28T10:00:00Z',
      },
      {
        subSkillId: 'math_fdp',
        pillar: 'maths',
        difficultyLevel: 2,
        masteryState: 'needs_help',
        recentAccuracy: 60,
        avgTimeSeconds: 40,
        totalAttempts: 5,
        correctAttempts: 3,
        streakNoHints: 0,
        recentResults: [],
        lastPracticedAt: '2026-11-28T10:00:00Z',
      },
      {
        subSkillId: 'vr_series',
        pillar: 'reasoning',
        difficultyLevel: 4,
        masteryState: 'mastered',
        recentAccuracy: 90,
        avgTimeSeconds: 22,
        totalAttempts: 8,
        correctAttempts: 7,
        streakNoHints: 4,
        recentResults: [],
        lastPracticedAt: '2026-11-20T10:00:00Z',
      },
    ];

    const readiness = computeKentReadiness(mockRecords);
    expect(readiness.anyPillarBelowBenchmark).toBe(true);
    expect(readiness.overallReady).toBe(false);
    expect(readiness.pillars.find((p) => p.pillar === 'maths')?.belowBenchmark).toBe(true);
    expect(readiness.pillars.find((p) => p.pillar === 'english')?.belowBenchmark).toBe(false);

    const weakest = rankWeakestSubSkills(mockRecords, 2);
    expect(weakest[0].subSkillId).toBe('math_fdp');

    const checkIns = selectRetentionCheckInSkills(mockRecords, new Set(['math_fdp']), 2);
    expect(checkIns[0].subSkillId).toBe('vr_series');
  });

  it('computes upcoming Kent Test September sittings and countdown labels', () => {
    const refNow = new Date('2026-11-28T12:00:00Z');
    const sittings = getUpcomingKentSittings(3, refNow);
    expect(sittings.map((s) => s.label)).toEqual(['Sep 2027', 'Sep 2028', 'Sep 2029']);
    expect(sittings[0].isoDate).toBe('2027-09-09'); // 2nd Thursday of Sept 2027

    const countdown = formatExamCountdown('2027-09-09', refNow);
    expect(countdown.shortBadge).toMatch(/Sept? 2027/);
    expect(countdown.shortBadge).toContain('41 weeks left');
  });

  it('awards effort-first Brain Sparks even for missed questions and counts affordable Studio unlocks', () => {
    const sparks = calculateSessionSparks({
      totalQuestions: 8,
      correctCount: 3,
      noHintCorrectCount: 2,
      mistakesConqueredCount: 1,
      miniLessonsCompleted: 1,
      levelUpsCount: 1,
    });
    // 8*5 effort + 3*5 right + 2*2 no-hint + 20 mistake + 25 lesson + 30 levelUp + 15 finish = 149
    expect(sparks.effortQuestions).toBe(40);
    expect(sparks.total).toBe(149);

    const mockProfile: StudentProfile = {
      name: 'Maya',
      targetExamDate: '2027-09-09',
      streakDays: 3,
      brainSparks: 65,
      lifetimeSparks: 65,
      createdAt: '2026-11-28T00:00:00Z',
      updatedAt: '2026-11-28T00:00:00Z',
    };
    // At 65 Sparks: Owl (40), Emerald Forest (60), Steady Thinker (30), Word Wizard (65) = 4 unlocks!
    expect(countAffordableNewUnlocks(mockProfile)).toBe(4);
  });

  it('unlocks Resilience Badges for Steady Thinker, Bounce-Back Hero, Mistake Crusher, and NVR Detective', () => {
    const sampleAttempts: QuestionAttempt[] = [1, 2, 3, 4, 5].map((n) => ({
      sessionId: 1,
      questionId: `q-${n}`,
      pillar: 'reasoning',
      subSkillId: 'nvr_matrices',
      difficultyLevel: 4,
      promptSnapshot: 'Matrix',
      chosenLabel: 'A',
      correctLabel: n <= 4 ? 'A' : 'B',
      isCorrect: n <= 4,
      timeSeconds: 28,
      hintsUsed: 0,
      errorType: n <= 4 ? 'none' : 'conceptual', // zero rushing slips!
      isCheckIn: false,
      timestamp: '2026-11-28T12:00:00Z',
    }));

    const clearedMistakes: MistakeQueueItem[] = [1, 2, 3, 4, 5].map((id) => ({
      id,
      subSkillId: 'math_fdp',
      pillar: 'maths',
      difficultyLevel: 2,
      originalQuestion: getQuestionsForSubSkill('math_fdp', 2, 1)[0],
      chosenWrongLabel: 'A',
      errorType: 'conceptual',
      timesMissed: 1,
      timesCleared: 1,
      status: 'cleared',
      createdAt: '2026-11-27T10:00:00Z',
      lastReviewedAt: '2026-11-28T12:00:00Z',
    }));

    const mastery: SkillMasteryRecord[] = [
      {
        subSkillId: 'nvr_matrices',
        pillar: 'reasoning',
        difficultyLevel: 4,
        masteryState: 'proficient',
        recentAccuracy: 80,
        avgTimeSeconds: 28,
        totalAttempts: 5,
        correctAttempts: 4,
        streakNoHints: 2,
        recentResults: [],
        lastPracticedAt: '2026-11-28T12:00:00Z',
      },
    ];

    const unlocked = evaluateEligibleNewBadges([], {
      sessions: [],
      attempts: sampleAttempts,
      masteryRecords: mastery,
      mistakeQueue: clearedMistakes,
      currentSessionAttempts: sampleAttempts,
      bounceBackAcedThisSession: true,
    });
    const ids = unlocked.map((b) => b.id);
    expect(ids).toContain('steady_thinker');
    expect(ids).toContain('bounce_back_hero');
    expect(ids).toContain('mistake_crusher');
    expect(ids).toContain('nvr_detective');
    expect(ids).toContain('level_climber');

    // Already-owned badges must never be re-awarded
    const secondRun = evaluateEligibleNewBadges(
      unlocked.map((b) => ({ id: b.id, unlockedAt: '2026-11-28T12:00:00Z' })),
      {
        sessions: [],
        attempts: sampleAttempts,
        masteryRecords: mastery,
        mistakeQueue: clearedMistakes,
        currentSessionAttempts: sampleAttempts,
        bounceBackAcedThisSession: true,
      }
    );
    expect(secondRun).toHaveLength(0);
  });
});
