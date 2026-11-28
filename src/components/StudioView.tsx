import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Lock,
  Medal,
  Palette,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import {
  AVATAR_CATALOG,
  THEME_CATALOG,
  TITLE_CATALOG,
  getThemeById,
  getTitleById,
} from '../data/studioCatalog';
import { BADGE_CATALOG } from '../data/badgesCatalog';
import {
  normalizeProfileStudio,
  unlockOrEquipAvatar,
  unlockOrEquipTheme,
  unlockOrEquipTitle,
} from '../services/studioService';
import { BadgeEvaluationSnapshot, computeBadgeProgress } from '../services/badgeService';
import { AvatarId, StudentProfile, ThemeId, TitleId } from '../types/domain';
import { AvatarBadge } from './AvatarBadge';
import { BadgeMedallion } from './BadgeMedallion';

export type StudioTab = 'avatars' | 'themes' | 'titles' | 'badges';

interface StudioViewProps {
  profile: StudentProfile;
  badgeSnapshot: BadgeEvaluationSnapshot;
  initialTab?: StudioTab;
}

export const StudioView: React.FC<StudioViewProps> = ({
  profile,
  badgeSnapshot,
  initialTab = 'avatars',
}) => {
  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const studio = normalizeProfileStudio(profile);
  const activeTheme = getThemeById(studio.themeId);
  const activeTitle = getTitleById(studio.titleId);
  const unlockedBadges = profile.unlockedBadges ?? [];
  const unlockedBadgeMap = new Map(unlockedBadges.map((b) => [b.id, b.unlockedAt]));

  const handleAvatarClick = async (id: AvatarId) => {
    const res = await unlockOrEquipAvatar(id);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleThemeClick = async (id: ThemeId) => {
    const res = await unlockOrEquipTheme(id);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleTitleClick = async (id: TitleId) => {
    const res = await unlockOrEquipTitle(id);
    setFeedback({ ok: res.ok, text: res.message });
  };

  return (
    <div className="space-y-6 pb-24 sm:pb-10 animate-fadeIn">
      {/* Live Student Identity Card Preview */}
      <section
        className={`rounded-3xl bg-gradient-to-br ${activeTheme.heroGradient} text-white p-6 sm:p-7 shadow-lg`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <AvatarBadge avatarId={studio.avatarId} size={76} className="drop-shadow-md" />
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/15 border border-white/20 px-2.5 py-0.5 rounded-full mb-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Avatar & Theme Studio
              </div>
              <h1 className="text-2xl sm:text-3xl font-black leading-tight">{profile.name}</h1>
              <p className="text-sm font-bold text-white/85 mt-0.5">
                {activeTitle.label} · {activeTheme.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 px-5 py-3.5 text-center min-w-[138px]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-200 flex items-center justify-center gap-1">
                <Zap className="w-3.5 h-3.5 fill-amber-300 text-amber-300" /> Brain Sparks
              </div>
              <div className="text-3xl font-black mt-0.5">{studio.brainSparks}</div>
              <div className="text-[11px] text-white/75">
                {studio.lifetimeSparks} earned lifetime
              </div>
            </div>
          </div>
        </div>

        {/* How to earn Brain Sparks (Effort-First!) */}
        <div className="mt-5 rounded-2xl bg-black/20 border border-white/15 px-4 py-3 text-xs text-white/90 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="font-extrabold text-amber-300">Earn by Effort:</span>
          <span>+5 Trying any question</span>
          <span>+5 Right answer</span>
          <span>+20 Conquering a mistake</span>
          <span>+25 Mini-Lesson</span>
          <span>+30 Level-Up</span>
        </div>
      </section>

      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm font-bold flex items-center gap-2 border animate-fadeIn ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          {feedback.text}
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs w-fit">
        {(
          [
            { id: 'avatars', label: `Avatars (${studio.unlockedAvatars.length}/${AVATAR_CATALOG.length})`, icon: UserCheck },
            { id: 'themes', label: `Themes (${studio.unlockedThemes.length}/${THEME_CATALOG.length})`, icon: Palette },
            { id: 'titles', label: `Titles (${studio.unlockedTitles.length}/${TITLE_CATALOG.length})`, icon: Award },
            { id: 'badges', label: `Badges (${unlockedBadges.length}/${BADGE_CATALOG.length})`, icon: Medal },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
              tab === id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Avatars Grid */}
      {tab === 'avatars' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {AVATAR_CATALOG.map((item) => {
            const unlocked = studio.unlockedAvatars.includes(item.id);
            const equipped = studio.avatarId === item.id;
            const canAfford = studio.brainSparks >= item.cost;
            const pct = item.cost > 0 ? Math.min(100, Math.round((studio.brainSparks / item.cost) * 100)) : 100;

            return (
              <div
                key={item.id}
                className={`rounded-3xl bg-white border-2 p-4 flex flex-col items-center text-center justify-between gap-3 transition-all ${
                  equipped
                    ? 'border-indigo-600 ring-2 ring-indigo-100 shadow-sm'
                    : unlocked
                    ? 'border-slate-200 hover:border-indigo-300'
                    : canAfford
                    ? 'border-amber-300 bg-amber-50/30'
                    : 'border-slate-200 opacity-90'
                }`}
              >
                <div className="space-y-2 flex flex-col items-center">
                  <div className="relative">
                    <AvatarBadge
                      avatarId={item.id}
                      size={78}
                      className={!unlocked && !canAfford ? 'grayscale-[40%] opacity-85' : ''}
                    />
                    {equipped && (
                      <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center border-2 border-white shadow-xs">
                        <Check className="w-4 h-4 stroke-[3]" />
                      </span>
                    )}
                    {!unlocked && (
                      <span className="absolute -top-1 -right-1 px-2 py-0.5 rounded-full bg-slate-900 text-amber-300 text-[11px] font-extrabold flex items-center gap-0.5 shadow-xs">
                        <Zap className="w-3 h-3 fill-amber-300" />
                        {item.cost}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="font-extrabold text-slate-900 text-sm">{item.name}</div>
                    <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{item.tagline}</p>
                  </div>
                </div>

                {!unlocked && !canAfford && (
                  <div className="w-full space-y-1">
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{ width: `${Math.max(8, pct)}%` }}
                      />
                    </div>
                    <div className="text-[11px] font-semibold text-slate-400">
                      {item.cost - studio.brainSparks} more Sparks
                    </div>
                  </div>
                )}

                <button
                  onClick={() => handleAvatarClick(item.id)}
                  disabled={!unlocked && !canAfford}
                  className={`w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed ${
                    equipped
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : unlocked
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      : canAfford
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-xs'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {equipped ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Equipped
                    </>
                  ) : unlocked ? (
                    'Equip Avatar'
                  ) : canAfford ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5" /> Unlock ({item.cost})
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" /> Locked
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Themes Grid */}
      {tab === 'themes' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {THEME_CATALOG.map((item) => {
            const unlocked = studio.unlockedThemes.includes(item.id);
            const equipped = studio.themeId === item.id;
            const canAfford = studio.brainSparks >= item.cost;

            return (
              <div
                key={item.id}
                className={`rounded-3xl bg-white border-2 overflow-hidden flex flex-col justify-between transition-all ${
                  equipped
                    ? 'border-indigo-600 ring-2 ring-indigo-100 shadow-sm'
                    : canAfford && !unlocked
                    ? 'border-amber-300'
                    : 'border-slate-200'
                }`}
              >
                <div
                  className={`h-24 bg-gradient-to-r ${item.heroGradient} p-4 flex items-end justify-between text-white`}
                >
                  <span className="font-black text-base drop-shadow-xs">{item.name}</span>
                  {!unlocked && (
                    <span className="px-2.5 py-1 rounded-full bg-black/40 text-amber-300 text-xs font-extrabold flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 fill-amber-300" />
                      {item.cost}
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-xs text-slate-600">{item.tagline}</p>
                  <button
                    onClick={() => handleThemeClick(item.id)}
                    disabled={!unlocked && !canAfford}
                    className={`w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed ${
                      equipped
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : unlocked
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        : canAfford
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Active Theme
                      </>
                    ) : unlocked ? (
                      'Apply Theme'
                    ) : canAfford ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5" /> Unlock Theme ({item.cost})
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" /> Need {item.cost - studio.brainSparks} more
                        Sparks
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Titles Grid */}
      {tab === 'titles' && (
        <div className="grid sm:grid-cols-2 gap-3.5">
          {TITLE_CATALOG.map((item) => {
            const unlocked = studio.unlockedTitles.includes(item.id);
            const equipped = studio.titleId === item.id;
            const canAfford = studio.brainSparks >= item.cost;

            return (
              <div
                key={item.id}
                className={`rounded-2xl bg-white border-2 p-4 flex items-center justify-between gap-3 ${
                  equipped
                    ? 'border-indigo-600 ring-2 ring-indigo-100'
                    : canAfford && !unlocked
                    ? 'border-amber-300 bg-amber-50/30'
                    : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                    {item.label}
                    {!unlocked && (
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-slate-900 text-amber-300">
                        <Zap className="w-3 h-3 fill-amber-300" />
                        {item.cost}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                </div>

                <button
                  onClick={() => handleTitleClick(item.id)}
                  disabled={!unlocked && !canAfford}
                  className={`shrink-0 px-4 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed ${
                    equipped
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : unlocked
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      : canAfford
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {equipped ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Active
                    </>
                  ) : unlocked ? (
                    'Equip'
                  ) : canAfford ? (
                    'Unlock'
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" /> {item.cost - studio.brainSparks} left
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
      {/* Resilience Achievement Badges Grid */}
      {tab === 'badges' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-indigo-50 border border-indigo-200 px-4 py-3 text-xs sm:text-sm text-indigo-950 font-medium">
            Resilience Badges reward <strong>strategy, bouncing back from mistakes, and steady thinking</strong>—not just high scores! Every badge you unlock also awards bonus Brain Sparks.
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {BADGE_CATALOG.map((badge) => {
              const unlockedAt = unlockedBadgeMap.get(badge.id);
              const isUnlocked = Boolean(unlockedAt);
              const progress = computeBadgeProgress(badge.id, badgeSnapshot);

              return (
                <div
                  key={badge.id}
                  className={`rounded-3xl bg-white border-2 p-4 sm:p-5 flex items-start gap-4 transition-all ${
                    isUnlocked
                      ? 'border-amber-300 bg-gradient-to-br from-white to-amber-50/40 shadow-xs'
                      : 'border-slate-200'
                  }`}
                >
                  <BadgeMedallion badgeId={badge.id} unlocked={isUnlocked} size={68} />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span
                        className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          badge.category === 'Resilience'
                            ? 'bg-orange-100 text-orange-800'
                            : badge.category === 'Strategy'
                            ? 'bg-teal-100 text-teal-800'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {badge.category}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                        <Zap className="w-3 h-3 fill-amber-500 text-amber-600" />+{badge.bonusSparks}
                      </span>
                    </div>

                    <div>
                      <div className="font-extrabold text-slate-900 text-base leading-snug">
                        {badge.name}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {isUnlocked ? badge.description : badge.howToEarn}
                      </p>
                    </div>

                    {isUnlocked ? (
                      <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                        <Check className="w-3.5 h-3.5" />
                        Unlocked {new Date(unlockedAt!).toLocaleDateString()}
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-500 rounded-full transition-all"
                            style={{ width: `${Math.max(4, progress.percent)}%` }}
                          />
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500">
                          Progress: {progress.label}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
