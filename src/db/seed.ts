import { db } from './database';
import { SUB_SKILLS } from '../data/curriculum';
import { STARTER_AVATARS, STARTER_THEMES, STARTER_TITLES } from '../data/studioCatalog';
import { AvatarId, SkillMasteryRecord, StudentProfile } from '../types/domain';
import { getDefaultKentExamDate } from '../utils/examDate';

export async function ensureSkillMasteryInitialized(): Promise<void> {
  const existing = await db.skillMastery.toArray();
  const existingSet = new Set(existing.map((r) => r.subSkillId));

  const missing: SkillMasteryRecord[] = SUB_SKILLS.filter((s) => !existingSet.has(s.id)).map(
    (skill) => ({
      subSkillId: skill.id,
      pillar: skill.pillar,
      difficultyLevel: 1,
      masteryState: 'building',
      recentAccuracy: 0,
      avgTimeSeconds: 0,
      totalAttempts: 0,
      correctAttempts: 0,
      streakNoHints: 0,
      recentResults: [],
      lastPracticedAt: null,
    })
  );

  if (missing.length > 0) {
    await db.skillMastery.bulkPut(missing);
  }
}

export async function createOrUpdateProfile(
  name: string,
  targetExamDate?: string,
  starterAvatarId?: AvatarId
): Promise<StudentProfile> {
  const now = new Date().toISOString();
  const resolvedExamDate = targetExamDate || getDefaultKentExamDate();
  const existing = await db.profiles.toCollection().first();
  if (existing && existing.id != null) {
    const updated: StudentProfile = {
      ...existing,
      name: name.trim() || 'Alex',
      targetExamDate: resolvedExamDate,
      avatarId: starterAvatarId ?? existing.avatarId ?? 'explorer',
      updatedAt: now,
    };
    await db.profiles.put(updated);
    await ensureSkillMasteryInitialized();
    return updated;
  }

  const profile: StudentProfile = {
    name: name.trim() || 'Alex',
    targetExamDate: resolvedExamDate,
    streakDays: 1,
    lastActiveDate: now.slice(0, 10),
    brainSparks: 0,
    lifetimeSparks: 0,
    avatarId: starterAvatarId ?? 'explorer',
    themeId: 'indigo_quest',
    titleId: 'kent_explorer',
    unlockedAvatars: [...STARTER_AVATARS],
    unlockedThemes: [...STARTER_THEMES],
    unlockedTitles: [...STARTER_TITLES],
    unlockedBadges: [],
    createdAt: now,
    updatedAt: now,
  };
  const id = await db.profiles.add(profile);
  await ensureSkillMasteryInitialized();
  return { ...profile, id };
}

export async function touchDailyStreak(): Promise<void> {
  const profile = await db.profiles.toCollection().first();
  if (!profile || profile.id == null) return;

  const today = new Date().toISOString().slice(0, 10);
  if (profile.lastActiveDate === today) return;

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = yesterdayDate.toISOString().slice(0, 10);

  const nextStreak = profile.lastActiveDate === yesterday ? profile.streakDays + 1 : 1;
  await db.profiles.update(profile.id, {
    streakDays: nextStreak,
    lastActiveDate: today,
    updatedAt: new Date().toISOString(),
  });
}

export async function resetAllProgress(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.skillMastery,
      db.sessions,
      db.attempts,
      db.mistakeQueue,
      db.aiLessons,
      db.diagnosticReports,
    ],
    async () => {
      await Promise.all([
        db.skillMastery.clear(),
        db.sessions.clear(),
        db.attempts.clear(),
        db.mistakeQueue.clear(),
        db.aiLessons.clear(),
        db.diagnosticReports.clear(),
      ]);
    }
  );
  await ensureSkillMasteryInitialized();
}
