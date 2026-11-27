import React from 'react';
import type { Gender } from '../shared/types';

interface GenderIconProps {
  gender: Gender;
  className?: string;
}

export const GenderIcon: React.FC<GenderIconProps> = ({ gender, className = 'w-4 h-4' }) => {
  if (gender === 'female') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`inline-block shrink-0 text-rose-400 ${className}`}
        aria-hidden="true"
      >
        <circle cx="12" cy="9" r="5.5" />
        <line x1="12" y1="14.5" x2="12" y2="21.5" />
        <line x1="9" y1="18.5" x2="15" y2="18.5" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inline-block shrink-0 text-sky-400 ${className}`}
      aria-hidden="true"
    >
      <circle cx="10" cy="14" r="5.5" />
      <line x1="14" y1="10" x2="20" y2="4" />
      <polyline points="15 4 20 4 20 9" />
    </svg>
  );
};
