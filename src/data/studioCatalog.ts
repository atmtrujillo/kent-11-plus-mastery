import { AvatarId, ThemeId, TitleId } from '../types/domain';

export interface AvatarItem {
  id: AvatarId;
  name: string;
  tagline: string;
  cost: number;
  bgGradient: [string, string];
}

export interface ThemeItem {
  id: ThemeId;
  name: string;
  tagline: string;
  cost: number;
  heroGradient: string;
  pageBg: string;
  primaryBtn: string;
  swatchFrom: string;
  swatchTo: string;
  accentText: string;
}

export interface TitleItem {
  id: TitleId;
  label: string;
  description: string;
  cost: number;
}

export const STARTER_AVATARS: AvatarId[] = ['explorer', 'fox'];
export const STARTER_THEMES: ThemeId[] = ['indigo_quest'];
export const STARTER_TITLES: TitleId[] = ['kent_explorer'];

export const AVATAR_CATALOG: AvatarItem[] = [
  {
    id: 'explorer',
    name: 'Compass Explorer',
    tagline: 'Ready to chart every Kent 11+ skill.',
    cost: 0,
    bgGradient: ['#1d4ed8', '#4f46e5'],
  },
  {
    id: 'fox',
    name: 'Clever Fox',
    tagline: 'Quick thinker with sharp eyes for detail.',
    cost: 0,
    bgGradient: ['#ea580c', '#f59e0b'],
  },
  {
    id: 'owl',
    name: 'Night Owl',
    tagline: 'Calm, focused, and wise under pressure.',
    cost: 40,
    bgGradient: ['#4338ca', '#7c3aed'],
  },
  {
    id: 'robot',
    name: 'Logic Bot',
    tagline: 'Built for codes, patterns, and NVR matrices.',
    cost: 75,
    bgGradient: ['#0f766e', '#06b6d4'],
  },
  {
    id: 'astronaut',
    name: 'Star Navigator',
    tagline: 'Exploring Level 5 challenges across the galaxy.',
    cost: 120,
    bgGradient: ['#0f172a', '#3b82f6'],
  },
  {
    id: 'dragon',
    name: 'Emerald Dragon',
    tagline: 'Turns tough mistakes into unstoppable power.',
    cost: 180,
    bgGradient: ['#047857', '#10b981'],
  },
  {
    id: 'knight',
    name: 'Cyber Knight',
    tagline: 'Defends all three Kent pillars above 75%.',
    cost: 250,
    bgGradient: ['#312e81', '#ec4899'],
  },
  {
    id: 'phoenix',
    name: 'Solar Phoenix',
    tagline: 'Rises stronger after every tricky puzzle.',
    cost: 350,
    bgGradient: ['#b91c1c', '#f59e0b'],
  },
];

export const THEME_CATALOG: ThemeItem[] = [
  {
    id: 'indigo_quest',
    name: 'Royal Indigo',
    tagline: 'Classic crisp focus for sharp thinking.',
    cost: 0,
    heroGradient: 'from-blue-900 via-indigo-800 to-violet-800',
    pageBg: 'bg-slate-50',
    primaryBtn: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
    swatchFrom: '#1e3a8a',
    swatchTo: '#5b21b6',
    accentText: 'text-indigo-700',
  },
  {
    id: 'emerald_forest',
    name: 'Emerald Forest',
    tagline: 'Calm woodland greens that reduce test stress.',
    cost: 60,
    heroGradient: 'from-emerald-900 via-teal-800 to-emerald-700',
    pageBg: 'bg-emerald-50/40',
    primaryBtn: 'bg-lime-300 hover:bg-lime-200 text-slate-950',
    swatchFrom: '#064e3b',
    swatchTo: '#0d9488',
    accentText: 'text-emerald-700',
  },
  {
    id: 'ocean_deep',
    name: 'Deep Ocean',
    tagline: 'Cool cyan currents for steady concentration.',
    cost: 100,
    heroGradient: 'from-sky-900 via-cyan-800 to-blue-800',
    pageBg: 'bg-sky-50/40',
    primaryBtn: 'bg-amber-300 hover:bg-amber-200 text-slate-950',
    swatchFrom: '#0c4a6e',
    swatchTo: '#0891b2',
    accentText: 'text-sky-700',
  },
  {
    id: 'sunset_arcade',
    name: 'Sunset Arcade',
    tagline: 'Bold coral and violet energy for big sprints.',
    cost: 160,
    heroGradient: 'from-rose-700 via-fuchsia-700 to-indigo-800',
    pageBg: 'bg-rose-50/35',
    primaryBtn: 'bg-amber-300 hover:bg-amber-200 text-slate-950',
    swatchFrom: '#be123c',
    swatchTo: '#4f46e5',
    accentText: 'text-rose-700',
  },
  {
    id: 'deep_space',
    name: 'Cosmic Space',
    tagline: 'Sleek midnight cosmos for Level 5 masters.',
    cost: 240,
    heroGradient: 'from-slate-950 via-indigo-950 to-purple-900',
    pageBg: 'bg-slate-100/80',
    primaryBtn: 'bg-cyan-400 hover:bg-cyan-300 text-slate-950',
    swatchFrom: '#020617',
    swatchTo: '#581c87',
    accentText: 'text-violet-700',
  },
];

export const TITLE_CATALOG: TitleItem[] = [
  {
    id: 'kent_explorer',
    label: 'Kent Explorer',
    description: 'Starting your adaptive 11+ adventure.',
    cost: 0,
  },
  {
    id: 'steady_thinker',
    label: 'Steady Thinker',
    description: 'Checks every clue before tapping.',
    cost: 30,
  },
  {
    id: 'word_wizard',
    label: 'Word Wizard',
    description: 'Commands vocabulary, SPaG, and inference.',
    cost: 65,
  },
  {
    id: 'fraction_ninja',
    label: 'Fraction Ninja',
    description: 'Slices percentages, ratios, and word problems.',
    cost: 95,
  },
  {
    id: 'code_breaker',
    label: 'Code Breaker',
    description: 'Decodes verbal ciphers and tricky series.',
    cost: 130,
  },
  {
    id: 'matrix_detective',
    label: 'Matrix Detective',
    description: 'Spots hidden NVR rules across every grid.',
    cost: 175,
  },
  {
    id: 'mistake_crusher',
    label: 'Mistake Crusher',
    description: 'Turns missed puzzles into mastered wins.',
    cost: 220,
  },
  {
    id: 'kent_legend',
    label: 'Kent 11+ Legend',
    description: 'Unlocked through consistent effort and grit.',
    cost: 320,
  },
];

export function getThemeById(id?: ThemeId): ThemeItem {
  return THEME_CATALOG.find((t) => t.id === id) ?? THEME_CATALOG[0];
}

export function getAvatarById(id?: AvatarId): AvatarItem {
  return AVATAR_CATALOG.find((a) => a.id === id) ?? AVATAR_CATALOG[0];
}

export function getTitleById(id?: TitleId): TitleItem {
  return TITLE_CATALOG.find((t) => t.id === id) ?? TITLE_CATALOG[0];
}
