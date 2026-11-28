import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Download,
  KeyRound,
  Loader2,
  RotateCcw,
  Save,
  Upload,
  User,
  AlertTriangle,
} from 'lucide-react';
import { createOrUpdateProfile, resetAllProgress } from '../db/seed';
import { exportBackupJson, importBackupJson, triggerBackupDownload } from '../db/backup';
import {
  getStoredApiKey,
  getStoredModel,
  setStoredApiKey,
  setStoredModel,
  testGeminiConnection,
} from '../services/geminiService';
import { StudentProfile } from '../types/domain';
import { getDefaultKentExamDate, getUpcomingKentSittings } from '../utils/examDate';

interface SettingsViewProps {
  profile: StudentProfile;
  onDataChanged: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ profile, onDataChanged }) => {
  const sittings = useMemo(() => getUpcomingKentSittings(3), []);
  const [name, setName] = useState(profile.name);
  const [targetExamDate, setTargetExamDate] = useState<string>(
    profile.targetExamDate || getDefaultKentExamDate()
  );
  const [apiKey, setApiKey] = useState(getStoredApiKey());
  const [model, setModel] = useState(getStoredModel());
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [testingAi, setTestingAi] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await createOrUpdateProfile(name, targetExamDate);
    setStatusMessage({ type: 'ok', text: 'Student profile updated!' });
    onDataChanged();
  };

  const handleSaveAi = () => {
    setStoredApiKey(apiKey);
    setStoredModel(model);
    setStatusMessage({
      type: 'ok',
      text: apiKey.trim()
        ? 'Gemini API settings saved locally in your browser.'
        : 'API key cleared — running in Offline Starter Mode.',
    });
    onDataChanged();
  };

  const handleTestAi = async () => {
    setTestingAi(true);
    setStoredModel(model);
    const res = await testGeminiConnection(apiKey);
    setTestingAi(false);
    setStatusMessage({ type: res.ok ? 'ok' : 'err', text: res.message });
  };

  const handleExport = async () => {
    const json = await exportBackupJson();
    triggerBackupDownload(json, profile.name);
    setStatusMessage({ type: 'ok', text: 'Backup JSON downloaded safely!' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const summary = await importBackupJson(text);
      setStatusMessage({
        type: 'ok',
        text: `Backup restored! (${summary.sessionsRestored} sessions, ${summary.attemptsRestored} attempts, ${summary.mistakesRestored} mistakes)`,
      });
      onDataChanged();
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to import backup file.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    await resetAllProgress();
    setConfirmReset(false);
    setStatusMessage({ type: 'ok', text: 'All learning history and mastery levels have been reset.' });
    onDataChanged();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-20 sm:pb-10">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Settings & Data Portability</h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure student profile, Gemini AI Tutor key, and export/import local IndexedDB backups.
        </p>
      </div>

      {statusMessage && (
        <div
          className={`rounded-2xl p-4 text-sm font-bold flex items-center gap-2 border ${
            statusMessage.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {statusMessage.type === 'ok' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          {statusMessage.text}
        </div>
      )}

      {/* Student Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4"
      >
        <h2 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
          <User className="w-5 h-5 text-indigo-600" />
          Student Profile
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Student Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
              Target Kent Test Date
            </label>
            <input
              type="date"
              value={targetExamDate}
              onChange={(e) => setTargetExamDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold bg-white"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Quick select:</span>
          {sittings.map((sitting) => (
            <button
              key={sitting.isoDate}
              type="button"
              onClick={() => setTargetExamDate(sitting.isoDate)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                targetExamDate === sitting.isoDate
                  ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {sitting.label}
            </button>
          ))}
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer"
        >
          <Save className="w-4 h-4" /> Save Profile
        </button>
      </form>

      {/* Gemini AI Tutor Integration */}
      <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <h2 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-indigo-600" />
          Gemini AI Tutor (Client-Side)
        </h2>
        <p className="text-xs sm:text-sm text-slate-600">
          Your key stays strictly in <code className="bg-slate-100 px-1 rounded">localStorage</code>{' '}
          on this device and powers AI error diagnosis, kid-friendly mini-lessons, and fresh mistake
          variations. Leave blank anytime to use Offline Starter Mode.
        </p>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Gemini API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIza..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Gemini Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold bg-white"
            >
              <option value="gemini-2.5-flash">gemini-2.5-flash (Fast & Recommended)</option>
              <option value="gemini-2.5-pro">gemini-2.5-pro (Deepest Reasoning)</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleSaveAi}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save API Settings
          </button>
          <button
            onClick={handleTestAi}
            disabled={testingAi || !apiKey.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40 font-bold text-sm cursor-pointer"
          >
            {testingAi && <Loader2 className="w-4 h-4 animate-spin" />}
            Test Connection
          </button>
        </div>
      </div>

      {/* Export / Import JSON Backup */}
      <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <h2 className="font-extrabold text-slate-900 text-lg">Backup & Transfer Progress</h2>
        <p className="text-xs sm:text-sm text-slate-600">
          Export your full IndexedDB history (profiles, mastery levels, mistake queue, AI lessons &
          diagnostic reports) as a JSON file to back up or transfer to a phone or tablet.
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export Backup (JSON)
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl border-2 border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-extrabold text-sm cursor-pointer"
          >
            <Upload className="w-4 h-4" /> Import Backup (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </div>

      {/* Danger Zone */}
      <div className="rounded-3xl bg-rose-50/70 border border-rose-200 p-5 space-y-3">
        <h2 className="font-extrabold text-rose-900 text-base flex items-center gap-2">
          <RotateCcw className="w-4 h-4" /> Reset Learning Progress
        </h2>
        <p className="text-xs text-rose-800">
          Clears all sessions, mastery levels, mistake queue, and diagnostic reports on this device.
          Export a backup first if you want to keep a copy.
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={handleReset}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
          >
            {confirmReset ? 'Click Again to Confirm Full Reset' : 'Reset All Progress'}
          </button>
          {confirmReset && (
            <button
              onClick={() => setConfirmReset(false)}
              className="text-xs font-bold text-slate-600 underline cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
