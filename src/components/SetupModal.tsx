import React, { useMemo, useState } from 'react';
import { Calendar, KeyRound, ShieldCheck, Sparkles, WifiOff, ArrowRight } from 'lucide-react';
import { createOrUpdateProfile } from '../db/seed';
import { setStoredApiKey } from '../services/geminiService';
import { getUpcomingKentSittings } from '../utils/examDate';
import { AvatarId } from '../types/domain';
import { AvatarBadge } from './AvatarBadge';

interface SetupModalProps {
  onComplete: () => void;
}

export const SetupModal: React.FC<SetupModalProps> = ({ onComplete }) => {
  const sittings = useMemo(() => getUpcomingKentSittings(3), []);
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState<AvatarId>('explorer');
  const [targetExamDate, setTargetExamDate] = useState<string>(sittings[0].isoDate);
  const [showCustomDate, setShowCustomDate] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (useOfflineOnly: boolean) => {
    setSaving(true);
    await createOrUpdateProfile(name.trim() || 'Explorer', targetExamDate, avatarId);
    if (!useOfflineOnly && apiKey.trim()) {
      setStoredApiKey(apiKey.trim());
    }
    setSaving(false);
    onComplete();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto">
        <div className="bg-gradient-to-r from-indigo-700 to-violet-600 p-6 text-white">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Kent 11+ Mastery Tutor
          </div>
          <h1 className="text-2xl font-extrabold">Welcome to Your Personal 11+ Coach!</h1>
          <p className="text-indigo-100 text-sm mt-1">
            GL Assessment format · Works 100% offline with local storage on your device.
          </p>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Student First Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Maya, Oliver, Sam..."
                className="w-full rounded-xl border-2 border-slate-200 px-4 py-3 text-base font-medium focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Choose Starter Avatar
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'explorer', label: 'Explorer' },
                    { id: 'fox', label: 'Clever Fox' },
                  ] as const
                ).map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarId(av.id)}
                    className={`flex items-center gap-2 p-2 rounded-xl border-2 font-bold text-xs transition-all cursor-pointer ${
                      avatarId === av.id
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-800'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <AvatarBadge avatarId={av.id} size={34} />
                    <span>{av.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-600" />
                Target Kent Test Sitting
              </label>
              <button
                type="button"
                onClick={() => setShowCustomDate((v) => !v)}
                className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
              >
                {showCustomDate ? 'Use quick sittings' : 'Pick exact date'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {sittings.map((sitting) => (
                <button
                  key={sitting.isoDate}
                  type="button"
                  onClick={() => {
                    setTargetExamDate(sitting.isoDate);
                    setShowCustomDate(false);
                  }}
                  className={`py-3 px-2 rounded-xl border-2 font-bold text-sm transition-all cursor-pointer ${
                    targetExamDate === sitting.isoDate
                      ? 'bg-indigo-50 border-indigo-600 text-indigo-800'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {sitting.label}
                </button>
              ))}
            </div>
            {showCustomDate && (
              <input
                type="date"
                value={targetExamDate}
                onChange={(e) => setTargetExamDate(e.target.value)}
                className="w-full rounded-xl border-2 border-slate-200 px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-indigo-500"
              />
            )}
            <p className="text-[11px] text-slate-500">
              The Kent Test is taken in early September at the start of Year 6 — great whether
              starting in Year 4, Year 5, or final summer prep.
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <KeyRound className="w-4 h-4 text-indigo-600" />
              Optional: Gemini API Key (AI Tutor Mode)
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Add a Google Gemini API key to unlock live AI Mini-Lessons, fresh mistake variations,
              and personalised coaching plans. Stored only in your browser’s{' '}
              <code className="bg-slate-200/70 px-1 rounded">localStorage</code> — never sent to
              any third-party server.
            </p>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIza... (leave blank for Offline Starter Mode)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            All progress, mistakes & lessons stay privately on this device in IndexedDB.
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              disabled={saving}
              onClick={() => handleSubmit(false)}
              className="w-full py-3.5 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-base shadow-md shadow-indigo-200 flex items-center justify-center gap-2 cursor-pointer"
            >
              {apiKey.trim() ? 'Start with AI Tutor Enabled' : 'Start Learning Now'}
              <ArrowRight className="w-5 h-5" />
            </button>
            {apiKey.trim() && (
              <button
                disabled={saving}
                onClick={() => handleSubmit(true)}
                className="w-full py-2.5 px-4 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <WifiOff className="w-3.5 h-3.5" /> Skip key & use Offline Starter Mode
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
