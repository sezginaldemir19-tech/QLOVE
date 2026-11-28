import React from 'react';
import { Award, Compass, Crown, Flame, HeartHandshake, Radio, Trophy, Zap } from 'lucide-react';
import type { PlayerStats } from '../shared/types';
import { PlayerAvatar } from './PlayerAvatar';

export type AuraTierId = 'starter' | 'copper' | 'teal' | 'gold' | 'prismatic';

export interface AuraTierMeta {
  id: AuraTierId;
  label: string;
  subtitle: string;
  frameClass: string;
  glowClass: string;
  textColor: string;
  accentBg: string;
  borderTint: string;
  nextGoalHint: string | null;
}

export interface ProfileBadgeItem {
  id: string;
  label: string;
  detail: string;
  icon: 'compass' | 'flame' | 'trophy' | 'zap' | 'heart' | 'crown';
  accentClass: string;
}

const EMPTY_STATS: PlayerStats = {
  matchCount: 0,
  bestHarmony: 0,
  avgHarmony: 0,
  friendCount: 0,
};

export function computeProfileAura(rawStats?: PlayerStats | null): AuraTierMeta {
  const s = rawStats ?? EMPTY_STATS;

  if (s.matchCount >= 10 || s.bestHarmony >= 90) {
    return {
      id: 'prismatic',
      label: 'Efsane Frekans',
      subtitle: `${s.matchCount} maç · En yüksek %${s.bestHarmony} uyum`,
      frameClass: 'qlove-tier-prismatic',
      glowClass: 'shadow-[0_0_28px_-8px_rgba(244,96,54,0.45)]',
      textColor: 'text-amber-200',
      accentBg: 'bg-amber-500/12',
      borderTint: 'border-amber-400/35',
      nextGoalHint: null,
    };
  }

  if (s.matchCount >= 6 || s.bestHarmony >= 80) {
    return {
      id: 'gold',
      label: 'Altın Uyum',
      subtitle: `${s.matchCount} maç · En yüksek %${s.bestHarmony} uyum`,
      frameClass: 'qlove-tier-gold',
      glowClass: 'shadow-[0_0_24px_-8px_rgba(245,158,11,0.4)]',
      textColor: 'text-amber-300',
      accentBg: 'bg-amber-500/10',
      borderTint: 'border-amber-500/30',
      nextGoalHint: 'Efsane Frekans çerçevesi için: 10 maç veya %90+ uyum',
    };
  }

  if (s.matchCount >= 3 || s.bestHarmony >= 70) {
    return {
      id: 'teal',
      label: 'Yüksek Akım',
      subtitle: `${s.matchCount} maç · En yüksek %${s.bestHarmony} uyum`,
      frameClass: 'qlove-tier-teal',
      glowClass: 'shadow-[0_0_22px_-10px_rgba(46,196,182,0.4)]',
      textColor: 'text-[#2EC4B6]',
      accentBg: 'bg-[#2EC4B6]/10',
      borderTint: 'border-[#2EC4B6]/30',
      nextGoalHint: 'Altın Uyum çerçevesi için: 6 maç veya %80+ uyum',
    };
  }

  if (s.matchCount >= 1 || s.bestHarmony >= 55) {
    return {
      id: 'copper',
      label: 'Sıcak Frekans',
      subtitle: `${s.matchCount} maç · En yüksek %${s.bestHarmony} uyum`,
      frameClass: 'qlove-tier-copper',
      glowClass: 'shadow-[0_0_18px_-10px_rgba(244,96,54,0.35)]',
      textColor: 'text-[#FB923C]',
      accentBg: 'bg-[#F46036]/10',
      borderTint: 'border-[#F46036]/30',
      nextGoalHint: 'Yüksek Akım çerçevesi için: 3 maç veya %70+ uyum',
    };
  }

  return {
    id: 'starter',
    label: 'İlk Kıvılcım',
    subtitle: 'İlk eşleşmeni bekliyor',
    frameClass: 'qlove-tier-starter',
    glowClass: '',
    textColor: 'text-slate-300',
    accentBg: 'bg-white/5',
    borderTint: 'border-white/10',
    nextGoalHint: 'İlk maçını tamamlayarak hareketli frekans çerçeveni aç',
  };
}

export function getEarnedBadges(rawStats?: PlayerStats | null): ProfileBadgeItem[] {
  const s = rawStats ?? EMPTY_STATS;
  const badges: ProfileBadgeItem[] = [];

  if (s.bestHarmony >= 92) {
    badges.push({
      id: 'harmony-92',
      label: '%92+ Tam Frekans',
      detail: `Rekor uyum: %${s.bestHarmony}`,
      icon: 'crown',
      accentClass: 'text-amber-300 border-amber-400/35 bg-amber-500/10',
    });
  } else if (s.bestHarmony >= 85) {
    badges.push({
      id: 'harmony-85',
      label: '%85+ Süper Uyum',
      detail: `Rekor uyum: %${s.bestHarmony}`,
      icon: 'heart',
      accentClass: 'text-[#2EC4B6] border-[#2EC4B6]/35 bg-[#2EC4B6]/10',
    });
  } else if (s.bestHarmony >= 75) {
    badges.push({
      id: 'harmony-75',
      label: '%75+ Yakın Frekans',
      detail: `Rekor uyum: %${s.bestHarmony}`,
      icon: 'zap',
      accentClass: 'text-sky-300 border-sky-400/35 bg-sky-500/10',
    });
  }

  if (s.matchCount >= 10) {
    badges.push({
      id: 'matches-10',
      label: '10+ Maç Kaşifi',
      detail: `${s.matchCount} maç tamamlandı`,
      icon: 'trophy',
      accentClass: 'text-[#F46036] border-[#F46036]/35 bg-[#F46036]/10',
    });
  } else if (s.matchCount >= 5) {
    badges.push({
      id: 'matches-5',
      label: '5+ Maç Ustası',
      detail: `${s.matchCount} maç tamamlandı`,
      icon: 'flame',
      accentClass: 'text-orange-300 border-orange-400/35 bg-orange-500/10',
    });
  } else if (s.matchCount >= 1) {
    badges.push({
      id: 'matches-1',
      label: 'İlk Eşleşme',
      detail: `${s.matchCount} maç deneyimi`,
      icon: 'compass',
      accentClass: 'text-slate-200 border-white/15 bg-white/5',
    });
  }

  if (s.friendCount >= 3) {
    badges.push({
      id: 'friends-3',
      label: `${s.friendCount} Karşılıklı Bağ`,
      detail: 'Sosyal uyum rozeti',
      icon: 'heart',
      accentClass: 'text-rose-300 border-rose-400/35 bg-rose-500/10',
    });
  }

  return badges;
}

export const AuraTierIcon: React.FC<{ tier: AuraTierId; className?: string }> = ({
  tier,
  className = 'w-3.5 h-3.5',
}) => {
  if (tier === 'prismatic') return <Crown className={className} aria-hidden="true" />;
  if (tier === 'gold') return <Award className={className} aria-hidden="true" />;
  if (tier === 'teal') return <Zap className={className} aria-hidden="true" />;
  if (tier === 'copper') return <Flame className={className} aria-hidden="true" />;
  return <Radio className={className} aria-hidden="true" />;
};

const BadgeIcon: React.FC<{ icon: ProfileBadgeItem['icon']; className?: string }> = ({
  icon,
  className = 'w-3.5 h-3.5',
}) => {
  if (icon === 'crown') return <Crown className={className} aria-hidden="true" />;
  if (icon === 'trophy') return <Trophy className={className} aria-hidden="true" />;
  if (icon === 'flame') return <Flame className={className} aria-hidden="true" />;
  if (icon === 'zap') return <Zap className={className} aria-hidden="true" />;
  if (icon === 'heart') return <HeartHandshake className={className} aria-hidden="true" />;
  return <Compass className={className} aria-hidden="true" />;
};

interface ProfileAvatarWithAuraProps {
  nickname: string;
  avatarColor: string;
  avatar?: string; // hero/villain character ("hero:<id>"); initial letter when absent
  stats?: PlayerStats | null;
  size?: 'sm' | 'md' | 'lg';
}

export const ProfileAvatarWithAura: React.FC<ProfileAvatarWithAuraProps> = ({
  nickname,
  avatarColor,
  avatar,
  stats,
  size = 'md',
}) => {
  const aura = computeProfileAura(stats);

  const sizeClass =
    size === 'lg'
      ? 'w-14 h-14 rounded-2xl text-xl'
      : size === 'sm'
        ? 'w-8 h-8 rounded-lg text-xs'
        : 'w-11 h-11 rounded-xl text-base';

  const emblemClass =
    size === 'lg'
      ? '-bottom-1.5 -right-1.5 w-6 h-6 rounded-lg'
      : size === 'sm'
        ? '-bottom-1 -right-1 w-4 h-4 rounded-md'
        : '-bottom-1 -right-1 w-5 h-5 rounded-md';

  const iconClass = size === 'lg' ? 'w-3.5 h-3.5' : size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3';

  return (
    <div className={`relative shrink-0 ${sizeClass}`}>
      <div
        className={`qlove-aura-ring ${aura.frameClass} w-full h-full rounded-[inherit] flex items-center justify-center font-display font-bold text-white`}
        style={{ backgroundColor: avatarColor }}
        title={`${aura.label} — ${aura.subtitle}`}
      >
        <PlayerAvatar
          avatar={avatar}
          nickname={nickname}
          color={avatarColor}
          className="w-full h-full rounded-[inherit]"
          textClassName=""
        />
      </div>
      {aura.id !== 'starter' && (
        <span
          className={`absolute ${emblemClass} bg-[#0F1115] border ${aura.borderTint} ${aura.textColor} flex items-center justify-center shadow-sm`}
          title={aura.label}
        >
          <AuraTierIcon tier={aura.id} className={iconClass} />
        </span>
      )}
    </div>
  );
};

export const ProfileBadgesStrip: React.FC<{
  stats?: PlayerStats | null;
  compact?: boolean;
}> = ({ stats, compact = false }) => {
  const aura = computeProfileAura(stats);
  const badges = getEarnedBadges(stats);

  if (compact) {
    return (
      <div className={`inline-flex items-center gap-1.5 text-xs font-medium ${aura.textColor}`}>
        <AuraTierIcon tier={aura.id} className="w-3.5 h-3.5 shrink-0" />
        <span className="whitespace-nowrap">{aura.label}</span>
        {stats && stats.matchCount > 0 && (
          <span className="text-slate-400 font-mono-tabular whitespace-nowrap">
            · {stats.matchCount} maç
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={`inline-flex items-center gap-2 text-xs font-semibold ${aura.textColor}`}>
          <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg border ${aura.borderTint} ${aura.accentBg}`}>
            <AuraTierIcon tier={aura.id} className="w-3.5 h-3.5" />
          </span>
          <span>{aura.label}</span>
          <span className="text-slate-500 font-normal" aria-hidden="true">·</span>
          <span className="text-slate-400 font-normal font-mono-tabular">{aura.subtitle}</span>
        </div>

        {aura.nextGoalHint && (
          <span className="text-[11px] text-slate-400">{aura.nextGoalHint}</span>
        )}
      </div>

      {badges.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {badges.map((badge) => (
            <div
              key={badge.id}
              title={badge.detail}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium whitespace-nowrap ${badge.accentClass}`}
            >
              <BadgeIcon icon={badge.icon} className="w-3.5 h-3.5 shrink-0" />
              <span>{badge.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
