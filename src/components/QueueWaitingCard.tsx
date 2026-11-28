import React, { useEffect, useState } from 'react';
import { Bot, X } from 'lucide-react';

export interface QueueInfo {
  startedAt: number;
  radiusKm: number; // 0 = same city only
  suggestPractice: boolean;
}

// Mirrors the server's widening search (server.ts SEARCH_TIERS).
const MAX_RADIUS_KM = 1000;
const STEPS_KM = [0, 150, 400, 1000];

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

interface QueueWaitingCardProps {
  cityName: string;
  message: string | null; // kept for API compatibility; the card shows a shorter status
  queueInfo: QueueInfo | null;
  onStartPractice: () => void;
  onCancel: () => void;
}

// Compact "searching" state: one status line, a thin progress bar, two small actions.
export const QueueWaitingCard: React.FC<QueueWaitingCardProps> = ({
  cityName,
  queueInfo,
  onStartPractice,
  onCancel,
}) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsed = Math.max(0, Math.round((now - (queueInfo?.startedAt ?? now)) / 1000));
  const radius = queueInfo?.radiusKm ?? 0;
  const stepIndex = STEPS_KM.reduce((acc, km, i) => (radius >= km ? i : acc), 0);
  const progress = ((stepIndex + 1) / STEPS_KM.length) * 100;
  const where = radius === 0 ? cityName : `${cityName} + ${radius} km`;
  const suggestPractice = Boolean(queueInfo?.suggestPractice);

  return (
    <div className="rounded-xl border border-[#F46036]/40 bg-[#0F1115] px-4 py-3 space-y-2.5">
      <div className="flex items-center gap-3">
        <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <span className="absolute inset-0 rounded-full bg-[#F46036] opacity-70 motion-safe:animate-ping" />
          <span className="relative h-2.5 w-2.5 rounded-full bg-[#F46036]" />
        </span>
        <span className="flex-1 min-w-0 truncate text-sm font-semibold text-slate-100">
          Eşleşme aranıyor · <span className="font-normal text-slate-400">{where}</span>
        </span>
        <span className="font-mono-tabular text-xs text-slate-400">{formatElapsed(elapsed)}</span>
      </div>

      <div className="h-1 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
        <div
          className="h-full rounded-full bg-[#F46036] transition-[width] duration-700"
          style={{ width: `${Math.min(100, progress)}%` }}
          title={`Arama alanı: en fazla ${MAX_RADIUS_KM} km`}
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500">
          {suggestPractice ? 'Çevrende kimse yok gibi.' : 'Beklerken alan genişler.'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onStartPractice}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              suggestPractice
                ? 'bg-[#2EC4B6] text-[#0F1115]'
                : 'text-[#2EC4B6] hover:bg-[#2EC4B6]/10'
            }`}
          >
            <Bot className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Bot ile oyna</span>
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>İptal</span>
          </button>
        </div>
      </div>
    </div>
  );
};
