// Friendships and direct messages that outlive a match.
// Stored in a small JSON file (data/social.json) so chats survive server restarts. Fine for a
// single server; move to a real database (e.g. Firestore) before running several servers.
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { ChatMessage } from '../src/shared/types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'social.json');
const MAX_MESSAGES_PER_PAIR = 200;

interface Friendship {
  a: string;
  b: string;
  createdAt: number;
}

interface SocialData {
  friendships: Record<string, Friendship>;
  messages: Record<string, ChatMessage[]>;
  // profileId → SHA-256 of the secret key of the device that first claimed it
  owners: Record<string, string>;
}

const ID_PATTERN = /^[a-zA-Z0-9_-]{3,64}$/;
export function isValidProfileId(id: unknown): id is string {
  return typeof id === 'string' && ID_PATTERN.test(id);
}

// ---- Who owns a profile id? -------------------------------------------------------------
// Profile ids are not secret (opponents see them), so knowing one must not be enough to act
// as that player. Each device keeps a random secret key; the first device to present a
// profile id with its key owns it. Only the hash is stored.
const SECRET_PATTERN = /^[a-f0-9]{64}$/;

function hashSecret(secret: string): string {
  return crypto.createHash('sha256').update(secret).digest('hex');
}

export type ClaimResult = 'ok' | 'claimed' | 'invalid' | 'taken';

export function claimProfile(profileId: string, secret: unknown): ClaimResult {
  if (!isValidProfileId(profileId) || typeof secret !== 'string' || !SECRET_PATTERN.test(secret)) {
    return 'invalid';
  }
  const hash = hashSecret(secret);
  const existing = data.owners[profileId];
  if (!existing) {
    data.owners[profileId] = hash;
    scheduleSave();
    return 'claimed';
  }
  const a = Buffer.from(existing, 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? 'ok' : 'taken';
}

function pairKey(x: string, y: string): string {
  return x < y ? `${x}|${y}` : `${y}|${x}`;
}

function load(): SocialData {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<SocialData>;
    return {
      friendships: parsed.friendships ?? {},
      messages: parsed.messages ?? {},
      owners: parsed.owners ?? {},
    };
  } catch {
    return { friendships: {}, messages: {}, owners: {} };
  }
}

const data: SocialData = load();

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmp = `${DATA_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(data));
      fs.renameSync(tmp, DATA_FILE);
    } catch (err) {
      console.warn('Social store save failed:', err);
    }
  }, 1000);
}

// Unverified players (guest-…/sock-…) can't have lasting friendships.
function isPersistentId(id: string): boolean {
  return isValidProfileId(id) && !id.startsWith('guest-') && !id.startsWith('sock-');
}

export function addFriendship(x: string, y: string): void {
  if (!isPersistentId(x) || !isPersistentId(y) || x === y) return;
  const key = pairKey(x, y);
  if (data.friendships[key]) return;
  data.friendships[key] = { a: x, b: y, createdAt: Date.now() };
  scheduleSave();
}

export function areFriends(x: string, y: string): boolean {
  return Boolean(data.friendships[pairKey(x, y)]);
}

export function friendIdsOf(id: string): string[] {
  const out: string[] = [];
  for (const f of Object.values(data.friendships)) {
    if (f.a === id) out.push(f.b);
    else if (f.b === id) out.push(f.a);
  }
  return out;
}

export function storeMessage(x: string, y: string, message: ChatMessage): void {
  if (!areFriends(x, y)) return;
  const key = pairKey(x, y);
  const list = (data.messages[key] ??= []);
  if (list.some((m) => m.id === message.id)) return;
  list.push(message);
  if (list.length > MAX_MESSAGES_PER_PAIR) list.splice(0, list.length - MAX_MESSAGES_PER_PAIR);
  scheduleSave();
}

export function getHistory(x: string, y: string, limit = 50): ChatMessage[] {
  return (data.messages[pairKey(x, y)] ?? []).slice(-limit);
}

export function lastMessages(id: string): { friendId: string; lastMessage: ChatMessage | null }[] {
  return friendIdsOf(id).map((friendId) => {
    const list = data.messages[pairKey(id, friendId)] ?? [];
    return { friendId, lastMessage: list[list.length - 1] ?? null };
  });
}
