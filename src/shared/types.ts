export type InterestId =
  | 'cinema'
  | 'music'
  | 'tech'
  | 'science'
  | 'travel'
  | 'food'
  | 'books'
  | 'sports'
  // Special question themes: not selectable as profile interests, mixed into every match.
  | 'firstdate'
  | 'citylore';

export interface InterestMeta {
  id: InterestId;
  label: string;
  tagline: string;
}

export const INTERESTS: InterestMeta[] = [
  { id: 'cinema', label: 'Sinema & Dizi', tagline: 'Yönetmenler, kült sahneler, hikaye anlatımı' },
  { id: 'music', label: 'Müzik & Konser', tagline: 'Albümler, sahne enerjisi, ritimler' },
  { id: 'tech', label: 'Teknoloji & Oyun', tagline: 'Dijital dünyalar, icatlar, strateji' },
  { id: 'science', label: 'Bilim & Uzay', tagline: 'Keşifler, evren, merak duygusu' },
  { id: 'travel', label: 'Seyahat & Doğa', tagline: 'Rotalar, kamplar, yeni kültürler' },
  { id: 'food', label: 'Kahve & Gastronomi', tagline: 'Tatlar, demleme ritüelleri, mutfak' },
  { id: 'books', label: 'Edebiyat & Felsefe', tagline: 'Fikirler, romanlar, derin sohbet' },
  { id: 'sports', label: 'Spor & Hareket', tagline: 'Takım ruhu, tempo, açık hava' },
];

// Themed question packs shown in matches (not part of the profile interest picker).
export const QUESTION_THEMES: InterestMeta[] = [
  { id: 'firstdate', label: 'İlk Buluşma', tagline: 'O ilk kahvenin heyecanı' },
  { id: 'citylore', label: 'Şehir Efsaneleri', tagline: 'Şehrinin anlatılan hikâyeleri' },
];

export type Gender = 'female' | 'male';

export interface CityLocation {
  name: string;
  normalizedKey: string;
  placeId?: string;
  lat: number;
  lng: number;
}

export interface SearchSource {
  title: string;
  uri: string;
}

export interface PlayerStats {
  matchCount: number;
  bestHarmony: number;
  avgHarmony: number;
  friendCount: number;
}

export interface PlayerProfile {
  id: string;
  nickname: string;
  gender: Gender;
  city: CityLocation;
  avatarColor: string; // also the avatar's background color
  avatar?: string; // "style:seed" illustrated avatar (see shared/avatar.ts); initial letter if absent
  interests: InterestId[];
  level: number; // 1 to 10
  paceStyle: 'fast' | 'balanced' | 'thoughtful';
  stats?: PlayerStats;
}

export type QuestionMode = 'trivia' | 'taste' | 'scenario';
export type QuestionTier = 'quick' | 'deep';

export interface QuizOption {
  id: string;
  text: string;
  trait: string;
  vibeDimension: 'analytical' | 'creative' | 'adventurous' | 'cozy';
}

export interface QuizQuestion {
  id: string;
  interest: InterestId;
  mode: QuestionMode;
  tier: QuestionTier; // 'quick' = 10s (first 3), 'deep' = 20s (next 7)
  prompt: string;
  options: QuizOption[];
  correctOptionId?: string;
  revealNote: string;
  sources?: SearchSource[];
}

export interface CalibrationQuestion {
  id: string;
  prompt: string;
  options: { id: string; text: string; isSharp: boolean; weight: number }[];
}

export const CALIBRATION_QUESTIONS: CalibrationQuestion[] = [
  {
    id: 'cal-1',
    prompt: 'Arkadaşlarla bir bilgi/tahmin oyunu oynarken modun nasıldır?',
    options: [
      { id: 'a', text: 'Süre bitmeden ilk basan olmak için tatlı tatlı hırslanırım', isSharp: true, weight: 3 },
      { id: 'b', text: 'Günlük kültür ve ilginç detayları hatırlamaya bayılırım', isSharp: true, weight: 2 },
      { id: 'c', text: 'Doğru-yanlış fark etmez, muhabbeti ve kahkahası yeter', isSharp: false, weight: 1 },
    ],
  },
  {
    id: 'cal-2',
    prompt: 'Cevabından hiç emin olmadığın bir soru gelirse ne yaparsın?',
    options: [
      { id: 'a', text: 'Şıkları mantıkla eleyip nokta atışı tahmin yaparım', isSharp: true, weight: 3 },
      { id: 'b', text: 'İlk içgüdüm ne diyorsa ona basarım', isSharp: false, weight: 2 },
      { id: 'c', text: 'En komik veya kulağa en hoş geleni seçerim', isSharp: false, weight: 1 },
    ],
  },
  {
    id: 'cal-3',
    prompt: 'Ufak bir ısınma: İtalya’da bir kafede sadece “latte” dersen masaya ne gelir?',
    options: [
      { id: 'a', text: 'Sadece bir bardak sıcak süt (kahvesiz!)', isSharp: true, weight: 3 },
      { id: 'b', text: 'Köpüklü bol sütlü kahve', isSharp: false, weight: 1 },
      { id: 'c', text: 'Küçük fincanda sert espresso', isSharp: false, weight: 1 },
    ],
  },
];

export type MatchPhase = 'INTRO' | 'QUESTION' | 'REVEAL' | 'DECISION' | 'FRIENDS_CONNECTED' | 'CLOSED';

export interface RoundChoiceSummary {
  optionId: string;
  optionText: string;
  trait: string;
  timeMs: number;
  pointsAwarded: number;
  isCorrect: boolean | null;
}

export interface RoundRevealPayload {
  roundIndex: number;
  questionId: string;
  correctOptionId?: string;
  revealNote: string;
  clueText: string;
  yourChoice: RoundChoiceSummary | null;
  opponentChoice: RoundChoiceSummary | null;
  yourScore: number;
  opponentScore: number;
  harmonyScore: number; // 0..100
  sources?: SearchSource[];
}

export interface HarmonyStep {
  roundIndex: number;
  questionId: string;
  questionPrompt: string;
  interest: InterestId;
  interestLabel: string;
  harmonyBefore: number;
  harmonyAfter: number;
  delta: number;
  clueText: string;
  broughtCloser: boolean;
}

export interface MatchSummaryPayload {
  yourScore: number;
  opponentScore: number;
  harmonyScore: number;
  initialHarmony: number;
  harmonyHistory: HarmonyStep[];
  discoveredTraits: string[];
  sharedInterests: InterestId[];
}

export interface MeetupMapLink {
  title: string;
  uri: string;
  reviewSnippet?: string;
}

export interface MeetupIdeasPayload {
  cityName: string;
  combinedInterests: InterestId[];
  activityConcepts: {
    title: string;
    description: string;
    searchQuery: string;
    interests: InterestId[];
  }[];
  groundedText: string | null;
  mapsLinks: MeetupMapLink[];
  error: string | null;
}

export interface MatchHistoryEntry {
  id: string;
  roomId: string;
  opponentNickname: string;
  opponentGender: Gender;
  opponentAvatarColor: string;
  opponentAvatar?: string; // device-local; not stored in Firestore
  opponentLevel: number;
  cityName: string;
  yourScore: number;
  opponentScore: number;
  harmonyScore: number;
  initialHarmony: number;
  outcome: 'friends' | 'closed';
  isPractice: boolean;
  sharedInterests: InterestId[];
  discoveredTraits: string[];
  topCloserPrompt: string;
  topCloserDelta: number;
  playedAtMs: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  sentAt: number;
}

export interface PublicQuestionPayload {
  id: string;
  interest: InterestId;
  interestLabel: string;
  mode: QuestionMode;
  tier: QuestionTier;
  prompt: string;
  options: { id: string; text: string }[];
  forInterestOwner: 'you' | 'opponent' | 'both';
  isSearchGrounded?: boolean;
}

export type ServerEvent =
  | { type: 'lobby:stats'; onlineCount: number; queueCount: number }
  | {
      type: 'queue:waiting';
      message: string;
      queueCount: number;
      radiusKm?: number; // 0 = same city only
      waitedSec?: number;
      suggestPractice?: boolean;
    }
  // Direct messages between friends (persist after the match ends)
  | { type: 'dm:summary'; items: { friendId: string; lastMessage: ChatMessage | null }[] }
  | { type: 'dm:history'; friendId: string; messages: ChatMessage[] }
  | { type: 'dm:message'; friendId: string; message: ChatMessage }
  | { type: 'dm:error'; friendId: string; message: string }
  // This device couldn't prove it owns the profile id (another device claimed it first)
  | { type: 'presence:denied' }
  | { type: 'room:created'; roomCode: string }
  | { type: 'room:error'; message: string }
  | {
      type: 'match:found';
      roomId: string;
      isPractice: boolean;
      opponent: PlayerProfile;
      sharedInterests: InterestId[];
      levelDiff: number;
      totalRounds: number;
    }
  | {
      type: 'round:start';
      roundIndex: number;
      totalRounds: number;
      durationSec: number;
      question: PublicQuestionPayload;
    }
  | { type: 'round:opponent_locked' }
  | { type: 'round:reveal'; reveal: RoundRevealPayload }
  | { type: 'match:decision'; summary: MatchSummaryPayload }
  | { type: 'decision:waiting' }
  | { type: 'match:friends'; opponent: PlayerProfile; summary: MatchSummaryPayload; icebreakers: string[] }
  | { type: 'match:closed'; reason: string }
  | { type: 'chat:message'; message: ChatMessage }
  | { type: 'opponent:left' };

export type ClientEvent =
  | { type: 'queue:join'; profile: PlayerProfile; seenQuestionIds?: string[] }
  | { type: 'queue:leave' }
  | { type: 'queue:practice'; profile: PlayerProfile; seenQuestionIds?: string[] }
  | { type: 'room:create'; profile: PlayerProfile; seenQuestionIds?: string[] }
  | { type: 'room:join'; roomCode: string; profile: PlayerProfile; seenQuestionIds?: string[] }
  | { type: 'round:answer'; roomId: string; roundIndex: number; optionId: string }
  | { type: 'match:decide'; roomId: string; accept: boolean }
  | { type: 'chat:send'; roomId: string; text: string }
  | { type: 'match:leave'; roomId: string }
  // Identify this connection for friend chats (sent on connect / profile change)
  // secret: this device's private key (64 hex chars) proving it owns profileId
  | { type: 'presence:hello'; profileId: string; nickname: string; secret: string }
  | { type: 'dm:history'; friendId: string }
  | { type: 'dm:send'; friendId: string; text: string };
