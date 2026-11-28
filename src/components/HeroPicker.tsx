import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Shuffle } from 'lucide-react';
import { parseAvatar, randomAvatar } from '../shared/avatar';
import { getHero, HEROES } from '../shared/heroes';
import { PlayerAvatar } from './PlayerAvatar';

interface HeroPickerProps {
  value: string | undefined;
  color: string;
  nickname: string;
  onChange: (avatar: string) => void;
}

// Pick your character: one row you swipe by finger (phones) or drag/scroll (desktop).
export const HeroPicker: React.FC<HeroPickerProps> = ({ value, color, nickname, onChange }) => {
  const selectedId = parseAvatar(value)?.heroId;
  const selected = selectedId ? getHero(selectedId) : undefined;
  const rowRef = useRef<HTMLDivElement | null>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const updateEdges = useCallback(() => {
    const el = rowRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  // Keep the chosen avatar in view (on open and after "Rastgele").
  useEffect(() => {
    const el = rowRef.current;
    const btn = el?.querySelector<HTMLElement>(`[data-hero="${selectedId}"]`);
    if (el && btn) {
      const target = btn.offsetLeft - el.clientWidth / 2 + btn.clientWidth / 2;
      el.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
    }
    updateEdges();
  }, [selectedId, updateEdges]);

  useEffect(() => {
    window.addEventListener('resize', updateEdges);
    return () => window.removeEventListener('resize', updateEdges);
  }, [updateEdges]);

  const scrollByPage = (dir: -1 | 1) => {
    const el = rowRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  // Desktop: drag with the mouse like on a phone. (Touch uses native swiping.)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !rowRef.current) return;
    drag.current = { x: e.clientX, left: rowRef.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = rowRef.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 5) d.moved = true;
    if (d.moved) el.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    suppressClick.current = Boolean(drag.current?.moved);
    drag.current = null;
  };

  // Desktop: a normal (vertical) mouse wheel scrolls the row sideways.
  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = rowRef.current;
    if (!el || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const atStart = el.scrollLeft <= 0 && e.deltaY < 0;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && e.deltaY > 0;
    if (atStart || atEnd) return; // let the page scroll
    el.scrollLeft += e.deltaY;
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-200">Avatar</span>
        <button
          type="button"
          onClick={() => onChange(randomAvatar())}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-100 cursor-pointer"
        >
          <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Rastgele</span>
        </button>
      </div>

      {selected && (
        <p className="text-xs text-slate-400">
          <span className="font-semibold text-slate-100">{selected.name}</span>
          <span> — {selected.tagline}</span>
        </p>
      )}

      <div className="relative">
        {/* One row, swiped sideways: keeps the page short */}
        <div
          ref={rowRef}
          onScroll={updateEdges}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          onWheel={onWheel}
          onClickCapture={(e) => {
            if (suppressClick.current) {
              e.stopPropagation();
              e.preventDefault();
              suppressClick.current = false;
            }
          }}
          className="qlove-hscroll -mx-1 flex gap-2 overflow-x-auto overscroll-x-contain px-1 py-1.5 snap-x snap-proximity select-none cursor-grab active:cursor-grabbing"
          role="listbox"
          aria-label="Avatar seç (yana kaydır)"
        >
          {HEROES.map((h) => {
            const active = h.id === selectedId;
            return (
              <button
                key={h.id}
                data-hero={h.id}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => onChange(`hero:${h.id}`)}
                aria-label={h.name}
                title={`${h.name} — ${h.tagline}`}
                className={`group shrink-0 snap-start rounded-xl p-1 cursor-pointer transition-colors ${
                  active ? 'bg-[#F46036]/15 ring-2 ring-[#F46036]' : 'hover:bg-white/5'
                }`}
              >
                <PlayerAvatar
                  avatar={`hero:${h.id}`}
                  nickname={nickname || h.name}
                  color={color}
                  className="w-14 h-14 rounded-lg transition-transform group-hover:scale-105 pointer-events-none"
                />
              </button>
            );
          })}
        </div>

        {/* Edge fades + arrows hint that the row scrolls */}
        {canLeft && (
          <>
            <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#181B22] to-transparent" />
            <button
              type="button"
              onClick={() => scrollByPage(-1)}
              className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#0F1115]/90 border border-white/15 text-slate-200 hidden sm:flex items-center justify-center cursor-pointer hover:border-white/40"
              aria-label="Önceki avatarlar"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </>
        )}
        {canRight && (
          <>
            <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#181B22] to-transparent" />
            <button
              type="button"
              onClick={() => scrollByPage(1)}
              className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#0F1115]/90 border border-white/15 text-slate-200 hidden sm:flex items-center justify-center cursor-pointer hover:border-white/40"
              aria-label="Sonraki avatarlar"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
      <p className="text-[11px] text-slate-500 sm:hidden">← Parmağınla yana kaydır →</p>
    </div>
  );
};
