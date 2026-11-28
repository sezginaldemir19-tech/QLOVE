import React from 'react';
import {
  Atom,
  BookOpen,
  Castle,
  HeartHandshake,
  Coffee,
  Compass,
  Dumbbell,
  Film,
  Gamepad2,
  Music,
} from 'lucide-react';
import type { InterestId } from '../shared/types';

interface InterestIconProps {
  interest: InterestId;
  className?: string;
}

export const InterestIcon: React.FC<InterestIconProps> = ({
  interest,
  className = 'w-4 h-4',
}) => {
  switch (interest) {
    case 'cinema':
      return <Film className={`shrink-0 ${className}`} aria-hidden="true" />;
    case 'music':
      return <Music className={`shrink-0 ${className}`} aria-hidden="true" />;
    case 'tech':
      return <Gamepad2 className={`shrink-0 ${className}`} aria-hidden="true" />;
    case 'science':
      return <Atom className={`shrink-0 ${className}`} aria-hidden="true" />;
    case 'travel':
      return <Compass className={`shrink-0 ${className}`} aria-hidden="true" />;
    case 'food':
      return <Coffee className={`shrink-0 ${className}`} aria-hidden="true" />;
    case 'books':
      return <BookOpen className={`shrink-0 ${className}`} aria-hidden="true" />;
    case 'sports':
      return <Dumbbell className={`shrink-0 ${className}`} aria-hidden="true" />;
    case 'firstdate':
      return <HeartHandshake className={`shrink-0 ${className}`} aria-hidden="true" />;
    case 'citylore':
      return <Castle className={`shrink-0 ${className}`} aria-hidden="true" />;
  }
};
