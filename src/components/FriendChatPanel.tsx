import React, { useEffect, useRef, useState } from 'react';
import { Send, X } from 'lucide-react';
import type { ChatMessage } from '../shared/types';
import type { SavedFriend } from './LobbyView';
import { PlayerAvatar } from './PlayerAvatar';

interface FriendChatPanelProps {
  friend: SavedFriend;
  myId: string;
  messages: ChatMessage[] | undefined; // undefined = still loading
  error: string | null;
  onSend: (text: string) => void;
  onClose: () => void;
}

function formatTime(ms: number): string {
  const d = new Date(ms);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const time = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return sameDay ? time : `${d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} ${time}`;
}

// Chat with a friend after the match: opens from the friends list, history is kept on the server.
export const FriendChatPanel: React.FC<FriendChatPanelProps> = ({
  friend,
  myId,
  messages,
  error,
  onSend,
  onClose,
}) => {
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages?.length]);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = () => {
    const clean = text.trim();
    if (!clean) return;
    onSend(clean);
    setText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${friend.nickname} ile sohbet`}
    >
      <div
        className="w-full sm:max-w-md h-[85vh] sm:h-[600px] flex flex-col bg-[#181B22] border border-white/10 rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center gap-3 px-4 py-3 border-b border-white/8">
          <PlayerAvatar
            avatar={friend.avatar}
            nickname={friend.nickname}
            color={friend.avatarColor}
            className="w-10 h-10 rounded-xl shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-slate-100 truncate">{friend.nickname}</div>
            <div className="text-[11px] text-slate-400 truncate">
              %{friend.harmonyScore} uyum{friend.cityName ? ` · ${friend.cityName}` : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/5 cursor-pointer"
            aria-label="Sohbeti kapat"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-[#0F1115]">
          {messages === undefined ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">Yükleniyor...</div>
          ) : messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center text-xs text-slate-500 px-6">
              Henüz mesaj yok. İlk mesajı sen gönder!
            </div>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === myId;
              return (
                <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words ${
                      mine ? 'bg-[#F46036] text-white rounded-br-md' : 'bg-[#1E222B] text-slate-100 rounded-bl-md'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="mt-0.5 text-[10px] text-slate-500">{formatTime(m.sentAt)}</span>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {error && <p className="px-4 py-2 text-xs text-amber-300 border-t border-white/8">{error}</p>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex gap-2 p-3 border-t border-white/8"
        >
          <input
            ref={inputRef}
            type="text"
            maxLength={500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Mesajını yaz..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#0F1115] border border-white/12 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#2EC4B6]"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="px-4 rounded-xl bg-[#2EC4B6] hover:bg-[#26b0a3] text-[#0F1115] cursor-pointer disabled:opacity-40"
            aria-label="Gönder"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
};
