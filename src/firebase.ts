import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { normalizeCityKey } from './shared/questionBank';
import { INTERESTS, type InterestId, type MatchHistoryEntry, type PlayerProfile } from './shared/types';
import type { SavedFriend } from './components/LobbyView';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function subscribeAuthState(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User | null> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

const VALID_INTEREST_SET = new Set<string>(INTERESTS.map((i) => i.id));

function sanitizeDocId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  if (cleaned.length >= 2) return cleaned;
  return `${fallbackPrefix}-${Date.now().toString(36)}`;
}

function sanitizeInterests(items: InterestId[], minCount: number, maxCount: number): InterestId[] {
  const unique: InterestId[] = [];
  for (const item of items) {
    if (VALID_INTEREST_SET.has(item) && !unique.includes(item)) {
      unique.push(item);
    }
    if (unique.length >= maxCount) break;
  }
  if (unique.length < minCount) {
    for (const meta of INTERESTS) {
      if (!unique.includes(meta.id)) unique.push(meta.id);
      if (unique.length >= minCount) break;
    }
  }
  return unique;
}

function sanitizeTraits(traits: string[]): string[] {
  return traits
    .map((t) => t.trim().slice(0, 80))
    .filter((t) => t.length >= 1)
    .slice(0, 5);
}

function sanitizeHexColor(raw: string): string {
  return /^#[0-9A-Fa-f]{6}$/.test(raw) ? raw : '#F46036';
}

export async function ensureUserProfileDoc(uid: string, profile: PlayerProfile): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const cityName = profile.city.name.trim().slice(0, 60) || 'İstanbul';
  const cityKeyRaw = normalizeCityKey(cityName).replace(/[^a-z0-9-]/g, '') || 'istanbul';
  const cityNormalizedKey = cityKeyRaw.slice(0, 60).padEnd(2, 'a');
  const nickname = profile.nickname.trim().slice(0, 20).padEnd(2, 'Q');
  const sharedFields = {
    nickname,
    gender: profile.gender,
    cityName,
    cityNormalizedKey,
    cityLat: Math.max(-90, Math.min(90, profile.city.lat)),
    cityLng: Math.max(-180, Math.min(180, profile.city.lng)),
    avatarColor: sanitizeHexColor(profile.avatarColor),
    interests: sanitizeInterests(profile.interests, 2, 5),
    level: Math.max(1, Math.min(10, Math.round(profile.level))),
    paceStyle: profile.paceStyle,
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, sharedFields);
    } else {
      await setDoc(ref, {
        uid,
        ...sharedFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserProfileDoc(uid: string): Promise<PlayerProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: uid,
      nickname: String(d.nickname ?? 'Oyuncu'),
      gender: d.gender === 'female' ? 'female' : 'male',
      city: {
        name: String(d.cityName ?? 'İstanbul'),
        normalizedKey: String(d.cityNormalizedKey ?? 'istanbul'),
        lat: typeof d.cityLat === 'number' ? d.cityLat : 41.0082,
        lng: typeof d.cityLng === 'number' ? d.cityLng : 28.9784,
      },
      avatarColor: sanitizeHexColor(String(d.avatarColor ?? '#F46036')),
      interests: sanitizeInterests((d.interests as InterestId[]) ?? [], 2, 5),
      level: typeof d.level === 'number' ? d.level : 5,
      paceStyle:
        d.paceStyle === 'fast' || d.paceStyle === 'thoughtful' ? d.paceStyle : 'balanced',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveMatchHistoryRecord(
  uid: string,
  profile: PlayerProfile,
  entry: MatchHistoryEntry
): Promise<void> {
  await ensureUserProfileDoc(uid, profile);

  const matchId = sanitizeDocId(entry.roomId || entry.id, 'match');
  const path = `users/${uid}/matches/${matchId}`;
  const ref = doc(db, 'users', uid, 'matches', matchId);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) return; // Immutable record already saved

    await setDoc(ref, {
      ownerId: uid,
      roomId: matchId,
      opponentNickname: entry.opponentNickname.trim().slice(0, 20).padEnd(2, 'Q'),
      opponentGender: entry.opponentGender,
      opponentAvatarColor: sanitizeHexColor(entry.opponentAvatarColor),
      opponentLevel: Math.max(1, Math.min(10, Math.round(entry.opponentLevel))),
      cityName: (entry.cityName || profile.city.name).trim().slice(0, 60) || 'İstanbul',
      yourScore: Math.max(0, Math.min(5000, Math.round(entry.yourScore))),
      opponentScore: Math.max(0, Math.min(5000, Math.round(entry.opponentScore))),
      harmonyScore: Math.max(0, Math.min(100, Math.round(entry.harmonyScore))),
      initialHarmony: Math.max(0, Math.min(100, Math.round(entry.initialHarmony))),
      outcome: entry.outcome,
      isPractice: Boolean(entry.isPractice),
      sharedInterests: sanitizeInterests(entry.sharedInterests, 0, 5),
      discoveredTraits: sanitizeTraits(entry.discoveredTraits),
      topCloserPrompt: (entry.topCloserPrompt || '').trim().slice(0, 220),
      topCloserDelta: Math.max(-50, Math.min(50, Math.round(entry.topCloserDelta))),
      playedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveFriendConnection(
  uid: string,
  profile: PlayerProfile,
  friend: SavedFriend
): Promise<void> {
  await ensureUserProfileDoc(uid, profile);

  const friendId = sanitizeDocId(friend.id, 'friend');
  const path = `users/${uid}/friends/${friendId}`;
  const ref = doc(db, 'users', uid, 'friends', friendId);

  const mutableFields = {
    nickname: friend.nickname.trim().slice(0, 20).padEnd(2, 'Q'),
    gender: friend.gender === 'female' ? 'female' : 'male',
    cityName: (friend.cityName || profile.city.name).trim().slice(0, 60) || 'İstanbul',
    avatarColor: sanitizeHexColor(friend.avatarColor),
    level: Math.max(1, Math.min(10, Math.round(friend.level))),
    harmonyScore: Math.max(0, Math.min(100, Math.round(friend.harmonyScore))),
    sharedInterests: sanitizeInterests(friend.sharedInterests, 0, 5),
    traits: sanitizeTraits(friend.traits),
    connectedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        friendKey: friendId,
        ...mutableFields,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserMatches(
  uid: string,
  onData: (matches: MatchHistoryEntry[]) => void
): () => void {
  const path = `users/${uid}/matches`;
  const q = query(collection(db, 'users', uid, 'matches'), where('ownerId', '==', uid), limit(30));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: MatchHistoryEntry[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        const ts = d.playedAt instanceof Timestamp ? d.playedAt.toMillis() : Date.now();
        return {
          id: snap.id,
          roomId: String(d.roomId ?? snap.id),
          opponentNickname: String(d.opponentNickname ?? 'Oyuncu'),
          opponentGender: d.opponentGender === 'female' ? 'female' : 'male',
          opponentAvatarColor: sanitizeHexColor(String(d.opponentAvatarColor ?? '#2EC4B6')),
          opponentLevel: typeof d.opponentLevel === 'number' ? d.opponentLevel : 5,
          cityName: String(d.cityName ?? 'İstanbul'),
          yourScore: typeof d.yourScore === 'number' ? d.yourScore : 0,
          opponentScore: typeof d.opponentScore === 'number' ? d.opponentScore : 0,
          harmonyScore: typeof d.harmonyScore === 'number' ? d.harmonyScore : 50,
          initialHarmony: typeof d.initialHarmony === 'number' ? d.initialHarmony : 45,
          outcome: d.outcome === 'friends' ? 'friends' : 'closed',
          isPractice: Boolean(d.isPractice),
          sharedInterests: Array.isArray(d.sharedInterests) ? (d.sharedInterests as InterestId[]) : [],
          discoveredTraits: Array.isArray(d.discoveredTraits) ? (d.discoveredTraits as string[]) : [],
          topCloserPrompt: String(d.topCloserPrompt ?? ''),
          topCloserDelta: typeof d.topCloserDelta === 'number' ? d.topCloserDelta : 0,
          playedAtMs: ts,
        };
      });
      list.sort((a, b) => b.playedAtMs - a.playedAtMs);
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeUserFriends(
  uid: string,
  onData: (friends: SavedFriend[]) => void
): () => void {
  const path = `users/${uid}/friends`;
  const q = query(collection(db, 'users', uid, 'friends'), where('ownerId', '==', uid), limit(30));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: SavedFriend[] = snapshot.docs
        .map((snap) => {
          const d = snap.data();
          const ts = d.connectedAt instanceof Timestamp ? d.connectedAt.toMillis() : 0;
          return {
            ts,
            item: {
              id: String(d.friendKey ?? snap.id),
              nickname: String(d.nickname ?? 'Arkadaş'),
              gender: d.gender === 'female' ? ('female' as const) : ('male' as const),
              cityName: String(d.cityName ?? 'İstanbul'),
              avatarColor: sanitizeHexColor(String(d.avatarColor ?? '#2EC4B6')),
              level: typeof d.level === 'number' ? d.level : 5,
              harmonyScore: typeof d.harmonyScore === 'number' ? d.harmonyScore : 60,
              sharedInterests: Array.isArray(d.sharedInterests) ? (d.sharedInterests as InterestId[]) : [],
              traits: Array.isArray(d.traits) ? (d.traits as string[]) : [],
            },
          };
        })
        .sort((a, b) => b.ts - a.ts)
        .map((entry) => entry.item);
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
