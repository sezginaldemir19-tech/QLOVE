import React, { useMemo } from 'react';
import { parseAvatar } from '../shared/avatar';
import { getHero } from '../shared/heroes';
import { heroAvatarSvg } from './heroAvatarSvg';

const cache = new Map<string, string>();

export function avatarDataUri(avatar: string, backgroundHex: string): string | null {
  const parsed = parseAvatar(avatar);
  const hero = parsed ? getHero(parsed.heroId) : undefined;
  if (!hero) return null;
  const bg = /^#[0-9A-Fa-f]{6}$/.test(backgroundHex) ? backgroundHex : '#F46036';
  const key = `${hero.id}:${bg}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const uri = `data:image/svg+xml;utf8,${encodeURIComponent(heroAvatarSvg(hero, bg))}`;
  cache.set(key, uri);
  return uri;
}

interface PlayerAvatarProps {
  avatar?: string;
  nickname: string;
  color: string;
  className?: string; // size + rounding, e.g. "w-11 h-11 rounded-xl"
  textClassName?: string;
}

// The player's hero/villain avatar, or their initial on their color if they have none.
export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  avatar,
  nickname,
  color,
  className = 'w-10 h-10 rounded-xl',
  textClassName = 'text-base',
}) => {
  const uri = useMemo(() => (avatar ? avatarDataUri(avatar, color) : null), [avatar, color]);
  if (uri) {
    return <img src={uri} alt="" aria-hidden="true" draggable={false} className={`object-cover ${className}`} />;
  }
  return (
    <span
      className={`flex items-center justify-center font-display font-bold text-white ${textClassName} ${className}`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {(nickname.trim().charAt(0) || '?').toUpperCase()}
    </span>
  );
};
