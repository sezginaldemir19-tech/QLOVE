import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { Download, Heart, LogIn, LogOut, Share, Volume2, VolumeX, X } from 'lucide-react';
import { useInstallPrompt } from './utils/installPrompt';
import { DecisionAndChat } from './components/DecisionAndChat';
import { LobbyView, type SavedFriend } from './components/LobbyView';
import { MatchArena } from './components/MatchArena';
import { ProfileSetup } from './components/ProfileSetup';
import { FriendChatPanel } from './components/FriendChatPanel';
import {
  ensureUserProfileDoc,
  fetchUserProfileDoc,
  saveFriendConnection,
  saveMatchHistoryRecord,
  signInWithGoogle,
  signOutGoogle,
  subscribeAuthState,
  subscribeUserFriends,
  subscribeUserMatches,
} from './firebase';
import type {
  ChatMessage,
  ClientEvent,
  InterestId,
  MatchHistoryEntry,
  MatchSummaryPayload,
  PlayerProfile,
  PlayerStats,
  PublicQuestionPayload,
  RoundRevealPayload,
  ServerEvent,
} from './shared/types';
import { uiSound } from './utils/sound';
import { getDeviceSecret } from './utils/deviceKey';

type ScreenView = 'SETUP' | 'LOBBY' | 'MATCH' | 'POST_MATCH';

const PROFILE_STORAGE_KEY = 'frekans_profile_v1';
const FRIENDS_STORAGE_KEY = 'frekans_friends_v1';
const MATCH_HISTORY_STORAGE_KEY = 'qlove_match_history_v1';
const SEEN_QUESTIONS_KEY = 'frekans_seen_questions_v1';
const DM_READ_STORAGE_KEY = 'qlove_dm_read_v1';

export default function App() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [seenQuestionIds, setSeenQuestionIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SEEN_QUESTIONS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [profile, setProfile] = useState<PlayerProfile | null>(() => {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
      if (parsed.gender !== 'female' && parsed.gender !== 'male') return null;
      if (!parsed.city || typeof parsed.city.name !== 'string' || typeof parsed.city.lat !== 'number') {
        return null;
      }
      return parsed as PlayerProfile;
    } catch {
      return null;
    }
  });

  const [friends, setFriends] = useState<SavedFriend[]>(() => {
    try {
      const raw = localStorage.getItem(FRIENDS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedFriend[]) : [];
    } catch {
      return [];
    }
  });

  const [matchHistory, setMatchHistory] = useState<MatchHistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(MATCH_HISTORY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as MatchHistoryEntry[]) : [];
    } catch {
      return [];
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [screen, setScreen] = useState<ScreenView>(() => (profile ? 'LOBBY' : 'SETUP'));
  const [muted, setMuted] = useState(false);
  const { canInstall, install } = useInstallPrompt();
  const [showIosInstall, setShowIosInstall] = useState(false);
  const [connected, setConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [queueCount, setQueueCount] = useState(0);

  // Lobby state
  const [isSearching, setIsSearching] = useState(false);
  const [waitingMessage, setWaitingMessage] = useState<string | null>(null);

  // Friend chats (kept on the server; last-read times kept per device)
  const [dmThreads, setDmThreads] = useState<Record<string, ChatMessage[]>>({});
  const [dmLast, setDmLast] = useState<Record<string, ChatMessage | null>>({});
  const [dmErrors, setDmErrors] = useState<Record<string, string>>({});
  const [openChatFriendId, setOpenChatFriendId] = useState<string | null>(null);
  const openChatRef = useRef<string | null>(null);
  openChatRef.current = openChatFriendId;
  const [dmReadAt, setDmReadAt] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(DM_READ_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });
  const markChatRead = useCallback((friendId: string, at: number = Date.now()) => {
    setDmReadAt((prev) => {
      if ((prev[friendId] ?? 0) >= at) return prev;
      const next = { ...prev, [friendId]: at };
      try {
        localStorage.setItem(DM_READ_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);
  const [queueInfo, setQueueInfo] = useState<{
    startedAt: number;
    radiusKm: number;
    suggestPractice: boolean;
  } | null>(null);
  const [createdRoomCode, setCreatedRoomCode] = useState<string | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('oda');
    return code ? code.trim().toUpperCase() : null;
  });
  const [pendingAutoMatch, setPendingAutoMatch] = useState(false);

  // Active Match state
  const [roomId, setRoomId] = useState<string | null>(null);
  const [isPractice, setIsPractice] = useState(false);
  const [opponent, setOpponent] = useState<PlayerProfile | null>(null);
  const [sharedInterests, setSharedInterests] = useState<InterestId[]>([]);
  const [levelDiff, setLevelDiff] = useState(0);
  const [matchPhase, setMatchPhase] = useState<'INTRO' | 'QUESTION' | 'REVEAL'>('INTRO');
  const [roundIndex, setRoundIndex] = useState(0);
  const [totalRounds, setTotalRounds] = useState(10);
  const [durationSec, setDurationSec] = useState(10);
  const [question, setQuestion] = useState<PublicQuestionPayload | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [opponentLocked, setOpponentLocked] = useState(false);
  const [reveal, setReveal] = useState<RoundRevealPayload | null>(null);
  const [yourScore, setYourScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [harmonyScore, setHarmonyScore] = useState(50);

  // Post-match state
  const [postMode, setPostMode] = useState<'DECISION' | 'DECISION_WAITING' | 'FRIENDS' | 'CLOSED'>('DECISION');
  const [summary, setSummary] = useState<MatchSummaryPayload | null>(null);
  const [icebreakers, setIcebreakers] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [closedReason, setClosedReason] = useState<string | null>(null);

  const playerStats = useMemo<PlayerStats>(() => {
    if (matchHistory.length === 0) {
      return { matchCount: 0, bestHarmony: 0, avgHarmony: 0, friendCount: 0 };
    }
    const matchCount = matchHistory.length;
    const sum = matchHistory.reduce((acc, m) => acc + m.harmonyScore, 0);
    const bestHarmony = matchHistory.reduce((acc, m) => Math.max(acc, m.harmonyScore), 0);
    const friendCount = matchHistory.filter((m) => m.outcome === 'friends').length;
    return {
      matchCount,
      bestHarmony,
      avgHarmony: Math.round(sum / matchCount),
      friendCount,
    };
  }, [matchHistory]);

  const activeProfile = useMemo<PlayerProfile | null>(() => {
    if (!profile) return null;
    return { ...profile, stats: playerStats };
  }, [profile, playerStats]);

  const recordedRoomIdsRef = useRef<Set<string>>(new Set());
  const latestCtxRef = useRef({
    roomId,
    isPractice,
    opponent,
    summary,
    profile,
    authUser,
  });
  latestCtxRef.current = { roomId, isPractice, opponent, summary, profile, authUser };

  const recordCompletedMatch = useCallback(
    (
      outcome: 'friends' | 'closed',
      finalSummary: MatchSummaryPayload,
      finalOpponent: PlayerProfile
    ) => {
      const ctx = latestCtxRef.current;
      const effectiveRoomId = ctx.roomId ?? `match-${Date.now().toString(36)}`;
      if (recordedRoomIdsRef.current.has(effectiveRoomId)) return;
      recordedRoomIdsRef.current.add(effectiveRoomId);

      const historySteps = finalSummary.harmonyHistory ?? [];
      const topStep = historySteps.reduce(
        (best, cur) => (cur.delta > (best?.delta ?? -999) ? cur : best),
        null as (typeof historySteps)[number] | null
      );

      const entry: MatchHistoryEntry = {
        id: effectiveRoomId,
        roomId: effectiveRoomId,
        opponentNickname: finalOpponent.nickname,
        opponentGender: finalOpponent.gender,
        opponentAvatarColor: finalOpponent.avatarColor,
        opponentAvatar: finalOpponent.avatar,
        opponentLevel: finalOpponent.level,
        cityName: finalOpponent.city?.name ?? ctx.profile?.city.name ?? 'İstanbul',
        yourScore: finalSummary.yourScore,
        opponentScore: finalSummary.opponentScore,
        harmonyScore: finalSummary.harmonyScore,
        initialHarmony: finalSummary.initialHarmony ?? 45,
        outcome,
        isPractice: ctx.isPractice,
        sharedInterests: finalSummary.sharedInterests,
        discoveredTraits: finalSummary.discoveredTraits,
        topCloserPrompt: topStep && topStep.delta > 0 ? topStep.questionPrompt : '',
        topCloserDelta: topStep ? topStep.delta : 0,
        playedAtMs: Date.now(),
      };

      setMatchHistory((prev) => {
        if (prev.some((m) => m.roomId === entry.roomId)) return prev;
        const next = [entry, ...prev].slice(0, 30);
        try {
          localStorage.setItem(MATCH_HISTORY_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });

      if (ctx.authUser && ctx.profile) {
        void saveMatchHistoryRecord(ctx.authUser.uid, ctx.profile, entry);
      }
    },
    []
  );

  const sendEvent = useCallback((event: ClientEvent) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      // Prove ownership of the profile id right before using it (messages arrive in order),
      // so the server never has to trust an id on its own.
      if ('profile' in event && event.profile) {
        ws.send(
          JSON.stringify({
            type: 'presence:hello',
            profileId: event.profile.id,
            nickname: event.profile.nickname,
            secret: getDeviceSecret(),
          } satisfies ClientEvent)
        );
      }
      ws.send(JSON.stringify(event));
    }
  }, []);

  const handleServerEvent = useCallback((ev: ServerEvent) => {
    if (ev.type === 'lobby:stats') {
      setOnlineCount(ev.onlineCount);
      setQueueCount(ev.queueCount);
      return;
    }

    if (ev.type === 'queue:waiting') {
      setIsSearching(true);
      setWaitingMessage(ev.message);
      setQueueCount(ev.queueCount);
      setQueueInfo((prev) => ({
        startedAt: prev?.startedAt ?? Date.now() - (ev.waitedSec ?? 0) * 1000,
        radiusKm: ev.radiusKm ?? 0,
        suggestPractice: Boolean(ev.suggestPractice),
      }));
      return;
    }

    if (ev.type === 'room:created') {
      setCreatedRoomCode(ev.roomCode);
      setRoomError(null);
      return;
    }

    if (ev.type === 'room:error') {
      setRoomError(ev.message);
      return;
    }

    if (ev.type === 'match:found') {
      uiSound.playMatchFound();
      setIsSearching(false);
      setWaitingMessage(null);
      setCreatedRoomCode(null);
      setRoomError(null);
      setRoomId(ev.roomId);
      setIsPractice(ev.isPractice);
      setOpponent(ev.opponent);
      setSharedInterests(ev.sharedInterests);
      setLevelDiff(ev.levelDiff);
      setTotalRounds(ev.totalRounds);
      setRoundIndex(0);
      setYourScore(0);
      setOpponentScore(0);
      setHarmonyScore(50);
      setQuestion(null);
      setReveal(null);
      setSelectedOptionId(null);
      setOpponentLocked(false);
      setMessages([]);
      setMatchPhase('INTRO');
      setScreen('MATCH');
      return;
    }

    if (ev.type === 'round:start') {
      setMatchPhase('QUESTION');
      setRoundIndex(ev.roundIndex);
      setTotalRounds(ev.totalRounds);
      setDurationSec(ev.durationSec);
      setQuestion(ev.question);
      setSelectedOptionId(null);
      setOpponentLocked(false);
      setReveal(null);

      setSeenQuestionIds((prev) => {
        if (prev.includes(ev.question.id)) return prev;
        const next = [...prev, ev.question.id].slice(-48);
        try {
          localStorage.setItem(SEEN_QUESTIONS_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
      return;
    }

    if (ev.type === 'round:opponent_locked') {
      setOpponentLocked(true);
      return;
    }

    if (ev.type === 'round:reveal') {
      setMatchPhase('REVEAL');
      setReveal(ev.reveal);
      setYourScore(ev.reveal.yourScore);
      setOpponentScore(ev.reveal.opponentScore);
      setHarmonyScore(ev.reveal.harmonyScore);
      const positive =
        ev.reveal.yourChoice?.isCorrect === true ||
        (ev.reveal.yourChoice?.optionId !== undefined &&
          ev.reveal.yourChoice?.optionId === ev.reveal.opponentChoice?.optionId);
      uiSound.playReveal(positive);
      return;
    }

    if (ev.type === 'match:decision') {
      setSummary(ev.summary);
      setPostMode('DECISION');
      setClosedReason(null);
      setScreen('POST_MATCH');
      return;
    }

    if (ev.type === 'decision:waiting') {
      setPostMode('DECISION_WAITING');
      return;
    }

    if (ev.type === 'match:friends') {
      uiSound.playFriendUnlocked();
      setOpponent(ev.opponent);
      setSummary(ev.summary);
      setIcebreakers(ev.icebreakers);
      setPostMode('FRIENDS');
      setScreen('POST_MATCH');

      recordCompletedMatch('friends', ev.summary, ev.opponent);

      const newFriend: SavedFriend = {
        id: ev.opponent.id,
        nickname: ev.opponent.nickname,
        gender: ev.opponent.gender,
        cityName: ev.opponent.city?.name,
        avatarColor: ev.opponent.avatarColor,
        avatar: ev.opponent.avatar,
        level: ev.opponent.level,
        harmonyScore: ev.summary.harmonyScore,
        sharedInterests: ev.summary.sharedInterests,
        traits: ev.summary.discoveredTraits,
      };

      setFriends((prev) => {
        if (prev.some((f) => f.id === ev.opponent.id)) return prev;
        const next: SavedFriend[] = [newFriend, ...prev].slice(0, 20);
        try {
          localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });

      const ctx = latestCtxRef.current;
      if (ctx.authUser && ctx.profile) {
        void saveFriendConnection(ctx.authUser.uid, ctx.profile, newFriend);
      }
      return;
    }

    if (ev.type === 'match:closed') {
      const ctx = latestCtxRef.current;
      if (ctx.summary && ctx.opponent) {
        recordCompletedMatch('closed', ctx.summary, ctx.opponent);
      }
      setClosedReason(ev.reason);
      setPostMode('CLOSED');
      setScreen('POST_MATCH');
      return;
    }

    if (ev.type === 'chat:message') {
      setMessages((prev) => {
        if (prev.some((m) => m.id === ev.message.id)) return prev;
        return [...prev, ev.message];
      });
      return;
    }

    if (ev.type === 'opponent:left') {
      const ctx = latestCtxRef.current;
      if (ctx.summary && ctx.opponent) {
        recordCompletedMatch('closed', ctx.summary, ctx.opponent);
      }
      setClosedReason('Karşı oyuncu eşleşmeden ayrıldı.');
      setPostMode('CLOSED');
      setScreen('POST_MATCH');
      return;
    }

    // ---- Friend chats ----
    if (ev.type === 'dm:summary') {
      const next: Record<string, ChatMessage | null> = {};
      for (const item of ev.items) next[item.friendId] = item.lastMessage;
      setDmLast(next);
      return;
    }

    if (ev.type === 'dm:history') {
      setDmThreads((prev) => ({ ...prev, [ev.friendId]: ev.messages }));
      const last = ev.messages[ev.messages.length - 1] ?? null;
      setDmLast((prev) => ({ ...prev, [ev.friendId]: last }));
      return;
    }

    if (ev.type === 'dm:message') {
      setDmThreads((prev) => {
        const list = prev[ev.friendId];
        if (!list) return prev; // thread not loaded yet; history fetch will include it
        if (list.some((m) => m.id === ev.message.id)) return prev;
        return { ...prev, [ev.friendId]: [...list, ev.message] };
      });
      setDmLast((prev) => ({ ...prev, [ev.friendId]: ev.message }));
      if (openChatRef.current === ev.friendId) {
        markChatRead(ev.friendId, ev.message.sentAt);
      } else if (ev.message.senderId === ev.friendId) {
        uiSound.playTap();
      }
      return;
    }

    if (ev.type === 'dm:error') {
      setDmErrors((prev) => ({ ...prev, [ev.friendId]: ev.message }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordCompletedMatch]);

  useEffect(() => {
    let active = true;

    const connect = () => {
      if (!active) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!active) return;
        setConnected(true);
      };

      ws.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(msg.data as string) as ServerEvent;
          handleServerEvent(parsed);
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        if (!active) return;
        setConnected(false);
        setIsSearching(false);
        reconnectTimerRef.current = setTimeout(connect, 1800);
      };
    };

    connect();
    return () => {
      active = false;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [handleServerEvent]);

  const lastGroundedWarmKeyRef = useRef<string | null>(null);

  // Silently pre-warm live Google Search grounded questions once per city & interest set
  useEffect(() => {
    if (!profile || screen !== 'LOBBY') return;
    const warmKey = `${profile.city.normalizedKey}::${[...profile.interests].sort().join(',')}`;
    if (lastGroundedWarmKeyRef.current === warmKey) return;
    lastGroundedWarmKeyRef.current = warmKey;

    void fetch('/api/questions/ground', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ city: profile.city, interests: profile.interests }),
    }).catch(() => {
      // Fallback handled seamlessly by server question bank
    });
  }, [profile, screen]);

  // If URL had ?oda=CODE and profile is ready + socket connected, auto-join room
  useEffect(() => {
    if (pendingInviteCode && activeProfile && connected && screen === 'LOBBY') {
      sendEvent({ type: 'room:join', roomCode: pendingInviteCode, profile: activeProfile, seenQuestionIds });
      setPendingInviteCode(null);
      setPendingAutoMatch(false);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [pendingInviteCode, activeProfile, connected, screen, sendEvent, seenQuestionIds]);

  // Direct MATCH button from ProfileSetup: immediately join matchmaking queue
  useEffect(() => {
    if (pendingAutoMatch && !pendingInviteCode && activeProfile && connected && screen === 'LOBBY') {
      setPendingAutoMatch(false);
      setRoomError(null);
      setCreatedRoomCode(null);
      sendEvent({ type: 'queue:join', profile: activeProfile, seenQuestionIds });
    }
  }, [pendingAutoMatch, pendingInviteCode, activeProfile, connected, screen, sendEvent, seenQuestionIds]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load/sync profile, match history & friends with Firestore ONLY when authReady && authUser
  useEffect(() => {
    if (!authReady || !authUser) return;
    let active = true;

    const syncInitial = async () => {
      const localProfile = latestCtxRef.current.profile;
      const remoteProfile = await fetchUserProfileDoc(authUser.uid);
      if (!active) return;

      let activeProfile = localProfile;
      if (remoteProfile && !localProfile) {
        activeProfile = remoteProfile;
        setProfile(remoteProfile);
        try {
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(remoteProfile));
        } catch {
          // ignore
        }
        setScreen((prev) => (prev === 'SETUP' ? 'LOBBY' : prev));
      } else if (localProfile) {
        await ensureUserProfileDoc(authUser.uid, localProfile);
      }

      if (activeProfile) {
        for (const entry of matchHistory) {
          await saveMatchHistoryRecord(authUser.uid, activeProfile, entry);
        }
        for (const fr of friends) {
          await saveFriendConnection(authUser.uid, activeProfile, fr);
        }
      }
    };

    void syncInitial();

    const unsubMatches = subscribeUserMatches(authUser.uid, (remoteMatches) => {
      setMatchHistory((prev) => {
        const byRoom = new Map<string, MatchHistoryEntry>();
        // Avatars live only on this device (Firestore rules don't allow the field), so keep ours.
        const localByRoom = new Map(prev.map((m) => [m.roomId, m]));
        for (const m of remoteMatches) {
          byRoom.set(m.roomId, { ...m, opponentAvatar: m.opponentAvatar ?? localByRoom.get(m.roomId)?.opponentAvatar });
        }
        for (const m of prev) {
          if (!byRoom.has(m.roomId)) byRoom.set(m.roomId, m);
        }
        const merged = Array.from(byRoom.values())
          .sort((a, b) => b.playedAtMs - a.playedAtMs)
          .slice(0, 30);
        try {
          localStorage.setItem(MATCH_HISTORY_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      });
    });

    const unsubFriends = subscribeUserFriends(authUser.uid, (remoteFriends) => {
      setFriends((prev) => {
        const byId = new Map<string, SavedFriend>();
        const localById = new Map(prev.map((f) => [f.id, f]));
        for (const f of remoteFriends) {
          byId.set(f.id, { ...f, avatar: f.avatar ?? localById.get(f.id)?.avatar });
        }
        for (const f of prev) {
          if (!byId.has(f.id)) byId.set(f.id, f);
        }
        const merged = Array.from(byId.values()).slice(0, 20);
        try {
          localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      });
    });

    return () => {
      active = false;
      unsubMatches();
      unsubFriends();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, authUser]);

  // Tell the server who this connection is so friend messages reach us (also after reconnects).
  useEffect(() => {
    if (!connected || !profile) return;
    sendEvent({
      type: 'presence:hello',
      profileId: profile.id,
      nickname: profile.nickname,
      secret: getDeviceSecret(),
    });
  }, [connected, profile?.id, profile?.nickname, sendEvent]);

  const unreadByFriend = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [friendId, last] of Object.entries(dmLast)) {
      if (last && last.senderId !== profile?.id && last.sentAt > (dmReadAt[friendId] ?? 0)) {
        out[friendId] = 1;
      }
    }
    return out;
  }, [dmLast, dmReadAt, profile?.id]);

  const openFriendChat = useCallback(
    (friendId: string) => {
      uiSound.playTap();
      setDmErrors((prev) => {
        const { [friendId]: _removed, ...rest } = prev;
        return rest;
      });
      setOpenChatFriendId(friendId);
      sendEvent({ type: 'dm:history', friendId });
      markChatRead(friendId);
    },
    [sendEvent, markChatRead]
  );

  const openChatFriend = openChatFriendId ? friends.find((f) => f.id === openChatFriendId) ?? null : null;

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch {
      setAuthError('Google ile giriş penceresi kapatıldı veya engellendi.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOutGoogle();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleProfileComplete = (nextProfile: PlayerProfile) => {
    const finalProfile: PlayerProfile = authUser
      ? { ...nextProfile, id: authUser.uid }
      : nextProfile;
    setProfile(finalProfile);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(finalProfile));
    } catch {
      // ignore storage errors
    }
    if (authUser) {
      void ensureUserProfileDoc(authUser.uid, finalProfile);
    }
    if (!pendingInviteCode) {
      setPendingAutoMatch(true);
    }
    setScreen('LOBBY');
  };

  const handleBackToLobby = () => {
    if (roomId) {
      sendEvent({ type: 'match:leave', roomId });
    }
    setRoomId(null);
    setOpponent(null);
    setIsSearching(false);
    setCreatedRoomCode(null);
    setRoomError(null);
    setScreen('LOBBY');
  };

  const handleAnswer = (optionId: string) => {
    if (!roomId || selectedOptionId) return;
    uiSound.playTap();
    setSelectedOptionId(optionId);
    sendEvent({ type: 'round:answer', roomId, roundIndex, optionId });
  };

  return (
    <div className="min-h-screen bg-[#0F1115] text-[#F4F1EA] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="relative z-20 border-b border-white/8 bg-[#0F1115]/75 backdrop-blur-md px-4 sm:px-8 py-4 flex items-center justify-between gap-3 sm:gap-8">
        <button
          type="button"
          onClick={() => {
            if (screen !== 'MATCH') setScreen(profile ? 'LOBBY' : 'SETUP');
          }}
          className="font-display text-xl font-extrabold tracking-tight text-[#F4F1EA] whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2"
        >
          <Heart className="w-5 h-5 text-[#F46036] fill-[#F46036]" aria-hidden="true" />
          <span>QLove</span>
        </button>

        <div className="hidden sm:flex items-center gap-4 text-xs text-slate-400">
          <span>Aynı Şehirde Seviye &amp; Uyum Bilgi Yarışması</span>
          <span aria-hidden="true">·</span>
          <span className={connected ? 'text-[#2EC4B6]' : 'text-amber-400'}>
            {connected ? 'Sunucu Bağlı' : 'Bağlanıyor...'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canInstall && (
            <button
              type="button"
              onClick={() => {
                void install().then((r) => {
                  if (r === 'ios') setShowIosInstall(true);
                });
              }}
              title="QLove'u telefonuna uygulama olarak ekle"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F46036] hover:bg-[#ff7350] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Yükle</span>
            </button>
          )}
          {authUser ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignOut()}
              title={authUser.email ?? 'Google Hesabı'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181B22] border border-[#2EC4B6]/35 hover:border-[#2EC4B6] text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="max-w-[110px] truncate text-[#2EC4B6]">
                {authUser.displayName?.split(' ')[0] ?? 'Hesap'}
              </span>
              <LogOut className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignIn()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181B22] border border-white/15 hover:border-[#2EC4B6] text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 text-[#2EC4B6]" aria-hidden="true" />
              <span>
                {authBusy ? (
                  'Bağlanıyor...'
                ) : (
                  <>
                    <span className="hidden sm:inline">Google ile </span>Giriş
                  </>
                )}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMuted(uiSound.toggleMute())}
            aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-[#181B22] border border-white/10 hover:border-white/25 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" aria-hidden="true" /> : <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />}
            <span className="hidden sm:inline">{muted ? 'Sesi Aç' : 'Sesi Kapat'}</span>
          </button>
        </div>
      </header>

      {showIosInstall && (
        // iPhone Safari has no install dialog: show the two taps it takes.
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4" onClick={() => setShowIosInstall(false)}>
          <div
            role="dialog"
            aria-label="QLove'u ana ekrana ekle"
            onClick={(e) => e.stopPropagation()}
            className="qlove-fade-up w-full max-w-sm rounded-2xl border border-white/10 bg-[#181B22] p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img src="/icon-192.png" alt="" className="w-11 h-11 rounded-xl" />
                <div>
                  <p className="font-display text-lg font-extrabold">QLove'u yükle</p>
                  <p className="text-xs text-slate-400">Ana ekranında uygulama gibi açılır</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowIosInstall(false)} aria-label="Kapat" className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <ol className="mt-4 space-y-3 text-sm text-slate-200">
              <li className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F46036] text-xs font-bold">1</span>
                Alttaki <Share className="inline w-4 h-4 text-[#2EC4B6]" aria-label="Paylaş" /> <b>Paylaş</b> butonuna dokun
              </li>
              <li className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F46036] text-xs font-bold">2</span>
                <b>Ana Ekrana Ekle</b>'yi seç
              </li>
            </ol>
          </div>
        </div>
      )}

      {authError && (
        <div className="bg-rose-500/10 border-b border-rose-500/30 text-rose-300 px-4 py-2 text-xs text-center">
          {authError}
        </div>
      )}

      <main className="flex-1">
        {screen === 'SETUP' && (
          <ProfileSetup initialProfile={profile} onComplete={handleProfileComplete} />
        )}

        {screen === 'LOBBY' && activeProfile && (
          <LobbyView
            profile={activeProfile}
            onlineCount={onlineCount}
            queueCount={queueCount}
            isSearching={isSearching}
            waitingMessage={waitingMessage}
            queueInfo={isSearching ? queueInfo : null}
            createdRoomCode={createdRoomCode}
            roomError={roomError}
            friends={friends}
            matchHistory={matchHistory}
            isSignedIn={Boolean(authUser)}
            onGoogleSignIn={() => void handleGoogleSignIn()}
            unreadByFriend={unreadByFriend}
            lastMessageByFriend={dmLast}
            onOpenChat={openFriendChat}
            onEditProfile={() => setScreen('SETUP')}
            onJoinQueue={() => {
              uiSound.playTap();
              setRoomError(null);
              setCreatedRoomCode(null);
              setQueueInfo(null);
              sendEvent({ type: 'queue:join', profile: activeProfile, seenQuestionIds });
            }}
            onCancelQueue={() => {
              uiSound.playTap();
              setIsSearching(false);
              setWaitingMessage(null);
              setQueueInfo(null);
              sendEvent({ type: 'queue:leave' });
            }}
            onStartPractice={() => {
              uiSound.playTap();
              setRoomError(null);
              setCreatedRoomCode(null);
              sendEvent({ type: 'queue:practice', profile: activeProfile, seenQuestionIds });
            }}
            onCreateRoom={() => {
              uiSound.playTap();
              setIsSearching(false);
              setRoomError(null);
              sendEvent({ type: 'room:create', profile: activeProfile, seenQuestionIds });
            }}
            onJoinRoom={(code) => {
              uiSound.playTap();
              setRoomError(null);
              sendEvent({ type: 'room:join', roomCode: code, profile: activeProfile, seenQuestionIds });
            }}
          />
        )}

        {screen === 'MATCH' && activeProfile && opponent && (
          <MatchArena
            profile={activeProfile}
            opponent={opponent}
            sharedInterests={sharedInterests}
            levelDiff={levelDiff}
            isPractice={isPractice}
            phase={matchPhase}
            roundIndex={roundIndex}
            totalRounds={totalRounds}
            durationSec={durationSec}
            question={question}
            selectedOptionId={selectedOptionId}
            opponentLocked={opponentLocked}
            reveal={reveal}
            yourScore={yourScore}
            opponentScore={opponentScore}
            harmonyScore={harmonyScore}
            onAnswer={handleAnswer}
            onLeave={handleBackToLobby}
          />
        )}

        {screen === 'POST_MATCH' && activeProfile && opponent && summary && (
          <DecisionAndChat
            profile={activeProfile}
            opponent={opponent}
            mode={postMode}
            summary={summary}
            icebreakers={icebreakers}
            messages={messages}
            closedReason={closedReason}
            onDecide={(accept) => {
              if (!roomId) return;
              uiSound.playTap();
              sendEvent({ type: 'match:decide', roomId, accept });
            }}
            onSendChat={(text) => {
              if (!roomId) return;
              sendEvent({ type: 'chat:send', roomId, text });
            }}
            onBackToLobby={handleBackToLobby}
          />
        )}
      </main>

      {openChatFriend && profile && (
        <FriendChatPanel
          friend={openChatFriend}
          myId={profile.id}
          messages={dmThreads[openChatFriend.id]}
          error={dmErrors[openChatFriend.id] ?? null}
          onSend={(text) => sendEvent({ type: 'dm:send', friendId: openChatFriend.id, text })}
          onClose={() => {
            markChatRead(openChatFriend.id);
            setOpenChatFriendId(null);
          }}
        />
      )}
    </div>
  );
}
