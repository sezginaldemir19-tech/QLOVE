import React, { useEffect, useRef, useState } from 'react';
import type { ChatMessage, MatchSummaryPayload, PlayerProfile } from '../shared/types';
import { CityMeetupMap } from './CityMapPicker';
import { harmonyTier, MatchResultHero } from './MatchResultHero';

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

  return (
    <div
      className={`max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 ${
        mode === 'DECISION' ? 'pb-32 sm:pb-8' : ''
      }`}
    >
      {/* Fun result card shaped by the harmony score */}
      <MatchResultHero profile={profile} opponent={opponent} summary={summary} />

      {/* Mutual Opt-in Decision */}
      {(mode === 'DECISION' || mode === 'DECISION_WAITING') && (
        <section className="bg-[#181B22] border border-white/8 rounded-2xl p-6 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
            {harmonyTier(summary.harmonyScore).decisionTitle}
          </h2>
          <p className="text-sm text-slate-400 max-w-lg mx-auto">
            Yalnızca ikiniz de onay verirseniz arkadaşlık kurulur ve sohbet açılır. Tek taraflı istekler karşıya gösterilmez.
          </p>

          {mode === 'DECISION_WAITING' ? (
            <div className="py-3 text-sm font-medium text-[#2EC4B6]">
              Seçimin iletildi. {opponent.nickname}’in kararı bekleniyor...
            </div>
          ) : (
            <>
              {/* Desktop: buttons in the card */}
              <div className="hidden sm:flex flex-row items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onDecide(true)}
                  className="px-7 py-3.5 rounded-xl bg-[#2EC4B6] hover:bg-[#26b0a3] text-[#0F1115] font-display font-bold text-base transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Arkadaş Olmak İstiyorum
                </button>
                <button
                  type="button"
                  onClick={() => onDecide(false)}
                  className="px-6 py-3.5 rounded-xl bg-[#0F1115] border border-white/12 hover:border-white/25 text-slate-300 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Teşekkürler, Geç
                </button>
              </div>

              {/* Phones: the decision stays pinned at the bottom while reading the result */}
              <div className="sm:hidden fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0F1115]/95 backdrop-blur px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onDecide(false)}
                    className="px-4 py-3.5 rounded-xl bg-[#181B22] border border-white/12 text-slate-300 font-medium text-sm cursor-pointer whitespace-nowrap"
                  >
                    Geç
                  </button>
                  <button
                    type="button"
                    onClick={() => onDecide(true)}
                    className="flex-1 py-3.5 rounded-xl bg-[#2EC4B6] text-[#0F1115] font-display font-bold text-base cursor-pointer whitespace-nowrap"
                  >
                    Arkadaş Olmak İstiyorum
                  </button>
                </div>
              </div>
            </>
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
