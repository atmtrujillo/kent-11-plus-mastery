export type PillarId = 'english' | 'maths' | 'reasoning';

export type ReasoningTrack = 'vr' | 'nvr';

export type SubSkillId =
  // English
  | 'eng_comprehension'
  | 'eng_vocabulary'
  | 'eng_spag'
  | 'eng_spot_mistake'
  | 'eng_sentence_completion'
  // Maths
  | 'math_arithmetic'
  | 'math_fdp'
  | 'math_ratio'
  | 'math_geometry'
  | 'math_word_problems'
  // Verbal Reasoning
  | 'vr_series'
  | 'vr_analogies'
  | 'vr_coded_words'
  | 'vr_compound_words'
  | 'vr_missing_letters'
  | 'vr_odd_one_out'
  // Non-Verbal Reasoning
  | 'nvr_sequences'
  | 'nvr_rotations'
  | 'nvr_reflections'
  | 'nvr_odd_one_out'
  | 'nvr_matrices';

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export type MasteryState = 'needs_help' | 'building' | 'proficient' | 'mastered';

export type LearningMode = 'guided' | 'conquer_mistakes' | 'exam_sim';

export type ExamPresetId = 'kent_english_25m' | 'kent_maths_25m' | 'kent_nvr_10m' | 'kent_vr_10m' | 'kent_quick_mixed_8m';

export type ErrorClassification = 'conceptual' | 'rushing' | 'mixed' | 'none';

export interface SubSkillDefinition {
  id: SubSkillId;
  pillar: PillarId;
  track?: ReasoningTrack;
  name: string;
  shortName: string;
  description: string;
  targetSeconds: number;
  rushingThresholdSeconds: number;
}

export interface PillarDefinition {
  id: PillarId;
  name: string;
  description: string;
  benchmarkPercent: number; // 75% Kent target benchmark
  accentClass: string;
  badgeClass: string;
}

/**
 * Structured visual definition for inline SVG Non-Verbal Reasoning figures
 */
export type NvrShapeType =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'pentagon'
  | 'hexagon'
  | 'diamond'
  | 'star'
  | 'arrow'
  | 'L_shape'
  | 'cross';

export type NvrFillType = 'solid' | 'outline' | 'striped' | 'dotted' | 'half';

export interface NvrGlyph {
  shape: NvrShapeType;
  fill: NvrFillType;
  color: string;
  rotation: number; // degrees
  scale?: number; // 0.5 - 1.2
  count?: number; // 1 - 4
  innerDot?: boolean;
  innerShape?: NvrShapeType;
  innerFill?: NvrFillType;
  flipX?: boolean;
  flipY?: boolean;
  markerCorner?: 'tl' | 'tr' | 'bl' | 'br' | 'none';
}

export interface NvrPromptVisual {
  kind: 'sequence' | 'matrix_2x2' | 'matrix_3x3' | 'odd_one_out_prompt' | 'transform_pair';
  cells: (NvrGlyph | null)[]; // null represents the '?' missing cell
  caption?: string;
}

export interface QuestionOption {
  label: 'A' | 'B' | 'C' | 'D' | 'E';
  text?: string;
  nvrGlyph?: NvrGlyph;
}

export interface Question {
  id: string;
  pillar: PillarId;
  subSkillId: SubSkillId;
  difficultyLevel: DifficultyLevel;
  passage?: string; // Optional reading comprehension passage
  prompt: string;
  nvrPrompt?: NvrPromptVisual;
  options: QuestionOption[];
  correctLabel: 'A' | 'B' | 'C' | 'D' | 'E';
  hint1: string; // Nudge toward the method
  hint2: string; // Shows the first step
  explanation: string; // Kid-friendly explanation
  trickToRemember?: string;
  source: 'starter' | 'procedural_nvr' | 'ai_generated' | 'ai_variation' | 'scaffolded';
  isCheckIn?: boolean; // Spaced repetition check-in from a mastered skill
  mistakeQueueId?: number; // If pulled from mistake queue
  targetSeconds?: number;
}

export type AvatarId =
  | 'explorer'
  | 'fox'
  | 'owl'
  | 'robot'
  | 'astronaut'
  | 'dragon'
  | 'knight'
  | 'phoenix';

export type ThemeId =
  | 'indigo_quest'
  | 'emerald_forest'
  | 'ocean_deep'
  | 'sunset_arcade'
  | 'deep_space';

export type TitleId =
  | 'kent_explorer'
  | 'steady_thinker'
  | 'word_wizard'
  | 'fraction_ninja'
  | 'code_breaker'
  | 'matrix_detective'
  | 'mistake_crusher'
  | 'kent_legend';

export type BadgeId =
  | 'first_spark'
  | 'steady_thinker'
  | 'bounce_back_hero'
  | 'mistake_crusher'
  | 'hint_strategist'
  | 'level_climber'
  | 'nvr_detective'
  | 'all_rounder'
  | 'exam_finisher'
  | 'kent_shield_keeper';

export interface UnlockedBadgeRecord {
  id: BadgeId;
  unlockedAt: string;
}

export interface StudentProfile {
  id?: number;
  name: string;
  targetExamDate: string; // ISO date YYYY-MM-DD (e.g. second Thursday of September)
  yearGroup?: string; // Deprecated: retained optional for backward compatibility with older backups
  streakDays: number;
  lastActiveDate?: string;
  // Avatar & Theme Studio (unlocked by effort)
  brainSparks?: number; // Spendable balance
  lifetimeSparks?: number; // Total cumulative sparks ever earned
  avatarId?: AvatarId;
  themeId?: ThemeId;
  titleId?: TitleId;
  unlockedAvatars?: AvatarId[];
  unlockedThemes?: ThemeId[];
  unlockedTitles?: TitleId[];
  unlockedBadges?: UnlockedBadgeRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface SkillMasteryRecord {
  subSkillId: SubSkillId;
  pillar: PillarId;
  difficultyLevel: DifficultyLevel;
  masteryState: MasteryState;
  recentAccuracy: number; // 0-100
  avgTimeSeconds: number;
  totalAttempts: number;
  correctAttempts: number;
  streakNoHints: number;
  recentResults: { correct: boolean; hintsUsed: number; timeSeconds: number; timestamp: string }[];
  lastPracticedAt: string | null;
}

export interface QuestionAttempt {
  id?: number;
  sessionId: number;
  questionId: string;
  pillar: PillarId;
  subSkillId: SubSkillId;
  difficultyLevel: DifficultyLevel;
  promptSnapshot: string;
  chosenLabel: 'A' | 'B' | 'C' | 'D' | 'E' | null;
  correctLabel: 'A' | 'B' | 'C' | 'D' | 'E';
  isCorrect: boolean;
  timeSeconds: number;
  hintsUsed: number; // 0, 1, or 2
  errorType: ErrorClassification;
  isCheckIn: boolean;
  timestamp: string;
}

export interface MistakeQueueItem {
  id?: number;
  subSkillId: SubSkillId;
  pillar: PillarId;
  difficultyLevel: DifficultyLevel;
  originalQuestion: Question;
  chosenWrongLabel: 'A' | 'B' | 'C' | 'D' | 'E' | null;
  errorType: ErrorClassification;
  timesMissed: number;
  timesCleared: number;
  status: 'pending' | 'cleared';
  createdAt: string;
  lastReviewedAt: string | null;
}

export interface AiMiniLesson {
  id?: number;
  subSkillId: SubSkillId;
  pillar: PillarId;
  difficultyLevel: DifficultyLevel;
  title: string;
  whyItHappened: string;
  workedExampleProblem: string;
  workedExampleSteps: string[];
  trickToRemember: string;
  scaffoldedQuestions: Question[];
  generatedBy: 'gemini' | 'offline_coach';
  createdAt: string;
}

export interface CoachPlan {
  wins: string[];
  tips: string[];
  focusSubSkillId: SubSkillId;
  focusPillar: PillarId;
  recommendedMode: LearningMode;
  recommendedTitle: string;
  encouragement: string;
  generatedBy: 'gemini' | 'offline_coach';
}

export interface DiagnosticReport {
  id?: number;
  sessionId: number;
  createdAt: string;
  errorClassification: ErrorClassification;
  conceptualCount: number;
  rushingCount: number;
  summaryForStudent: string;
  summaryForParent: string;
  focusSubSkills: SubSkillId[];
  coachPlan: CoachPlan;
  generatedBy: 'gemini' | 'offline_coach';
}

export interface StudySession {
  id?: number;
  mode: LearningMode;
  examPreset?: ExamPresetId;
  title: string;
  startedAt: string;
  completedAt: string | null;
  totalQuestions: number;
  correctCount: number;
  accuracyPercent: number;
  avgTimeSeconds: number;
  avgDifficulty: number;
  hintsUsedTotal: number;
  pillarsCovered: PillarId[];
  subSkillsCovered: SubSkillId[];
  levelUps: { subSkillId: SubSkillId; from: DifficultyLevel; to: DifficultyLevel }[];
  sparksEarned?: number;
  diagnosticReportId?: number;
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  app: 'kent-11-plus-mastery';
  data: {
    profiles: StudentProfile[];
    skillMastery: SkillMasteryRecord[];
    sessions: StudySession[];
    attempts: QuestionAttempt[];
    mistakeQueue: MistakeQueueItem[];
    aiLessons: AiMiniLesson[];
    diagnosticReports: DiagnosticReport[];
  };
}
