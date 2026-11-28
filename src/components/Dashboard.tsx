import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Medal,
  Palette,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { EXAM_PRESETS, KENT_BENCHMARK_PERCENT, PILLARS, SUB_SKILLS, SUB_SKILL_MAP } from '../data/curriculum';
import { BADGE_CATALOG, getBadgeById } from '../data/badgesCatalog';
import { getThemeById, getTitleById } from '../data/studioCatalog';
import { countAffordableNewUnlocks, normalizeProfileStudio } from '../services/studioService';
import { formatExamCountdown } from '../utils/examDate';
import { AvatarBadge } from './AvatarBadge';
import { BadgeMedallion } from './BadgeMedallion';
import {
  CoachPlan,
  DiagnosticReport,
  ExamPresetId,
  PillarId,
  SkillMasteryRecord,
  StudentProfile,
  StudySession,
  SubSkillId,
} from '../types/domain';
import { computeKentReadiness } from '../services/masteryEngine';

interface DashboardProps {
  profile: StudentProfile;
  masteryRecords: SkillMasteryRecord[];
  sessions: StudySession[];
  pendingMistakeCount: number;
  latestReport?: DiagnosticReport;
  aiEnabled: boolean;
  onStartGuided: (options?: { focusSubSkillId?: SubSkillId; focusPillar?: PillarId }) => void;
  onStartConquerMistakes: () => void;
  onStartExam: (presetId: ExamPresetId) => void;
  onStartRecommended: (plan: CoachPlan) => void;
  onOpenStudio: (tab?: 'avatars' | 'badges') => void;
}

const STATE_BADGE: Record<
  SkillMasteryRecord['masteryState'],
  { label: string; className: string }
> = {
  needs_help: {
    label: 'Needs Help',
    className: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  building: {
    label: 'Improving',
    className: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  proficient: {
    label: 'Proficient',
    className: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  mastered: {
    label: 'Mastered',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
};

export const Dashboard: React.FC<DashboardProps> = ({
  profile,
  masteryRecords,
  sessions,
  pendingMistakeCount,
  latestReport,
  aiEnabled,
  onStartGuided,
  onStartConquerMistakes,
  onStartExam,
  onStartRecommended,
  onOpenStudio,
}) => {
  const [selectedPillarFilter, setSelectedPillarFilter] = useState<PillarId | 'all'>('all');
  const [showExamPicker, setShowExamPicker] = useState(false);

  const studio = useMemo(() => normalizeProfileStudio(profile), [profile]);
  const activeTheme = useMemo(() => getThemeById(studio.themeId), [studio.themeId]);
  const activeTitle = useMemo(() => getTitleById(studio.titleId), [studio.titleId]);
  const affordableUnlocks = useMemo(() => countAffordableNewUnlocks(profile), [profile]);

  const examCountdown = useMemo(
    () => formatExamCountdown(profile.targetExamDate),
    [profile.targetExamDate]
  );
  const readiness = useMemo(() => computeKentReadiness(masteryRecords), [masteryRecords]);
  const completedSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.completedAt)
        .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
        .slice(-10),
    [sessions]
  );

  const filteredMastery = useMemo(() => {
    const map = new Map(masteryRecords.map((r) => [r.subSkillId, r]));
    return SUB_SKILLS.filter(
      (s) => selectedPillarFilter === 'all' || s.pillar === selectedPillarFilter
    ).map((skill) => ({
      skill,
      record: map.get(skill.id),
    }));
  }, [masteryRecords, selectedPillarFilter]);

  return (
    <div className="space-y-6 pb-20 sm:pb-10">
      {/* Encouraging Hero Card (Themed by Student's Studio Selection) */}
      <section
        className={`rounded-3xl bg-gradient-to-br ${activeTheme.heroGradient} text-white p-5 sm:p-7 shadow-lg`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 sm:gap-4">
            <button
              onClick={() => onOpenStudio('avatars')}
              className="group relative shrink-0 cursor-pointer"
              title="Open Avatar & Theme Studio"
            >
              <AvatarBadge
                avatarId={studio.avatarId}
                size={68}
                className="group-hover:scale-105 transition-transform drop-shadow-md"
              />
              {affordableUnlocks > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center border-2 border-white shadow-sm">
                  {affordableUnlocks}
                </span>
              )}
            </button>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-white/15 border border-white/20">
                  <Flame className="w-3.5 h-3.5 text-amber-300" />
                  {profile.streakDays} day streak
                </span>
                <span
                  className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-white/15 border border-white/20"
                  title={examCountdown.detail}
                >
                  <Calendar className="w-3.5 h-3.5 text-sky-200" />
                  {examCountdown.shortBadge}
                </span>
                <button
                  onClick={() => onOpenStudio('avatars')}
                  className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border border-amber-300/35 transition-colors cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                  {studio.brainSparks} Sparks
                </button>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                    aiEnabled
                      ? 'bg-emerald-400/20 text-emerald-100 border-emerald-300/30'
                      : 'bg-white/10 text-indigo-100 border-white/20'
                  }`}
                >
                  {aiEnabled ? 'Gemini AI Tutor Active' : 'Offline Starter Mode'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Hi {profile.name}!{' '}
                <span className="text-sm sm:text-base font-bold text-white/80 align-middle">
                  · {activeTitle.label}
                </span>
              </h1>
              <p className="text-white/85 text-sm sm:text-base max-w-xl">
                Every question earns Brain Sparks and teaches your AI coach what to practise next!
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
            <button
              onClick={() => onStartGuided()}
              className={`w-full sm:w-auto px-6 py-4 rounded-2xl active:scale-[0.99] font-extrabold text-base shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${activeTheme.primaryBtn}`}
            >
              <Play className="w-5 h-5 fill-current" />
              Start Guided Session
            </button>
            <button
              onClick={() => onOpenStudio('avatars')}
              className="w-full sm:w-auto px-4 py-3.5 rounded-2xl bg-white/15 hover:bg-white/22 border border-white/25 text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Palette className="w-4 h-4 text-amber-300" />
              Studio
              {affordableUnlocks > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black">
                  NEW
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Latest Coach's Plan Shortcut */}
        {latestReport && (
          <div className="mt-5 rounded-2xl bg-white/12 border border-white/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Coach’s Latest Recommendation
              </div>
              <div className="text-sm font-semibold text-white">
                {latestReport.coachPlan.tips[0] ?? latestReport.summaryForStudent}
              </div>
            </div>
            <button
              onClick={() => onStartRecommended(latestReport.coachPlan)}
              className="shrink-0 px-4 py-2.5 rounded-xl bg-white text-indigo-900 hover:bg-indigo-50 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {latestReport.coachPlan.recommendedTitle}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>

      {/* Kent Readiness Overview (3 Pillars + <75% Alert) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-600" />
              Kent Readiness Overview
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              You need to pass ALL THREE pillars (target {KENT_BENCHMARK_PERCENT}%+ each) to pass
              the Kent Test.
            </p>
          </div>
          {readiness.overallReady && (
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-4 h-4" /> All 3 Pillars On Track!
            </span>
          )}
        </div>

        {readiness.anyPillarBelowBenchmark && (
          <div className="rounded-2xl bg-rose-50 border-2 border-rose-200 p-4 flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-extrabold text-rose-900 text-sm sm:text-base">
                Kent Pass-All-Three Alert: Pillar Below {KENT_BENCHMARK_PERCENT}% Target
              </div>
              <p className="text-xs sm:text-sm text-rose-800 mt-0.5">
                In the real Kent 11+ Test, falling below the threshold in even one paper prevents a
                pass. Tap a highlighted pillar below for a focused boost!
              </p>
            </div>
          </div>
        )}

        <div className="grid sm:grid-cols-3 gap-4">
          {readiness.pillars.map((p) => {
            const def = PILLARS.find((x) => x.id === p.pillar)!;
            return (
              <div
                key={p.pillar}
                className={`rounded-3xl bg-white p-5 border-2 shadow-xs flex flex-col justify-between gap-4 transition-all ${
                  p.belowBenchmark ? 'border-rose-300 ring-2 ring-rose-100' : 'border-slate-200'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-extrabold px-2.5 py-1 rounded-full border ${def.badgeClass}`}>
                      {p.name}
                    </span>
                    {p.belowBenchmark ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full">
                        <AlertTriangle className="w-3.5 h-3.5" /> Below 75%
                      </span>
                    ) : p.hasData ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3.5 h-3.5" /> On Track
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">Not started</span>
                    )}
                  </div>

                  <div className="flex items-baseline justify-between">
                    <div className="text-3xl font-black text-slate-900">
                      {p.hasData ? `${p.accuracyPercent}%` : '—'}
                    </div>
                    <div className="text-xs font-bold text-slate-500">
                      Avg Level {p.avgLevel} / 5
                    </div>
                  </div>

                  {/* Benchmark Progress Bar */}
                  <div className="relative h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        p.belowBenchmark
                          ? 'bg-rose-500'
                          : p.hasData
                          ? `bg-gradient-to-r ${def.accentClass}`
                          : 'bg-slate-200'
                      }`}
                      style={{ width: `${p.hasData ? Math.max(6, p.accuracyPercent) : 0}%` }}
                    />
                    {/* 75% Kent benchmark marker line */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-800/60"
                      style={{ left: `${KENT_BENCHMARK_PERCENT}%` }}
                      title="75% Kent Benchmark"
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-semibold text-slate-400">
                    <span>
                      {p.practicedSkills}/{p.totalSkills} skills practised
                    </span>
                    <span>75% benchmark</span>
                  </div>
                </div>

                <button
                  onClick={() => onStartGuided({ focusPillar: p.pillar })}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors cursor-pointer ${
                    p.belowBenchmark
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700'
                  }`}
                >
                  {p.belowBenchmark ? `Boost ${p.name} Now` : `Practise ${p.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Three Learning Modes */}
      <section className="space-y-3">
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">Choose a Learning Mode</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {/* Mode 1: Guided Improvement */}
          <div className="rounded-3xl bg-white border-2 border-indigo-200 p-5 shadow-xs flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Brain className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">Guided Improvement</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Targets your weakest sub-skills with progressive hints, AI Mini-Lessons, and
                spaced-repetition memory check-ins.
              </p>
            </div>
            <button
              onClick={() => onStartGuided()}
              className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              Start Guided Loop <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Mode 2: Conquer My Mistakes */}
          <div className="rounded-3xl bg-white border-2 border-amber-200 p-5 shadow-xs flex flex-col justify-between gap-4 relative">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <RotateCcw className="w-6 h-6" />
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full ${
                    pendingMistakeCount > 0
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {pendingMistakeCount > 0
                    ? `${pendingMistakeCount} Mistakes to Conquer`
                    : 'Queue Clear!'}
                </span>
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">Conquer My Mistakes</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Turns missed questions into fresh variations so you prove genuine mastery instead of
                memorising old answers.
              </p>
            </div>
            <button
              disabled={pendingMistakeCount === 0}
              onClick={onStartConquerMistakes}
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              {pendingMistakeCount > 0
                ? `Conquer ${Math.min(pendingMistakeCount, 6)} Concepts`
                : 'No Pending Mistakes Yet'}
              {pendingMistakeCount > 0 && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>

          {/* Mode 3: Kent Exam Simulation */}
          <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">Kent Exam Simulation</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Strict countdown timers (25m English, 25m Maths, 10m NVR/VR), no hints during the
                test, and full diagnostic review.
              </p>
            </div>
            <button
              onClick={() => setShowExamPicker((v) => !v)}
              className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {showExamPicker ? 'Hide Exam Papers' : 'Choose Timed Paper'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Exam Preset Picker Drawer */}
        {showExamPicker && (
          <div className="rounded-3xl bg-slate-900 text-white p-5 space-y-3 animate-fadeIn">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" /> Select a Timed Kent Exam Paper
              </h3>
              <span className="text-xs text-slate-400">No hints · Auto-submits at 00:00</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {EXAM_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => onStartExam(preset.id)}
                  className="text-left rounded-2xl bg-white/10 hover:bg-white/18 border border-white/15 p-4 transition-all cursor-pointer"
                >
                  <div className="font-extrabold text-sm text-white flex items-center justify-between">
                    {preset.name}
                    <span className="text-xs font-mono bg-amber-400 text-slate-950 px-2 py-0.5 rounded-lg">
                      {Math.round(preset.durationSeconds / 60)}m
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{preset.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Resilience Badges Showcase Strip */}
      <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Medal className="w-5 h-5 text-amber-500" />
              Resilience Badges ({(profile.unlockedBadges ?? []).length} / {BADGE_CATALOG.length})
            </h2>
            <p className="text-xs text-slate-500">
              Earned for strategy, steady thinking, and bouncing back from tough mistakes!
            </p>
          </div>
          <button
            onClick={() => onOpenStudio('badges')}
            className="text-xs font-extrabold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3.5 py-2 rounded-xl inline-flex items-center gap-1 cursor-pointer"
          >
            View All Badges <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {(profile.unlockedBadges ?? []).length === 0 ? (
          <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-300 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <BadgeMedallion badgeId="steady_thinker" unlocked={false} size={46} />
              <div className="text-xs sm:text-sm text-slate-600">
                Complete a session with zero rushing slips to earn{' '}
                <strong className="text-slate-900">Steady Thinker</strong>, or crush 5 mistakes for{' '}
                <strong className="text-slate-900">Mistake Crusher</strong>!
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            {(profile.unlockedBadges ?? []).map((rec) => {
              const def = getBadgeById(rec.id);
              return (
                <button
                  key={rec.id}
                  onClick={() => onOpenStudio('badges')}
                  className="inline-flex items-center gap-2.5 rounded-2xl bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200 px-3 py-2 text-left transition-colors cursor-pointer"
                >
                  <BadgeMedallion badgeId={rec.id} unlocked size={40} />
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">{def.name}</div>
                    <div className="text-[11px] font-semibold text-amber-800">{def.category}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Growth Timeline Chart */}
      <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
              Growth Timeline
            </h2>
            <p className="text-xs text-slate-500">
              Track your accuracy (%) and average difficulty level (1–5) across recent sessions.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 text-indigo-700">
              <span className="w-3 h-3 rounded-full bg-indigo-600" /> Accuracy %
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <span className="w-3 h-3 rounded-full bg-amber-500" /> Avg Level (1–5)
            </span>
          </div>
        </div>

        {completedSessions.length === 0 ? (
          <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-300 py-8 px-4 text-center text-sm text-slate-500">
            Complete your first session to see your Growth Timeline come alive!
          </div>
        ) : (
          <GrowthTimelineChart sessions={completedSessions} />
        )}
      </section>

      {/* Skill Mastery Map (Levels 1-5 Bars) */}
      <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-600" />
              Skill Mastery Map
            </h2>
            <p className="text-xs text-slate-500">
              Tap any sub-skill to start a targeted practice boost. Score ≥80% without hints to
              level up!
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
            {(['all', 'english', 'maths', 'reasoning'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectedPillarFilter(tab)}
                className={`px-3 py-1.5 rounded-lg capitalize transition-all cursor-pointer ${
                  selectedPillarFilter === tab
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredMastery.map(({ skill, record }) => {
            const level = record?.difficultyLevel ?? 1;
            const state = record?.masteryState ?? 'building';
            const badge = STATE_BADGE[state];
            const acc = record && record.totalAttempts > 0 ? `${record.recentAccuracy}%` : 'New';

            return (
              <button
                key={skill.id}
                onClick={() => onStartGuided({ focusSubSkillId: skill.id })}
                className="text-left rounded-2xl border border-slate-200 hover:border-indigo-400 hover:shadow-sm bg-slate-50/50 hover:bg-white p-4 transition-all space-y-2.5 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {skill.pillar}
                      {skill.track ? ` · ${skill.track.toUpperCase()}` : ''}
                    </div>
                    <div className="font-extrabold text-slate-900 text-sm leading-snug">
                      {skill.name}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full border ${badge.className}`}
                  >
                    {record && record.totalAttempts > 0 ? badge.label : 'Start'}
                  </span>
                </div>

                {/* Level 1-5 Segmented Bar */}
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((seg) => (
                    <div
                      key={seg}
                      className={`h-2 flex-1 rounded-full ${
                        seg <= level
                          ? state === 'needs_help'
                            ? 'bg-rose-500'
                            : state === 'mastered'
                            ? 'bg-emerald-500'
                            : 'bg-indigo-500'
                          : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Level {level} / 5</span>
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                    {acc} {record && record.totalAttempts > 0 ? `(${record.totalAttempts} Qs)` : ''}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

const GrowthTimelineChart: React.FC<{ sessions: StudySession[] }> = ({ sessions }) => {
  const width = 620;
  const height = 190;
  const padX = 38;
  const padY = 22;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const points = sessions.map((s, idx) => {
    const x =
      sessions.length === 1
        ? padX + plotW / 2
        : padX + (idx / (sessions.length - 1)) * plotW;
    const yAcc = padY + plotH - (s.accuracyPercent / 100) * plotH;
    const yLvl = padY + plotH - ((s.avgDifficulty / 5) * 100 / 100) * plotH;
    return { x, yAcc, yLvl, s };
  });

  const accPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.yAcc}`).join(' ');
  const lvlPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.yLvl}`).join(' ');
  const benchmarkY = padY + plotH - (KENT_BENCHMARK_PERCENT / 100) * plotH;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[340px] h-auto select-none"
        role="img"
        aria-label="Growth timeline of accuracy and difficulty level"
      >
        {/* Grid lines */}
        {[0, 25, 50, 75, 100].map((val) => {
          const y = padY + plotH - (val / 100) * plotH;
          return (
            <g key={val}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke={val === 75 ? '#10b981' : '#e2e8f0'}
                strokeDasharray={val === 75 ? '5 4' : undefined}
                strokeWidth={val === 75 ? 1.5 : 1}
              />
              <text x={padX - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">
                {val}%
              </text>
            </g>
          );
        })}

        {/* 75% label */}
        <text
          x={width - padX}
          y={benchmarkY - 5}
          textAnchor="end"
          fontSize="10"
          fontWeight="700"
          fill="#059669"
        >
          75% Kent target
        </text>

        {/* Difficulty Line */}
        {points.length > 1 && (
          <path
            d={lvlPath}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2.5"
            strokeDasharray="6 3"
          />
        )}

        {/* Accuracy Line */}
        {points.length > 1 && (
          <path d={accPath} fill="none" stroke="#4f46e5" strokeWidth="3.5" strokeLinecap="round" />
        )}

        {/* Data points */}
        {points.map((p, i) => (
          <g key={p.s.id ?? i}>
            <circle cx={p.x} cy={p.yLvl} r="4.5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
            <circle cx={p.x} cy={p.yAcc} r="5.5" fill="#4f46e5" stroke="#ffffff" strokeWidth="2" />
            <text
              x={p.x}
              y={height - 4}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#64748b"
            >
              S{i + 1}
            </text>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
        {sessions.slice(-3).map((s, idx) => (
          <span key={s.id ?? idx} className="bg-slate-100 px-2.5 py-1 rounded-lg font-medium">
            {s.title}: <strong className="text-indigo-700">{s.accuracyPercent}%</strong> (Avg L
            {s.avgDifficulty})
            {s.levelUps.length > 0 && (
              <span className="text-amber-600 font-bold">
                {' '}
                · ↑ {SUB_SKILL_MAP[s.levelUps[0].subSkillId].shortName}
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
};
