import React, { useMemo, useState } from 'react';
import { DEFAULT_CITY } from '../shared/questionBank';
import { CALIBRATION_QUESTIONS, INTERESTS } from '../shared/types';
import type { CityLocation, Gender, InterestId, PlayerProfile } from '../shared/types';
import { uiSound } from '../utils/sound';
import { CityMapPicker } from './CityMapPicker';
import { GenderIcon } from './GenderIcon';
import { InterestIcon } from './InterestIcon';
import { HERO_IMAGE_PATH, VisualFrame } from './VisualFrame';

interface ProfileSetupProps {
  initialProfile: PlayerProfile | null;
  onComplete: (profile: PlayerProfile) => void;
}

const AVATAR_COLORS = ['#F46036', '#2EC4B6', '#EAB308', '#EC4899', '#8B5CF6', '#3B82F6'];

export const ProfileSetup: React.FC<ProfileSetupProps> = ({ initialProfile, onComplete }) => {
  const [nickname, setNickname] = useState(initialProfile?.nickname ?? '');
  const [gender, setGender] = useState<Gender | null>(initialProfile?.gender ?? null);
  const [city, setCity] = useState<CityLocation>(initialProfile?.city ?? DEFAULT_CITY);
  const [selectedInterests, setSelectedInterests] = useState<InterestId[]>(
    initialProfile?.interests ?? ['cinema', 'music', 'science']
  );
  const [calAnswers, setCalAnswers] = useState<Record<string, string>>({
    'cal-1': 'b',
    'cal-2': 'a',
    'cal-3': 'a',
  });
  const [avatarColor, setAvatarColor] = useState(
    initialProfile?.avatarColor ?? AVATAR_COLORS[0]
  );
  const [error, setError] = useState<string | null>(null);

  const computedLevel = useMemo(() => {
    let totalWeight = 0;
    for (const q of CALIBRATION_QUESTIONS) {
      const pickedId = calAnswers[q.id];
      const opt = q.options.find((o) => o.id === pickedId);
      totalWeight += opt?.weight ?? 2;
    }
    const interestBonus = selectedInterests.length >= 4 ? 1 : 0;
    return Math.max(1, Math.min(10, totalWeight + interestBonus - 1));
  }, [calAnswers, selectedInterests.length]);

  const paceStyle = useMemo<PlayerProfile['paceStyle']>(() => {
    if (calAnswers['cal-1'] === 'a') return 'fast';
    if (calAnswers['cal-1'] === 'c') return 'thoughtful';
    return 'balanced';
  }, [calAnswers]);

  const toggleInterest = (id: InterestId) => {
    uiSound.playTap();
    setError(null);
    setSelectedInterests((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) {
          setError('En az 2 ilgi alanı seçili kalmalı.');
          return prev;
        }
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 5) {
        setError('En fazla 5 ilgi alanı seçebilirsin.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nickname.trim().replace(/\s+/g, ' ');
    if (clean.length < 2) {
      setError('En az 2 harfli bir takma ad yazmalısın.');
      return;
    }
    if (!gender) {
      setError('Eşleşme için Kadın veya Erkek seçmelisin.');
      return;
    }
    if (selectedInterests.length < 2) {
      setError('Eşleşme için en az 2 ilgi alanı seçmelisin.');
      return;
    }
    uiSound.playTap();
    onComplete({
      id: initialProfile?.id ?? `usr-${Math.random().toString(36).slice(2, 9)}`,
      nickname: clean.slice(0, 20),
      gender,
      city,
      avatarColor,
      interests: selectedInterests,
      level: computedLevel,
      paceStyle,
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch mb-8">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F4F1EA]">
            Şehrinde Yeni Bi İhtimal
          </h1>
          <p className="mt-2 text-base sm:text-lg font-medium text-[#2EC4B6]">
            oyna keşfet frekansını bul
          </p>
        </div>
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-white/10 bg-[#181B22]">
          <VisualFrame
            src={HERO_IMAGE_PATH}
            alt="QLove eğlenceli kadın erkek bilgi yarışması illüstrasyonu"
            className="w-full h-44 sm:h-48 lg:h-full"
          />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Nickname & Interests */}
        <div className="lg:col-span-7 space-y-7">
          <section className="bg-[#181B22] border border-white/8 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <label htmlFor="nickname-input" className="text-sm font-semibold text-slate-200">
                Takma Adın
              </label>
              <div className="flex items-center gap-2">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Profil rengi ${color}`}
                    onClick={() => {
                      uiSound.playTap();
                      setAvatarColor(color);
                    }}
                    className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${
                      avatarColor === color ? 'scale-115 ring-2 ring-white ring-offset-2 ring-offset-[#181B22]' : 'opacity-75 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
            <input
              id="nickname-input"
              type="text"
              maxLength={20}
              value={nickname}
              onChange={(e) => {
                setError(null);
                setNickname(e.target.value);
              }}
              placeholder="Örn. Arda, Zeynep, Kaan..."
              className="w-full px-4 py-3 rounded-xl bg-[#0F1115] border border-white/12 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#F46036] transition-colors"
            />

            <div className="mt-5">
              <div className="flex items-baseline justify-between mb-2.5">
                <span className="text-sm font-semibold text-slate-200">Cinsiyetin</span>
                <span className="text-xs text-slate-400">Eşleşmeler Kadın ↔ Erkek olarak yapılır</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    uiSound.playTap();
                    setError(null);
                    setGender('female');
                  }}
                  className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-2 ${
                    gender === 'female'
                      ? 'bg-[#F46036]/16 border-[#F46036] text-white'
                      : 'bg-[#0F1115] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <GenderIcon gender="female" className="w-4 h-4" />
                  <span>Kadın</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    uiSound.playTap();
                    setError(null);
                    setGender('male');
                  }}
                  className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-2 ${
                    gender === 'male'
                      ? 'bg-[#2EC4B6]/16 border-[#2EC4B6] text-white'
                      : 'bg-[#0F1115] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <GenderIcon gender="male" className="w-4 h-4" />
                  <span>Erkek</span>
                </button>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-white/8">
              <CityMapPicker
                selectedCity={city}
                onSelectCity={(nextCity) => {
                  uiSound.playTap();
                  setCity(nextCity);
                }}
              />
            </div>
          </section>

          <section className="bg-[#181B22] border border-white/8 rounded-2xl p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-4 mb-4">
              <h2 className="text-sm font-semibold text-slate-200">İlgi Alanların</h2>
              <span className="text-xs text-slate-400 font-mono-tabular">
                {selectedInterests.length}/5 seçili (min. 2)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {INTERESTS.map((item) => {
                const active = selectedInterests.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleInterest(item.id)}
                    className={`text-left p-3.5 rounded-xl border transition-all duration-150 cursor-pointer ${
                      active
                        ? 'bg-[#F46036]/14 border-[#F46036] text-[#F4F1EA]'
                        : 'bg-[#0F1115] border-white/8 text-slate-300 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold">
                        <InterestIcon
                          interest={item.id}
                          className={`w-4 h-4 ${active ? 'text-[#F46036]' : 'text-slate-400'}`}
                        />
                        <span>{item.label}</span>
                      </span>
                      <span
                        className={`text-xs font-mono-tabular ${
                          active ? 'text-[#F46036]' : 'text-slate-500'
                        }`}
                      >
                        {active ? 'Seçili' : '+'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400 line-clamp-1">{item.tagline}</p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Quick Calibration & Summary */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-[#181B22] border border-white/8 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-200">Hızlı Seviye Ayarı</h2>
              <span className="font-mono-tabular text-sm font-bold text-[#2EC4B6]">
                Sv. {computedLevel} / 10
              </span>
            </div>

            {CALIBRATION_QUESTIONS.map((cq, idx) => (
              <div key={cq.id} className="space-y-2">
                <p className="text-xs font-medium text-slate-300">
                  {idx + 1}. {cq.prompt}
                </p>
                <div className="space-y-1.5">
                  {cq.options.map((opt) => {
                    const checked = calAnswers[cq.id] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          uiSound.playTap();
                          setCalAnswers((prev) => ({ ...prev, [cq.id]: opt.id }));
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#2EC4B6]/14 border-[#2EC4B6] text-slate-100'
                            : 'bg-[#0F1115] border-white/8 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.text}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>

          {error && (
            <div className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-2.5">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 px-6 rounded-xl bg-[#F46036] hover:bg-[#e5532b] active:scale-[0.99] text-white font-display font-bold text-base tracking-wide transition-all cursor-pointer"
          >
            MATCH
          </button>
        </div>
      </form>
    </div>
  );
};
