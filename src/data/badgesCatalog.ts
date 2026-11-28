import { BadgeId } from '../types/domain';

export interface BadgeDefinition {
  id: BadgeId;
  name: string;
  category: 'Resilience' | 'Strategy' | 'Mastery';
  description: string;
  howToEarn: string;
  bonusSparks: number;
  colors: [string, string];
}

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    id: 'first_spark',
    name: 'First Step Explorer',
    category: 'Resilience',
    description: 'Completed your very first Kent 11+ session!',
    howToEarn: 'Finish 1 practice or exam session.',
    bonusSparks: 25,
    colors: ['#2563eb', '#4f46e5'],
  },
  {
    id: 'steady_thinker',
    name: 'Steady Thinker',
    category: 'Strategy',
    description: 'Took your time and made zero rushing slips in a full session.',
    howToEarn: 'Answer 5+ questions in a session with 0 rushing slips.',
    bonusSparks: 25,
    colors: ['#0d9488', '#059669'],
  },
  {
    id: 'bounce_back_hero',
    name: 'Bounce-Back Hero',
    category: 'Resilience',
    description: 'Turned a stumble into mastery by completing a Mini-Lesson and acing all 3 step-up questions!',
    howToEarn: 'Complete a Mini-Lesson and get 3/3 on its guided step-up questions.',
    bonusSparks: 35,
    colors: ['#ea580c', '#f59e0b'],
  },
  {
    id: 'mistake_crusher',
    name: 'Mistake Crusher',
    category: 'Resilience',
    description: 'Cleared 5 saved mistakes without hints in Conquer My Mistakes!',
    howToEarn: 'Clear 5 concepts in Conquer My Mistakes without using hints.',
    bonusSparks: 35,
    colors: ['#e11d48', '#f97316'],
  },
  {
    id: 'hint_strategist',
    name: 'Smart Strategist',
    category: 'Strategy',
    description: 'Used a hint wisely to unlock the method and solve the question right!',
    howToEarn: 'Use Hint 1 or 2 and then answer correctly 3 times.',
    bonusSparks: 25,
    colors: ['#7c3aed', '#6366f1'],
  },
  {
    id: 'level_climber',
    name: 'Level Climber',
    category: 'Mastery',
    description: 'Proved ≥80% accuracy without hints and climbed to a higher difficulty level!',
    howToEarn: 'Level up any sub-skill (e.g. Level 1 → Level 2).',
    bonusSparks: 30,
    colors: ['#0284c7', '#2563eb'],
  },
  {
    id: 'nvr_detective',
    name: 'NVR Detective',
    category: 'Mastery',
    description: 'Cracked complex row & column rules to reach Level 4 in NVR Matrices!',
    howToEarn: 'Reach Level 4+ in NVR 2×2 & 3×3 Matrices.',
    bonusSparks: 40,
    colors: ['#6d28d9', '#a21caf'],
  },
  {
    id: 'all_rounder',
    name: 'Three-Pillar Explorer',
    category: 'Strategy',
    description: 'Trained your brain across English, Maths, and Reasoning.',
    howToEarn: 'Attempt at least 1 question in each of the 3 Kent pillars.',
    bonusSparks: 25,
    colors: ['#0f766e', '#0284c7'],
  },
  {
    id: 'exam_finisher',
    name: 'Calm Under Clock',
    category: 'Resilience',
    description: 'Kept a cool head and completed a timed Kent Exam Simulation!',
    howToEarn: 'Complete a timed Exam Simulation answering at least half the paper.',
    bonusSparks: 30,
    colors: ['#334155', '#0f172a'],
  },
  {
    id: 'kent_shield_keeper',
    name: 'Kent Shield Keeper',
    category: 'Mastery',
    description: 'Powered all three Kent pillars above the 75% target benchmark together!',
    howToEarn: 'Reach 75%+ across English, Maths, and Reasoning simultaneously.',
    bonusSparks: 50,
    colors: ['#b45309', '#eab308'],
  },
];

export function getBadgeById(id: BadgeId): BadgeDefinition {
  return BADGE_CATALOG.find((b) => b.id === id) ?? BADGE_CATALOG[0];
}
