import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Flame, Snowflake, Sparkles, Trophy, Waves, Zap } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { getInterestLabel } from '../shared/questionBank';
import type { MatchSummaryPayload, PlayerProfile } from '../shared/types';
import { HarmonyChart } from './HarmonyChart';
import { InterestIcon } from './InterestIcon';
import { PlayerAvatar } from './PlayerAvatar';

// The result screen's mood follows the final harmony score.
export interface HarmonyTier {
  id: 'cold' | 'spark' | 'wave' | 'soul';
  title: string;
  line: string;
  color: string;
  glow: string;
  Icon: React.ComponentType<{ className?: string }>;
  decisionTitle: string;
}

export function harmonyTier(score: number): HarmonyTier {
  if (score >= 75) {
    return {
      id: 'soul',
      title: 'Ruh İkizi Alarmı!',
      line: 'Bu kadar uyum az görülür. Kaçırma derim.',
      color: '#F46036',
      glow: 'rgba(244,96,54,0.45)',
      Icon: Flame,
      decisionTitle: 'Bu uyum boşa gitmesin! Arkadaş olalım mı?',
    };
  }
  if (score >= 55) {
    return {
      id: 'wave',
      title: 'Aynı Dalga Boyu',
      line: 'Sohbet kendiliğinden akacak gibi.',
      color: '#2EC4B6',
      glow: 'rgba(46,196,182,0.4)',
      Icon: Waves,
      decisionTitle: 'Kafalar uyuşuyor. Arkadaş olmak ister misin?',
    };
  }
  if (score >= 35) {
    return {
      id: 'spark',
      title: 'Bir Kıvılcım Var',
      line: 'Ortak noktalar az ama merak çok.',
      color: '#F59E0B',
      glow: 'rgba(245,158,11,0.38)',
      Icon: Sparkles,
      decisionTitle: 'Kıvılcım büyüsün mü? Arkadaş olmak ister misin?',
    };
  }
  return {
    id: 'cold',
    title: 'Farklı Frekanslar',
    line: 'Zıt kutuplar bazen en iyi sohbetleri çıkarır.',
    color: '#38BDF8',
    glow: 'rgba(56,189,248,0.35)',
    Icon: Snowflake,
    decisionTitle: 'Farklılıklar da güzel. Yine de tanışmak ister misin?',
  };
}

// Counts up from 0 to the score once (skipped when the user prefers less motion).
function useCountUp(target: number, durationMs = 1400): number {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, reduce]);
  return value;
}

const CONFETTI_COLORS = ['#F46036', '#2EC4B6', '#F59E0B', '#EC4899', '#8B5CF6', '#FDE68A'];

const Confetti: React.FC = () => {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        duration: 1.8 + Math.random() * 1.4,
        rotate: Math.random() * 360,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 5 + Math.random() * 5,
      })),
    []
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="qlove-confetti absolute top-0 block rounded-[2px]"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.45,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            transform: `rotate(${p.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
};

interface MatchResultHeroProps {
  profile: PlayerProfile;
  opponent: PlayerProfile;
  summary: MatchSummaryPayload;
}

// Fun, glanceable match result: two avatars, an animated harmony ring and a few highlights.
export const MatchResultHero: React.FC<MatchResultHeroProps> = ({ profile, opponent, summary }) => {
  const score = Math.round(summary.harmonyScore);
  const tier = harmonyTier(score);
  const shown = useCountUp(score);
  const reduce = useReducedMotion();
  const [showDetails, setShowDetails] = useState(false);

  const history = summary.harmonyHistory ?? [];
  // Rounds where you clicked the same option / both knew the answer (big positive jumps)
  const syncMoments = history.filter((h) => h.delta >= 6).length;
  const topStep = history.reduce<(typeof history)[number] | null>(
    (best, h) => (h.delta > 0 && (!best || h.delta > best.delta) ? h : best),
    null
  );
  const youWon = summary.yourScore > summary.opponentScore;
  const tie = summary.yourScore === summary.opponentScore;

  // Harmony ring geometry
  const R = 52;
  const C = 2 * Math.PI * R;
  const dash = (Math.max(0, Math.min(100, shown)) / 100) * C;

  return (
    <section
      className="relative overflow-hidden rounded-2xl border bg-[#181B22] p-4 sm:p-7"
      style={{ borderColor: `${tier.color}66`, boxShadow: `0 0 48px -18px ${tier.glow}` }}
    >
      {tier.id === 'soul' && !reduce && <Confetti />}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{ background: `radial-gradient(ellipse at 50% 0%, ${tier.glow}, transparent 60%)` }}
        aria-hidden="true"
      />

      {/* You — harmony ring — them */}
      <div className="relative flex items-center justify-center gap-3 sm:gap-8">
        <div className="flex flex-col items-center gap-1.5 min-w-0">
          <PlayerAvatar
            avatar={profile.avatar}
            nickname={profile.nickname}
            color={profile.avatarColor}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-lg shadow-black/40"
            textClassName="text-2xl"
          />
          <span className="max-w-[90px] truncate text-xs font-semibold text-slate-200">{profile.nickname}</span>
        </div>

        <div className="relative w-36 h-36 sm:w-40 sm:h-40 shrink-0">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="9" />
            <circle
              cx="60"
              cy="60"
              r={R}
              fill="none"
              stroke={tier.color}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${C}`}
              style={{ filter: `drop-shadow(0 0 6px ${tier.glow})` }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span style={{ color: tier.color }}>
              <tier.Icon className={`w-5 h-5 ${tier.id === 'soul' && !reduce ? 'animate-pulse' : ''}`} />
            </span>
            <span className="font-display text-4xl font-extrabold text-white font-mono-tabular leading-none mt-0.5">
              %{shown}
            </span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-slate-400 mt-1">uyum</span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5 min-w-0">
          <PlayerAvatar
            avatar={opponent.avatar}
            nickname={opponent.nickname}
            color={opponent.avatarColor}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-lg shadow-black/40"
            textClassName="text-2xl"
          />
          <span className="max-w-[90px] truncate text-xs font-semibold text-slate-200">{opponent.nickname}</span>
        </div>
      </div>

      <div className="relative mt-4 text-center">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold" style={{ color: tier.color }}>
          {tier.title}
        </h1>
        <p className="mt-1 text-sm text-slate-300">{tier.line}</p>
      </div>

      {/* Quick, playful highlights */}
      <div className="relative mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-[#0F1115]/80 border border-white/8 px-3.5 py-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Zap className="w-3.5 h-3.5" style={{ color: tier.color }} aria-hidden="true" />
            <span>Aynı frekans anı</span>
          </div>
          <div className="mt-1 text-lg font-bold text-white">
            {syncMoments} <span className="text-sm font-medium text-slate-400">kez</span>
          </div>
        </div>
        {/* On phones this one spans the full width under the two short cards */}
        <div className="col-span-2 order-last sm:col-span-1 sm:order-none rounded-xl bg-[#0F1115]/80 border border-white/8 px-3.5 py-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Sparkles className="w-3.5 h-3.5" style={{ color: tier.color }} aria-hidden="true" />
            <span>Sizi en çok yakınlaştıran</span>
          </div>
          <div className="mt-1 text-xs font-medium text-slate-200 line-clamp-2" title={topStep?.questionPrompt}>
            {topStep ? topStep.questionPrompt : 'Henüz büyük bir yakınlaşma yok, belki bir sonraki maçta!'}
          </div>
        </div>
        <div className="rounded-xl bg-[#0F1115]/80 border border-white/8 px-3.5 py-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Trophy className="w-3.5 h-3.5" style={{ color: tier.color }} aria-hidden="true" />
            <span>Bilgi düellosu</span>
          </div>
          <div className="mt-1 text-sm font-semibold text-white">
            {tie ? 'Berabere!' : youWon ? 'Sen kazandın' : `${opponent.nickname} kazandı`}
          </div>
          <div className="text-[11px] text-slate-400 font-mono-tabular">
            {summary.yourScore} – {summary.opponentScore} p
          </div>
        </div>
      </div>

      {/* What you learned about them + shared interests, as chips */}
      <div className="relative mt-4 space-y-2">
        <div className="text-[11px] font-semibold text-slate-400">{opponent.nickname} hakkında yakalananlar</div>
        <div className="flex flex-wrap gap-1.5">
          {(summary.discoveredTraits.length > 0 ? summary.discoveredTraits : ['Meraklı ve hızlı karar veren']).map(
            (t, i) => (
              <span
                key={i}
                className="rounded-full border px-2.5 py-1 text-xs text-slate-100"
                style={{ borderColor: `${tier.color}55`, background: `${tier.color}14` }}
              >
                {t}
              </span>
            )
          )}
          {summary.sharedInterests.length > 0 && (
            // All shared interests in one chip keeps the list short on phones
            <span className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-200">
              <span className="text-slate-400">Ortak:</span>
              {summary.sharedInterests.map((id, i) => (
                <span key={id} className="inline-flex items-center gap-1">
                  <InterestIcon interest={id} className="w-3 h-3" />
                  <span>
                    {getInterestLabel(id)}
                    {i < summary.sharedInterests.length - 1 ? ',' : ''}
                  </span>
                </span>
              ))}
            </span>
          )}
        </div>
      </div>

      {/* The round-by-round chart is still there for the curious, folded away */}
      {history.length > 0 && (
        <div className="relative mt-4">
          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            aria-expanded={showDetails}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-100 cursor-pointer"
          >
            <span>Maç detayları</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showDetails ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {showDetails && (
            <div className="mt-2">
              <HarmonyChart initialHarmony={summary.initialHarmony ?? 50} history={history} />
            </div>
          )}
        </div>
      )}
    </section>
  );
};
