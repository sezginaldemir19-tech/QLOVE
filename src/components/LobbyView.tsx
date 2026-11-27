import React, { useMemo, useState } from 'react';
import { History, LogIn, MapPin, Users } from 'lucide-react';
import { getInterestLabel } from '../shared/questionBank';
import type { Gender, InterestId, MatchHistoryEntry, PlayerProfile } from '../shared/types';
import { CityMeetupMap } from './CityMapPicker';
import { GenderIcon } from './GenderIcon';
import { InterestIcon } from './InterestIcon';
import {
  computeProfileAura,
  ProfileAvatarWithAura,
  ProfileBadgesStrip,
} from './ProfileBadgeFrame';
import { HERO_IMAGE_PATH, VisualFrame } from './VisualFrame';

export interface SavedFriend {
  id: string;
  nickname: string;
  gender?: Gender;
  cityName?: string;
  avatarColor: string;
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
  createdRoomCode: string | null;
  roomError: string | null;
  friends: SavedFriend[];
  matchHistory: MatchHistoryEntry[];
  isSignedIn: boolean;
  onGoogleSignIn: () => void;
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
  createdRoomCode,
  roomError,
  friends,
  matchHistory,
  isSignedIn,
  onGoogleSignIn,
  onEditProfile,
  onJoinQueue,
  onCancelQueue,
  onStartPractice,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [roomInput, setRoomInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeSideTab, setActiveSideTab] = useState<'history' | 'friends'>('history');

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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Player Card & Matchmaking Actions */}
        <div className="lg:col-span-7 space-y-6">
          <section
            className={`qlove-aura-frame ${profileAura.frameClass} ${profileAura.glowClass} bg-[#181B22] rounded-2xl p-6`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <ProfileAvatarWithAura
                  nickname={profile.nickname}
                  avatarColor={profile.avatarColor}
                  stats={profile.stats}
                  size="lg"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display text-2xl font-bold text-[#F4F1EA]">
                      {profile.nickname}
                    </h1>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5 text-sm text-slate-300">
                      <GenderIcon gender={profile.gender} className="w-4 h-4" />
                      <span>{profile.gender === 'female' ? 'Kadın' : 'Erkek'}</span>
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-sm text-slate-200 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-[#2EC4B6]" aria-hidden="true" />
                      <span>{profile.city.name}</span>
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-sm font-bold text-[#2EC4B6]">
                      Sv. {profile.level}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-400">
                    {profile.interests.map((id) => (
                      <span key={id} className="inline-flex items-center gap-1.5">
                        <InterestIcon interest={id} className="w-3.5 h-3.5 text-[#F46036]" />
                        <span>{getInterestLabel(id)}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onEditProfile}
                className="text-xs font-medium text-slate-400 hover:text-slate-100 underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
              >
                Düzenle
              </button>
            </div>

            <div className="mt-5 pt-4 border-t border-white/8">
              <ProfileBadgesStrip stats={profile.stats} />
            </div>

            <div className="mt-4 pt-4 border-t border-white/8 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="font-mono-tabular text-slate-200 font-semibold">{onlineCount}</span>
                <span>çevrimiçi</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="font-mono-tabular text-slate-200 font-semibold">{queueCount}</span>
                <span>eşleşme bekliyor</span>
              </div>
              <span>
                {profile.city.name} şehrindeki {profile.gender === 'female' ? 'Erkek' : 'Kadın'} oyuncular arasından seçilir
              </span>
            </div>
          </section>

          {/* Primary Matchmaking Card */}
          <section className="bg-[#181B22] border border-white/8 rounded-2xl overflow-hidden">
            <div className="relative h-32 sm:h-36 w-full">
              <VisualFrame
                src={HERO_IMAGE_PATH}
                alt="QLove canlı eşleşme düellosu görseli"
                className="w-full h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#181B22] via-[#181B22]/45 to-transparent" />
              <div className="absolute bottom-3 left-6 right-6">
                <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
                  {profile.city.name} Canlı Eşleşmesi
                </h2>
              </div>
            </div>
            <div className="p-6 pt-3 space-y-5">
              <p className="text-sm text-slate-300">
                {profile.city.name} havuzundan seviyene ve ilgi alanlarına en yakın kişiyle 10 soruluk yarışmaya gir. İlk 3 soru 10 saniye, kalan 7 soru Google Arama ve ilgi kesişimleriyle zenginleştirilmiş 20 saniyelik turlardır.
              </p>

            {!isSearching ? (
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={onJoinQueue}
                  className="flex-1 py-3.5 px-6 rounded-xl bg-[#F46036] hover:bg-[#e5532b] text-white font-display font-bold text-base tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  MATCH
                </button>
                <button
                  type="button"
                  onClick={onStartPractice}
                  className="py-3.5 px-5 rounded-xl bg-[#0F1115] border border-white/12 hover:border-white/25 text-slate-200 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Pratik Başlat
                </button>
              </div>
            ) : (
              <div className="bg-[#0F1115] border border-[#F46036]/40 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-amber-200">
                    {waitingMessage ?? 'Eşleşme aranıyor...'}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    İkinci bir tarayıcı sekmesi açarak iki gerçek kullanıcıyı eşleştirebilir veya bekleyebilirsin.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onStartPractice}
                    className="py-2 px-3.5 rounded-lg bg-[#2EC4B6] text-[#0F1115] font-semibold text-xs cursor-pointer whitespace-nowrap"
                  >
                    Hemen Pratik Başlat
                  </button>
                  <button
                    type="button"
                    onClick={onCancelQueue}
                    className="py-2 px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    İptal
                  </button>
                </div>
              </div>
            )}

            {/* Direct Room Invite / Join */}
            <div className="pt-5 border-t border-white/8 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-slate-300">
                  Arkadaşınla Özel Oda
                </span>
                {!createdRoomCode && (
                  <button
                    type="button"
                    onClick={onCreateRoom}
                    className="text-xs font-semibold text-[#2EC4B6] hover:underline underline-offset-4 cursor-pointer"
                  >
                    Oda Kodu Oluştur
                  </button>
                )}
              </div>

              {createdRoomCode ? (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0F1115] border border-[#2EC4B6]/40 rounded-xl px-4 py-3">
                  <div>
                    <span className="text-xs text-slate-400">Oda Kodu: </span>
                    <span className="font-mono-tabular text-base font-bold text-[#2EC4B6] tracking-wider">
                      {createdRoomCode}
                    </span>
                    <span className="ml-2 text-xs text-slate-400">· İkinci oyuncunun katılması bekleniyor</span>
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
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (roomInput.trim()) onJoinRoom(roomInput.trim());
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    maxLength={8}
                    value={roomInput}
                    onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                    placeholder="Oda kodu gir (örn. K7M2P)"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0F1115] border border-white/10 text-sm font-mono-tabular text-slate-100 placeholder:text-slate-500 placeholder:font-sans focus:outline-none focus:border-[#2EC4B6]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Odaya Katıl
                  </button>
                </form>
              )}

              {roomError && (
                <p className="text-xs text-rose-400">{roomError}</p>
              )}
            </div>
            </div>
          </section>
        </div>

        {/* Right: City Map Preview, How it works & Friends List */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-[#181B22] border border-white/8 rounded-2xl p-5">
            <CityMeetupMap
              city={profile.city}
              opponentName="Buluşma Önerileri"
              enableSpotSearch={true}
              autoSearch={true}
            />
          </section>

          <section className="bg-[#181B22] border border-white/8 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-slate-200">QLove Nasıl Çalışır?</h2>
            <ol className="space-y-3 text-sm text-slate-300">
              <li className="flex gap-3">
                <span className="font-mono-tabular text-xs font-bold text-[#F46036] pt-0.5">01</span>
                <span>Sistem seni aynı şehirdeki, bilgi seviyesi sana en yakın karşı cins oyuncuyla eşleştirir.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono-tabular text-xs font-bold text-[#F46036] pt-0.5">02</span>
                <span>Sorular ilgi alanlarınızın kesişimi ve Google Arama verileriyle her maçta yeniden hazırlanır.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono-tabular text-xs font-bold text-[#F46036] pt-0.5">03</span>
                <span>Finalde uyum oranını görürsünüz. İkiniz de onaylarsanız sohbet ve şehir buluşma haritası açılır.</span>
              </li>
            </ol>
          </section>

          <section className="bg-[#181B22] border border-white/8 rounded-2xl p-5 sm:p-6">
            {/* Compact Tab Bar: Maç Geçmişi / Arkadaşlarım */}
            <div className="flex items-center gap-2 p-1 rounded-xl bg-[#0F1115] border border-white/8 mb-4">
              <button
                type="button"
                onClick={() => setActiveSideTab('history')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeSideTab === 'history'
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
                onClick={() => setActiveSideTab('friends')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeSideTab === 'friends'
                    ? 'bg-[#181B22] text-[#F4F1EA] border border-white/10'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-[#F46036]" aria-hidden="true" />
                <span>Arkadaşlarım</span>
                <span className="font-mono-tabular text-[11px] text-slate-400">
                  ({friends.length})
                </span>
              </button>
            </div>

            {activeSideTab === 'history' ? (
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
                              <span
                                className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                                style={{ backgroundColor: m.opponentAvatarColor }}
                              >
                                {m.opponentNickname.charAt(0).toUpperCase()}
                              </span>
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
                      <span className="font-mono-tabular text-xs font-bold text-[#2EC4B6]">
                        %{f.harmonyScore} uyum
                      </span>
                    </div>
                    {f.traits.length > 0 && (
                      <p className="mt-1.5 text-xs text-slate-400">
                        {f.traits.join(' · ')}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
