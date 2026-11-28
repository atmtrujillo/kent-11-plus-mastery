import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  Lightbulb,
  Loader2,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { db } from '../db/database';
import { touchDailyStreak } from '../db/seed';
import { PILLAR_MAP, SUB_SKILL_MAP } from '../data/curriculum';
import {
  AiMiniLesson,
  DiagnosticReport,
  DifficultyLevel,
  Question,
  QuestionAttempt,
  StudySession,
  SubSkillId,
} from '../types/domain';
import { BuiltSessionPlan } from '../services/sessionBuilder';
import { classifyAttemptError, recordAttemptAndUpdateMastery } from '../services/masteryEngine';
import { diagnoseSessionAndBuildCoachPlan, generateAiMiniLesson } from '../services/geminiService';
import {
  SparksBreakdown,
  awardBrainSparks,
  calculateSessionSparks,
} from '../services/studioService';
import { checkAndAwardResilienceBadges } from '../services/badgeService';
import { BadgeDefinition } from '../data/badgesCatalog';
import { NvrGlyphSvg, NvrPromptBoard } from './NvrVisual';
import { MiniLessonView } from './MiniLessonView';

interface QuizEngineProps {
  plan: BuiltSessionPlan;
  studentName: string;
  onComplete: (result: {
    session: StudySession;
    attempts: QuestionAttempt[];
    questions: Question[];
    report: DiagnosticReport;
    sparks: SparksBreakdown;
    newlyUnlockedBadges: BadgeDefinition[];
    badgeBonusSparks: number;
  }) => void;
  onExit: () => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(Math.max(0, seconds) / 60);
  const s = Math.max(0, seconds) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const QuizEngine: React.FC<QuizEngineProps> = ({
  plan,
  studentName,
  onComplete,
  onExit,
}) => {
  const isExam = plan.mode === 'exam_sim';

  const [questions, setQuestions] = useState<Question[]>(plan.questions);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionId, setSessionId] = useState<number | null>(null);

  // Per-question state (Guided / Conquer)
  const [selectedLabel, setSelectedLabel] = useState<'A' | 'B' | 'C' | 'D' | 'E' | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [hintsRevealed, setHintsRevealed] = useState<0 | 1 | 2>(0);
  const [questionStartMs, setQuestionStartMs] = useState<number>(Date.now());
  const [levelUpBanner, setLevelUpBanner] = useState<{
    skillName: string;
    from: DifficultyLevel;
    to: DifficultyLevel;
  } | null>(null);
  const [slipBanner, setSlipBanner] = useState<string | null>(null);

  // Exam mode multi-question answer map & countdown timer
  const [examAnswers, setExamAnswers] = useState<
    Record<string, { label: 'A' | 'B' | 'C' | 'D' | 'E'; timeSeconds: number }>
  >({});
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [remainingSeconds, setRemainingSeconds] = useState<number>(plan.durationSeconds ?? 0);

  // Recorded attempts & session tracking
  const [recordedAttempts, setRecordedAttempts] = useState<QuestionAttempt[]>([]);
  const [levelUps, setLevelUps] = useState<
    { subSkillId: SubSkillId; from: DifficultyLevel; to: DifficultyLevel }[]
  >([]);

  // Mid-session AI Mini-Lesson state
  const [activeMiniLesson, setActiveMiniLesson] = useState<AiMiniLesson | null>(null);
  const [loadingMiniLesson, setLoadingMiniLesson] = useState(false);
  const [miniLessonTriggeredSkills, setMiniLessonTriggeredSkills] = useState<Set<SubSkillId>>(
    new Set()
  );
  const [inScaffoldedPractice, setInScaffoldedPractice] = useState(false);
  const [miniLessonsCompleted, setMiniLessonsCompleted] = useState(0);
  const [scaffoldedAttempted, setScaffoldedAttempted] = useState(0);
  const [scaffoldedCorrect, setScaffoldedCorrect] = useState(0);
  const [mistakesConqueredCount, setMistakesConqueredCount] = useState(0);
  const [finishingSession, setFinishingSession] = useState(false);

  const sessionStartedRef = useRef<string>(new Date().toISOString());

  // Create session record on mount
  useEffect(() => {
    let active = true;
    (async () => {
      await touchDailyStreak();
      const id = await db.sessions.add({
        mode: plan.mode,
        examPreset: plan.examPreset,
        title: plan.title,
        startedAt: sessionStartedRef.current,
        completedAt: null,
        totalQuestions: plan.questions.length,
        correctCount: 0,
        accuracyPercent: 0,
        avgTimeSeconds: 0,
        avgDifficulty: 1,
        hintsUsedTotal: 0,
        pillarsCovered: [...new Set(plan.questions.map((q) => q.pillar))],
        subSkillsCovered: [...new Set(plan.questions.map((q) => q.subSkillId))],
        levelUps: [],
      });
      if (active) setSessionId(id ?? null);
    })();
    return () => {
      active = false;
    };
  }, [plan]);

  // Countdown timer for Exam Simulation Mode
  useEffect(() => {
    if (!isExam || finishingSession) return;
    if (remainingSeconds <= 0) {
      handleFinishExam();
      return;
    }
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isExam, remainingSeconds, finishingSession]);

  const currentQuestion = questions[currentIndex];
  const currentSkill = currentQuestion ? SUB_SKILL_MAP[currentQuestion.subSkillId] : null;
  const currentPillar = currentQuestion ? PILLAR_MAP[currentQuestion.pillar] : null;

  const progressPercent = useMemo(() => {
    if (!questions.length) return 0;
    return Math.round(((currentIndex + (submitted ? 1 : 0)) / questions.length) * 100);
  }, [currentIndex, questions.length, submitted]);

  const handleRevealHint = () => {
    if (isExam || submitted) return;
    setHintsRevealed((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : prev));
  };

  // Guided / Conquer mode: submit single question immediately with feedback
  const handleSelectOption = async (label: 'A' | 'B' | 'C' | 'D' | 'E') => {
    if (!currentQuestion) return;

    if (isExam) {
      const elapsed = Math.max(1, Math.round((Date.now() - questionStartMs) / 1000));
      setExamAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: {
          label,
          timeSeconds: (prev[currentQuestion.id]?.timeSeconds ?? 0) + elapsed,
        },
      }));
      setQuestionStartMs(Date.now());
      return;
    }

    if (submitted) return;
    const elapsedSeconds = Math.max(1, Math.round((Date.now() - questionStartMs) / 1000));
    const isCorrect = label === currentQuestion.correctLabel;
    const errorType = classifyAttemptError(
      currentQuestion.subSkillId,
      isCorrect,
      elapsedSeconds,
      hintsRevealed
    );

    setSelectedLabel(label);
    setSubmitted(true);
    setLevelUpBanner(null);
    setSlipBanner(null);

    const sid = sessionId ?? 0;
    const attemptPayload: Omit<QuestionAttempt, 'id'> = {
      sessionId: sid,
      questionId: currentQuestion.id,
      pillar: currentQuestion.pillar,
      subSkillId: currentQuestion.subSkillId,
      difficultyLevel: currentQuestion.difficultyLevel,
      promptSnapshot: currentQuestion.prompt,
      chosenLabel: label,
      correctLabel: currentQuestion.correctLabel,
      isCorrect,
      timeSeconds: elapsedSeconds,
      hintsUsed: hintsRevealed,
      errorType,
      isCheckIn: Boolean(currentQuestion.isCheckIn),
      timestamp: new Date().toISOString(),
    };

    const masteryRes = await recordAttemptAndUpdateMastery(attemptPayload, currentQuestion);
    const updatedAttempts = [...recordedAttempts, attemptPayload];
    setRecordedAttempts(updatedAttempts);

    if (isCorrect && currentQuestion.mistakeQueueId != null && hintsRevealed === 0) {
      setMistakesConqueredCount((c) => c + 1);
    }

    if (currentQuestion.source === 'scaffolded') {
      setScaffoldedAttempted((c) => c + 1);
      if (isCorrect) setScaffoldedCorrect((c) => c + 1);
    }

    if (masteryRes.promotedFrom) {
      const lu = {
        subSkillId: currentQuestion.subSkillId,
        from: masteryRes.promotedFrom,
        to: masteryRes.updatedRecord.difficultyLevel,
      };
      setLevelUps((prev) => [...prev, lu]);
      setLevelUpBanner({
        skillName: SUB_SKILL_MAP[currentQuestion.subSkillId].shortName,
        from: lu.from,
        to: lu.to,
      });
    }

    if (masteryRes.demotedFromMastered) {
      setSlipBanner(
        `Quick refresher unlocked! We gently moved ${SUB_SKILL_MAP[currentQuestion.subSkillId].shortName} back to Building so we can polish it right back to Mastered.`
      );
    }

    // Closed-loop mid-session AI Mini-Lesson trigger:
    // If student misses 2+ questions in the same sub-skill during Guided Mode (and hasn't seen its mini-lesson yet)
    if (!isCorrect && plan.mode === 'guided' && !inScaffoldedPractice) {
      const missesInSkill = updatedAttempts.filter(
        (a) => a.subSkillId === currentQuestion.subSkillId && !a.isCorrect
      );
      if (missesInSkill.length >= 2 && !miniLessonTriggeredSkills.has(currentQuestion.subSkillId)) {
        setMiniLessonTriggeredSkills((prev) => new Set(prev).add(currentQuestion.subSkillId));
        setLoadingMiniLesson(true);
        const lesson = await generateAiMiniLesson(
          currentQuestion.subSkillId,
          currentQuestion.difficultyLevel,
          missesInSkill.map((m) => ({
            prompt: m.promptSnapshot,
            chosen: m.chosenLabel,
            correct: m.correctLabel,
            timeSeconds: m.timeSeconds,
          }))
        );
        await db.aiLessons.add(lesson);
        setActiveMiniLesson(lesson);
        setLoadingMiniLesson(false);
      }
    }
  };

  const handleOpenManualMiniLesson = async () => {
    if (!currentQuestion) return;
    setLoadingMiniLesson(true);
    const misses = recordedAttempts.filter(
      (a) => a.subSkillId === currentQuestion.subSkillId && !a.isCorrect
    );
    const lesson = await generateAiMiniLesson(
      currentQuestion.subSkillId,
      currentQuestion.difficultyLevel,
      misses.map((m) => ({
        prompt: m.promptSnapshot,
        chosen: m.chosenLabel,
        correct: m.correctLabel,
        timeSeconds: m.timeSeconds,
      }))
    );
    await db.aiLessons.add(lesson);
    setActiveMiniLesson(lesson);
    setLoadingMiniLesson(false);
  };

  const handleStartScaffoldedPractice = () => {
    if (!activeMiniLesson) return;
    // Inject the 3 scaffolded lower-level questions right after currentIndex!
    const before = questions.slice(0, currentIndex + 1);
    const after = questions.slice(currentIndex + 1);
    const merged = [...before, ...activeMiniLesson.scaffoldedQuestions, ...after];
    setQuestions(merged);
    setActiveMiniLesson(null);
    setInScaffoldedPractice(true);
    setMiniLessonsCompleted((c) => c + 1);
    // Advance straight into the first scaffolded question
    setCurrentIndex(currentIndex + 1);
    setSelectedLabel(null);
    setSubmitted(false);
    setHintsRevealed(0);
    setLevelUpBanner(null);
    setSlipBanner(null);
    setQuestionStartMs(Date.now());
  };

  const finalizeSession = async (finalAttempts: QuestionAttempt[], finalLevelUps = levelUps) => {
    setFinishingSession(true);
    const sid = sessionId ?? 0;
    const total = finalAttempts.length;
    const correctCount = finalAttempts.filter((a) => a.isCorrect).length;
    const accuracyPercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const avgTimeSeconds =
      total > 0
        ? Math.round(finalAttempts.reduce((sum, a) => sum + a.timeSeconds, 0) / total)
        : 0;
    const avgDifficulty =
      total > 0
        ? Number(
            (
              finalAttempts.reduce((sum, a) => sum + a.difficultyLevel, 0) / total
            ).toFixed(1)
          )
        : 1;
    const hintsUsedTotal = finalAttempts.reduce((sum, a) => sum + a.hintsUsed, 0);

    const [masteryRecords, pendingMistakes] = await Promise.all([
      db.skillMastery.toArray(),
      db.mistakeQueue.where('status').equals('pending').count(),
    ]);

    const report = await diagnoseSessionAndBuildCoachPlan({
      sessionId: sid,
      studentName,
      attempts: finalAttempts,
      masteryRecords,
      levelUps: finalLevelUps,
      pendingMistakeCount: pendingMistakes,
    });

    const answeredCount = finalAttempts.filter((a) => a.chosenLabel !== null).length;
    const noHintCorrectCount = finalAttempts.filter((a) => a.isCorrect && a.hintsUsed === 0).length;
    const sparks = calculateSessionSparks({
      totalQuestions: answeredCount,
      correctCount,
      noHintCorrectCount,
      mistakesConqueredCount,
      miniLessonsCompleted,
      levelUpsCount: finalLevelUps.length,
    });
    await awardBrainSparks(sparks.total);

    const reportId = await db.diagnosticReports.add(report);
    const completedSession: StudySession = {
      id: sid || undefined,
      mode: plan.mode,
      examPreset: plan.examPreset,
      title: plan.title,
      startedAt: sessionStartedRef.current,
      completedAt: new Date().toISOString(),
      totalQuestions: total,
      correctCount,
      accuracyPercent,
      avgTimeSeconds,
      avgDifficulty,
      hintsUsedTotal,
      pillarsCovered: [...new Set(finalAttempts.map((a) => a.pillar))],
      subSkillsCovered: [...new Set(finalAttempts.map((a) => a.subSkillId))],
      levelUps: finalLevelUps,
      sparksEarned: sparks.total,
      diagnosticReportId: reportId,
    };

    if (sid) {
      await db.sessions.put(completedSession);
    }

    const bounceBackAcedThisSession =
      miniLessonsCompleted > 0 && scaffoldedAttempted >= 3 && scaffoldedCorrect >= 3;
    const { newlyUnlocked, bonusSparksAwarded } = await checkAndAwardResilienceBadges({
      currentSession: completedSession,
      currentSessionAttempts: finalAttempts,
      bounceBackAcedThisSession,
    });

    onComplete({
      session: completedSession,
      attempts: finalAttempts,
      questions,
      report: { ...report, id: reportId },
      sparks,
      newlyUnlockedBadges: newlyUnlocked,
      badgeBonusSparks: bonusSparksAwarded,
    });
  };

  const handleFinishExam = async () => {
    if (finishingSession) return;
    setFinishingSession(true);
    const sid = sessionId ?? 0;
    const examAttempts: QuestionAttempt[] = [];
    const examLevelUps: { subSkillId: SubSkillId; from: DifficultyLevel; to: DifficultyLevel }[] =
      [];

    for (const q of questions) {
      const ans = examAnswers[q.id];
      const chosen = ans?.label ?? null;
      const timeSeconds = ans?.timeSeconds ?? 10;
      const isCorrect = chosen === q.correctLabel;
      const errorType = classifyAttemptError(q.subSkillId, isCorrect, timeSeconds, 0);

      const attemptPayload: Omit<QuestionAttempt, 'id'> = {
        sessionId: sid,
        questionId: q.id,
        pillar: q.pillar,
        subSkillId: q.subSkillId,
        difficultyLevel: q.difficultyLevel,
        promptSnapshot: q.prompt,
        chosenLabel: chosen,
        correctLabel: q.correctLabel,
        isCorrect,
        timeSeconds,
        hintsUsed: 0,
        errorType,
        isCheckIn: false,
        timestamp: new Date().toISOString(),
      };

      const res = await recordAttemptAndUpdateMastery(attemptPayload, q);
      examAttempts.push(attemptPayload);
      if (res.promotedFrom) {
        examLevelUps.push({
          subSkillId: q.subSkillId,
          from: res.promotedFrom,
          to: res.updatedRecord.difficultyLevel,
        });
      }
    }

    await finalizeSession(examAttempts, examLevelUps);
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      if (isExam) {
        handleFinishExam();
      } else {
        finalizeSession(recordedAttempts);
      }
      return;
    }
    setCurrentIndex((i) => i + 1);
    setSelectedLabel(null);
    setSubmitted(false);
    setHintsRevealed(0);
    setLevelUpBanner(null);
    setSlipBanner(null);
    setQuestionStartMs(Date.now());
  };

  if (finishingSession) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">Building your Coach’s Plan...</h2>
        <p className="text-slate-600 text-sm">
          Analysing accuracy, pacing, and next steps tailored for {studentName}.
        </p>
      </div>
    );
  }

  if (activeMiniLesson) {
    return (
      <MiniLessonView
        lesson={activeMiniLesson}
        onStartScaffoldedPractice={handleStartScaffoldedPractice}
        onSkip={() => setActiveMiniLesson(null)}
      />
    );
  }

  if (!currentQuestion || !currentSkill || !currentPillar) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <p className="text-slate-600">No questions available for this session.</p>
        <button
          onClick={onExit}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const isNvrOptions = currentQuestion.options.some((o) => Boolean(o.nvrGlyph));
  const examSelected = isExam ? examAnswers[currentQuestion.id]?.label ?? null : selectedLabel;
  const isCorrect = submitted && selectedLabel === currentQuestion.correctLabel;
  const answeredCount = isExam ? Object.keys(examAnswers).length : recordedAttempts.length;

  return (
    <div className="max-w-3xl mx-auto pb-10 space-y-4">
      {/* Top Distraction-Free Session Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
            Exit
          </button>

          <div className="text-center">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {plan.title}
            </div>
            <div className="text-sm font-extrabold text-slate-800">
              Question {currentIndex + 1} of {questions.length}
            </div>
          </div>

          {isExam ? (
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono font-extrabold text-sm ${
                remainingSeconds < 120
                  ? 'bg-rose-100 text-rose-700 animate-pulse'
                  : 'bg-slate-900 text-white'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formatTimer(remainingSeconds)}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold">
              Level {currentQuestion.difficultyLevel}
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="mt-3 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-300"
            style={{ width: `${Math.max(4, progressPercent)}%` }}
          />
        </div>

        {/* Exam Quick Navigator */}
        {isExam && (
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
            {questions.map((q, idx) => {
              const isAns = Boolean(examAnswers[q.id]);
              const isFlag = flaggedIds.has(q.id);
              const isCur = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  onClick={() => {
                    setCurrentIndex(idx);
                    setQuestionStartMs(Date.now());
                  }}
                  className={`shrink-0 w-8 h-8 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    isCur
                      ? 'bg-indigo-600 text-white border-indigo-600 ring-2 ring-indigo-200'
                      : isFlag
                      ? 'bg-amber-100 text-amber-800 border-amber-300'
                      : isAns
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-50 text-slate-500 border-slate-200'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Question Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-5">
        {/* Skill & Context Tags */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full border ${currentPillar.badgeClass}`}
            >
              {currentPillar.name} · {currentSkill.shortName}
            </span>
            {currentQuestion.isCheckIn && (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                <RotateCcw className="w-3 h-3" /> Memory Check-In
              </span>
            )}
            {currentQuestion.source === 'scaffolded' && (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                <Sparkles className="w-3 h-3" /> Guided Step-Up
              </span>
            )}
            {currentQuestion.source === 'ai_variation' && (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                <Brain className="w-3 h-3" /> Fresh Mistake Variation
              </span>
            )}
          </div>

          {isExam && (
            <button
              onClick={() => {
                setFlaggedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(currentQuestion.id)) next.delete(currentQuestion.id);
                  else next.add(currentQuestion.id);
                  return next;
                });
              }}
              className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                flaggedIds.has(currentQuestion.id)
                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                  : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              {flaggedIds.has(currentQuestion.id) ? 'Flagged' : 'Flag'}
            </button>
          )}
        </div>

        {/* Optional Comprehension Passage */}
        {currentQuestion.passage && (
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5 text-slate-800 text-sm sm:text-base leading-relaxed font-serif">
            {currentQuestion.passage}
          </div>
        )}

        {/* Question Prompt */}
        <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug whitespace-pre-line">
          {currentQuestion.prompt}
        </h3>

        {/* NVR Prompt Board (Sequences, Matrices, Transforms) */}
        {currentQuestion.nvrPrompt && <NvrPromptBoard visual={currentQuestion.nvrPrompt} />}

        {/* Progressive Hints (Guided & Conquer Mistakes Only) */}
        {!isExam && (
          <div className="space-y-2.5">
            {!submitted && hintsRevealed < 2 && (
              <button
                onClick={handleRevealHint}
                className="inline-flex items-center gap-2 text-sm font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                {hintsRevealed === 0 ? 'Show Hint 1 (Method Nudge)' : 'Show Hint 2 (First Step)'}
              </button>
            )}
            {hintsRevealed >= 1 && (
              <div className="rounded-2xl bg-amber-50/90 border border-amber-200 px-4 py-3 text-sm text-amber-950 flex items-start gap-2.5">
                <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Hint 1: </span>
                  {currentQuestion.hint1}
                </div>
              </div>
            )}
            {hintsRevealed >= 2 && (
              <div className="rounded-2xl bg-orange-50 border border-orange-200 px-4 py-3 text-sm text-orange-950 flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Hint 2 (First Step): </span>
                  {currentQuestion.hint2}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Large Mobile-Friendly Answer Options A–E */}
        <div
          className={
            isNvrOptions
              ? 'grid grid-cols-2 sm:grid-cols-5 gap-3'
              : 'grid grid-cols-1 gap-3'
          }
        >
          {currentQuestion.options.map((opt) => {
            const isChosen = examSelected === opt.label;
            const isRightOption = opt.label === currentQuestion.correctLabel;

            let styleClass =
              'bg-white border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 text-slate-800';

            if (isExam) {
              if (isChosen) {
                styleClass =
                  'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-200 text-indigo-950';
              }
            } else if (submitted) {
              if (isRightOption) {
                styleClass = 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200 text-emerald-950';
              } else if (isChosen && !isRightOption) {
                styleClass = 'bg-rose-50 border-rose-400 text-rose-950';
              } else {
                styleClass = 'bg-slate-50 border-slate-200 text-slate-400 opacity-75';
              }
            }

            return (
              <button
                key={opt.label}
                disabled={!isExam && submitted}
                onClick={() => handleSelectOption(opt.label)}
                className={`min-h-[60px] rounded-2xl border-2 p-3.5 transition-all active:scale-[0.99] cursor-pointer disabled:cursor-default ${
                  isNvrOptions
                    ? 'flex flex-col items-center justify-center gap-2'
                    : 'flex items-center gap-3.5 text-left'
                } ${styleClass}`}
              >
                <span
                  className={`shrink-0 w-9 h-9 rounded-xl font-extrabold text-sm flex items-center justify-center ${
                    !isExam && submitted && isRightOption
                      ? 'bg-emerald-600 text-white'
                      : !isExam && submitted && isChosen && !isRightOption
                      ? 'bg-rose-500 text-white'
                      : isChosen
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {opt.label}
                </span>

                {opt.nvrGlyph ? (
                  <NvrGlyphSvg glyph={opt.nvrGlyph} size={78} />
                ) : (
                  <span className="font-semibold text-base leading-snug flex-1">{opt.text}</span>
                )}

                {!isExam && submitted && isRightOption && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                )}
                {!isExam && submitted && isChosen && !isRightOption && (
                  <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback Panel (Guided / Conquer Mistakes) */}
        {!isExam && submitted && (
          <div className="space-y-3 pt-2 animate-fadeIn">
            {levelUpBanner && (
              <div className="rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-white p-4 flex items-center gap-3 shadow-md">
                <Trophy className="w-7 h-7 shrink-0" />
                <div>
                  <div className="font-extrabold text-base">
                    Level Up! {levelUpBanner.skillName}: Level {levelUpBanner.from} → Level{' '}
                    {levelUpBanner.to}
                  </div>
                  <div className="text-xs sm:text-sm text-amber-50">
                    ≥80% accuracy without hints unlocked tougher Kent 11+ challenges!
                  </div>
                </div>
              </div>
            )}

            {slipBanner && (
              <div className="rounded-2xl bg-teal-50 border border-teal-200 p-3.5 text-sm text-teal-900 font-medium">
                {slipBanner}
              </div>
            )}

            <div
              className={`rounded-2xl border p-4 sm:p-5 space-y-2 ${
                isCorrect
                  ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                  : 'bg-indigo-50/90 border-indigo-200 text-indigo-950'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-extrabold text-base flex items-center gap-2">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      {hintsRevealed === 0 ? 'Spot on! Brilliant work!' : 'Got it! Nice use of hints!'}
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 text-indigo-600" />
                      Good try — the answer is {currentQuestion.correctLabel}. Let’s see why:
                    </>
                  )}
                </div>
                {!isCorrect && (
                  <button
                    onClick={handleOpenManualMiniLesson}
                    disabled={loadingMiniLesson}
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors cursor-pointer"
                  >
                    {loadingMiniLesson ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Brain className="w-3.5 h-3.5" />
                    )}
                    Teach Me This
                  </button>
                )}
              </div>

              <p className="text-sm sm:text-base leading-relaxed">{currentQuestion.explanation}</p>

              {currentQuestion.trickToRemember && (
                <div className="pt-1.5 text-xs sm:text-sm font-semibold text-indigo-800 flex items-start gap-1.5">
                  <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                  <span>Trick: {currentQuestion.trickToRemember}</span>
                </div>
              )}
            </div>

            <button
              onClick={handleNext}
              className="w-full py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-extrabold text-base shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {currentIndex + 1 >= questions.length ? 'Finish & See My Coach’s Plan' : 'Next Question'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Exam Mode Bottom Navigation */}
        {isExam && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <button
              disabled={currentIndex === 0}
              onClick={() => {
                setCurrentIndex((i) => Math.max(0, i - 1));
                setQuestionStartMs(Date.now());
              }}
              className="px-4 py-3 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
            >
              Previous
            </button>

            <span className="text-xs font-semibold text-slate-500">
              Answered {answeredCount} / {questions.length}
            </span>

            {currentIndex + 1 < questions.length ? (
              <button
                onClick={handleNext}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleFinishExam}
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                Submit Exam Paper
                <CheckCircle2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
