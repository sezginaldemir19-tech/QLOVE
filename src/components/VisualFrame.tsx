import React, { useState } from 'react';
import type { InterestId } from '../shared/types';

export const HERO_IMAGE_PATH = '/src/assets/images/qlove_hero_duel_1795706938031.jpg';

export function getInterestVisual(interest: InterestId): { src: string; alt: string } {
  if (interest === 'cinema' || interest === 'music' || interest === 'books') {
    return {
      src: '/src/assets/images/cat_culture_arts_1795705641524.jpg',
      alt: 'Sinema, müzik ve edebiyat illüstrasyonu',
    };
  }
  if (interest === 'science' || interest === 'tech') {
    return {
      src: '/src/assets/images/cat_science_tech_1795705641410.jpg',
      alt: 'Uzay, bilim ve teknoloji illüstrasyonu',
    };
  }
  return {
    src: '/src/assets/images/cat_lifestyle_explore_1795705642306.jpg',
    alt: 'Kahve, seyahat, doğa ve hareket illüstrasyonu',
  };
}

interface VisualFrameProps {
  src: string;
  alt: string;
  className?: string;
}

export const VisualFrame: React.FC<VisualFrameProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#181B22] via-[#131720] to-[#0F1115] flex items-center justify-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          width="64"
          height="32"
          viewBox="0 0 64 32"
          fill="none"
          className="text-[#2EC4B6]/60"
          aria-hidden="true"
        >
          <path
            d="M2 16 Q12 4 22 16 T42 16 T62 16"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M2 16 Q12 26 22 16 T42 16 T62 16"
            stroke="#F46036"
            strokeOpacity="0.65"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
};
