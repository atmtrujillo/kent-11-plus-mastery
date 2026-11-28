import { db } from '../db/database';
import {
  AVATAR_CATALOG,
  STARTER_AVATARS,
  STARTER_THEMES,
  STARTER_TITLES,
  THEME_CATALOG,
  TITLE_CATALOG,
} from '../data/studioCatalog';
import { AvatarId, StudentProfile, ThemeId, TitleId } from '../types/domain';

export interface SparksBreakdown {
  effortQuestions: number;
  correctBonus: number;
  noHintBonus: number;
  mistakesConqueredBonus: number;
  miniLessonsBonus: number;
  levelUpsBonus: number;
  sessionCompleteBonus: number;
  total: number;
}

/**
 * Effort-first Brain Sparks formula:
 * Kids earn Sparks for showing up, trying hard questions (even when wrong),
 * completing mini-lessons, conquering mistakes, and leveling up!
 */
export function calculateSessionSparks(params: {
  totalQuestions: number;
  correctCount: number;
  noHintCorrectCount: number;
  mistakesConqueredCount: number;
  miniLessonsCompleted: number;
  levelUpsCount: number;
}): SparksBreakdown {
  const effortQuestions = params.totalQuestions * 5;
  const correctBonus = params.correctCount * 5;
  const noHintBonus = params.noHintCorrectCount * 2;
  const mistakesConqueredBonus = params.mistakesConqueredCount * 20;
  const miniLessonsBonus = params.miniLessonsCompleted * 25;
  const levelUpsBonus = params.levelUpsCount * 30;
  const sessionCompleteBonus = params.totalQuestions > 0 ? 15 : 0;

  const total =
    effortQuestions +
    correctBonus +
    noHintBonus +
    mistakesConqueredBonus +
    miniLessonsBonus +
    levelUpsBonus +
    sessionCompleteBonus;

  return {
    effortQuestions,
    correctBonus,
    noHintBonus,
    mistakesConqueredBonus,
    miniLessonsBonus,
    levelUpsBonus,
    sessionCompleteBonus,
    total,
  };
}

export function normalizeProfileStudio(profile: StudentProfile): Required<
  Pick<
    StudentProfile,
    | 'brainSparks'
    | 'lifetimeSparks'
    | 'avatarId'
    | 'themeId'
    | 'titleId'
    | 'unlockedAvatars'
    | 'unlockedThemes'
    | 'unlockedTitles'
  >
> {
  return {
    brainSparks: profile.brainSparks ?? 0,
    lifetimeSparks: profile.lifetimeSparks ?? profile.brainSparks ?? 0,
    avatarId: profile.avatarId ?? 'explorer',
    themeId: profile.themeId ?? 'indigo_quest',
    titleId: profile.titleId ?? 'kent_explorer',
    unlockedAvatars: profile.unlockedAvatars?.length ? profile.unlockedAvatars : [...STARTER_AVATARS],
    unlockedThemes: profile.unlockedThemes?.length ? profile.unlockedThemes : [...STARTER_THEMES],
    unlockedTitles: profile.unlockedTitles?.length ? profile.unlockedTitles : [...STARTER_TITLES],
  };
}

export function countAffordableNewUnlocks(profile: StudentProfile): number {
  const s = normalizeProfileStudio(profile);
  const avatarUnlocks = AVATAR_CATALOG.filter(
    (a) => !s.unlockedAvatars.includes(a.id) && a.cost <= s.brainSparks
  ).length;
  const themeUnlocks = THEME_CATALOG.filter(
    (t) => !s.unlockedThemes.includes(t.id) && t.cost <= s.brainSparks
  ).length;
  const titleUnlocks = TITLE_CATALOG.filter(
    (t) => !s.unlockedTitles.includes(t.id) && t.cost <= s.brainSparks
  ).length;
  return avatarUnlocks + themeUnlocks + titleUnlocks;
}

export async function awardBrainSparks(amount: number): Promise<number> {
  if (amount <= 0) return 0;
  const profile = await db.profiles.toCollection().first();
  if (!profile || profile.id == null) return 0;
  const s = normalizeProfileStudio(profile);
  const nextBalance = s.brainSparks + amount;
  const nextLifetime = s.lifetimeSparks + amount;
  await db.profiles.update(profile.id, {
    brainSparks: nextBalance,
    lifetimeSparks: nextLifetime,
    updatedAt: new Date().toISOString(),
  });
  return nextBalance;
}

export async function unlockOrEquipAvatar(avatarId: AvatarId): Promise<{ ok: boolean; message: string }> {
  const profile = await db.profiles.toCollection().first();
  if (!profile || profile.id == null) return { ok: false, message: 'Profile not found.' };
  const item = AVATAR_CATALOG.find((a) => a.id === avatarId);
  if (!item) return { ok: false, message: 'Avatar not found.' };

  const s = normalizeProfileStudio(profile);
  if (s.unlockedAvatars.includes(avatarId)) {
    await db.profiles.update(profile.id, { avatarId, updatedAt: new Date().toISOString() });
    return { ok: true, message: `${item.name} equipped!` };
  }
  if (s.brainSparks < item.cost) {
    return { ok: false, message: `Need ${item.cost - s.brainSparks} more Brain Sparks to unlock.` };
  }
  await db.profiles.update(profile.id, {
    brainSparks: s.brainSparks - item.cost,
    unlockedAvatars: [...s.unlockedAvatars, avatarId],
    avatarId,
    updatedAt: new Date().toISOString(),
  });
  return { ok: true, message: `Unlocked & equipped ${item.name}!` };
}

export async function unlockOrEquipTheme(themeId: ThemeId): Promise<{ ok: boolean; message: string }> {
  const profile = await db.profiles.toCollection().first();
  if (!profile || profile.id == null) return { ok: false, message: 'Profile not found.' };
  const item = THEME_CATALOG.find((t) => t.id === themeId);
  if (!item) return { ok: false, message: 'Theme not found.' };

  const s = normalizeProfileStudio(profile);
  if (s.unlockedThemes.includes(themeId)) {
    await db.profiles.update(profile.id, { themeId, updatedAt: new Date().toISOString() });
    return { ok: true, message: `${item.name} theme active!` };
  }
  if (s.brainSparks < item.cost) {
    return { ok: false, message: `Need ${item.cost - s.brainSparks} more Brain Sparks to unlock.` };
  }
  await db.profiles.update(profile.id, {
    brainSparks: s.brainSparks - item.cost,
    unlockedThemes: [...s.unlockedThemes, themeId],
    themeId,
    updatedAt: new Date().toISOString(),
  });
  return { ok: true, message: `Unlocked & activated ${item.name} theme!` };
}

export async function unlockOrEquipTitle(titleId: TitleId): Promise<{ ok: boolean; message: string }> {
  const profile = await db.profiles.toCollection().first();
  if (!profile || profile.id == null) return { ok: false, message: 'Profile not found.' };
  const item = TITLE_CATALOG.find((t) => t.id === titleId);
  if (!item) return { ok: false, message: 'Title not found.' };

  const s = normalizeProfileStudio(profile);
  if (s.unlockedTitles.includes(titleId)) {
    await db.profiles.update(profile.id, { titleId, updatedAt: new Date().toISOString() });
    return { ok: true, message: `Title "${item.label}" equipped!` };
  }
  if (s.brainSparks < item.cost) {
    return { ok: false, message: `Need ${item.cost - s.brainSparks} more Brain Sparks to unlock.` };
  }
  await db.profiles.update(profile.id, {
    brainSparks: s.brainSparks - item.cost,
    unlockedTitles: [...s.unlockedTitles, titleId],
    titleId,
    updatedAt: new Date().toISOString(),
  });
  return { ok: true, message: `Unlocked & equipped "${item.label}"!` };
}
