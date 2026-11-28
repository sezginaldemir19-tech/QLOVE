import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, MapPin } from 'lucide-react';
import { DEFAULT_CITY } from '../shared/questionBank';
import { CALIBRATION_QUESTIONS, INTERESTS } from '../shared/types';
import type { CityLocation, Gender, InterestId, PlayerProfile } from '../shared/types';
import { uiSound } from '../utils/sound';
import { CityMapPicker } from './CityMapPicker';
import { GenderIcon } from './GenderIcon';
import { InterestIcon } from './InterestIcon';
import { CityBackdrop, pickCityImage, useCityVibe } from './CityHero';
import { HeroPicker } from './HeroPicker';
import { PlayerAvatar } from './PlayerAvatar';
import { randomAvatar, sanitizeAvatar } from '../shared/avatar';

interface ProfileSetupProps {
  initialProfile: PlayerProfile | null;
  onComplete: (profile: PlayerProfile) => void;
}

const AVATAR_COLORS = ['#F46036', '#2EC4B6', '#EAB308', '#EC4899', '#8B5CF6', '#3B82F6'];

const STEPS = [
  { id: 'you', title: 'Sen ve şehrin', subtitle: 'Seni şehrindeki oyuncularla eşleştireceğiz' },
  { id: 'interests', title: 'İlgi alanların', subtitle: 'Sorular bunlara göre hazırlanır (2–5 seç)' },
] as const;

// Step-by-step profile setup: one small decision per screen instead of one long form.
export const ProfileSetup: React.FC<ProfileSetupProps> = ({ initialProfile, onComplete }) => {
  const isEditing = Boolean(initialProfile);
  const [step, setStep] = useState(0);
  const [nickname, setNickname] = useState(initialProfile?.nickname ?? '');
  const [gender, setGender] = useState<Gender | null>(initialProfile?.gender ?? null);
  const [city, setCity] = useState<CityLocation>(initialProfile?.city ?? DEFAULT_CITY);
  const [selectedInterests, setSelectedInterests] = useState<InterestId[]>(
    initialProfile?.interests ?? ['cinema', 'music', 'food']
  );
  const [calAnswers, setCalAnswers] = useState<Record<string, string>>({
    'cal-1': 'b',
    'cal-2': 'a',
    'cal-3': 'a',
  });
  const [avatarColor, setAvatarColor] = useState(initialProfile?.avatarColor ?? AVATAR_COLORS[0]);
  // Everyone gets a character; new players start with a random one they can change.
  const [avatar, setAvatar] = useState<string>(() => sanitizeAvatar(initialProfile?.avatar) ?? randomAvatar());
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

  // Returns an error message for the given step, or null if it is complete.
  const validateStep = (s: number): string | null => {
    if (s === 0) {
      if (nickname.trim().replace(/\s+/g, ' ').length < 2) return 'En az 2 harfli bir takma ad yazmalısın.';
      if (!gender) return 'Eşleşme için Kadın veya Erkek seçmelisin.';
    }
    if (s === 1 && selectedInterests.length < 2) return 'Eşleşme için en az 2 ilgi alanı seçmelisin.';
    return null;
  };

  const finish = () => {
    for (let s = 0; s < STEPS.length; s++) {
      const problem = validateStep(s);
      if (problem) {
        setStep(s);
        setError(problem);
        return;
      }
    }
    uiSound.playTap();
    onComplete({
      id: initialProfile?.id ?? `usr-${Math.random().toString(36).slice(2, 9)}`,
      nickname: nickname.trim().replace(/\s+/g, ' ').slice(0, 20),
      gender: gender!,
      city,
      avatarColor,
      avatar,
      interests: selectedInterests,
      // Level questions were removed from setup; keep an existing level, else derive defaults.
      level: initialProfile?.level ?? computedLevel,
      paceStyle: initialProfile?.paceStyle ?? paceStyle,
    });
  };

  const next = () => {
    const problem = validateStep(step);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    uiSound.playTap();
    if (step === STEPS.length - 1) finish();
    else setStep(step + 1);
  };

  const back = () => {
    setError(null);
    uiSound.playTap();
    setStep(Math.max(0, step - 1));
  };

  const goTo = (s: number) => {
    // Jumping forward only past completed steps; editing players can jump anywhere valid.
    for (let i = 0; i < s; i++) {
      const problem = validateStep(i);
      if (problem) {
        setStep(i);
        setError(problem);
        return;
      }
    }
    setError(null);
    setStep(s);
  };

  const isLast = step === STEPS.length - 1;

  // City photo + its own line for this step (night / street shots differ per step)
  const cityVibe = useCityVibe(city.name);
  const stepImage = pickCityImage(cityVibe, step + 1);
  const stepLine = cityVibe ? (stepImage?.line ?? cityVibe.tagline) : null;

  return (
    <>
    {/* The city's photo fills the whole screen behind the form (a different one per step) */}
    <CityBackdrop imageUrl={stepImage?.url ?? null} dim={0.55} />
    <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
      {/* Title sits on the photo itself, like the match screen — no separate card */}
      <header className="mb-4 sm:mb-5 pt-0 sm:pt-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#2EC4B6]">
          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Canlı Eşleşme</span>
        </div>
        <h1 className="mt-1.5 font-display text-3xl sm:text-5xl font-extrabold text-[#F4F1EA] drop-shadow-[0_2px_16px_rgba(0,0,0,0.7)]">
          {city.name}
        </h1>
        {stepLine && (
          <p
            key={stepLine}
            className="qlove-fade-up mt-2 max-w-2xl text-base sm:text-lg italic text-slate-100/90 drop-shadow-[0_1px_10px_rgba(0,0,0,0.8)]"
          >
            “{stepLine}”
          </p>
        )}
        {stepImage?.creditUrl && (
          <a
            href={stepImage.creditUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-[10px] text-slate-300/60 hover:text-slate-100"
          >
            Fotoğraf: {stepImage.credit}
          </a>
        )}
      </header>

      {/* Progress */}
      <nav aria-label="Profil adımları" className="mb-3">
        <ol className="grid grid-cols-2 gap-2">
          {STEPS.map((s, i) => {
            const done = i < step;
            const active = i === step;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  className="w-full text-left cursor-pointer group"
                  aria-current={active ? 'step' : undefined}
                >
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      active ? 'bg-[#F46036]' : done ? 'bg-[#F46036]/60' : 'bg-white/10 group-hover:bg-white/20'
                    }`}
                  />
                  <div
                    className={`mt-1.5 text-[11px] font-medium truncate ${
                      active ? 'text-slate-100' : 'text-slate-500'
                    }`}
                  >
                    {done ? '✓ ' : ''}
                    {s.title}
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          next();
        }}
      >
        <section
          key={step}
          className="qlove-fade-up bg-[#181B22]/70 backdrop-blur-md border border-white/10 shadow-2xl shadow-black/40 rounded-2xl p-5 sm:p-6"
        >
          <div className="mb-5">
            <div className="text-xs font-mono-tabular text-slate-500">
              Adım {step + 1} / {STEPS.length}
            </div>
            <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-[#F4F1EA]">
              {STEPS[step].title}
            </h2>
            <p className="text-sm text-slate-400">{STEPS[step].subtitle}</p>
          </div>

          {/* Step 1: nickname, color, gender */}
          {step === 0 && (
            // "You" on the left, "your city" on the right (stacked on phones)
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            <div className="space-y-5 min-w-0">
              <div className="flex items-center gap-4">
                <PlayerAvatar
                  avatar={avatar}
                  nickname={nickname}
                  color={avatarColor}
                  className="w-20 h-20 rounded-2xl shrink-0 shadow-lg shadow-black/30"
                  textClassName="text-2xl"
                />
                <div className="flex-1 min-w-0">
                  <label htmlFor="nickname-input" className="sr-only">
                    Takma adın
                  </label>
                  <input
                    id="nickname-input"
                    type="text"
                    maxLength={20}
                    autoFocus
                    autoComplete="nickname"
                    value={nickname}
                    onChange={(e) => {
                      setError(null);
                      setNickname(e.target.value);
                    }}
                    placeholder="Takma adın (örn. Arda, Zeynep)"
                    className="w-full px-4 py-3 rounded-xl bg-[#0F1115] border border-white/12 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#F46036] transition-colors"
                  />
                  <div className="mt-2.5 flex items-center gap-2">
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
                          avatarColor === color
                            ? 'scale-115 ring-2 ring-white ring-offset-2 ring-offset-[#181B22]'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <HeroPicker
                value={avatar}
                color={avatarColor}
                nickname={nickname}
                onChange={(next) => {
                  uiSound.playTap();
                  setAvatar(next);
                }}
              />

              <div>
                <div className="flex items-baseline justify-between mb-2.5">
                  <span className="text-sm font-semibold text-slate-200">Cinsiyetin</span>
                  <span className="text-xs text-slate-400">Eşleşmeler Kadın ↔ Erkek olarak yapılır</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {(['female', 'male'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        uiSound.playTap();
                        setError(null);
                        setGender(g);
                      }}
                      className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-2 ${
                        gender === g
                          ? g === 'female'
                            ? 'bg-[#F46036]/16 border-[#F46036] text-white'
                            : 'bg-[#2EC4B6]/16 border-[#2EC4B6] text-white'
                          : 'bg-[#0F1115] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <GenderIcon gender={g} className="w-4 h-4" />
                      <span>{g === 'female' ? 'Kadın' : 'Erkek'}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

              <div className="min-w-0 pt-5 border-t border-white/8 md:pt-0 md:border-t-0 md:pl-8 md:border-l">
                <CityMapPicker
                  selectedCity={city}
                  onSelectCity={(nextCity) => {
                    uiSound.playTap();
                    setCity(nextCity);
                  }}
                  // First-time players: preselect their real city from device location
                  autoLocate={!initialProfile}
                />
              </div>
            </div>
          )}

          {/* Step 2: interests */}
          {step === 1 && (
            <div>
              {/* Pick counter: five slots that fill up, green once the minimum of two is reached */}
              <div className="mb-4 flex items-center justify-end">
                <div className="flex items-center gap-2" aria-live="polite">
                  <div className="flex gap-1" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <span
                        key={i}
                        className={`h-1.5 w-5 rounded-full transition-colors duration-200 ${
                          i < selectedInterests.length
                            ? selectedInterests.length >= 2
                              ? 'bg-[#2EC4B6]'
                              : 'bg-[#F46036]'
                            : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-300">
                    {selectedInterests.length}/5
                    {selectedInterests.length < 2 && <span className="text-slate-400"> · en az 2</span>}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
                {INTERESTS.map((item) => {
                  const active = selectedInterests.includes(item.id);
                  const full = !active && selectedInterests.length >= 5;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleInterest(item.id)}
                      aria-pressed={active}
                      className={`group relative flex flex-col items-start gap-2 text-left p-3 sm:p-3.5 rounded-2xl border backdrop-blur-sm transition-all duration-200 cursor-pointer ${
                        active
                          ? 'bg-[#F46036]/20 border-[#F46036] text-[#F4F1EA] shadow-[0_0_24px_-6px_rgba(244,96,54,0.7)] -translate-y-0.5'
                          : full
                            ? 'bg-[#0F1115]/60 border-white/5 text-slate-400 opacity-75'
                            : 'bg-[#0F1115]/55 border-white/10 text-slate-200 hover:border-white/30 hover:bg-[#0F1115]/70'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                          active ? 'bg-[#F46036] text-white' : 'bg-white/8 text-slate-300 group-hover:text-white'
                        }`}
                      >
                        <InterestIcon interest={item.id} className="w-5 h-5" />
                      </span>
                      <span className="min-w-0 w-full">
                        <span className="block text-sm font-semibold truncate">{item.label}</span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-slate-400 line-clamp-2">
                          {item.tagline}
                        </span>
                      </span>
                      {active && (
                        <span className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#F46036] text-white">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <div className="mt-5 text-sm text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-2.5">
              {error}
            </div>
          )}
        </section>

        {/* Navigation */}
        <div className="mt-5 flex items-center gap-3">
          {step > 0 && (
            <button
              type="button"
              onClick={back}
              className="inline-flex items-center gap-1.5 py-3.5 px-4 rounded-xl bg-[#181B22] border border-white/10 hover:border-white/25 text-slate-200 text-sm font-medium cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Geri</span>
            </button>
          )}

          {isLast ? (
            <button
              type="submit"
              className="flex-1 py-3.5 px-6 rounded-xl bg-[#F46036] hover:bg-[#e5532b] active:scale-[0.99] text-white font-display font-bold text-base tracking-wide transition-all cursor-pointer"
            >
              {isEditing ? 'KAYDET' : 'MATCH'}
            </button>
          ) : (
            <>
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-[#F46036] hover:bg-[#e5532b] active:scale-[0.99] text-white font-display font-bold text-base transition-all cursor-pointer"
              >
                <span>Devam</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              {isEditing && (
                <button
                  type="button"
                  onClick={finish}
                  className="py-3.5 px-4 rounded-xl text-sm font-medium text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
                  title={isEditing ? 'Değişiklikleri kaydet' : 'Oyun tarzı adımını atla'}
                >
                  {isEditing ? 'Kaydet' : 'Atla ve başla'}
                </button>
              )}
            </>
          )}
        </div>
      </form>
    </div>
    </>
  );
};
