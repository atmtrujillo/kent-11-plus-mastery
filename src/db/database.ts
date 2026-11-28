import Dexie, { type EntityTable } from 'dexie';
import {
  AiMiniLesson,
  DiagnosticReport,
  MistakeQueueItem,
  QuestionAttempt,
  SkillMasteryRecord,
  StudentProfile,
  StudySession,
} from '../types/domain';

export class KentMasteryDB extends Dexie {
  profiles!: EntityTable<StudentProfile, 'id'>;
  skillMastery!: EntityTable<SkillMasteryRecord, 'subSkillId'>;
  sessions!: EntityTable<StudySession, 'id'>;
  attempts!: EntityTable<QuestionAttempt, 'id'>;
  mistakeQueue!: EntityTable<MistakeQueueItem, 'id'>;
  aiLessons!: EntityTable<AiMiniLesson, 'id'>;
  diagnosticReports!: EntityTable<DiagnosticReport, 'id'>;

  constructor() {
    super('Kent11PlusMasteryDB');
    this.version(1).stores({
      profiles: '++id, name, createdAt',
      skillMastery: 'subSkillId, pillar, masteryState, difficultyLevel, lastPracticedAt',
      sessions: '++id, mode, startedAt, completedAt',
      attempts: '++id, sessionId, pillar, subSkillId, isCorrect, errorType, timestamp',
      mistakeQueue: '++id, subSkillId, pillar, status, createdAt',
      aiLessons: '++id, subSkillId, pillar, createdAt',
      diagnosticReports: '++id, sessionId, createdAt, errorClassification',
    });
  }
}

export const db = new KentMasteryDB();
