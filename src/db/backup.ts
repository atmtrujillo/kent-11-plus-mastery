import { db } from './database';
import { BackupPayload } from '../types/domain';

const CURRENT_SCHEMA_VERSION = 1;

export async function exportBackupJson(): Promise<string> {
  const [
    profiles,
    skillMastery,
    sessions,
    attempts,
    mistakeQueue,
    aiLessons,
    diagnosticReports,
  ] = await Promise.all([
    db.profiles.toArray(),
    db.skillMastery.toArray(),
    db.sessions.toArray(),
    db.attempts.toArray(),
    db.mistakeQueue.toArray(),
    db.aiLessons.toArray(),
    db.diagnosticReports.toArray(),
  ]);

  const payload: BackupPayload = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: 'kent-11-plus-mastery',
    data: {
      profiles,
      skillMastery,
      sessions,
      attempts,
      mistakeQueue,
      aiLessons,
      diagnosticReports,
    },
  };

  return JSON.stringify(payload, null, 2);
}

export function triggerBackupDownload(jsonContent: string, studentName = 'student'): void {
  const safeName = studentName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'student';
  const dateStr = new Date().toISOString().slice(0, 10);
  const blob = new Blob([jsonContent], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kent11plus-backup-${safeName}-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importBackupJson(jsonText: string): Promise<{
  sessionsRestored: number;
  attemptsRestored: number;
  mistakesRestored: number;
}> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('This file is not valid JSON.');
  }

  const backup = parsed as Partial<BackupPayload>;
  if (
    !backup ||
    backup.app !== 'kent-11-plus-mastery' ||
    typeof backup.schemaVersion !== 'number' ||
    !backup.data
  ) {
    throw new Error('This file does not look like a Kent 11+ Mastery backup file.');
  }

  const {
    profiles = [],
    skillMastery = [],
    sessions = [],
    attempts = [],
    mistakeQueue = [],
    aiLessons = [],
    diagnosticReports = [],
  } = backup.data;

  await db.transaction(
    'rw',
    [
      db.profiles,
      db.skillMastery,
      db.sessions,
      db.attempts,
      db.mistakeQueue,
      db.aiLessons,
      db.diagnosticReports,
    ],
    async () => {
      await Promise.all([
        db.profiles.clear(),
        db.skillMastery.clear(),
        db.sessions.clear(),
        db.attempts.clear(),
        db.mistakeQueue.clear(),
        db.aiLessons.clear(),
        db.diagnosticReports.clear(),
      ]);

      if (profiles.length) await db.profiles.bulkPut(profiles);
      if (skillMastery.length) await db.skillMastery.bulkPut(skillMastery);
      if (sessions.length) await db.sessions.bulkPut(sessions);
      if (attempts.length) await db.attempts.bulkPut(attempts);
      if (mistakeQueue.length) await db.mistakeQueue.bulkPut(mistakeQueue);
      if (aiLessons.length) await db.aiLessons.bulkPut(aiLessons);
      if (diagnosticReports.length) await db.diagnosticReports.bulkPut(diagnosticReports);
    }
  );

  return {
    sessionsRestored: sessions.length,
    attemptsRestored: attempts.length,
    mistakesRestored: mistakeQueue.length,
  };
}
