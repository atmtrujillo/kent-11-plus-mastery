import React from 'react';
import { BookOpen, Lightbulb, Sparkles, ArrowRight, CheckCircle2, X } from 'lucide-react';
import { AiMiniLesson } from '../types/domain';
import { SUB_SKILL_MAP } from '../data/curriculum';

interface MiniLessonViewProps {
  lesson: AiMiniLesson;
  onStartScaffoldedPractice: () => void;
  onSkip: () => void;
}

export const MiniLessonView: React.FC<MiniLessonViewProps> = ({
  lesson,
  onStartScaffoldedPractice,
  onSkip,
}) => {
  const skill = SUB_SKILL_MAP[lesson.subSkillId];

  return (
    <div className="max-w-2xl mx-auto animate-fadeIn">
      <div className="rounded-3xl bg-white border-2 border-indigo-200 shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-5 text-white flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              {lesson.generatedBy === 'gemini' ? 'AI Mini-Lesson' : 'Coach Mini-Lesson'} ·{' '}
              {skill.shortName}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold leading-tight">{lesson.title}</h2>
          </div>
          <button
            onClick={onSkip}
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
            title="Continue without mini-lesson"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Why it happened */}
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
            <div className="flex items-center gap-2 font-bold text-amber-900 text-sm mb-1.5">
              <BookOpen className="w-4 h-4 text-amber-600" />
              Why this trips people up
            </div>
            <p className="text-amber-950/90 text-sm sm:text-base leading-relaxed">
              {lesson.whyItHappened}
            </p>
          </div>

          {/* Worked Example */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Step-by-Step Worked Example
            </div>
            <div className="font-semibold text-slate-900 bg-white rounded-xl p-3.5 border border-slate-200 text-sm sm:text-base whitespace-pre-line">
              {lesson.workedExampleProblem}
            </div>
            <ol className="space-y-2.5 pt-1">
              {lesson.workedExampleSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-3 text-sm sm:text-base text-slate-700">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-extrabold text-xs flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Trick to Remember */}
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-emerald-900 text-sm">Trick to Remember</div>
              <p className="text-emerald-900/90 text-sm sm:text-base mt-0.5 font-medium">
                {lesson.trickToRemember}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              onClick={onStartScaffoldedPractice}
              className="flex-1 py-4 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-extrabold text-base shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5" />
              Try 3 Guided Practice Questions
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              onClick={onSkip}
              className="py-3.5 px-5 rounded-2xl border border-slate-300 text-slate-600 hover:bg-slate-50 font-semibold text-sm transition-colors cursor-pointer"
            >
              Skip for now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
