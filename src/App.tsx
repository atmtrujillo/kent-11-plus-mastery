import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  Download,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  Palette,
  Settings,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { db } from './db/database';
import { ensureSkillMasteryInitialized } from './db/seed';
import {
  CoachPlan,
  DiagnosticReport,
  ExamPresetId,
  PillarId,
  Question,
  QuestionAttempt,
  StudySession,
  SubSkillId,
} from './types/domain';
import {
  BuiltSessionPlan,
  buildConquerMistakesSession,
  buildExamSimulationSession,
  buildGuidedSession,
} from './services/sessionBuilder';
import { hasAiEnabled } from './services/geminiService';
import { SparksBreakdown, countAffordableNewUnlocks } from './services/studioService';
import { BadgeDefinition } from './data/badgesCatalog';
import { getThemeById } from './data/studioCatalog';
import { SetupModal } from './components/SetupModal';
import { Dashboard } from './components/Dashboard';
import { StudioTab, StudioView } from './components/StudioView';
import { QuizEngine } from './components/QuizEngine';
import { SessionSummary } from './components/SessionSummary';
import { ParentInsights } from './components/ParentInsights';
import { SettingsView } from './components/SettingsView';

type TabId = 'student' | 'studio' | 'parent' | 'settings';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('student');
  const [studioTab, setStudioTab] = useState<StudioTab>('avatars');
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [aiRefreshTick, setAiRefreshTick] = useState(0);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const [buildingSession, setBuildingSession] = useState<string | null>(null);
  const [activeSessionPlan, setActiveSessionPlan] = useState<BuiltSessionPlan | null>(null);
  const [completedSummary, setCompletedSummary] = useState<{
    session: StudySession;
    attempts: QuestionAttempt[];
    questions: Question[];
    report: DiagnosticReport;
    sparks: SparksBreakdown;
    newlyUnlockedBadges: BadgeDefinition[];
    badgeBonusSparks: number;
  } | null>(null);

  // Initialize skill mastery rows
  useEffect(() => {
    ensureSkillMasteryInitialized();
  }, []);

  // Online/offline listeners + PWA install prompt
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const profiles = useLiveQuery(() => db.profiles.toArray(), []);
  const masteryRecords = useLiveQuery(() => db.skillMastery.toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];
  const attempts = useLiveQuery(() => db.attempts.toArray(), []) ?? [];
  const mistakeQueue = useLiveQuery(() => db.mistakeQueue.toArray(), []) ?? [];
  const pendingMistakeCount = mistakeQueue.filter((m) => m.status === 'pending').length;
  const reports = useLiveQuery(() => db.diagnosticReports.toArray(), []) ?? [];
  const lessons = useLiveQuery(() => db.aiLessons.toArray(), []) ?? [];

  const profile = profiles?.[0];
  const needsSetup = profiles !== undefined && profiles.length === 0;
  const latestReport = reports.length > 0 ? reports[reports.length - 1] : undefined;
  const aiEnabled = isOnline && hasAiEnabled() && aiRefreshTick >= 0;
  const activeTheme = getThemeById(profile?.themeId);
  const affordableUnlocks = profile ? countAffordableNewUnlocks(profile) : 0;

  const startGuided = async (options?: { focusSubSkillId?: SubSkillId; focusPillar?: PillarId }) => {
    setCompletedSummary(null);
    setBuildingSession('Preparing your adaptive Guided Session...');
    const plan = await buildGuidedSession(options);
    setBuildingSession(null);
    setActiveSessionPlan(plan);
  };

  const startConquerMistakes = async () => {
    setCompletedSummary(null);
    setBuildingSession('Creating fresh variations for your Mistake Queue...');
    const plan = await buildConquerMistakesSession(6);
    setBuildingSession(null);
    if (plan.questions.length > 0) {
      setActiveSessionPlan(plan);
    }
  };

  const startExam = async (presetId: ExamPresetId) => {
    setCompletedSummary(null);
    setBuildingSession('Setting up timed Kent 11+ exam paper...');
    const plan = await buildExamSimulationSession(presetId);
    setBuildingSession(null);
    setActiveSessionPlan(plan);
  };

  const startRecommended = async (coachPlan: CoachPlan) => {
    if (coachPlan.recommendedMode === 'conquer_mistakes' && pendingMistakeCount > 0) {
      await startConquerMistakes();
    } else {
      await startGuided({ focusSubSkillId: coachPlan.focusSubSkillId });
    }
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const inQuizFlow = Boolean(activeSessionPlan || completedSummary || buildingSession);

  return (
    <div className={`min-h-screen ${activeTheme.pageBg} text-slate-900 flex flex-col transition-colors duration-300`}>
      {needsSetup && <SetupModal onComplete={() => setAiRefreshTick((t) => t + 1)} />}

      {/* Top Navigation Bar */}
      {!activeSessionPlan && (
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
            <button
              onClick={() => {
                setCompletedSummary(null);
                setActiveTab('student');
              }}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-800 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="text-left">
                <div className="font-black text-slate-900 text-base leading-none">
                  Kent 11+ Mastery
                </div>
                <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                  Adaptive AI Tutor · GL Format
                </div>
              </div>
            </button>

            {/* Desktop Nav Toggle (Student / Studio / Parent Insights / Settings) */}
            <nav className="hidden sm:flex items-center gap-1 bg-slate-100 p-1 rounded-2xl">
              <button
                onClick={() => {
                  setCompletedSummary(null);
                  setActiveTab('student');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'student' && !completedSummary
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Student Hub
              </button>
              <button
                onClick={() => {
                  setCompletedSummary(null);
                  setActiveTab('studio');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'studio'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Palette className="w-4 h-4" />
                Studio
                {affordableUnlocks > 0 && (
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                )}
              </button>
              <button
                onClick={() => {
                  setCompletedSummary(null);
                  setActiveTab('parent');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'parent'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                Parent Insights
              </button>
              <button
                onClick={() => {
                  setCompletedSummary(null);
                  setActiveTab('settings');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'settings'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Settings className="w-4 h-4" />
                Settings
              </button>
            </nav>

            {/* Connectivity & Install Pill */}
            <div className="flex items-center gap-2">
              {installPrompt && (
                <button
                  onClick={handleInstallPwa}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Install App
                </button>
              )}
              <span
                className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-xl border ${
                  isOnline
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
                title={isOnline ? 'Online' : 'Offline — full local PWA mode active'}
              >
                {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                <span className="hidden md:inline">{isOnline ? 'Online' : 'Offline Ready'}</span>
              </span>
            </div>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 pt-5 sm:pt-7">
        {buildingSession ? (
          <div className="max-w-md mx-auto py-20 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">{buildingSession}</h2>
            <p className="text-xs text-slate-500">
              {aiEnabled
                ? 'Using Gemini AI + your local mastery map.'
                : 'Using built-in Kent 11+ Starter Bank & SVG engine.'}
            </p>
          </div>
        ) : activeSessionPlan && profile ? (
          <QuizEngine
            plan={activeSessionPlan}
            studentName={profile.name}
            onComplete={(res) => {
              setActiveSessionPlan(null);
              setCompletedSummary(res);
            }}
            onExit={() => setActiveSessionPlan(null)}
          />
        ) : completedSummary ? (
          <SessionSummary
            session={completedSummary.session}
            attempts={completedSummary.attempts}
            questions={completedSummary.questions}
            report={completedSummary.report}
            sparks={completedSummary.sparks}
            newlyUnlockedBadges={completedSummary.newlyUnlockedBadges}
            badgeBonusSparks={completedSummary.badgeBonusSparks}
            affordableUnlocks={affordableUnlocks}
            onOpenStudio={(targetTab) => {
              setCompletedSummary(null);
              if (targetTab) setStudioTab(targetTab);
              setActiveTab('studio');
            }}
            onStartRecommended={startRecommended}
            onReturnHome={() => {
              setCompletedSummary(null);
              setActiveTab('student');
            }}
          />
        ) : profile ? (
          <>
            {activeTab === 'student' && (
              <Dashboard
                profile={profile}
                masteryRecords={masteryRecords}
                sessions={sessions}
                pendingMistakeCount={pendingMistakeCount}
                latestReport={latestReport}
                aiEnabled={aiEnabled}
                onStartGuided={startGuided}
                onStartConquerMistakes={startConquerMistakes}
                onStartExam={startExam}
                onStartRecommended={startRecommended}
                onOpenStudio={(targetTab) => {
                  setStudioTab(targetTab ?? 'avatars');
                  setActiveTab('studio');
                }}
              />
            )}
            {activeTab === 'studio' && (
              <StudioView
                profile={profile}
                initialTab={studioTab}
                badgeSnapshot={{
                  sessions,
                  attempts,
                  masteryRecords,
                  mistakeQueue,
                }}
              />
            )}
            {activeTab === 'parent' && (
              <ParentInsights
                sessions={sessions}
                attempts={attempts}
                masteryRecords={masteryRecords}
                reports={reports}
                lessons={lessons}
                unlockedBadges={profile.unlockedBadges}
              />
            )}
            {activeTab === 'settings' && (
              <SettingsView
                profile={profile}
                onDataChanged={() => setAiRefreshTick((t) => t + 1)}
              />
            )}
          </>
        ) : (
          <div className="py-20 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      {!inQuizFlow && (
        <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-2 flex items-center justify-around">
          <button
            onClick={() => setActiveTab('student')}
            className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-bold ${
              activeTab === 'student' ? 'text-indigo-700 bg-indigo-50' : 'text-slate-500'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            Student
          </button>
          <button
            onClick={() => setActiveTab('studio')}
            className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-bold ${
              activeTab === 'studio' ? 'text-indigo-700 bg-indigo-50' : 'text-slate-500'
            }`}
          >
            <Palette className="w-5 h-5" />
            Studio
            {affordableUnlocks > 0 && (
              <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-amber-500" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('parent')}
            className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-bold ${
              activeTab === 'parent' ? 'text-indigo-700 bg-indigo-50' : 'text-slate-500'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            Parents
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-bold ${
              activeTab === 'settings' ? 'text-indigo-700 bg-indigo-50' : 'text-slate-500'
            }`}
          >
            <Settings className="w-5 h-5" />
            Settings
          </button>
        </nav>
      )}
    </div>
  );
}
