import React, { useEffect, useState } from 'react';
import { Globe, MapPin } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { getInterestLabel } from '../shared/questionBank';
import type {
  InterestId,
  PlayerProfile,
  PublicQuestionPayload,
  RoundRevealPayload,
} from '../shared/types';
import { GenderIcon } from './GenderIcon';
import { InterestIcon } from './InterestIcon';
import { ProfileAvatarWithAura, ProfileBadgesStrip } from './ProfileBadgeFrame';
import { getInterestVisual, HERO_IMAGE_PATH, VisualFrame } from './VisualFrame';
import { CityBackdrop, pickCityImage, useCityVibe } from './CityHero';

interface MatchArenaProps {
  profile: PlayerProfile;
  opponent: PlayerProfile;
  sharedInterests: InterestId[];
  levelDiff: number;
  isPractice: boolean;
  phase: 'INTRO' | 'QUESTION' | 'REVEAL';
  roundIndex: number;
  totalRounds: number;
  durationSec: number;
  question: PublicQuestionPayload | null;
  selectedOptionId: string | null;
  opponentLocked: boolean;
  reveal: RoundRevealPayload | null;
  yourScore: number;
  opponentScore: number;
  harmonyScore: number;
  onAnswer: (optionId: string) => void;
  onLeave: () => void;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const MatchArena: React.FC<MatchArenaProps> = ({
  profile,
  opponent,
  sharedInterests,
  levelDiff,
  isPractice,
  phase,
  roundIndex,
  totalRounds,
  durationSec,
  question,
  selectedOptionId,
  opponentLocked,
  reveal,
  yourScore,
  opponentScore,
  harmonyScore,
  onAnswer,
  onLeave,
}) => {
  const shouldReduceMotion = useReducedMotion();
  void durationSec; // server-side safety limit only; nothing is counted down on screen

  // Keyboard shortcuts 1-4 during QUESTION
  useEffect(() => {
    if (phase !== 'QUESTION' || !question || selectedOptionId) return;
    const onKey = (e: KeyboardEvent) => {
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx !== -1 && question.options[idx]) {
        onAnswer(question.options[idx].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, question, selectedOptionId, onAnswer]);

  const cityVibe = useCityVibe(profile.city.name);


  const panelVariants = {
    initial: shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -10 },
  };

  return (
    <>
    <CityBackdrop imageUrl={pickCityImage(cityVibe, 2)?.url ?? null} />
    <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Match Scoreboard Header */}
      <div className="bg-[#181B22]/80 backdrop-blur-md border border-white/10 shadow-2xl shadow-black/40 rounded-2xl p-4 sm:p-5">
        {/* Side columns share what is left; the harmony score in the middle keeps its own width */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
          {/* You: avatar above the name on phones, beside it on wider screens */}
          <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 min-w-0 text-center sm:text-left">
            <ProfileAvatarWithAura
              nickname={profile.nickname}
              avatarColor={profile.avatarColor}
              avatar={profile.avatar}
              stats={profile.stats}
              size="md"
            />
            <div className="min-w-0 max-w-full">
              <div className="flex items-center justify-center sm:justify-start gap-1.5 min-w-0">
                <span className="text-sm font-semibold text-slate-100 truncate">
                  {profile.nickname}
                </span>
                <GenderIcon gender={profile.gender} className="w-3.5 h-3.5 shrink-0" />
              </div>
              <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-slate-400 font-mono-tabular whitespace-nowrap">
                <span className="hidden sm:inline">{profile.gender === 'female' ? 'Kadın' : 'Erkek'}</span>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span>Sv.{profile.level}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#F46036] font-bold">{yourScore} p</span>
              </div>
              <div className="hidden sm:block mt-0.5">
                <ProfileBadgesStrip stats={profile.stats} compact />
              </div>
            </div>
          </div>

          {/* Center Harmony & Round */}
          <div className="text-center whitespace-nowrap px-1">
            <div className="text-[11px] sm:text-xs text-slate-400 font-mono-tabular">
              Soru {Math.min(roundIndex + 1, totalRounds)}/{totalRounds}
            </div>
            <motion.div
              key={harmonyScore}
              initial={shouldReduceMotion ? false : { opacity: 0.7, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="mt-1 font-display text-xl font-bold text-[#2EC4B6] font-mono-tabular leading-none"
            >
              %{harmonyScore}
            </motion.div>
            <div className="mt-0.5 text-[10px] sm:text-xs uppercase tracking-[0.15em] text-[#2EC4B6]/80">Uyum</div>
          </div>

          {/* Opponent: mirrored (avatar above on phones, on the right on wider screens) */}
          <div className="flex flex-col-reverse sm:flex-row items-center sm:justify-end gap-1.5 sm:gap-3 min-w-0 text-center sm:text-right">
            <div className="min-w-0 max-w-full">
              <div className="flex items-center justify-center sm:justify-end gap-1.5 min-w-0">
                <GenderIcon gender={opponent.gender} className="w-3.5 h-3.5 shrink-0" />
                <span className="text-sm font-semibold text-slate-100 truncate">
                  {opponent.nickname}
                </span>
              </div>
              <div className="flex items-center justify-center sm:justify-end gap-1.5 text-xs text-slate-400 font-mono-tabular whitespace-nowrap">
                <span className="text-[#2EC4B6] font-bold">{opponentScore} p</span>
                <span aria-hidden="true">·</span>
                <span>Sv.{opponent.level}</span>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span className="hidden sm:inline">{opponent.gender === 'female' ? 'Kadın' : 'Erkek'}</span>
              </div>
              <div className="hidden sm:flex justify-end mt-0.5">
                <ProfileBadgesStrip stats={opponent.stats} compact />
              </div>
            </div>
            <ProfileAvatarWithAura
              nickname={opponent.nickname}
              avatarColor={opponent.avatarColor}
              avatar={opponent.avatar}
              stats={opponent.stats}
              size="md"
            />
          </div>
        </div>

        {/* Match progress (no countdown: the next question comes as soon as both answer) */}
        <div className="mt-4 flex gap-1" aria-label={`Soru ${Math.min(roundIndex + 1, totalRounds)} / ${totalRounds}`}>
          {Array.from({ length: totalRounds }, (_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                i < roundIndex || (i === roundIndex && phase === 'REVEAL')
                  ? 'bg-[#F46036]'
                  : i === roundIndex
                    ? 'bg-[#F46036]/50'
                    : 'bg-white/10'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Animated Phase & Round Transitions */}
      <AnimatePresence mode="wait">
        {/* INTRO */}
        {phase === 'INTRO' && (
          <motion.section
            key="intro"
            variants={panelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="bg-[#181B22]/80 backdrop-blur-md border border-white/10 shadow-2xl shadow-black/40 rounded-2xl overflow-hidden text-center"
          >
            <div className="relative h-48 sm:h-60 w-full overflow-hidden">
              <img
                src={pickCityImage(cityVibe, 1)?.url ?? HERO_IMAGE_PATH}
                alt={`${profile.city.name} manzarası`}
                referrerPolicy="no-referrer"
                className="qlove-kenburns absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#181B22] to-transparent" />
              {cityVibe && (pickCityImage(cityVibe, 1)?.line ?? cityVibe.tagline) && (
                // The line written for this intro photo, so the words match the picture
                <p className="qlove-fade-up absolute bottom-3 inset-x-6 text-sm italic text-slate-100/90 drop-shadow-[0_1px_8px_rgba(0,0,0,0.8)]">
                  “{pickCityImage(cityVibe, 1)?.line ?? cityVibe.tagline}”
                </p>
              )}
            </div>
            <div className="p-7 pt-2 space-y-3">
              <div className="text-xs font-medium text-[#2EC4B6] inline-flex flex-wrap items-center justify-center gap-1.5">
                <span>{isPractice ? 'Pratik Eşleşmesi' : 'Canlı Eşleşme Kuruldu'}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{profile.city.name}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>Seviye Farkı: {levelDiff}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F4F1EA] flex flex-wrap items-center justify-center gap-2.5">
                <span className="inline-flex items-center gap-1.5">
                  <GenderIcon gender={profile.gender} className="w-5 h-5" />
                  <span>{profile.nickname}</span>
                </span>
                <span className="text-slate-500 text-xl font-semibold">vs</span>
                <span className="inline-flex items-center gap-1.5">
                  <GenderIcon gender={opponent.gender} className="w-5 h-5" />
                  <span>{opponent.nickname}</span>
                </span>
              </h2>
              <p className="text-sm text-slate-300 max-w-md mx-auto">
                {sharedInterests.length > 0
                  ? `Ortak ilgi alanlarınız: ${sharedInterests.map((i) => getInterestLabel(i)).join(', ')}. 10 soru, süre yok; ikiniz de seçince sıradakine geçilir.`
                  : `Farklı ilgi alanlarınızdan gelen 10 soruyla birbirinizi tanıyın. Süre yok; ikiniz de seçince sıradakine geçilir.`}
              </p>
            </div>
          </motion.section>
        )}

        {/* QUESTION */}
        {phase === 'QUESTION' && question && (
          <motion.section
            key={`q-${roundIndex}-${question.id}`}
            variants={panelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="bg-[#181B22]/80 backdrop-blur-md border border-white/10 shadow-2xl shadow-black/40 rounded-2xl overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
              {/* Visual Domain Panel */}
              <div className="md:col-span-4 relative min-h-[140px] md:min-h-full bg-[#0F1115]">
                <VisualFrame
                  src={getInterestVisual(question.interest).src}
                  alt={getInterestVisual(question.interest).alt}
                  className="w-full h-36 md:h-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-[#181B22]/90 via-[#181B22]/25 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 text-xs font-medium text-slate-200">
                  <span>{question.tier === 'quick' ? 'Hızlı Tur' : 'Derin Tur'}</span>
                </div>
              </div>

              {/* Question & Options */}
              <div className="md:col-span-8 p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#F46036]">
                      <InterestIcon interest={question.interest} className="w-3.5 h-3.5" />
                      <span>{question.interestLabel}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {question.mode === 'trivia'
                        ? 'Bilgi Düellosu'
                        : question.mode === 'taste'
                          ? 'Zevk & Bakış'
                          : 'Anlık Tercih'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {question.forInterestOwner === 'both'
                        ? 'Ortak Alanınız'
                        : question.forInterestOwner === 'you'
                          ? 'Senin İlgi Alanın'
                          : `${opponent.nickname}’in İlgi Alanı`}
                    </span>
                    {question.isSearchGrounded && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#2EC4B6]">
                          <Globe className="w-3 h-3" aria-hidden="true" />
                          <span>Google Arama Verisi</span>
                        </span>
                      </>
                    )}
                  </div>

                  <AnimatePresence>
                    {opponentLocked && (
                      <motion.span
                        initial={shouldReduceMotion ? false : { opacity: 0, x: 6 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18, ease: EASE_OUT }}
                        className="text-[#2EC4B6] font-medium inline-flex items-center gap-1"
                      >
                        <GenderIcon gender={opponent.gender} className="w-3.5 h-3.5" />
                        <span>{opponent.nickname} seçimini kilitledi</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F1EA] leading-snug">
                  {question.prompt}
                </h2>

                <div className="grid grid-cols-1 gap-3">
                  {question.options.map((opt, idx) => {
                    const isSelected = selectedOptionId === opt.id;
                    const disabled = Boolean(selectedOptionId);
                    return (
                      <motion.button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => onAnswer(opt.id)}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.18,
                          delay: shouldReduceMotion ? 0 : idx * 0.035,
                          ease: EASE_OUT,
                        }}
                        whileTap={!disabled && !shouldReduceMotion ? { scale: 0.99 } : undefined}
                        className={`text-left p-3.5 sm:p-4 rounded-xl border min-h-[56px] flex items-start gap-3 transition-colors duration-150 ${
                          isSelected
                            ? 'bg-[#F46036]/18 border-[#F46036] text-white'
                            : disabled
                              ? 'bg-[#0F1115]/60 border-white/5 text-slate-500 cursor-default'
                              : 'bg-[#0F1115] border-white/10 text-slate-200 hover:border-[#F46036]/60 hover:bg-[#14171E] cursor-pointer'
                        }`}
                      >
                        <span className="font-mono-tabular text-xs font-bold text-slate-400 pt-0.5 shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-sm sm:text-base font-medium leading-snug">{opt.text}</span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* After you pick: the next question comes as soon as the opponent picks too */}
                {selectedOptionId && !opponentLocked && (
                  <p className="text-xs text-slate-400 inline-flex items-center gap-2">
                    <span className="relative flex h-2 w-2" aria-hidden="true">
                      <span className="absolute inset-0 rounded-full bg-[#2EC4B6] opacity-70 motion-safe:animate-ping" />
                      <span className="relative h-2 w-2 rounded-full bg-[#2EC4B6]" />
                    </span>
                    <span>{opponent.nickname} seçiyor…</span>
                  </p>
                )}
              </div>
            </div>
          </motion.section>
        )}

        {/* REVEAL */}
        {phase === 'REVEAL' && question && reveal && (
          <motion.section
            key={`rev-${roundIndex}-${reveal.questionId}`}
            variants={panelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="bg-[#181B22]/80 backdrop-blur-md border border-white/10 shadow-2xl shadow-black/40 rounded-2xl p-6 sm:p-7 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <InterestIcon interest={question.interest} className="w-3.5 h-3.5 shrink-0 text-[#F46036]" />
                <span className="truncate">
                  <span className="hidden sm:inline">Tur Sonucu · </span>
                  {question.interestLabel}
                </span>
              </span>
              <span className="shrink-0 whitespace-nowrap font-mono-tabular text-[#2EC4B6] font-semibold">
                Uyum %{reveal.harmonyScore}
              </span>
            </div>

            <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4F1EA]">
              {question.prompt}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: shouldReduceMotion ? 0 : 0.04, ease: EASE_OUT }}
                className="bg-[#0F1115] border border-white/10 rounded-xl p-4"
              >
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <GenderIcon gender={profile.gender} className="w-3.5 h-3.5" />
                    <span>Senin Seçimin</span>
                  </span>
                  <span className="font-mono-tabular text-[#F46036] font-bold">
                    +{reveal.yourChoice?.pointsAwarded ?? 0} p
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-100">
                  {reveal.yourChoice ? reveal.yourChoice.optionText : 'Süre doldu'}
                </p>
                {reveal.yourChoice?.isCorrect !== null && reveal.yourChoice && (
                  <p
                    className={`mt-1.5 text-xs font-medium ${
                      reveal.yourChoice.isCorrect ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {reveal.yourChoice.isCorrect ? 'Doğru Yanıt' : 'Yanlış Yanıt'}
                  </p>
                )}
              </motion.div>

              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: shouldReduceMotion ? 0 : 0.1, ease: EASE_OUT }}
                className="bg-[#0F1115] border border-white/10 rounded-xl p-4"
              >
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <GenderIcon gender={opponent.gender} className="w-3.5 h-3.5" />
                    <span>{opponent.nickname}’in Seçimi</span>
                  </span>
                  <span className="font-mono-tabular text-[#2EC4B6] font-bold">
                    +{reveal.opponentChoice?.pointsAwarded ?? 0} p
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-100">
                  {reveal.opponentChoice ? reveal.opponentChoice.optionText : 'Süre doldu'}
                </p>
                {reveal.opponentChoice?.isCorrect !== null && reveal.opponentChoice && (
                  <p
                    className={`mt-1.5 text-xs font-medium ${
                      reveal.opponentChoice.isCorrect ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {reveal.opponentChoice.isCorrect ? 'Doğru Yanıt' : 'Yanlış Yanıt'}
                  </p>
                )}
              </motion.div>
            </div>

            {reveal.correctOptionId && (
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: shouldReduceMotion ? 0 : 0.15, ease: EASE_OUT }}
                className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-4 py-2.5"
              >
                Doğru cevap:{' '}
                <span className="font-semibold">
                  {question.options.find((o) => o.id === reveal.correctOptionId)?.text}
                </span>
                {' — '}
                {reveal.revealNote}
              </motion.div>
            )}

            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: shouldReduceMotion ? 0 : 0.2, ease: EASE_OUT }}
              className="bg-[#2EC4B6]/10 border border-[#2EC4B6]/30 rounded-xl px-4 py-3 text-sm text-[#e0fbf8]"
            >
              <span className="font-semibold text-[#2EC4B6]">Uyum İpucu: </span>
              {reveal.clueText}
            </motion.div>

            {reveal.sources && reveal.sources.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 pt-1">
                <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                  <Globe className="w-3.5 h-3.5 text-[#2EC4B6]" aria-hidden="true" />
                  <span>Google Arama Kaynakları:</span>
                </span>
                {reveal.sources.map((src, idx) => (
                  <a
                    key={idx}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#2EC4B6] hover:underline truncate max-w-[220px]"
                  >
                    {src.title}
                  </a>
                ))}
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onLeave}
          className="text-xs text-slate-500 hover:text-slate-300 cursor-pointer"
        >
          Maçtan Çık
        </button>
      </div>
    </div>
    </>
  );
};
