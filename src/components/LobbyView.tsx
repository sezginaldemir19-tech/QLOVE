import React, { useMemo, useState } from 'react';
import { History, LogIn, MapPin, MessageCircle, Users } from 'lucide-react';
import type { ChatMessage, Gender, InterestId, MatchHistoryEntry, PlayerProfile } from '../shared/types';
import { GenderIcon } from './GenderIcon';
import {
  computeProfileAura,
  ProfileAvatarWithAura,
  ProfileBadgesStrip,
} from './ProfileBadgeFrame';
import { CityHero } from './CityHero';
import { CityMeetupMap } from './CityMapPicker';
import { PlayerAvatar } from './PlayerAvatar';
import { QueueWaitingCard, type QueueInfo } from './QueueWaitingCard';

export interface SavedFriend {
  id: string;
  nickname: string;
  gender?: Gender;
  cityName?: string;
  avatarColor: string;
  avatar?: string; // kept on this device (not synced to Firestore)
  level: number;
  harmonyScore: number;
  sharedInterests: InterestId[];
  traits: string[];
}

interface LobbyViewProps {
  profile: PlayerProfile;
  onlineCount: number;
  queueCount: number;
  isSearching: boolean;
  waitingMessage: string | null;
  queueInfo: QueueInfo | null;
  createdRoomCode: string | null;
  roomError: string | null;
  friends: SavedFriend[];
  matchHistory: MatchHistoryEntry[];
  isSignedIn: boolean;
  onGoogleSignIn: () => void;
  unreadByFriend: Record<string, number>;
  lastMessageByFriend: Record<string, ChatMessage | null>;
  onOpenChat: (friendId: string) => void;
  onEditProfile: () => void;
  onJoinQueue: () => void;
  onCancelQueue: () => void;
  onStartPractice: () => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  profile,
  onlineCount,
  queueCount,
  isSearching,
  waitingMessage,
  queueInfo,
  createdRoomCode,
  roomError,
  friends,
  matchHistory,
  isSignedIn,
  onGoogleSignIn,
  unreadByFriend,
  lastMessageByFriend,
  onOpenChat,
  onEditProfile,
  onJoinQueue,
  onCancelQueue,
  onStartPractice,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [roomInput, setRoomInput] = useState('');
  const [showRoom, setShowRoom] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeSideTab, setActiveSideTab] = useState<'history' | 'friends'>('history');
  // History/friends stay folded into two buttons until one is clicked (click again to close).
  const [sidePanelOpen, setSidePanelOpen] = useState(false);
  const toggleSidePanel = (tab: 'history' | 'friends') => {
    if (sidePanelOpen && activeSideTab === tab) {
      setSidePanelOpen(false);
      return;
    }
    setActiveSideTab(tab);
    setSidePanelOpen(true);
  };

  const harmonyStats = useMemo(() => {
    if (matchHistory.length === 0) {
      return { total: 0, avgHarmony: 0, bestHarmony: 0, friendCount: 0 };
    }
    const sum = matchHistory.reduce((acc, m) => acc + m.harmonyScore, 0);
    const best = matchHistory.reduce((acc, m) => Math.max(acc, m.harmonyScore), 0);
    const friendCount = matchHistory.filter((m) => m.outcome === 'friends').length;
    return {
      total: matchHistory.length,
      avgHarmony: Math.round(sum / matchHistory.length),
      bestHarmony: best,
      friendCount,
    };
  }, [matchHistory]);

  const profileAura = useMemo(() => computeProfileAura(profile.stats), [profile.stats]);

  const handleCopyInvite = async () => {
    if (!createdRoomCode) return;
    const url = `${window.location.origin}?oda=${createdRoomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left: who you are (one compact row) + the match card, which is the page's focus */}
        <div className="md:col-span-7 space-y-4">
          <section
            className={`qlove-aura-frame ${profileAura.frameClass} ${profileAura.glowClass} bg-[#181B22] rounded-2xl px-4 py-3`}
          >
            <div className="flex items-center gap-3">
              <ProfileAvatarWithAura
                nickname={profile.nickname}
                avatarColor={profile.avatarColor}
                avatar={profile.avatar}
                stats={profile.stats}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <h1 className="font-display text-lg font-bold text-[#F4F1EA] truncate">{profile.nickname}</h1>
                  <GenderIcon gender={profile.gender} className="w-3.5 h-3.5" />
                  <span className="inline-flex items-center gap-1 text-xs text-slate-300">
                    <MapPin className="w-3 h-3 text-[#2EC4B6]" aria-hidden="true" />
                    <span>{profile.city.name}</span>
                  </span>
                  <span className="font-mono-tabular text-xs font-bold text-[#2EC4B6]">Sv. {profile.level}</span>
                </div>
                <ProfileBadgesStrip stats={profile.stats} compact />
              </div>
              <button
                type="button"
                onClick={onEditProfile}
                className="text-xs font-medium text-slate-400 hover:text-slate-100 underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
              >
                Düzenle
              </button>
            </div>
          </section>

          {/* Primary Matchmaking Card */}
          <section className="bg-[#181B22] border border-white/8 rounded-2xl overflow-hidden">
            <CityHero cityName={profile.city.name} />
            <div className="p-5 pt-4 space-y-3">
              {!isSearching ? (
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={onJoinQueue}
                    className="flex-1 py-3.5 px-6 rounded-xl bg-[#F46036] hover:bg-[#e5532b] text-white font-display font-bold text-base tracking-wide transition-colors cursor-pointer whitespace-nowrap"
                  >
                    MATCH
                  </button>
                  <button
                    type="button"
                    onClick={onStartPractice}
                    className="py-3.5 px-4 rounded-xl bg-[#0F1115] border border-white/12 hover:border-white/25 text-slate-200 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Bot ile oyna
                  </button>
                </div>
              ) : (
                <QueueWaitingCard
                  cityName={profile.city.name}
                  message={waitingMessage}
                  queueInfo={queueInfo}
                  onStartPractice={onStartPractice}
                  onCancel={onCancelQueue}
                />
              )}

              <div className="flex items-center justify-between gap-3 text-[11px] text-slate-500">
                <span>
                  <span className="font-mono-tabular text-slate-300">{onlineCount}</span> çevrimiçi ·{' '}
                  <span className="font-mono-tabular text-slate-300">{queueCount}</span> eşleşme bekliyor
                </span>

                {/* Private room is a side path: tucked away until needed */}
                {!createdRoomCode && !showRoom && (
                  <button
                    type="button"
                    onClick={() => setShowRoom(true)}
                    className="font-semibold text-[#2EC4B6] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Arkadaşınla özel oda
                  </button>
                )}
              </div>

              {(showRoom || createdRoomCode) && (
                <div className="pt-3 border-t border-white/8 space-y-2.5">
                  {createdRoomCode ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0F1115] border border-[#2EC4B6]/40 rounded-xl px-4 py-3">
                      <div>
                        <span className="text-xs text-slate-400">Oda Kodu: </span>
                        <span className="font-mono-tabular text-base font-bold text-[#2EC4B6] tracking-wider">
                          {createdRoomCode}
                        </span>
                        <span className="ml-2 text-xs text-slate-400">· Arkadaşının katılması bekleniyor</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyInvite}
                        className="px-3.5 py-1.5 rounded-lg bg-[#2EC4B6]/15 hover:bg-[#2EC4B6]/25 text-[#2EC4B6] text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {copiedCode ? 'Link Kopyalandı' : 'Davet Linki Kopyala'}
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (roomInput.trim()) onJoinRoom(roomInput.trim());
                        }}
                        className="flex flex-1 min-w-[220px] gap-2"
                      >
                        <input
                          type="text"
                          maxLength={8}
                          value={roomInput}
                          onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                          placeholder="Oda kodu (örn. K7M2P)"
                          className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#0F1115] border border-white/10 text-sm font-mono-tabular text-slate-100 placeholder:text-slate-500 placeholder:font-sans focus:outline-none focus:border-[#2EC4B6]"
                        />
                        <button
                          type="submit"
                          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Katıl
                        </button>
                      </form>
                      <button
                        type="button"
                        onClick={onCreateRoom}
                        className="px-3 py-2 rounded-lg text-xs font-semibold text-[#2EC4B6] hover:bg-[#2EC4B6]/10 cursor-pointer whitespace-nowrap"
                      >
                        Oda oluştur
                      </button>
                    </div>
                  )}
                  {roomError && <p className="text-xs text-rose-400">{roomError}</p>}
                </div>
              )}
            </div>
          </section>
          <section className={`bg-[#181B22] border border-white/8 rounded-2xl ${sidePanelOpen ? 'p-5 sm:p-6' : 'p-2'}`}>
            {/* Two buttons: Maç Geçmişi / Arkadaşlarım — the list opens on click */}
            <div
              className={`flex items-center gap-2 p-1 rounded-xl bg-[#0F1115] border border-white/8 ${
                sidePanelOpen ? 'mb-4' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => toggleSidePanel('history')}
                aria-expanded={sidePanelOpen && activeSideTab === 'history'}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  sidePanelOpen && activeSideTab === 'history'
                    ? 'bg-[#181B22] text-[#F4F1EA] border border-white/10'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <History className="w-3.5 h-3.5 text-[#2EC4B6]" aria-hidden="true" />
                <span>Maç Geçmişi</span>
                <span className="font-mono-tabular text-[11px] text-slate-400">
                  ({matchHistory.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => toggleSidePanel('friends')}
                aria-expanded={sidePanelOpen && activeSideTab === 'friends'}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  sidePanelOpen && activeSideTab === 'friends'
                    ? 'bg-[#181B22] text-[#F4F1EA] border border-white/10'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-[#F46036]" aria-hidden="true" />
                <span>Arkadaşlarım</span>
                <span className="font-mono-tabular text-[11px] text-slate-400">
                  ({friends.length})
                </span>
                {Object.keys(unreadByFriend).length > 0 && (
                  <span className="ml-0.5 w-2 h-2 rounded-full bg-[#F46036]" aria-label="Okunmamış mesajlar var" />
                )}
              </button>
            </div>

            {!sidePanelOpen ? null : activeSideTab === 'history' ? (
              <div className="space-y-4">
                {!isSignedIn && (
                  <div className="rounded-xl bg-[#0F1115] border border-[#2EC4B6]/30 p-3 flex items-center justify-between gap-3">
                    <p className="text-xs text-slate-300 leading-snug">
                      Maç geçmişini ve uyum istatistiklerini bulutta saklamak için Google ile giriş yap.
                    </p>
                    <button
                      type="button"
                      onClick={onGoogleSignIn}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2EC4B6] hover:bg-[#26b0a3] text-[#0F1115] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Giriş Yap</span>
                    </button>
                  </div>
                )}

                {matchHistory.length > 0 ? (
                  <>
                    {/* General Compatibility Statistics */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-xl bg-[#0F1115] border border-white/8 p-2.5 text-center">
                        <div className="text-[11px] text-slate-400">Toplam Maç</div>
                        <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#F4F1EA]">
                          {harmonyStats.total}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#0F1115] border border-white/8 p-2.5 text-center">
                        <div className="text-[11px] text-slate-400">Ort. Uyum</div>
                        <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#2EC4B6]">
                          %{harmonyStats.avgHarmony}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#0F1115] border border-white/8 p-2.5 text-center">
                        <div className="text-[11px] text-slate-400">En Yüksek</div>
                        <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#F46036]">
                          %{harmonyStats.bestHarmony}
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 flex items-center justify-between px-0.5">
                      <span>Son eşleşmeler</span>
                      <span className="font-mono-tabular">
                        {harmonyStats.friendCount} karşılıklı arkadaşlık
                      </span>
                    </div>

                    {/* Recent Matches List */}
                    <ul className="divide-y divide-white/8 max-h-72 overflow-y-auto pr-1">
                      {matchHistory.map((m) => (
                        <li key={m.id} className="py-3 first:pt-0.5 last:pb-0 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <PlayerAvatar
                                avatar={m.opponentAvatar}
                                nickname={m.opponentNickname}
                                color={m.opponentAvatarColor}
                                className="w-7 h-7 rounded-md shrink-0"
                                textClassName="text-[11px]"
                              />
                              <span className="text-sm font-semibold text-slate-100 truncate">
                                {m.opponentNickname}
                              </span>
                              <GenderIcon gender={m.opponentGender} className="w-3.5 h-3.5 shrink-0" />
                              <span className="text-xs text-slate-400 truncate">{m.cityName}</span>
                            </div>

                            <span className="font-mono-tabular text-xs font-bold text-[#2EC4B6] shrink-0">
                              %{m.harmonyScore} uyum
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                            <span className="font-mono-tabular">
                              Skor: {m.yourScore} - {m.opponentScore} p
                            </span>
                            <span
                              className={`font-medium ${
                                m.outcome === 'friends' ? 'text-[#2EC4B6]' : 'text-slate-400'
                              }`}
                            >
                              {m.outcome === 'friends' ? 'Arkadaş Oldunuz' : 'Tamamlandı'}
                              {m.isPractice ? ' · Pratik' : ''}
                            </span>
                          </div>

                          {m.topCloserPrompt && m.topCloserDelta > 0 && (
                            <p className="text-[11px] text-slate-400 line-clamp-1">
                              Yakınlaştıran (+{m.topCloserDelta}): {m.topCloserPrompt}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="text-xs text-slate-400 leading-relaxed py-2">
                    Henüz tamamlanmış bir maçın yok. İlk maçını oynadığında uyum istatistiklerin ve geçmiş turların burada listelenecek.
                  </p>
                )}
              </div>
            ) : friends.length === 0 ? (
              <p className="text-xs text-slate-400 leading-relaxed py-2">
                Henüz karşılıklı onaylanmış bir arkadaşın yok. Bir maçı tamamlayıp uyum yakaladığında burada listelenecek.
              </p>
            ) : (
              <ul className="divide-y divide-white/8 max-h-72 overflow-y-auto pr-1">
                {friends.map((f) => (
                  <li key={f.id} className="py-3 first:pt-1 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <ProfileAvatarWithAura
                          nickname={f.nickname}
                          avatarColor={f.avatarColor}
                          avatar={f.avatar}
                          stats={{
                            matchCount: 1,
                            bestHarmony: f.harmonyScore,
                            avgHarmony: f.harmonyScore,
                            friendCount: 1,
                          }}
                          size="sm"
                        />
                        <span className="text-sm font-semibold text-slate-100">{f.nickname}</span>
                        {f.gender && <GenderIcon gender={f.gender} className="w-3.5 h-3.5" />}
                        {f.cityName && (
                          <span className="text-xs text-slate-400">{f.cityName}</span>
                        )}
                        <span className="text-xs text-slate-500 font-mono-tabular">Sv. {f.level}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-tabular text-xs font-bold text-[#2EC4B6]">
                          %{f.harmonyScore}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenChat(f.id)}
                          className="relative inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2EC4B6]/15 hover:bg-[#2EC4B6]/25 text-[#2EC4B6] text-xs font-semibold cursor-pointer"
                          aria-label={`${f.nickname} ile sohbet et`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Mesaj</span>
                          {unreadByFriend[f.id] && (
                            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#F46036] ring-2 ring-[#181B22]" aria-label="Okunmamış mesaj" />
                          )}
                        </button>
                      </div>
                    </div>
                    {lastMessageByFriend[f.id] ? (
                      <p
                        className={`mt-1.5 text-xs truncate ${
                          unreadByFriend[f.id] ? 'text-slate-100 font-medium' : 'text-slate-400'
                        }`}
                      >
                        {lastMessageByFriend[f.id]!.senderId === f.id ? '' : 'Sen: '}
                        {lastMessageByFriend[f.id]!.text}
                      </p>
                    ) : (
                      f.traits.length > 0 && (
                        <p className="mt-1.5 text-xs text-slate-400">{f.traits.join(' · ')}</p>
                      )
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right: meetup spots in your city, history & friends; "how it works" folded away */}
        <div className="md:col-span-5 space-y-4">
          <section className="bg-[#181B22] border border-white/8 rounded-2xl p-4">
            <CityMeetupMap
              city={profile.city}
              opponentName="Buluşma Önerileri"
              enableSpotSearch={true}
              autoSearch={true}
            />
          </section>

          <details className="group bg-[#181B22] border border-white/8 rounded-2xl px-5 py-3.5">
            <summary className="flex items-center justify-between cursor-pointer list-none text-sm font-semibold text-slate-300 hover:text-slate-100">
              <span>QLove nasıl çalışır?</span>
              <span className="text-slate-500 transition-transform group-open:rotate-180" aria-hidden="true">▾</span>
            </summary>
            <ol className="mt-3 space-y-2.5 text-xs text-slate-300">
              <li className="flex gap-2.5">
                <span className="font-mono-tabular font-bold text-[#F46036]">01</span>
                <span>Şehrindeki, seviyene yakın biriyle eşleşirsin; kimse yoksa arama yakın şehirlere genişler.</span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono-tabular font-bold text-[#F46036]">02</span>
                <span>10 soru, ilgi alanlarınızın kesişiminden ve şehrinden hazırlanır.</span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono-tabular font-bold text-[#F46036]">03</span>
                <span>İkiniz de onaylarsanız arkadaş olursunuz; sohbet ve buluşma önerileri açılır.</span>
              </li>
            </ol>
          </details>
        </div>
      </div>
    </div>
  );
};
