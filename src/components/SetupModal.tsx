import React, { useState } from 'react';
import { KeyRound, ShieldCheck, Sparkles, WifiOff, ArrowRight } from 'lucide-react';
import { createOrUpdateProfile } from '../db/seed';
import { setStoredApiKey } from '../services/geminiService';

interface SetupModalProps {
  onComplete: () => void;
}

export const SetupModal: React.FC<SetupModalProps> = ({ onComplete }) => {
  const [name, setName] = useState('');
  const [yearGroup, setYearGroup] = useState<'Year 5' | 'Year 6'>('Year 5');
  const [apiKey, setApiKey] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (useOfflineOnly: boolean) => {
    setSaving(true);
    await createOrUpdateProfile(name.trim() || 'Explorer', yearGroup);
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
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Year Group</label>
            <div className="grid grid-cols-2 gap-3">
              {(['Year 5', 'Year 6'] as const).map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setYearGroup(yr)}
                  className={`py-3 rounded-xl border-2 font-bold text-sm transition-all cursor-pointer ${
                    yearGroup === yr
                      ? 'bg-indigo-50 border-indigo-600 text-indigo-800'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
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
