import { db } from '../db/database';
import { EXAM_PRESETS, SUB_SKILL_MAP } from '../data/curriculum';
import { getQuestionsForSubSkill, getStarterQuestionsByPillar } from '../data/starterBank';
import {
  DifficultyLevel,
  ExamPresetId,
  LearningMode,
  PillarId,
  Question,
  SkillMasteryRecord,
  SubSkillId,
} from '../types/domain';
import { rankWeakestSubSkills, selectRetentionCheckInSkills } from './masteryEngine';
import { generateAdaptiveAiQuestion, generateMistakeVariation, hasAiEnabled } from './geminiService';

export interface BuiltSessionPlan {
  mode: LearningMode;
  examPreset?: ExamPresetId;
  title: string;
  durationSeconds?: number; // Defined for exam_sim
  questions: Question[];
  usedAi: boolean;
}

/**
 * Mode 1: Guided Improvement Mode
 * - Targets weakest sub-skills (or a specific focus sub-skill / pillar)
 * - Injects 1-2 spaced-repetition "check-in" questions from previously mastered/proficient skills
 * - Uses Gemini for fresh complexity-scaled questions when API key is configured & online
 */
export async function buildGuidedSession(options?: {
  focusSubSkillId?: SubSkillId;
  focusPillar?: PillarId;
  questionCount?: number;
}): Promise<BuiltSessionPlan> {
  const count = options?.questionCount ?? 8;
  const records = await db.skillMastery.toArray();
  const recordMap = new Map<SubSkillId, SkillMasteryRecord>(records.map((r) => [r.subSkillId, r]));

  let targetRecords: SkillMasteryRecord[];
  if (options?.focusSubSkillId) {
    const rec = recordMap.get(options.focusSubSkillId);
    // Keep targeted sub-skill sessions focused on that exact chosen sub-skill
    targetRecords = rec ? [rec] : rankWeakestSubSkills(records, 3);
  } else if (options?.focusPillar) {
    targetRecords = rankWeakestSubSkills(
      records.filter((r) => r.pillar === options.focusPillar),
      3
    );
  } else {
    targetRecords = rankWeakestSubSkills(records, 3);
  }

  const targetIds = new Set(targetRecords.map((r) => r.subSkillId));
  const checkInRecords = selectRetentionCheckInSkills(records, targetIds, 2);
  const coreCount = Math.max(4, count - checkInRecords.length);

  const questions: Question[] = [];
  const excludeIds = new Set<string>();
  let usedAi = false;
  const aiReady = hasAiEnabled();

  for (let i = 0; i < coreCount; i++) {
    const rec = targetRecords[i % targetRecords.length];
    if (!rec) break;

    // Try Gemini on the first 2 focus questions if online + API key set, to keep startup snappy!
    if (aiReady && i < 2 && SUB_SKILL_MAP[rec.subSkillId].track !== 'nvr') {
      const aiQ = await generateAdaptiveAiQuestion(rec.subSkillId, rec.difficultyLevel);
      if (aiQ) {
        questions.push(aiQ);
        usedAi = true;
        continue;
      }
    }

    const fallback = getQuestionsForSubSkill(rec.subSkillId, rec.difficultyLevel, 1, excludeIds)[0];
    if (fallback) questions.push(fallback);
  }

  // Inject 1-2 Spaced Repetition Check-In questions
  for (const checkRec of checkInRecords) {
    const q = getQuestionsForSubSkill(checkRec.subSkillId, checkRec.difficultyLevel, 1, excludeIds)[0];
    if (q) {
      questions.push({ ...q, isCheckIn: true });
    }
  }

  const leadSkill = targetRecords[0] ? SUB_SKILL_MAP[targetRecords[0].subSkillId].shortName : 'Kent Mix';
  const title = options?.focusSubSkillId
    ? `Guided Practice: ${SUB_SKILL_MAP[options.focusSubSkillId].shortName}`
    : options?.focusPillar
    ? `Guided ${options.focusPillar[0].toUpperCase() + options.focusPillar.slice(1)} Boost`
    : `Guided Improvement · ${leadSkill}`;

  return {
    mode: 'guided',
    title,
    questions,
    usedAi,
  };
}

/**
 * Mode 2: Conquer My Mistakes
 * - Pulls pending mistakes from IndexedDB mistakeQueue
 * - Generates similar-but-fresh variations (AI when connected, procedural/sibling offline)
 */
export async function buildConquerMistakesSession(maxQuestions = 6): Promise<BuiltSessionPlan> {
  const pending = await db.mistakeQueue
    .where('status')
    .equals('pending')
    .toArray();

  // Prioritize most frequently missed / oldest unreviewed
  const sorted = pending
    .sort((a, b) => b.timesMissed - a.timesMissed || a.createdAt.localeCompare(b.createdAt))
    .slice(0, maxQuestions);

  const questions: Question[] = [];
  let usedAi = false;

  // Generate fresh variations (in parallel for speed when AI is active)
  const generated = await Promise.all(sorted.map((item) => generateMistakeVariation(item)));
  for (const q of generated) {
    if (q.source === 'ai_variation') usedAi = hasAiEnabled();
    questions.push(q);
  }

  return {
    mode: 'conquer_mistakes',
    title: `Conquer My Mistakes (${questions.length} ${questions.length === 1 ? 'Concept' : 'Concepts'})`,
    questions,
    usedAi,
  };
}

/**
 * Mode 3: Kent Exam Simulation
 * - Strict countdown timers matching real Kent 11+ sections
 * - No hints during exam; full diagnostic review at end
 */
export async function buildExamSimulationSession(presetId: ExamPresetId): Promise<BuiltSessionPlan> {
  const preset = EXAM_PRESETS.find((p) => p.id === presetId) ?? EXAM_PRESETS[0];
  const records = await db.skillMastery.toArray();
  const levelBySkill: Partial<Record<SubSkillId, DifficultyLevel>> = {};
  for (const r of records) {
    // Exam simulation pitches at Kent standard (min Level 2, or student's current level)
    levelBySkill[r.subSkillId] = Math.max(2, r.difficultyLevel) as DifficultyLevel;
  }

  let questions: Question[] = [];
  if (preset.id === 'kent_quick_mixed_8m') {
    questions = [
      ...getStarterQuestionsByPillar('english', levelBySkill, 4),
      ...getStarterQuestionsByPillar('maths', levelBySkill, 4),
      ...getStarterQuestionsByPillar('reasoning', levelBySkill, 2, 'vr'),
      ...getStarterQuestionsByPillar('reasoning', levelBySkill, 2, 'nvr'),
    ];
  } else if ('pillar' in preset && preset.pillar) {
    const track = 'track' in preset ? preset.track : undefined;
    questions = getStarterQuestionsByPillar(preset.pillar, levelBySkill, preset.questionCount, track);
  }

  return {
    mode: 'exam_sim',
    examPreset: preset.id,
    title: preset.name,
    durationSeconds: preset.durationSeconds,
    questions,
    usedAi: false,
  };
}
