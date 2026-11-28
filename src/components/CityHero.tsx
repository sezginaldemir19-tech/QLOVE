import React, { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { HERO_IMAGE_PATH } from './VisualFrame';

export interface CityImage {
  url: string;
  kind: 'landmark' | 'night' | 'street';
  creditUrl: string;
  credit: string;
  title?: string;
  line?: string; // written for this photo, so the words match the picture
}

interface CityVibe {
  city: string;
  tagline: string;
  imageUrl: string | null;
  imageCreditUrl: string | null;
  images?: CityImage[];
}

// Shared across screens so switching steps doesn't refetch or flicker.
const vibeCache = new Map<string, CityVibe>();

// City photos + line from the server (cached there for a day).
export function useCityVibe(cityName: string): CityVibe | null {
  const [vibe, setVibe] = useState<CityVibe | null>(() => vibeCache.get(cityName) ?? null);
  useEffect(() => {
    const cached = vibeCache.get(cityName);
    if (cached) {
      setVibe(cached);
      return;
    }
    let active = true;
    setVibe(null);
    fetch(`/api/city/vibe?name=${encodeURIComponent(cityName)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CityVibe | null) => {
        if (!data) return;
        vibeCache.set(cityName, data);
        if (active) setVibe(data);
      })
      .catch(() => {
        // keep the default artwork
      });
    return () => {
      active = false;
    };
  }, [cityName]);
  return vibe;
}

/**
 * A different look at the city per screen/step: 0 = landmark, then night and street
 * shots alternate. Wraps around when a city has fewer photos.
 */
export function pickCityImage(vibe: CityVibe | null, variant: number): CityImage | null {
  const list = vibe?.images?.length
    ? vibe.images
    : vibe?.imageUrl
      ? [{ url: vibe.imageUrl, kind: 'landmark' as const, creditUrl: vibe.imageCreditUrl ?? '', credit: 'Wikipedia' }]
      : [];
  if (list.length === 0) return null;
  return list[Math.abs(variant) % list.length];
}

// Full-screen cinematic backdrop: the city photo drifting slowly, shaded so cards stay readable.
export const CityBackdrop: React.FC<{ imageUrl: string | null; dim?: number }> = ({ imageUrl, dim = 0.7 }) => {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => setLoaded(false), [imageUrl]);
  if (!imageUrl) return null;
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <img
        src={imageUrl}
        alt=""
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        className={`qlove-kenburns absolute inset-0 w-full h-full object-cover transition-opacity duration-[1500ms] ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div className="absolute inset-0" style={{ backgroundColor: `rgba(15,17,21,${dim})` }} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#0F1115_95%)]" />
    </div>
  );
};

// Cinematic lobby header: the selected city's photo slowly drifting behind its own line.
export const CityHero: React.FC<{ cityName: string; compact?: boolean; variant?: number }> = ({
  cityName,
  compact = false,
  variant = 0,
}) => {
  const vibe = useCityVibe(cityName);
  const image = pickCityImage(vibe, variant);
  const imageSrc = image?.url ?? HERO_IMAGE_PATH;
  // Prefer the line written for this exact photo; the city line only for the main photo.
  const line = vibe ? (image?.line ?? vibe.tagline) : null;
  const [imageLoaded, setImageLoaded] = useState(false);
  useEffect(() => setImageLoaded(false), [imageSrc]);

  return (
    <div className={`relative ${compact ? 'h-36 sm:h-40' : 'h-56 sm:h-64'} w-full overflow-hidden bg-[#0F1115]`}>
      <img
        key={imageSrc}
        src={imageSrc}
        alt={`${cityName} manzarası`}
        referrerPolicy="no-referrer"
        onLoad={() => setImageLoaded(true)}
        onError={(e) => {
          if (e.currentTarget.src.endsWith(HERO_IMAGE_PATH)) return;
          e.currentTarget.src = HERO_IMAGE_PATH;
        }}
        className={`qlove-kenburns absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
          imageLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Keep the photo's true colors: shade only the lower part behind the text */}
      <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#181B22] via-[#181B22]/60 to-transparent" />
      <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-black/35 to-transparent" aria-hidden="true" />

      <div className="absolute bottom-4 left-6 right-6 space-y-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#2EC4B6]">
          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Canlı Eşleşme</span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F4F1EA] drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]">
          {cityName}
        </h2>
        <p
          key={line ?? 'loading'}
          className={`qlove-fade-up flex items-start gap-2 text-sm sm:text-base italic text-slate-100/90 max-w-xl drop-shadow-[0_1px_8px_rgba(0,0,0,0.7)] ${
            vibe ? '' : 'opacity-0'
          }`}
        >
          {/* The line written for this photo, in opening and closing quotes */}
          <span>{line ? `“${line}”` :' '}</span>
        </p>
      </div>

      {image?.creditUrl && (
        // Most photos are CC BY / BY-SA: credit the photographer and licence.
        <a
          href={image.creditUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute top-3 right-3 max-w-[60%] truncate rounded-md bg-black/35 px-1.5 py-0.5 text-[10px] text-slate-200/80 hover:text-white"
        >
          Fotoğraf: {image.credit}
        </a>
      )}
    </div>
  );
};
