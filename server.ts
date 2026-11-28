import 'dotenv/config';
import express from 'express';
import {
  reverseGeocodeCity,
  searchCities,
  suggestMeetupSpots,
  type SpotCategory,
} from './server/osmPlaces.ts';
import { getCityVibe } from './server/cityVibes.ts';
import { sanitizeAvatar } from './src/shared/avatar.ts';
import { clientIp, hit, isAllowedWsOrigin, rateLimit, securityHeaders } from './server/security.ts';
import {
  addFriendship,
  areFriends,
  claimProfile,
  getHistory,
  isValidProfileId,
  lastMessages,
  storeMessage,
} from './server/socialStore.ts';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  consumeCachedGroundedQuestions,
  generateSearchGroundedQuestions,
} from './server/groundedQuestions.ts';
import {
  buildPracticeProfiles,
  DEFAULT_CITY,
  getInterestLabel,
  normalizeCityKey,
  selectMatchQuestions,
} from './src/shared/questionBank.ts';
import { INTERESTS } from './src/shared/types.ts';
import type {
  ChatMessage,
  CityLocation,
  ClientEvent,
  HarmonyStep,
  InterestId,
  MatchPhase,
  MatchSummaryPayload,
  PlayerProfile,
  QuizQuestion,
  RoundChoiceSummary,
  RoundRevealPayload,
  ServerEvent,
} from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const TOTAL_ROUNDS = 10;
// No visible countdown: a round ends as soon as both players have answered. These limits
// are only a hidden safety net so an idle/disconnected player can't stall the match.
const QUICK_DURATION_SEC = 45;
const DEEP_DURATION_SEC = 45;
// Fast flow: short look at the result, then straight to the next question.
const REVEAL_DURATION_MS = 2200;
const INTRO_DURATION_MS = 1600;

const VALID_INTERESTS = new Set<string>(INTERESTS.map((i) => i.id));
const AVATAR_COLORS = ['#F46036', '#2EC4B6', '#EAB308', '#EC4899', '#8B5CF6', '#3B82F6'];

interface ClientSession {
  socketId: string;
  ws: WebSocket;
  profile: PlayerProfile | null;
  playerKey: string;
  seenQuestionIds: Set<string>;
  roomId: string | null;
  // Set by 'presence:hello' so friend messages reach every open tab/device of this player.
  profileId?: string | null;
  nickname?: string;
}

// profileId → open sockets (a player may have several tabs/devices)
const presence = new Map<string, Set<string>>();

function setPresence(session: ClientSession, profileId: string | null): void {
  if (session.profileId) {
    const set = presence.get(session.profileId);
    set?.delete(session.socketId);
    if (set && set.size === 0) presence.delete(session.profileId);
  }
  session.profileId = profileId;
  if (profileId) {
    if (!presence.has(profileId)) presence.set(profileId, new Set());
    presence.get(profileId)!.add(session.socketId);
  }
}

// Send a DM to every open connection of both people (each sees it under the other's id).
function deliverDm(senderId: string, recipientId: string, msg: ChatMessage): void {
  for (const sid of presence.get(senderId) ?? []) {
    sendEvent(sid, { type: 'dm:message', friendId: recipientId, message: msg });
  }
  for (const sid of presence.get(recipientId) ?? []) {
    sendEvent(sid, { type: 'dm:message', friendId: senderId, message: msg });
  }
}

// A player can only have befriended a practice bot by finishing a match with it, so bot
// friendships made before chats were stored are safe to recognise automatically.
function rememberBotFriendship(playerId: string, friendId: string): void {
  if (buildPracticeProfiles().some((p) => p.id === friendId)) addFriendship(playerId, friendId);
}

// Practice bots answer DMs too, so the feature feels alive while testing alone.
function maybeBotReplyDm(playerId: string, botId: string): void {
  const bot = buildPracticeProfiles().find((p) => p.id === botId);
  if (!bot) return;
  const replies = [
    'Haha, aynen öyle! Bir ara yeni bir maçta kapışalım mı?',
    'Mesajını görünce gülümsedim. Hafta sonu ne yapıyorsun?',
    'Geçen maçtaki o soruyu hâlâ düşünüyorum, çok iyiydi.',
    'Kahve mi çay mı? Bunu sormayı unutmuştum!',
  ];
  setTimeout(() => {
    const reply: ChatMessage = {
      id: nextId('msg'),
      senderId: bot.id,
      senderName: bot.nickname,
      text: replies[Math.floor(Math.random() * replies.length)],
      sentAt: Date.now(),
    };
    storeMessage(playerId, bot.id, reply);
    deliverDm(bot.id, playerId, reply);
  }, 1200);
}

interface RoomQuestionItem {
  question: QuizQuestion;
  forInterestOwner: 'you' | 'opponent' | 'both'; // relative to p1
}

interface PlayerMatchState {
  socketId: string | null; // null when practice challenger
  isPracticeBot: boolean;
  profile: PlayerProfile;
  score: number;
  traitsObserved: string[];
  vibeCounts: Record<'analytical' | 'creative' | 'adventurous' | 'cozy', number>;
  currentAnswer: { optionId: string; timeMs: number } | null;
  decision: boolean | null;
}

interface MatchRoom {
  id: string;
  code: string | null;
  isPractice: boolean;
  phase: MatchPhase;
  p1: PlayerMatchState;
  p2: PlayerMatchState | null;
  questions: RoomQuestionItem[];
  roundIndex: number;
  roundStartTime: number;
  roundDurationSec: number;
  initialHarmony: number;
  harmonyScore: number;
  harmonyHistoryP1: HarmonyStep[];
  harmonyHistoryP2: HarmonyStep[];
  sharedInterests: InterestId[];
  timer: ReturnType<typeof setTimeout> | null;
  botTimer: ReturnType<typeof setTimeout> | null;
}

const clients = new Map<string, ClientSession>();
const seenHistoryByPlayerKey = new Map<string, Set<string>>();
const waitingQueue: string[] = []; // socketIds
const rooms = new Map<string, MatchRoom>();
const privateRoomCodes = new Map<string, string>(); // code -> roomId

let idCounter = 1;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return privateRoomCodes.has(code) ? generateRoomCode() : code;
}

function sanitizeProfile(raw: unknown, fallbackId: string): PlayerProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const rawName = typeof obj.nickname === 'string' ? obj.nickname.trim() : '';
  const nickname = rawName.replace(/\s+/g, ' ').slice(0, 20);
  if (nickname.length < 2) return null;

  if (obj.gender !== 'female' && obj.gender !== 'male') return null;
  const gender = obj.gender;

  const rawInterests = Array.isArray(obj.interests) ? obj.interests : [];
  const interests: InterestId[] = [];
  for (const item of rawInterests) {
    if (typeof item === 'string' && VALID_INTERESTS.has(item) && !interests.includes(item as InterestId)) {
      interests.push(item as InterestId);
    }
    if (interests.length >= 5) break;
  }
  if (interests.length < 2) return null;

  let city: CityLocation = DEFAULT_CITY;
  if (obj.city && typeof obj.city === 'object') {
    const cObj = obj.city as Record<string, unknown>;
    const cName = typeof cObj.name === 'string' ? cObj.name.trim().slice(0, 60) : '';
    const lat = typeof cObj.lat === 'number' && Number.isFinite(cObj.lat) ? cObj.lat : NaN;
    const lng = typeof cObj.lng === 'number' && Number.isFinite(cObj.lng) ? cObj.lng : NaN;
    if (cName.length >= 2 && Number.isFinite(lat) && Number.isFinite(lng)) {
      city = {
        name: cName,
        normalizedKey: normalizeCityKey(cName),
        placeId: typeof cObj.placeId === 'string' ? cObj.placeId.slice(0, 120) : undefined,
        lat,
        lng,
      };
    } else {
      return null;
    }
  } else {
    return null;
  }

  const rawLevel = typeof obj.level === 'number' && Number.isFinite(obj.level) ? Math.round(obj.level) : 5;
  const level = Math.max(1, Math.min(10, rawLevel));

  const rawColor = typeof obj.avatarColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(obj.avatarColor)
    ? obj.avatarColor
    : AVATAR_COLORS[level % AVATAR_COLORS.length];

  const paceStyle =
    obj.paceStyle === 'fast' || obj.paceStyle === 'thoughtful' || obj.paceStyle === 'balanced'
      ? obj.paceStyle
      : 'balanced';

  const stableId =
    typeof obj.id === 'string' && /^[a-zA-Z0-9_-]{3,40}$/.test(obj.id) ? obj.id : fallbackId;

  let stats: PlayerProfile['stats'];
  if (obj.stats && typeof obj.stats === 'object') {
    const s = obj.stats as Record<string, unknown>;
    const clampInt = (val: unknown, min: number, max: number) =>
      typeof val === 'number' && Number.isFinite(val)
        ? Math.max(min, Math.min(max, Math.round(val)))
        : 0;
    stats = {
      matchCount: clampInt(s.matchCount, 0, 9999),
      bestHarmony: clampInt(s.bestHarmony, 0, 100),
      avgHarmony: clampInt(s.avgHarmony, 0, 100),
      friendCount: clampInt(s.friendCount, 0, 9999),
    };
  }

  return {
    id: stableId,
    nickname,
    gender,
    city,
    avatarColor: rawColor,
    avatar: sanitizeAvatar(obj.avatar),
    interests,
    level,
    paceStyle,
    stats,
  };
}

// A profile sent by the client keeps its id only if this connection proved ownership of it
// (presence:hello with the device's secret key). Otherwise it plays under a throwaway guest id,
// so nobody can be friended, messaged or recorded under someone else's identity.
function sanitizeOwnProfile(session: ClientSession, raw: unknown): PlayerProfile | null {
  const profile = sanitizeProfile(raw, session.socketId);
  if (!profile) return null;
  if (!session.profileId || profile.id !== session.profileId) {
    profile.id = `guest-${session.socketId}`;
  }
  return profile;
}

function mergeSeenIds(session: ClientSession, playerKey: string, rawSeen?: unknown): void {
  let stored = seenHistoryByPlayerKey.get(playerKey);
  if (!stored) {
    stored = new Set<string>();
    seenHistoryByPlayerKey.set(playerKey, stored);
  }
  if (Array.isArray(rawSeen)) {
    for (const id of rawSeen) {
      if (typeof id === 'string' && /^[a-z0-9-]{3,32}$/.test(id)) {
        stored.add(id);
        session.seenQuestionIds.add(id);
      }
      if (stored.size >= 80) break;
    }
  }
  for (const id of session.seenQuestionIds) {
    stored.add(id);
  }
  session.playerKey = playerKey;
}

function sendEvent(socketId: string | null, event: ServerEvent): void {
  if (!socketId) return;
  const session = clients.get(socketId);
  if (!session || session.ws.readyState !== WebSocket.OPEN) return;
  session.ws.send(JSON.stringify(event));
}

function broadcastLobbyStats(): void {
  const payload: ServerEvent = {
    type: 'lobby:stats',
    onlineCount: clients.size,
    queueCount: waitingQueue.length,
  };
  const msg = JSON.stringify(payload);
  for (const session of clients.values()) {
    if (session.ws.readyState === WebSocket.OPEN) {
      session.ws.send(msg);
    }
  }
}

function removeFromQueue(socketId: string): void {
  const idx = waitingQueue.indexOf(socketId);
  if (idx !== -1) {
    waitingQueue.splice(idx, 1);
  }
  queueJoinedAt.delete(socketId);
  queueNotifiedTier.delete(socketId);
}

// ---- Matchmaking that widens over time -------------------------------------------------
// With few players online, "same city, opposite gender, right now" rarely happens. The longer
// someone waits, the farther we look: same city → ~150 km → ~400 km → ~1000 km.
const queueJoinedAt = new Map<string, number>();
const queueNotifiedTier = new Map<string, number>();
const SEARCH_TIERS = [
  { afterSec: 0, radiusKm: 0 },
  { afterSec: 20, radiusKm: 150 },
  { afterSec: 45, radiusKm: 400 },
  { afterSec: 90, radiusKm: 1000 },
];
const SUGGEST_PRACTICE_AFTER_SEC = 45;

function searchTierFor(socketId: string): number {
  const waitedSec = (Date.now() - (queueJoinedAt.get(socketId) ?? Date.now())) / 1000;
  let tier = 0;
  for (let i = 0; i < SEARCH_TIERS.length; i++) {
    if (waitedSec >= SEARCH_TIERS[i].afterSec) tier = i;
  }
  return tier;
}

function cityDistanceKm(a: CityLocation, b: CityLocation): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

// Both players must be willing: the pair is allowed within the smaller of their radii.
function canPair(aId: string, a: PlayerProfile, bId: string, b: PlayerProfile): boolean {
  if (a.gender === b.gender) return false;
  if (a.city.normalizedKey === b.city.normalizedKey) return true;
  const radius = Math.min(
    SEARCH_TIERS[searchTierFor(aId)].radiusKm,
    SEARCH_TIERS[searchTierFor(bId)].radiusKm
  );
  return radius > 0 && cityDistanceKm(a.city, b.city) <= radius;
}

function matchCost(a: PlayerProfile, b: PlayerProfile): number {
  const levelDiff = Math.abs(a.level - b.level);
  const bSet = new Set(b.interests);
  const sharedCount = a.interests.filter((id) => bSet.has(id)).length;
  const sameCity = a.city.normalizedKey === b.city.normalizedKey;
  // Same city is always preferred; distance only matters once we widen the search.
  const distancePenalty = sameCity ? 0 : 5 + cityDistanceKm(a.city, b.city) / 50;
  return levelDiff * 4 - sharedCount * 2.5 + distancePenalty;
}

function queueStatusMessage(profile: PlayerProfile, tier: number): string {
  const seekingLabel = profile.gender === 'female' ? 'erkek' : 'kadın';
  const radius = SEARCH_TIERS[tier].radiusKm;
  // (Phrased without Turkish case suffixes so any city name reads correctly.)
  if (radius === 0) {
    return `Şehir: ${profile.city.name} · Sv. ${profile.level} seviyene yakın bir ${seekingLabel} oyuncu aranıyor...`;
  }
  return `${profile.city.name} çevresinde ${radius} km içindeki ${seekingLabel} oyunculara da bakıyoruz...`;
}

function sendQueueStatus(socketId: string): void {
  const session = clients.get(socketId);
  if (!session?.profile) return;
  const tier = searchTierFor(socketId);
  const waitedSec = Math.round((Date.now() - (queueJoinedAt.get(socketId) ?? Date.now())) / 1000);
  queueNotifiedTier.set(socketId, tier);
  sendEvent(socketId, {
    type: 'queue:waiting',
    message: queueStatusMessage(session.profile, tier),
    queueCount: waitingQueue.length,
    radiusKm: SEARCH_TIERS[tier].radiusKm,
    waitedSec,
    suggestPractice: waitedSec >= SUGGEST_PRACTICE_AFTER_SEC,
  });
}

// Pair everyone we can, longest-waiting players first.
function tryPairQueue(): void {
  let paired = false;
  for (let i = 0; i < waitingQueue.length; i++) {
    const aId = waitingQueue[i];
    const aSession = clients.get(aId);
    if (!aSession?.profile || aSession.ws.readyState !== WebSocket.OPEN) continue;

    let bestJ = -1;
    let bestCost = Infinity;
    for (let j = 0; j < waitingQueue.length; j++) {
      if (j === i) continue;
      const bId = waitingQueue[j];
      const bSession = clients.get(bId);
      if (!bSession?.profile || bSession.ws.readyState !== WebSocket.OPEN) continue;
      if (!canPair(aId, aSession.profile, bId, bSession.profile)) continue;
      const cost = matchCost(aSession.profile, bSession.profile);
      if (cost < bestCost) {
        bestCost = cost;
        bestJ = j;
      }
    }
    if (bestJ === -1) continue;

    const bId = waitingQueue[bestJ];
    const bSession = clients.get(bId)!;
    removeFromQueue(aId);
    removeFromQueue(bId);
    // The longer-waiting player hosts (their city sets the questions).
    void createAndStartRoom(aSession, aSession.profile, bSession, bSession.profile!, false);
    paired = true;
    i = -1; // queue changed; start over
  }
  if (paired) broadcastLobbyStats();
}

setInterval(() => {
  if (waitingQueue.length === 0) return;
  tryPairQueue();
  for (const id of waitingQueue) {
    const waitedSec = (Date.now() - (queueJoinedAt.get(id) ?? Date.now())) / 1000;
    const tierChanged = queueNotifiedTier.get(id) !== searchTierFor(id);
    const practiceJustSuggested =
      waitedSec >= SUGGEST_PRACTICE_AFTER_SEC && waitedSec < SUGGEST_PRACTICE_AFTER_SEC + 3;
    if (tierChanged || practiceJustSuggested) sendQueueStatus(id);
  }
}, 3000);

function createPlayerState(
  socketId: string | null,
  profile: PlayerProfile,
  isPracticeBot: boolean
): PlayerMatchState {
  return {
    socketId,
    isPracticeBot,
    profile,
    score: 0,
    traitsObserved: [],
    vibeCounts: { analytical: 0, creative: 0, adventurous: 0, cozy: 0 },
    currentAnswer: null,
    decision: null,
  };
}

function clearRoomTimers(room: MatchRoom): void {
  if (room.timer) {
    clearTimeout(room.timer);
    room.timer = null;
  }
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
}

async function createAndStartRoom(
  p1Session: ClientSession,
  p1Profile: PlayerProfile,
  p2Session: ClientSession | null,
  p2Profile: PlayerProfile,
  isPractice: boolean,
  roomCode: string | null = null
): Promise<MatchRoom> {
  const roomId = nextId('room');
  const p2Set = new Set(p2Profile.interests);
  const sharedInterests = p1Profile.interests.filter((i) => p2Set.has(i));
  const levelDiff = Math.abs(p1Profile.level - p2Profile.level);

  const initialHarmony = Math.min(
    50,
    30 + sharedInterests.length * 5 + Math.max(0, 5 - levelDiff)
  );

  // Exclude every question previously seen by either player
  const excludeIds = new Set<string>();
  for (const qId of seenHistoryByPlayerKey.get(p1Session.playerKey) ?? []) {
    excludeIds.add(qId);
  }
  for (const qId of p1Session.seenQuestionIds) {
    excludeIds.add(qId);
  }
  if (p2Session) {
    for (const qId of seenHistoryByPlayerKey.get(p2Session.playerKey) ?? []) {
      excludeIds.add(qId);
    }
    for (const qId of p2Session.seenQuestionIds) {
      excludeIds.add(qId);
    }
  }

  const mergedInterests = Array.from(new Set([...p1Profile.interests, ...p2Profile.interests]));
  let extraGrounded = consumeCachedGroundedQuestions(
    p1Profile.city,
    mergedInterests,
    excludeIds,
    4
  );

  // Trigger live Google Search grounding if cache didn't have fresh unseen items, bounded so room starts snappily
  if (extraGrounded.length === 0) {
    const raceResult = await Promise.race([
      generateSearchGroundedQuestions(p1Profile.city, mergedInterests),
      new Promise<{ questions: []; error: null }>((resolve) =>
        setTimeout(() => resolve({ questions: [], error: null }), 2200)
      ),
    ]);
    if (raceResult.questions.length > 0) {
      extraGrounded = raceResult.questions.filter((q) => !excludeIds.has(q.id));
    }
  }

  const questions = selectMatchQuestions(
    p1Profile,
    p2Profile,
    excludeIds,
    TOTAL_ROUNDS,
    extraGrounded
  );

  // Record chosen questions immediately so subsequent matches never repeat them
  const recordSeen = (session: ClientSession | null) => {
    if (!session) return;
    let stored = seenHistoryByPlayerKey.get(session.playerKey);
    if (!stored) {
      stored = new Set<string>();
      seenHistoryByPlayerKey.set(session.playerKey, stored);
    }
    // If player went through almost entire bank, keep at least the latest match excluded
    if (stored.size > 46) {
      stored.clear();
      session.seenQuestionIds.clear();
    }
    for (const item of questions) {
      stored.add(item.question.id);
      session.seenQuestionIds.add(item.question.id);
    }
  };
  recordSeen(p1Session);
  recordSeen(p2Session);

  const room: MatchRoom = {
    id: roomId,
    code: roomCode,
    isPractice,
    phase: 'INTRO',
    p1: createPlayerState(p1Session.socketId, p1Profile, false),
    p2: createPlayerState(p2Session ? p2Session.socketId : null, p2Profile, isPractice),
    questions,
    roundIndex: 0,
    roundStartTime: 0,
    roundDurationSec: QUICK_DURATION_SEC,
    initialHarmony,
    harmonyScore: initialHarmony,
    harmonyHistoryP1: [],
    harmonyHistoryP2: [],
    sharedInterests,
    timer: null,
    botTimer: null,
  };

  rooms.set(roomId, room);
  p1Session.roomId = roomId;
  if (p2Session) {
    p2Session.roomId = roomId;
  }

  sendEvent(room.p1.socketId, {
    type: 'match:found',
    roomId,
    isPractice,
    opponent: p2Profile,
    sharedInterests,
    levelDiff,
    totalRounds: TOTAL_ROUNDS,
  });

  if (room.p2?.socketId) {
    sendEvent(room.p2.socketId, {
      type: 'match:found',
      roomId,
      isPractice: false,
      opponent: p1Profile,
      sharedInterests,
      levelDiff,
      totalRounds: TOTAL_ROUNDS,
    });
  }

  room.timer = setTimeout(() => {
    startRound(room);
  }, INTRO_DURATION_MS);

  return room;
}

function flipOwner(owner: 'you' | 'opponent' | 'both'): 'you' | 'opponent' | 'both' {
  if (owner === 'you') return 'opponent';
  if (owner === 'opponent') return 'you';
  return 'both';
}

function startRound(room: MatchRoom): void {
  if (!room.p2 || room.phase === 'CLOSED') return;
  if (room.roundIndex >= room.questions.length) {
    enterDecisionPhase(room);
    return;
  }

  clearRoomTimers(room);
  room.phase = 'QUESTION';
  room.p1.currentAnswer = null;
  room.p2.currentAnswer = null;
  room.roundStartTime = Date.now();

  const item = room.questions[room.roundIndex];
  const q = item.question;
  const interestLabel = getInterestLabel(q.interest);
  const roundDurationSec = room.roundIndex < 3 ? QUICK_DURATION_SEC : DEEP_DURATION_SEC;
  room.roundDurationSec = roundDurationSec;

  const basePayload = {
    id: q.id,
    interest: q.interest,
    interestLabel,
    mode: q.mode,
    tier: q.tier,
    prompt: q.prompt,
    options: q.options.map((o) => ({ id: o.id, text: o.text })),
    isSearchGrounded: Boolean(q.sources && q.sources.length > 0),
  };

  sendEvent(room.p1.socketId, {
    type: 'round:start',
    roundIndex: room.roundIndex,
    totalRounds: room.questions.length,
    durationSec: roundDurationSec,
    question: {
      ...basePayload,
      forInterestOwner: item.forInterestOwner,
    },
  });

  if (room.p2.socketId) {
    sendEvent(room.p2.socketId, {
      type: 'round:start',
      roundIndex: room.roundIndex,
      totalRounds: room.questions.length,
      durationSec: roundDurationSec,
      question: {
        ...basePayload,
        forInterestOwner: flipOwner(item.forInterestOwner),
      },
    });
  }

  // Practice challenger server-side decision scaled to round duration
  if (room.p2.isPracticeBot) {
    const bot = room.p2;
    // Bots answer quickly (1–3.5 s) so practice matches keep a fast rhythm.
    const baseMin = 1000;
    const baseSpan = 1800;
    const paceOffset =
      bot.profile.paceStyle === 'fast' ? 0 : bot.profile.paceStyle === 'thoughtful' ? 700 : 350;
    const delayMs = Math.min((roundDurationSec - 1.5) * 1000, baseMin + paceOffset + Math.random() * baseSpan);

    room.botTimer = setTimeout(() => {
      if (room.phase !== 'QUESTION' || !room.p2) return;
      let chosenOption = q.options[Math.floor(Math.random() * q.options.length)];

      if (q.mode === 'trivia' && q.correctOptionId) {
        const correctChance = 0.42 + bot.profile.level * 0.05;
        if (Math.random() < correctChance) {
          chosenOption = q.options.find((o) => o.id === q.correctOptionId) ?? chosenOption;
        }
      } else {
        const preferredVibe =
          bot.profile.level >= 7 ? 'analytical' : bot.profile.level >= 5 ? 'creative' : 'cozy';
        const matchVibe = q.options.find((o) => o.vibeDimension === preferredVibe);
        if (matchVibe && Math.random() < 0.45) {
          chosenOption = matchVibe;
        }
      }

      bot.currentAnswer = {
        optionId: chosenOption.id,
        timeMs: Math.round(delayMs),
      };
      sendEvent(room.p1.socketId, { type: 'round:opponent_locked' });

      if (room.p1.currentAnswer) {
        finishRound(room);
      }
    }, delayMs);
  }

  room.timer = setTimeout(() => {
    finishRound(room);
  }, roundDurationSec * 1000);
}

function evaluatePlayerChoice(
  player: PlayerMatchState,
  q: QuizQuestion,
  durationSec: number
): RoundChoiceSummary | null {
  if (!player.currentAnswer) return null;
  const opt = q.options.find((o) => o.id === player.currentAnswer?.optionId);
  if (!opt) return null;

  player.vibeCounts[opt.vibeDimension] += 1;
  if (!player.traitsObserved.includes(opt.trait)) {
    player.traitsObserved.push(opt.trait);
  }

  // Speed bonus still rewards quick answers (full within ~0 s, none after 15 s), even though
  // there's no visible countdown anymore.
  const bonusWindowMs = Math.min(durationSec, 15) * 1000;
  const speedFactor = Math.max(0, 1 - player.currentAnswer.timeMs / bonusWindowMs);
  let points = 0;
  let isCorrect: boolean | null = null;

  if (q.mode === 'trivia' && q.correctOptionId) {
    isCorrect = opt.id === q.correctOptionId;
    points = isCorrect ? 100 + Math.round(speedFactor * 40) : 15;
  } else {
    points = 65 + Math.round(speedFactor * 30);
  }

  player.score += points;

  return {
    optionId: opt.id,
    optionText: opt.text,
    trait: opt.trait,
    timeMs: player.currentAnswer.timeMs,
    pointsAwarded: points,
    isCorrect,
  };
}

function buildClueText(
  q: QuizQuestion,
  c1: RoundChoiceSummary | null,
  c2: RoundChoiceSummary | null,
  p1Name: string,
  p2Name: string,
  ownerForViewer: 'you' | 'opponent' | 'both',
  viewerIsP1: boolean
): { clue: string; harmonyDelta: number } {
  const mine = viewerIsP1 ? c1 : c2;
  const theirs = viewerIsP1 ? c2 : c1;
  const oppName = viewerIsP1 ? p2Name : p1Name;

  if (!mine || !theirs) {
    return { clue: 'Süre biraz hızlı aktı, bu turda kimse basamadan geçti!', harmonyDelta: -4 };
  }

  if (q.mode === 'trivia') {
    if (mine.isCorrect && theirs.isCorrect) {
      const msg =
        ownerForViewer === 'you'
          ? `Senin alanın olan ${getInterestLabel(q.interest)} sorusunu ${oppName} da şak diye bildi!`
          : `İkiniz de aynı anda bildiniz — aynı şeylere gülüp aynı şeyleri biliyorsunuz!`;
      return { clue: msg, harmonyDelta: 6 };
    }
    if (!mine.isCorrect && theirs.isCorrect && ownerForViewer === 'you') {
      return {
        clue: `${oppName} senin sevdiğin bu konuyu bildi; sohbet açacak ortak bir nokta daha!`,
        harmonyDelta: 4,
      };
    }
    if (mine.isCorrect && !theirs.isCorrect && ownerForViewer === 'opponent') {
      return {
        clue: `${oppName}’in ilgi alanından gelen soruyu yakaladın; kesin dikkatini çekmiştir!`,
        harmonyDelta: 4,
      };
    }
    return {
      clue: `Bu turda ikiniz de biraz ters köşe oldunuz ama bazen bilmemek daha eğlenceli!`,
      harmonyDelta: -3,
    };
  }

  // Taste or scenario question
  const opt1 = q.options.find((o) => o.id === mine.optionId);
  const opt2 = q.options.find((o) => o.id === theirs.optionId);

  if (mine.optionId === theirs.optionId) {
    return {
      clue: `Aynı anda aynı karta bastınız! ${oppName} ile bu konuda resmen aynı kafadasınız.`,
      harmonyDelta: 9,
    };
  }

  if (opt1 && opt2 && opt1.vibeDimension === opt2.vibeDimension) {
    return {
      clue: `Farklı şıkları seçseniz de ${oppName} ile enerjiniz ve tarzınız çok benziyor.`,
      harmonyDelta: 4,
    };
  }

  return {
    clue: `${oppName} bu durumda biraz daha “${theirs.trait.toLowerCase()}” çıktı — zıtlıklar bazen harika sohbet açar.`,
    harmonyDelta: -5,
  };
}

function finishRound(room: MatchRoom): void {
  if (!room.p2 || room.phase !== 'QUESTION') return;
  clearRoomTimers(room);
  room.phase = 'REVEAL';

  const item = room.questions[room.roundIndex];
  const q = item.question;

  const p1Summary = evaluatePlayerChoice(room.p1, q, room.roundDurationSec);
  const p2Summary = evaluatePlayerChoice(room.p2, q, room.roundDurationSec);

  const clueP1 = buildClueText(
    q,
    p1Summary,
    p2Summary,
    room.p1.profile.nickname,
    room.p2.profile.nickname,
    item.forInterestOwner,
    true
  );
  const clueP2 = buildClueText(
    q,
    p1Summary,
    p2Summary,
    room.p1.profile.nickname,
    room.p2.profile.nickname,
    flipOwner(item.forInterestOwner),
    false
  );

  // Bonus alignment points on taste/scenario exact matches
  if (q.mode !== 'trivia' && p1Summary && p2Summary && p1Summary.optionId === p2Summary.optionId) {
    room.p1.score += 25;
    room.p2.score += 25;
    p1Summary.pointsAwarded += 25;
    p2Summary.pointsAwarded += 25;
  }

  const harmonyBefore = room.harmonyScore;
  const harmonyAfter = Math.max(12, Math.min(96, harmonyBefore + clueP1.harmonyDelta));
  const actualDelta = harmonyAfter - harmonyBefore;
  room.harmonyScore = harmonyAfter;

  const interestLabel = getInterestLabel(q.interest);
  room.harmonyHistoryP1.push({
    roundIndex: room.roundIndex,
    questionId: q.id,
    questionPrompt: q.prompt,
    interest: q.interest,
    interestLabel,
    harmonyBefore,
    harmonyAfter,
    delta: actualDelta,
    clueText: clueP1.clue,
    broughtCloser: clueP1.harmonyDelta > 0,
  });
  room.harmonyHistoryP2.push({
    roundIndex: room.roundIndex,
    questionId: q.id,
    questionPrompt: q.prompt,
    interest: q.interest,
    interestLabel,
    harmonyBefore,
    harmonyAfter,
    delta: actualDelta,
    clueText: clueP2.clue,
    broughtCloser: clueP2.harmonyDelta > 0,
  });

  const revealForP1: RoundRevealPayload = {
    roundIndex: room.roundIndex,
    questionId: q.id,
    correctOptionId: q.correctOptionId,
    revealNote: q.revealNote,
    clueText: clueP1.clue,
    yourChoice: p1Summary,
    opponentChoice: p2Summary,
    yourScore: room.p1.score,
    opponentScore: room.p2.score,
    harmonyScore: room.harmonyScore,
    sources: q.sources,
  };

  sendEvent(room.p1.socketId, { type: 'round:reveal', reveal: revealForP1 });

  if (room.p2.socketId) {
    const revealForP2: RoundRevealPayload = {
      roundIndex: room.roundIndex,
      questionId: q.id,
      correctOptionId: q.correctOptionId,
      revealNote: q.revealNote,
      clueText: clueP2.clue,
      yourChoice: p2Summary,
      opponentChoice: p1Summary,
      yourScore: room.p2.score,
      opponentScore: room.p1.score,
      harmonyScore: room.harmonyScore,
      sources: q.sources,
    };
    sendEvent(room.p2.socketId, { type: 'round:reveal', reveal: revealForP2 });
  }

  room.roundIndex += 1;
  room.timer = setTimeout(() => {
    startRound(room);
  }, REVEAL_DURATION_MS);
}

function enterDecisionPhase(room: MatchRoom): void {
  if (!room.p2) return;
  clearRoomTimers(room);
  room.phase = 'DECISION';

  const summaryForP1: MatchSummaryPayload = {
    yourScore: room.p1.score,
    opponentScore: room.p2.score,
    harmonyScore: room.harmonyScore,
    initialHarmony: room.initialHarmony,
    harmonyHistory: room.harmonyHistoryP1,
    discoveredTraits: room.p2.traitsObserved.slice(0, 3),
    sharedInterests: room.sharedInterests,
  };

  sendEvent(room.p1.socketId, { type: 'match:decision', summary: summaryForP1 });

  if (room.p2.socketId) {
    const summaryForP2: MatchSummaryPayload = {
      yourScore: room.p2.score,
      opponentScore: room.p1.score,
      harmonyScore: room.harmonyScore,
      initialHarmony: room.initialHarmony,
      harmonyHistory: room.harmonyHistoryP2,
      discoveredTraits: room.p1.traitsObserved.slice(0, 3),
      sharedInterests: room.sharedInterests,
    };
    sendEvent(room.p2.socketId, { type: 'match:decision', summary: summaryForP2 });
  }
}

function buildIcebreakers(room: MatchRoom): string[] {
  const sharedLabels = room.sharedInterests.map((id) => getInterestLabel(id));
  const lines: string[] = [];
  if (sharedLabels.length > 0) {
    lines.push(`${sharedLabels[0]} tarafında son günlerde seni en çok saran ne var?`);
  }
  lines.push(`Maçta aynı şıkka bastığımız soruda ben de şaşırdım, iyi yakaladık!`);
  lines.push(`Kahve içmeye kalksak ilk hangi konudan girerdik dersin?`);
  return lines;
}

function resolveMutualDecision(room: MatchRoom): void {
  if (!room.p2 || room.phase !== 'DECISION') return;
  if (room.p1.decision === null || room.p2.decision === null) return;

  if (room.p1.decision && room.p2.decision) {
    room.phase = 'FRIENDS_CONNECTED';
    // Remember the friendship so they can keep chatting after this match.
    addFriendship(room.p1.profile.id, room.p2.profile.id);
    const icebreakers = buildIcebreakers(room);

    const summaryForP1: MatchSummaryPayload = {
      yourScore: room.p1.score,
      opponentScore: room.p2.score,
      harmonyScore: room.harmonyScore,
      initialHarmony: room.initialHarmony,
      harmonyHistory: room.harmonyHistoryP1,
      discoveredTraits: room.p2.traitsObserved.slice(0, 3),
      sharedInterests: room.sharedInterests,
    };
    sendEvent(room.p1.socketId, {
      type: 'match:friends',
      opponent: room.p2.profile,
      summary: summaryForP1,
      icebreakers,
    });

    if (room.p2.socketId) {
      const summaryForP2: MatchSummaryPayload = {
        yourScore: room.p2.score,
        opponentScore: room.p1.score,
        harmonyScore: room.harmonyScore,
        initialHarmony: room.initialHarmony,
        harmonyHistory: room.harmonyHistoryP2,
        discoveredTraits: room.p1.traitsObserved.slice(0, 3),
        sharedInterests: room.sharedInterests,
      };
      sendEvent(room.p2.socketId, {
        type: 'match:friends',
        opponent: room.p1.profile,
        summary: summaryForP2,
        icebreakers,
      });
    }

    if (room.p2.isPracticeBot) {
      setTimeout(() => {
        if (room.phase !== 'FRIENDS_CONNECTED' || !room.p2) return;
        const welcome: ChatMessage = {
          id: nextId('msg'),
          senderId: room.p2.profile.id,
          senderName: room.p2.profile.nickname,
          text: `Selam ${room.p1.profile.nickname}! %${room.harmonyScore} uyum yakaladık, cevapların çok keyifliydi.`,
          sentAt: Date.now(),
        };
        sendEvent(room.p1.socketId, { type: 'chat:message', message: welcome });
        storeMessage(room.p1.profile.id, room.p2.profile.id, welcome);
      }, 650);
    }
  } else {
    room.phase = 'CLOSED';
    const reason =
      !room.p1.decision
        ? 'Eşleşme sonlandırıldı. Yeni bir eşleşme ile tekrar deneyebilirsin.'
        : 'Karşı taraf bu turu arkadaşlık olmadan tamamlamayı seçti. Yeni eşleşmeler havuzda bekliyor!';
    sendEvent(room.p1.socketId, { type: 'match:closed', reason });

    if (room.p2.socketId) {
      const reasonP2 =
        !room.p2.decision
          ? 'Eşleşme sonlandırıldı. Yeni bir eşleşme ile tekrar deneyebilirsin.'
          : 'Karşı taraf bu turu arkadaşlık olmadan tamamlamayı seçti. Yeni eşleşmeler havuzda bekliyor!';
      sendEvent(room.p2.socketId, { type: 'match:closed', reason: reasonP2 });
    }
    cleanupRoom(room.id);
  }
}

function cleanupRoom(roomId: string): void {
  const room = rooms.get(roomId);
  if (!room) return;
  clearRoomTimers(room);
  if (room.code) {
    privateRoomCodes.delete(room.code);
  }
  const s1 = room.p1.socketId ? clients.get(room.p1.socketId) : null;
  if (s1 && s1.roomId === roomId) s1.roomId = null;
  const s2 = room.p2?.socketId ? clients.get(room.p2.socketId) : null;
  if (s2 && s2.roomId === roomId) s2.roomId = null;
  rooms.delete(roomId);
}

function handleLeaveRoom(session: ClientSession): void {
  if (!session.roomId) return;
  const room = rooms.get(session.roomId);
  session.roomId = null;
  if (!room) return;

  if (room.code && !room.p2) {
    privateRoomCodes.delete(room.code);
    rooms.delete(room.id);
    return;
  }

  const otherSocketId =
    room.p1.socketId === session.socketId ? room.p2?.socketId ?? null : room.p1.socketId;
  if (otherSocketId) {
    sendEvent(otherSocketId, { type: 'opponent:left' });
  }
  cleanupRoom(room.id);
}

async function bootstrapServer() {
  const app = express();
  // Behind Render's proxy: trust its X-Forwarded-* headers for the real client IP / https.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '16kb' }));
  // Per-IP limits. The city/place routes call free community services, and the question
  // route spends our Gemini quota, so they're kept tight.
  app.use('/api/geo', rateLimit('geo', 40, 60_000));
  app.use('/api/places', rateLimit('places', 20, 60_000));
  app.use('/api/city', rateLimit('city', 30, 60_000));
  app.use('/api/questions', rateLimit('questions', 4, 60_000));
  app.use('/api', rateLimit('api', 120, 60_000));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, online: clients.size, waiting: waitingQueue.length });
  });

  // Lobby hero: cinematic city photo + a city-specific line
  app.get('/api/city/vibe', async (req, res) => {
    const name = typeof req.query.name === 'string' ? req.query.name : '';
    try {
      res.json(await getCityVibe(name));
    } catch (err) {
      console.warn('City vibe error:', err);
      res.status(502).json({ error: 'Şehir bilgisi alınamadı.' });
    }
  });

  // "Which city am I in?" — preselects the player's city from device location (any country)
  app.get('/api/geo/reverse', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      res.status(400).json({ result: null, error: 'Geçersiz konum.' });
      return;
    }
    try {
      res.json({ result: await reverseGeocodeCity(lat, lng) });
    } catch (err) {
      console.warn('Reverse geocode error:', err);
      res.status(502).json({ result: null, error: 'Konumdan şehir bulunamadı.' });
    }
  });

  // City search for the profile picker (OpenStreetMap / Nominatim, no API key needed)
  app.get('/api/geo/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const near =
      Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
        ? { lat, lng }
        : undefined;
    try {
      res.json({ results: await searchCities(q, near) });
    } catch (err) {
      console.warn('City search error:', err);
      res.status(502).json({ results: [], error: 'Şehir arama servisine ulaşılamadı.' });
    }
  });

  // Meetup spot suggestions (OpenStreetMap / Overpass, no API key needed)
  app.post('/api/places/suggest', async (req, res) => {
    const body = req.body as {
      cityName?: unknown;
      lat?: unknown;
      lng?: unknown;
      category?: unknown;
    };

    const cityName =
      typeof body?.cityName === 'string' && body.cityName.trim().length >= 2
        ? body.cityName.trim().slice(0, 60)
        : DEFAULT_CITY.name;
    const lat =
      typeof body?.lat === 'number' && Number.isFinite(body.lat) ? body.lat : DEFAULT_CITY.lat;
    const lng =
      typeof body?.lng === 'number' && Number.isFinite(body.lng) ? body.lng : DEFAULT_CITY.lng;
    const validCategories: SpotCategory[] = ['cafe', 'restaurant', 'park', 'museum'];
    const category = validCategories.includes(body?.category as SpotCategory)
      ? (body.category as SpotCategory)
      : 'cafe';

    try {
      res.json({ places: await suggestMeetupSpots(cityName, lat, lng, category) });
    } catch (err) {
      console.warn('Meetup spot search error:', err);
      res.status(502).json({ places: [], error: 'Mekan servisine şu an ulaşılamadı. Biraz sonra tekrar dene.' });
    }
  });

  app.post('/api/questions/ground', async (req, res) => {
    const body = req.body as { city?: Partial<CityLocation>; interests?: unknown };
    const cityName = typeof body?.city?.name === 'string' ? body.city.name.trim().slice(0, 60) : '';
    const city: CityLocation = cityName
      ? {
          name: cityName,
          normalizedKey: normalizeCityKey(cityName),
          lat: typeof body?.city?.lat === 'number' ? body.city.lat : DEFAULT_CITY.lat,
          lng: typeof body?.city?.lng === 'number' ? body.city.lng : DEFAULT_CITY.lng,
          placeId: typeof body?.city?.placeId === 'string' ? body.city.placeId : undefined,
        }
      : DEFAULT_CITY;

    const rawInterests = Array.isArray(body?.interests) ? body.interests : [];
    const interests: InterestId[] = rawInterests.filter(
      (i): i is InterestId => typeof i === 'string' && VALID_INTERESTS.has(i)
    );
    const result = await generateSearchGroundedQuestions(
      city,
      interests.length > 0 ? interests : ['cinema', 'music', 'travel']
    );
    res.json({
      count: result.questions.length,
      quotaExceeded: Boolean(result.quotaExceeded),
      error: result.error,
    });
  });

  const server = http.createServer(app);
  // Connections per IP (a few tabs/devices behind one home router are fine).
  const connectionsPerIp = new Map<string, number>();
  const MAX_CONNECTIONS_PER_IP = 12;
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 16 * 1024, // our messages are tiny; refuse oversized frames
    verifyClient: (info, done) => {
      if (!isAllowedWsOrigin(info.req)) return done(false, 403, 'Forbidden');
      const ip = clientIp(info.req);
      if ((connectionsPerIp.get(ip) ?? 0) >= MAX_CONNECTIONS_PER_IP) return done(false, 429, 'Too many connections');
      if (!hit(`ws-connect:${ip}`, 30, 60_000)) return done(false, 429, 'Too many connections');
      done(true);
    },
  });

  wss.on('error', (err) => console.warn('WebSocket server error:', err.message));
  // Malformed HTTP from a client: answer 400 and drop that socket instead of throwing.
  server.on('clientError', (_err, socket) => {
    if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
    else socket.destroy();
  });

  wss.on('connection', (ws, req) => {
    const socketId = nextId('sock');
    const ip = clientIp(req);
    connectionsPerIp.set(ip, (connectionsPerIp.get(ip) ?? 0) + 1);
    // A bad frame (oversized, malformed…) must only drop THIS connection, never crash the
    // server for everyone. Without an 'error' listener Node treats it as fatal.
    ws.on('error', (err) => {
      console.warn(`WebSocket error from ${ip}:`, (err as Error).message);
      ws.terminate();
    });
    ws.on('close', () => {
      const n = (connectionsPerIp.get(ip) ?? 1) - 1;
      if (n <= 0) connectionsPerIp.delete(ip);
      else connectionsPerIp.set(ip, n);
    });
    const session: ClientSession = {
      socketId,
      ws,
      profile: null,
      playerKey: socketId,
      seenQuestionIds: new Set<string>(),
      roomId: null,
    };
    clients.set(socketId, session);
    broadcastLobbyStats();

    ws.on('message', (raw) => {
      // Flood guard: normal play sends a handful of messages per second at most.
      if (!hit(`ws-msg:${socketId}`, 40, 10_000)) {
        if (!hit(`ws-flood:${socketId}`, 1, 60_000)) ws.close(1008, 'Too many messages');
        return;
      }
      let event: ClientEvent;
      try {
        event = JSON.parse(raw.toString()) as ClientEvent;
      } catch {
        return;
      }

      if (!event || typeof event.type !== 'string') return;

      if (event.type === 'queue:join') {
        const profile = sanitizeOwnProfile(session, event.profile);
        if (!profile) return;
        handleLeaveRoom(session);
        removeFromQueue(socketId);
        session.profile = profile;
        mergeSeenIds(session, profile.id, event.seenQuestionIds);

        // Warm Search-grounded questions in background only if city cache has no entries yet
        if (consumeCachedGroundedQuestions(profile.city, profile.interests, new Set(), 1).length === 0) {
          void generateSearchGroundedQuestions(profile.city, profile.interests);
        }

        // Join the queue, then pair whoever can be paired (same city first; the search
        // widens to nearby cities the longer people wait — see tryPairQueue).
        waitingQueue.push(socketId);
        queueJoinedAt.set(socketId, Date.now());
        tryPairQueue();
        if (waitingQueue.includes(socketId)) {
          sendQueueStatus(socketId);
        }
        broadcastLobbyStats();
        return;
      }

      if (event.type === 'queue:leave') {
        removeFromQueue(socketId);
        broadcastLobbyStats();
        return;
      }

      if (event.type === 'queue:practice') {
        const profile = sanitizeOwnProfile(session, event.profile);
        if (!profile) return;
        handleLeaveRoom(session);
        removeFromQueue(socketId);
        session.profile = profile;
        mergeSeenIds(session, profile.id, event.seenQuestionIds);

        const roster = buildPracticeProfiles().filter((b) => b.gender !== profile.gender);
        let closest = roster[0];
        let bestDiff = Infinity;
        for (const bot of roster) {
          const diff = Math.abs(bot.level - profile.level);
          if (diff < bestDiff) {
            bestDiff = diff;
            closest = bot;
          }
        }
        const cityBot: PlayerProfile = {
          ...closest,
          city: profile.city,
        };
        void createAndStartRoom(session, profile, null, cityBot, true);
        broadcastLobbyStats();
        return;
      }

      if (event.type === 'room:create') {
        const profile = sanitizeOwnProfile(session, event.profile);
        if (!profile) return;
        handleLeaveRoom(session);
        removeFromQueue(socketId);
        session.profile = profile;
        mergeSeenIds(session, profile.id, event.seenQuestionIds);

        const roomId = nextId('room');
        const code = generateRoomCode();
        const room: MatchRoom = {
          id: roomId,
          code,
          isPractice: false,
          phase: 'INTRO',
          p1: createPlayerState(socketId, profile, false),
          p2: null,
          questions: [],
          roundIndex: 0,
          roundStartTime: 0,
          roundDurationSec: QUICK_DURATION_SEC,
          initialHarmony: 50,
          harmonyScore: 50,
          harmonyHistoryP1: [],
          harmonyHistoryP2: [],
          sharedInterests: [],
          timer: null,
          botTimer: null,
        };
        rooms.set(roomId, room);
        privateRoomCodes.set(code, roomId);
        session.roomId = roomId;
        sendEvent(socketId, { type: 'room:created', roomCode: code });
        broadcastLobbyStats();
        return;
      }

      if (event.type === 'room:join') {
        const profile = sanitizeOwnProfile(session, event.profile);
        const code = typeof event.roomCode === 'string' ? event.roomCode.trim().toUpperCase() : '';
        if (!profile || !code) {
          sendEvent(socketId, { type: 'room:error', message: 'Geçersiz oda kodu.' });
          return;
        }
        const targetRoomId = privateRoomCodes.get(code);
        const targetRoom = targetRoomId ? rooms.get(targetRoomId) : undefined;
        if (!targetRoom || targetRoom.p2 !== null) {
          sendEvent(socketId, { type: 'room:error', message: 'Oda bulunamadı veya dolu.' });
          return;
        }
        const hostSession = targetRoom.p1.socketId ? clients.get(targetRoom.p1.socketId) : null;
        if (!hostSession || !hostSession.profile || hostSession.socketId === socketId) {
          sendEvent(socketId, { type: 'room:error', message: 'Oda şu an uygun değil.' });
          return;
        }
        if (hostSession.profile.gender === profile.gender) {
          sendEvent(socketId, {
            type: 'room:error',
            message: 'Eşleşme kuralı gereği yalnızca Kadın ve Erkek oyuncular eşleşebilir.',
          });
          return;
        }
        if (hostSession.profile.city.normalizedKey !== profile.city.normalizedKey) {
          sendEvent(socketId, {
            type: 'room:error',
            message: `Aynı şehirdeki oyuncular eşleşebilir. Oda sahibi ${hostSession.profile.city.name} şehrinde.`,
          });
          return;
        }
        handleLeaveRoom(session);
        removeFromQueue(socketId);
        session.profile = profile;
        mergeSeenIds(session, profile.id, event.seenQuestionIds);
        privateRoomCodes.delete(code);
        rooms.delete(targetRoom.id);

        void createAndStartRoom(hostSession, hostSession.profile, session, profile, false, null);
        broadcastLobbyStats();
        return;
      }

      if (event.type === 'round:answer') {
        const room = rooms.get(event.roomId);
        if (!room || !room.p2 || room.phase !== 'QUESTION') return;
        if (event.roundIndex !== room.roundIndex) return;

        const player =
          room.p1.socketId === socketId
            ? room.p1
            : room.p2.socketId === socketId
              ? room.p2
              : null;
        if (!player || player.currentAnswer) return;

        const q = room.questions[room.roundIndex]?.question;
        if (!q || !q.options.some((o) => o.id === event.optionId)) return;

        player.currentAnswer = {
          optionId: event.optionId,
          timeMs: Math.max(100, Date.now() - room.roundStartTime),
        };

        const otherSocketId =
          player === room.p1 ? room.p2.socketId : room.p1.socketId;
        sendEvent(otherSocketId, { type: 'round:opponent_locked' });

        if (room.p1.currentAnswer && room.p2.currentAnswer) {
          finishRound(room);
        }
        return;
      }

      if (event.type === 'match:decide') {
        const room = rooms.get(event.roomId);
        if (!room || !room.p2 || room.phase !== 'DECISION') return;
        const player =
          room.p1.socketId === socketId
            ? room.p1
            : room.p2.socketId === socketId
              ? room.p2
              : null;
        if (!player || player.decision !== null) return;

        player.decision = Boolean(event.accept);

        if (room.p2.isPracticeBot && room.p2.decision === null) {
          // Practice challenger reciprocates only when genuine harmony is solid
          room.p2.decision = room.harmonyScore >= 58;
        }

        if (room.p1.decision !== null && room.p2.decision !== null) {
          resolveMutualDecision(room);
        } else {
          sendEvent(socketId, { type: 'decision:waiting' });
        }
        return;
      }

      if (event.type === 'chat:send') {
        const room = rooms.get(event.roomId);
        if (!room || !room.p2 || room.phase !== 'FRIENDS_CONNECTED') return;
        const sender =
          room.p1.socketId === socketId
            ? room.p1
            : room.p2.socketId === socketId
              ? room.p2
              : null;
        if (!sender) return;

        const cleanText = typeof event.text === 'string' ? event.text.trim().slice(0, 280) : '';
        if (!cleanText) return;

        const msg: ChatMessage = {
          id: nextId('msg'),
          senderId: sender.profile.id,
          senderName: sender.profile.nickname,
          text: cleanText,
          sentAt: Date.now(),
        };

        sendEvent(room.p1.socketId, { type: 'chat:message', message: msg });
        sendEvent(room.p2.socketId, { type: 'chat:message', message: msg });
        storeMessage(room.p1.profile.id, room.p2.profile.id, msg);

        if (room.p2.isPracticeBot) {
          const bot = room.p2;
          setTimeout(() => {
            if (room.phase !== 'FRIENDS_CONNECTED') return;
            const replies = [
              `Kesinlikle katılıyorum! Özellikle ${getInterestLabel(room.sharedInterests[0] ?? bot.profile.interests[0])} üzerine konuşmak çok keyifli olur.`,
              `Haha bunu duyduğuma sevindim, aynı frekansta olmamız boşuna değilmiş.`,
              `Bence bir ara tekrar eşleşip yeni sorularda skorları kapıştıralım!`,
            ];
            const reply: ChatMessage = {
              id: nextId('msg'),
              senderId: bot.profile.id,
              senderName: bot.profile.nickname,
              text: replies[Math.floor(Math.random() * replies.length)],
              sentAt: Date.now(),
            };
            sendEvent(room.p1.socketId, { type: 'chat:message', message: reply });
            storeMessage(room.p1.profile.id, bot.profile.id, reply);
          }, 900);
        }
        return;
      }

      if (event.type === 'match:leave') {
        handleLeaveRoom(session);
        broadcastLobbyStats();
        return;
      }

      // ---- Friend chats (persist after the match) ----
      if (event.type === 'presence:hello') {
        if (!isValidProfileId(event.profileId)) return;
        // Only the device holding this profile's secret key may act as it.
        const claim = claimProfile(event.profileId, event.secret);
        if (claim === 'invalid' || claim === 'taken') {
          setPresence(session, null);
          sendEvent(socketId, { type: 'presence:denied' });
          return;
        }
        setPresence(session, event.profileId);
        session.nickname =
          typeof event.nickname === 'string' ? event.nickname.trim().slice(0, 20) || 'Oyuncu' : 'Oyuncu';
        sendEvent(socketId, { type: 'dm:summary', items: lastMessages(event.profileId) });
        return;
      }

      if (event.type === 'dm:history') {
        const me = session.profileId;
        if (!me || !isValidProfileId(event.friendId)) return;
        rememberBotFriendship(me, event.friendId);
        if (!areFriends(me, event.friendId)) {
          sendEvent(socketId, { type: 'dm:history', friendId: event.friendId, messages: [] });
          return;
        }
        sendEvent(socketId, {
          type: 'dm:history',
          friendId: event.friendId,
          messages: getHistory(me, event.friendId),
        });
        return;
      }

      if (event.type === 'dm:send') {
        const me = session.profileId;
        const friendId = event.friendId;
        if (!me || !isValidProfileId(friendId)) return;
        rememberBotFriendship(me, friendId);
        if (!areFriends(me, friendId)) {
          sendEvent(socketId, {
            type: 'dm:error',
            friendId,
            message:
              'Bu arkadaşlık sohbet sistemi eklenmeden önce kurulmuş. Yeni bir maçta yeniden arkadaş olursanız buradan yazışabilirsiniz.',
          });
          return;
        }
        const cleanText = typeof event.text === 'string' ? event.text.trim().slice(0, 500) : '';
        if (!cleanText) return;
        const msg: ChatMessage = {
          id: nextId('msg'),
          senderId: me,
          senderName: session.nickname ?? session.profile?.nickname ?? 'Oyuncu',
          text: cleanText,
          sentAt: Date.now(),
        };
        storeMessage(me, friendId, msg);
        deliverDm(me, friendId, msg);
        maybeBotReplyDm(me, friendId);
        return;
      }
    });

    ws.on('close', () => {
      removeFromQueue(socketId);
      handleLeaveRoom(session);
      setPresence(session, null);
      clients.delete(socketId);
      broadcastLobbyStats();
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`QLove server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrapServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});

// Last line of defence: an unexpected error in one match/request is logged instead of taking
// the whole game down for every connected player.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
});
