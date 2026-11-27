import React, { useEffect, useRef, useState } from 'react';
import { getInterestLabel } from '../shared/questionBank';
import type { ChatMessage, MatchSummaryPayload, PlayerProfile } from '../shared/types';
import { CityMeetupMap } from './CityMapPicker';
import { GenderIcon } from './GenderIcon';
import { HarmonyChart } from './HarmonyChart';
import { InterestIcon } from './InterestIcon';
import {
  computeProfileAura,
  ProfileAvatarWithAura,
  ProfileBadgesStrip,
} from './ProfileBadgeFrame';

interface DecisionAndChatProps {
  profile: PlayerProfile;
  opponent: PlayerProfile;
  mode: 'DECISION' | 'DECISION_WAITING' | 'FRIENDS' | 'CLOSED';
  summary: MatchSummaryPayload;
  icebreakers: string[];
  messages: ChatMessage[];
  closedReason: string | null;
  onDecide: (accept: boolean) => void;
  onSendChat: (text: string) => void;
  onBackToLobby: () => void;
}

export const DecisionAndChat: React.FC<DecisionAndChatProps> = ({
  profile,
  opponent,
  mode,
  summary,
  icebreakers,
  messages,
  closedReason,
  onDecide,
  onSendChat,
  onBackToLobby,
}) => {
  const [chatInput, setChatInput] = useState('');
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const submitMessage = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    onSendChat(clean);
    setChatInput('');
  };

  const matchAura = computeProfileAura({
    matchCount: Math.max(1, profile.stats?.matchCount ?? 1),
    bestHarmony: summary.harmonyScore,
    avgHarmony: summary.harmonyScore,
    friendCount: mode === 'FRIENDS' ? 1 : 0,
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Summary Header Card */}
      <section
        className={`qlove-aura-frame ${matchAura.frameClass} ${matchAura.glowClass} bg-[#181B22] rounded-2xl p-6 sm:p-7`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/8">
          <div className="flex items-center gap-4">
            <ProfileAvatarWithAura
              nickname={opponent.nickname}
              avatarColor={opponent.avatarColor}
              stats={opponent.stats}
              size="lg"
            />
            <div>
              <div className="text-xs font-medium text-[#2EC4B6]">
                Yarışma Tamamlandı · {matchAura.label}
              </div>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#F4F1EA] flex flex-wrap items-center gap-2">
                <GenderIcon gender={opponent.gender} className="w-5 h-5" />
                <span>{opponent.nickname} ile %{summary.harmonyScore} Uyum</span>
              </h1>
              <div className="mt-1">
                <ProfileBadgesStrip stats={opponent.stats} compact />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5 font-mono-tabular">
            <div className="text-right">
              <div className="text-xs text-slate-400 inline-flex items-center justify-end gap-1">
                <GenderIcon gender={profile.gender} className="w-3 h-3" />
                <span>{profile.nickname}</span>
              </div>
              <div className="text-lg font-bold text-[#F46036]">{summary.yourScore} p</div>
            </div>
            <span className="text-slate-600" aria-hidden="true">/</span>
            <div className="text-left">
              <div className="text-xs text-slate-400 inline-flex items-center gap-1">
                <GenderIcon gender={opponent.gender} className="w-3 h-3" />
                <span>{opponent.nickname}</span>
              </div>
              <div className="text-lg font-bold text-[#2EC4B6]">{summary.opponentScore} p</div>
            </div>
          </div>
        </div>

        {/* Discovered traits from disguised quiz questions */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <h2 className="text-xs font-semibold text-slate-400 mb-2.5">
              Cevaplarından Yakalanan Özellikler
            </h2>
            <ul className="space-y-2 text-sm text-slate-200">
              {summary.discoveredTraits.length > 0 ? (
                summary.discoveredTraits.map((trait, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#2EC4B6] font-bold" aria-hidden="true">·</span>
                    <span>{trait}</span>
                  </li>
                ))
              ) : (
                <li className="text-slate-400">Hızlı kararlar ve meraklı bir profil.</li>
              )}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-slate-400 mb-2.5">
              İlgi Alanı Kesişimi
            </h2>
            {summary.sharedInterests.length > 0 ? (
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-200">
                {summary.sharedInterests.map((id) => (
                  <span key={id} className="inline-flex items-center gap-1.5">
                    <InterestIcon interest={id} className="w-4 h-4 text-[#F46036]" />
                    <span>{getInterestLabel(id)}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-200">
                {opponent.nickname} özellikle{' '}
                {opponent.interests
                  .slice(0, 2)
                  .map((id) => getInterestLabel(id))
                  .join(' ve ')}{' '}
                ile ilgileniyor.
              </p>
            )}
          </div>
        </div>

        <div className="mt-5">
          <HarmonyChart
            initialHarmony={summary.initialHarmony ?? 50}
            history={summary.harmonyHistory ?? []}
          />
        </div>
      </section>

      {/* Mutual Opt-in Decision */}
      {(mode === 'DECISION' || mode === 'DECISION_WAITING') && (
        <section className="bg-[#181B22] border border-white/8 rounded-2xl p-6 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
            Kafa yapınız uydu mu? Arkadaş olmak ister misin?
          </h2>
          <p className="text-sm text-slate-400 max-w-lg mx-auto">
            Yalnızca ikiniz de onay verirseniz arkadaşlık kurulur ve sohbet açılır. Tek taraflı istekler karşıya gösterilmez.
          </p>

          {mode === 'DECISION_WAITING' ? (
            <div className="py-3 text-sm font-medium text-[#2EC4B6]">
              Seçimin iletildi. {opponent.nickname}’in kararı bekleniyor...
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onDecide(true)}
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#2EC4B6] hover:bg-[#26b0a3] text-[#0F1115] font-display font-bold text-base transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Arkadaş Olmak İstiyorum
              </button>
              <button
                type="button"
                onClick={() => onDecide(false)}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#0F1115] border border-white/12 hover:border-white/25 text-slate-300 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Teşekkürler, Geç
              </button>
            </div>
          )}
        </section>
      )}

      {/* Closed without friendship */}
      {mode === 'CLOSED' && (
        <section className="bg-[#181B22] border border-white/8 rounded-2xl p-6 text-center space-y-4">
          <p className="text-sm text-slate-300">
            {closedReason ?? 'Bu eşleşme tamamlandı.'}
          </p>
          <button
            type="button"
            onClick={onBackToLobby}
            className="px-7 py-3 rounded-xl bg-[#F46036] hover:bg-[#e5532b] text-white font-display font-bold text-sm tracking-wide transition-colors cursor-pointer"
          >
            MATCH
          </button>
        </section>
      )}

      {/* Friends Connected + Live WebSocket Chat */}
      {mode === 'FRIENDS' && (
        <section className="bg-[#181B22] border border-[#2EC4B6]/40 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#2EC4B6]">
                Artık Arkadaşsınız!
              </h2>
              <p className="text-xs text-slate-400">
                İkiniz de onay verdiniz · {opponent.nickname} arkadaş listene eklendi
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToLobby}
              className="px-5 py-2 rounded-xl bg-[#F46036] hover:bg-[#e5532b] font-display font-bold text-xs tracking-wide text-white cursor-pointer whitespace-nowrap"
            >
              MATCH
            </button>
          </div>

          <CityMeetupMap
            city={profile.city}
            opponentName={opponent.nickname}
            enableSpotSearch={true}
            autoSearch={true}
          />

          {/* Quick Icebreakers */}
          {icebreakers.length > 0 && messages.length < 3 && (
            <div className="space-y-1.5">
              <div className="text-xs text-slate-400">Hızlı sohbet başlatıcılar:</div>
              <div className="flex flex-wrap gap-2">
                {icebreakers.map((line, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => submitMessage(line)}
                    className="text-left text-xs px-3 py-2 rounded-lg bg-[#0F1115] border border-white/10 hover:border-[#2EC4B6]/60 text-slate-200 transition-colors cursor-pointer"
                  >
                    {line}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Chat Feed */}
          <div className="bg-[#0F1115] border border-white/8 rounded-xl p-4 h-60 overflow-y-auto space-y-3">
            {messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                İlk mesajı göndererek sohbeti başlat.
              </div>
            ) : (
              messages.map((m) => {
                const isMine = m.senderId !== opponent.id;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[11px] text-slate-500 mb-0.5">{m.senderName}</span>
                    <div
                      className={`max-w-[82%] px-3.5 py-2 rounded-xl text-sm ${
                        isMine
                          ? 'bg-[#F46036] text-white'
                          : 'bg-[#1E222B] text-slate-100'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={feedEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitMessage(chatInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              maxLength={280}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`${opponent.nickname} ile sohbete başla...`}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#0F1115] border border-white/12 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#2EC4B6]"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#2EC4B6] hover:bg-[#26b0a3] text-[#0F1115] font-semibold text-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              Gönder
            </button>
          </form>
        </section>
      )}
    </div>
  );
};
