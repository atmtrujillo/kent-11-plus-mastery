import React, { useState } from 'react';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Home,
  Lightbulb,
  Palette,
  Sparkles,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { SUB_SKILL_MAP } from '../data/curriculum';
import {
  CoachPlan,
  DiagnosticReport,
  Question,
  QuestionAttempt,
  StudySession,
} from '../types/domain';
import { SparksBreakdown } from '../services/studioService';
import { BadgeDefinition } from '../data/badgesCatalog';
import { BadgeMedallion } from './BadgeMedallion';

interface SessionSummaryProps {
  session: StudySession;
  attempts: QuestionAttempt[];
  questions: Question[];
  report: DiagnosticReport;
  sparks?: SparksBreakdown;
  newlyUnlockedBadges?: BadgeDefinition[];
  badgeBonusSparks?: number;
  affordableUnlocks?: number;
  onOpenStudio?: (tab?: 'avatars' | 'badges') => void;
  onStartRecommended: (plan: CoachPlan) => void;
  onReturnHome: () => void;
}

export const SessionSummary: React.FC<SessionSummaryProps> = ({
  session,
  attempts,
  questions,
  report,
  sparks,
  newlyUnlockedBadges = [],
  badgeBonusSparks = 0,
  affordableUnlocks = 0,
  onOpenStudio,
  onStartRecommended,
  onReturnHome,
}) => {
  const [filterMissedOnly, setFilterMissedOnly] = useState(false);

  const questionMap = new Map(questions.map((q) => [q.id, q]));
  const displayedAttempts = filterMissedOnly
    ? attempts.filter((a) => !a.isCorrect)
    : attempts;

  return (
    <div className="max-w-3xl mx-auto pb-12 space-y-6 animate-fadeIn">
      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Session Complete · {session.title}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              {session.accuracyPercent >= 75
                ? 'Awesome Kent 11+ Effort!'
                : 'Great Brain Training!'}
            </h1>
            <p className="text-indigo-100 mt-1.5 text-sm sm:text-base max-w-xl">
              {report.summaryForStudent}
            </p>
          </div>

          <div className="bg-white/15 backdrop-blur-sm rounded-2xl px-5 py-4 text-center min-w-[120px] border border-white/20">
            <div className="text-3xl sm:text-4xl font-black">{session.accuracyPercent}%</div>
            <div className="text-xs font-semibold text-indigo-100 mt-0.5">
              {session.correctCount} / {session.totalQuestions} correct
            </div>
          </div>
        </div>

        {/* Quick Metrics Row */}
        <div className="grid grid-cols-3 gap-3 mt-6">
          <div className="rounded-2xl bg-white/12 px-3.5 py-3 border border-white/15">
            <div className="text-xs text-indigo-200 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Avg Speed
            </div>
            <div className="text-lg font-extrabold mt-0.5">{session.avgTimeSeconds}s / Q</div>
          </div>
          <div className="rounded-2xl bg-white/12 px-3.5 py-3 border border-white/15">
            <div className="text-xs text-indigo-200 flex items-center gap-1">
              <Brain className="w-3.5 h-3.5" /> Concept Gaps
            </div>
            <div className="text-lg font-extrabold mt-0.5">{report.conceptualCount}</div>
          </div>
          <div className="rounded-2xl bg-white/12 px-3.5 py-3 border border-white/15">
            <div className="text-xs text-indigo-200 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" /> Rushing Slips
            </div>
            <div className="text-lg font-extrabold mt-0.5">{report.rushingCount}</div>
          </div>
        </div>
      </div>

      {/* Newly Unlocked Resilience Badges Celebration */}
      {newlyUnlockedBadges.length > 0 && (
        <div className="rounded-3xl bg-gradient-to-r from-indigo-900 via-violet-800 to-purple-800 text-white p-5 sm:p-6 shadow-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-sm sm:text-base font-black text-amber-300">
              <Sparkles className="w-5 h-5" />
              New Resilience {newlyUnlockedBadges.length === 1 ? 'Badge' : 'Badges'} Unlocked!
            </div>
            {badgeBonusSparks > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-extrabold bg-amber-400 text-slate-950 px-3 py-1 rounded-full">
                <Zap className="w-3.5 h-3.5 fill-slate-950" />+{badgeBonusSparks} Bonus Sparks
              </span>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {newlyUnlockedBadges.map((badge) => (
              <div
                key={badge.id}
                className="rounded-2xl bg-white/12 border border-white/20 p-3.5 flex items-center gap-3.5"
              >
                <BadgeMedallion badgeId={badge.id} unlocked size={58} />
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                    {badge.category} Badge
                  </div>
                  <div className="font-extrabold text-base leading-tight">{badge.name}</div>
                  <p className="text-xs text-white/85 mt-0.5 leading-snug">{badge.description}</p>
                </div>
              </div>
            ))}
          </div>

          {onOpenStudio && (
            <button
              onClick={() => onOpenStudio('badges')}
              className="text-xs font-extrabold text-amber-200 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              View all Resilience Badges in Studio <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Brain Sparks Effort Reward Card */}
      {sparks && sparks.total > 0 && (
        <div className="rounded-3xl bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border-2 border-amber-300 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-sm font-black text-amber-900">
              <Zap className="w-5 h-5 fill-amber-400 text-amber-600" />+{sparks.total} Brain Sparks
              Earned for Effort!
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs font-semibold text-amber-900/90">
              <span className="bg-white/80 border border-amber-200 px-2.5 py-1 rounded-lg">
                +{sparks.effortQuestions} Trying every Q
              </span>
              {sparks.correctBonus > 0 && (
                <span className="bg-white/80 border border-amber-200 px-2.5 py-1 rounded-lg">
                  +{sparks.correctBonus + sparks.noHintBonus} Accuracy
                </span>
              )}
              {sparks.mistakesConqueredBonus > 0 && (
                <span className="bg-white/80 border border-amber-200 px-2.5 py-1 rounded-lg">
                  +{sparks.mistakesConqueredBonus} Mistakes Crushed
                </span>
              )}
              {sparks.miniLessonsBonus > 0 && (
                <span className="bg-white/80 border border-amber-200 px-2.5 py-1 rounded-lg">
                  +{sparks.miniLessonsBonus} Mini-Lesson
                </span>
              )}
              {sparks.levelUpsBonus > 0 && (
                <span className="bg-white/80 border border-amber-200 px-2.5 py-1 rounded-lg">
                  +{sparks.levelUpsBonus} Level-Up
                </span>
              )}
              <span className="bg-white/80 border border-amber-200 px-2.5 py-1 rounded-lg">
                +{sparks.sessionCompleteBonus} Finish Bonus
              </span>
            </div>
          </div>

          {onOpenStudio && (
            <button
              onClick={() => onOpenStudio('avatars')}
              className="shrink-0 px-4 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Palette className="w-4 h-4" />
              {affordableUnlocks > 0
                ? `Studio (${affordableUnlocks} Unlock${affordableUnlocks > 1 ? 's' : ''} Ready!)`
                : 'Open Studio'}
            </button>
          )}
        </div>
      )}

      {/* Level Ups Celebration */}
      {session.levelUps.length > 0 && (
        <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 p-4 sm:p-5 flex items-start gap-3">
          <Trophy className="w-7 h-7 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-extrabold text-amber-900">Skill Level-Ups Unlocked!</h3>
            <ul className="mt-1 space-y-1 text-sm text-amber-900/90 font-medium">
              {session.levelUps.map((u, idx) => (
                <li key={idx}>
                  {SUB_SKILL_MAP[u.subSkillId].name}: Level {u.from} → Level {u.to}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Tailored Coach's Plan Card */}
      <div className="rounded-3xl bg-white border-2 border-indigo-200 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Your Coach’s Plan</h2>
              <p className="text-xs text-slate-500">
                {report.coachPlan.generatedBy === 'gemini'
                  ? 'Personalised by Gemini AI Tutor'
                  : 'Generated by Adaptive Mastery Coach'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
            <div className="font-extrabold text-emerald-900 text-sm flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-emerald-600" />
              Today’s Wins
            </div>
            <ul className="space-y-1.5 text-sm text-emerald-950">
              {report.coachPlan.wins.map((w, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2">
            <div className="font-extrabold text-amber-900 text-sm flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4 text-amber-600" />
              Actionable Tips
            </div>
            <ul className="space-y-1.5 text-sm text-amber-950">
              {report.coachPlan.tips.map((t, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-amber-600 font-bold">•</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="text-sm text-slate-600 italic text-center">
          “{report.coachPlan.encouragement}”
        </p>

        {/* One-tap Start Next Recommended Session */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => onStartRecommended(report.coachPlan)}
            className="flex-1 py-4 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-extrabold text-base shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            Start Next Recommended: {report.coachPlan.recommendedTitle}
            <ArrowRight className="w-5 h-5" />
          </button>
          <button
            onClick={onReturnHome}
            className="py-4 px-5 rounded-2xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Dashboard
          </button>
        </div>
      </div>

      {/* Detailed Diagnostic Question Review */}
      <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-extrabold text-slate-900 text-lg">Question-by-Question Review</h3>
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
            <button
              onClick={() => setFilterMissedOnly(false)}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                !filterMissedOnly ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              All ({attempts.length})
            </button>
            <button
              onClick={() => setFilterMissedOnly(true)}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                filterMissedOnly ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              Missed ({attempts.filter((a) => !a.isCorrect).length})
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {displayedAttempts.length === 0 ? (
            <p className="text-sm text-emerald-700 font-semibold py-4 text-center">
              Zero missed questions in this session — clean sweep!
            </p>
          ) : (
            displayedAttempts.map((att, idx) => {
              const q = questionMap.get(att.questionId);
              const skill = SUB_SKILL_MAP[att.subSkillId];
              return (
                <div
                  key={`${att.questionId}-${idx}`}
                  className={`rounded-2xl border p-4 space-y-2 ${
                    att.isCorrect
                      ? 'bg-emerald-50/40 border-emerald-200'
                      : 'bg-rose-50/50 border-rose-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {att.isCorrect ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-500" />
                      )}
                      <span className="text-xs font-bold text-slate-700">
                        {skill.shortName} · Level {att.difficultyLevel}
                      </span>
                      {!att.isCorrect && (
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            att.errorType === 'rushing'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}
                        >
                          {att.errorType === 'rushing' ? 'Rushed slip' : 'Concept gap'}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-slate-500">
                      {att.timeSeconds}s · {att.chosenLabel ?? 'No answer'} (Ans: {att.correctLabel})
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 whitespace-pre-line">
                    {att.promptSnapshot}
                  </p>
                  {q && (
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      <span className="font-bold text-slate-800">Explanation: </span>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
