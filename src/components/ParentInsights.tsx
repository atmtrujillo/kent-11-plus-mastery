import React, { useMemo } from 'react';
import {
  Activity,
  BookOpen,
  Brain,
  Clock,
  FileText,
  Medal,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { SUB_SKILL_MAP } from '../data/curriculum';
import { BADGE_CATALOG, getBadgeById } from '../data/badgesCatalog';
import {
  AiMiniLesson,
  DiagnosticReport,
  QuestionAttempt,
  SkillMasteryRecord,
  StudySession,
  UnlockedBadgeRecord,
} from '../types/domain';
import { BadgeMedallion } from './BadgeMedallion';

interface ParentInsightsProps {
  sessions: StudySession[];
  attempts: QuestionAttempt[];
  masteryRecords: SkillMasteryRecord[];
  reports: DiagnosticReport[];
  lessons: AiMiniLesson[];
  unlockedBadges?: UnlockedBadgeRecord[];
}

export const ParentInsights: React.FC<ParentInsightsProps> = ({
  sessions,
  attempts,
  masteryRecords,
  reports,
  lessons,
  unlockedBadges = [],
}) => {
  const analytics = useMemo(() => {
    const totalAttempts = attempts.length;
    const correctAttempts = attempts.filter((a) => a.isCorrect).length;
    const overallAcc = totalAttempts ? Math.round((correctAttempts / totalAttempts) * 100) : 0;
    const avgSpeed = totalAttempts
      ? Math.round(attempts.reduce((s, a) => s + a.timeSeconds, 0) / totalAttempts)
      : 0;

    const wrong = attempts.filter((a) => !a.isCorrect);
    const conceptual = wrong.filter((a) => a.errorType === 'conceptual').length;
    const rushing = wrong.filter((a) => a.errorType === 'rushing').length;
    const totalWrong = wrong.length;
    const conceptualPct = totalWrong ? Math.round((conceptual / totalWrong) * 100) : 0;
    const rushingPct = totalWrong ? Math.round((rushing / totalWrong) * 100) : 0;

    const byPillar = (['english', 'maths', 'reasoning'] as const).map((pillar) => {
      const pAtt = attempts.filter((a) => a.pillar === pillar);
      const pAvg = pAtt.length
        ? Math.round(pAtt.reduce((s, a) => s + a.timeSeconds, 0) / pAtt.length)
        : 0;
      const pAcc = pAtt.length
        ? Math.round((pAtt.filter((a) => a.isCorrect).length / pAtt.length) * 100)
        : 0;
      const pRushing = pAtt.filter((a) => !a.isCorrect && a.errorType === 'rushing').length;
      const pConcept = pAtt.filter((a) => !a.isCorrect && a.errorType === 'conceptual').length;
      return { pillar, count: pAtt.length, avgSeconds: pAvg, acc: pAcc, pRushing, pConcept };
    });

    const weakestSkills = masteryRecords
      .filter((r) => r.totalAttempts > 0)
      .sort((a, b) => a.recentAccuracy - b.recentAccuracy)
      .slice(0, 4);

    return {
      totalAttempts,
      overallAcc,
      avgSpeed,
      conceptual,
      rushing,
      totalWrong,
      conceptualPct,
      rushingPct,
      byPillar,
      weakestSkills,
    };
  }, [attempts, masteryRecords]);

  const sortedSessions = useMemo(
    () => [...sessions].filter((s) => s.completedAt).reverse(),
    [sessions]
  );

  const sortedReports = useMemo(() => [...reports].reverse(), [reports]);
  const sortedLessons = useMemo(() => [...lessons].reverse().slice(0, 6), [lessons]);

  return (
    <div className="space-y-6 pb-20 sm:pb-10">
      {/* Header */}
      <div className="rounded-3xl bg-slate-900 text-white p-6 shadow-md">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full mb-2">
          <Activity className="w-3.5 h-3.5 text-emerald-300" /> Parent Analytics & Diagnostics
        </div>
        <h1 className="text-2xl font-extrabold">Parent Insights Dashboard</h1>
        <p className="text-slate-300 text-sm mt-1">
          Detailed pacing metrics, conceptual vs. rushing error profiles, session logs, and archived
          AI coaching diagnostics.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="rounded-2xl bg-white/10 p-3.5 border border-white/10">
            <div className="text-xs text-slate-300">Questions Answered</div>
            <div className="text-2xl font-black mt-0.5">{analytics.totalAttempts}</div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5 border border-white/10">
            <div className="text-xs text-slate-300">Overall Accuracy</div>
            <div className="text-2xl font-black mt-0.5">{analytics.overallAcc}%</div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5 border border-white/10">
            <div className="text-xs text-slate-300">Avg Pace / Q</div>
            <div className="text-2xl font-black mt-0.5">{analytics.avgSpeed}s</div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5 border border-white/10">
            <div className="text-xs text-slate-300">Sessions Completed</div>
            <div className="text-2xl font-black mt-0.5">{sortedSessions.length}</div>
          </div>
        </div>
      </div>

      {/* Conceptual vs. Speed (Rushing) Error Breakdown */}
      <div className="grid md:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
          <h2 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
            <Brain className="w-5 h-5 text-indigo-600" />
            Conceptual vs. Rushing Breakdown
          </h2>

          {analytics.totalWrong === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No incorrect attempts recorded yet. Once your child completes a session with mistakes,
              you’ll see whether errors stem from conceptual gaps or rushing.
            </p>
          ) : (
            <>
              <div className="h-5 w-full rounded-full overflow-hidden flex bg-slate-100">
                <div
                  className="bg-indigo-600 h-full transition-all"
                  style={{ width: `${analytics.conceptualPct}%` }}
                  title={`Conceptual: ${analytics.conceptualPct}%`}
                />
                <div
                  className="bg-amber-500 h-full transition-all"
                  style={{ width: `${analytics.rushingPct}%` }}
                  title={`Rushing: ${analytics.rushingPct}%`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-3.5">
                  <div className="text-xs font-bold text-indigo-800 flex items-center gap-1">
                    <Brain className="w-3.5 h-3.5" /> Conceptual Gaps
                  </div>
                  <div className="text-2xl font-black text-indigo-950 mt-1">
                    {analytics.conceptual}{' '}
                    <span className="text-sm font-bold text-indigo-600">
                      ({analytics.conceptualPct}%)
                    </span>
                  </div>
                  <p className="text-[11px] text-indigo-900/80 mt-1">
                    Slow + wrong or repeated misses. Best fixed via Guided Mini-Lessons.
                  </p>
                </div>

                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5">
                  <div className="text-xs font-bold text-amber-800 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" /> Rushing / Careless
                  </div>
                  <div className="text-2xl font-black text-amber-950 mt-1">
                    {analytics.rushing}{' '}
                    <span className="text-sm font-bold text-amber-600">
                      ({analytics.rushingPct}%)
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-900/80 mt-1">
                    Very fast wrong answers without hints. Encourage a 3-second sanity check!
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Time-per-Question by Pillar */}
        <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
          <h2 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-600" />
            Pacing & Accuracy by Pillar
          </h2>
          <div className="space-y-3">
            {analytics.byPillar.map((row) => (
              <div
                key={row.pillar}
                className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-extrabold text-slate-900 capitalize text-sm">
                    {row.pillar}
                  </div>
                  <div className="text-xs text-slate-500">
                    {row.count} attempts · {row.pConcept} concept · {row.pRushing} rushed
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-black text-slate-900 text-base">
                    {row.count ? `${row.acc}%` : '—'}
                  </div>
                  <div className="text-xs font-semibold text-indigo-600">
                    {row.count ? `${row.avgSeconds}s / Q` : 'No data'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Resilience Milestones & Growth-Mindset Conversation Prompt */}
      <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
            <Medal className="w-5 h-5 text-amber-500" />
            Resilience & Strategy Milestones ({unlockedBadges.length} / {BADGE_CATALOG.length})
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            Rewards effort, strategy & persistence
          </span>
        </div>
        {unlockedBadges.length === 0 ? (
          <p className="text-sm text-slate-500">
            No resilience badges unlocked yet. Praise effort and strategy (like using Hint 1 calmly
            or re-trying a missed concept) rather than raw percentages!
          </p>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {unlockedBadges.map((b) => {
              const def = getBadgeById(b.id);
              return (
                <div
                  key={b.id}
                  className="inline-flex items-center gap-2 rounded-2xl bg-slate-50 border border-slate-200 px-3 py-2"
                >
                  <BadgeMedallion badgeId={b.id} unlocked size={34} />
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">{def.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(b.unlockedAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Historical AI Diagnostic Reports */}
      <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <h2 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-600" />
          Historical AI Diagnostic Reports
        </h2>

        {sortedReports.length === 0 ? (
          <p className="text-sm text-slate-500">No diagnostic reports generated yet.</p>
        ) : (
          <div className="space-y-3">
            {sortedReports.slice(0, 8).map((rep) => (
              <div
                key={rep.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-500">
                    {new Date(rep.createdAt).toLocaleString()}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                      {rep.generatedBy === 'gemini' ? 'Gemini AI' : 'Offline Coach'}
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 capitalize">
                      Error profile: {rep.errorClassification}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">{rep.summaryForParent}</p>
                {rep.focusSubSkills.length > 0 && (
                  <div className="text-xs text-slate-500">
                    Focus skills:{' '}
                    <strong className="text-slate-700">
                      {rep.focusSubSkills.map((id) => SUB_SKILL_MAP[id].name).join(', ')}
                    </strong>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detailed Session Logs */}
      <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <h2 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-600" />
          Detailed Session Logs
        </h2>

        {sortedSessions.length === 0 ? (
          <p className="text-sm text-slate-500">No completed sessions logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 pr-3">Session</th>
                  <th className="py-2.5 pr-3">Score</th>
                  <th className="py-2.5 pr-3">Pace</th>
                  <th className="py-2.5 pr-3">Hints</th>
                  <th className="py-2.5">Level-Ups</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedSessions.slice(0, 15).map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(s.startedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-3 font-bold text-slate-800">
                      {s.title}
                      <div className="text-[11px] font-medium text-slate-400 uppercase">
                        {s.mode.replace('_', ' ')} · Avg L{s.avgDifficulty}
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-extrabold">
                      <span
                        className={
                          s.accuracyPercent >= 75 ? 'text-emerald-700' : 'text-rose-600'
                        }
                      >
                        {s.accuracyPercent}%
                      </span>{' '}
                      <span className="text-xs text-slate-400 font-normal">
                        ({s.correctCount}/{s.totalQuestions})
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-slate-700 whitespace-nowrap">
                      {s.avgTimeSeconds}s/Q
                    </td>
                    <td className="py-3 pr-3 text-slate-700">{s.hintsUsedTotal}</td>
                    <td className="py-3 text-xs text-amber-700 font-bold">
                      {s.levelUps.length
                        ? s.levelUps
                            .map((u) => `${SUB_SKILL_MAP[u.subSkillId].shortName} L${u.to}`)
                            .join(', ')
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Saved AI Mini-Lessons Archive */}
      {sortedLessons.length > 0 && (
        <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3">
          <h2 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            Recent Mini-Lessons Delivered
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {sortedLessons.map((lesson) => (
              <div
                key={lesson.id}
                className="rounded-2xl border border-slate-200 p-4 bg-slate-50/50 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-bold text-indigo-700">
                    {SUB_SKILL_MAP[lesson.subSkillId].name}
                  </span>
                  <span>{new Date(lesson.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="font-extrabold text-slate-900 text-sm">{lesson.title}</div>
                <p className="text-xs text-slate-600">
                  <strong>Trick:</strong> {lesson.trickToRemember}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Priority Sub-Skills */}
      {analytics.weakestSkills.length > 0 && (
        <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
          <h2 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-rose-500" />
            Top Priority Sub-Skills Right Now
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {analytics.weakestSkills.map((rec) => (
              <div
                key={rec.subSkillId}
                className="rounded-2xl border border-slate-200 px-4 py-3 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-sm text-slate-900">
                    {SUB_SKILL_MAP[rec.subSkillId].name}
                  </div>
                  <div className="text-xs text-slate-500">
                    Level {rec.difficultyLevel} · Avg {rec.avgTimeSeconds}s/Q
                  </div>
                </div>
                <div className="font-black text-base text-rose-600">{rec.recentAccuracy}%</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
