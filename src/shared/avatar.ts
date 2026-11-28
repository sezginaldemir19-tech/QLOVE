// Player avatars are stored as "hero:<id>" (e.g. "hero:sakaci") — one of QLove's own
// heroes/villains (shared/heroes.ts). The picture is drawn on the device, nothing is uploaded.
import { getHero, HEROES } from './heroes.ts';

const AVATAR_PATTERN = /^hero:([a-z0-9]{1,24})$/;

export function parseAvatar(raw: unknown): { heroId: string } | null {
  if (typeof raw !== 'string') return null;
  const m = AVATAR_PATTERN.exec(raw);
  if (!m || !getHero(m[1])) return null;
  return { heroId: m[1] };
}

export function sanitizeAvatar(raw: unknown): string | undefined {
  const parsed = parseAvatar(raw);
  return parsed ? `hero:${parsed.heroId}` : undefined;
}

export function randomAvatar(): string {
  return `hero:${HEROES[Math.floor(Math.random() * HEROES.length)].id}`;
}
