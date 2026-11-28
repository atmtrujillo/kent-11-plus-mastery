import React, { useId } from 'react';
import { BadgeId } from '../types/domain';
import { getBadgeById } from '../data/badgesCatalog';

interface BadgeMedallionProps {
  badgeId: BadgeId;
  unlocked?: boolean;
  size?: number;
  className?: string;
}

/**
 * Sleek hexagonal geometric medal emblems for Resilience & Growth-Mindset Badges.
 */
export const BadgeMedallion: React.FC<BadgeMedallionProps> = ({
  badgeId,
  unlocked = true,
  size = 64,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const badge = getBadgeById(badgeId);
  const gradId = `badge-g-${uid}`;

  const renderIcon = () => {
    switch (badgeId) {
      case 'first_spark':
        return <polygon points="50,24 57,42 76,42 61,53 67,72 50,61 33,72 39,53 24,42 43,42" fill="#ffffff" />;
      case 'steady_thinker':
        return (
          <g fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="50" cy="50" r="20" />
            <polyline points="50,38 50,50 60,55" />
          </g>
        );
      case 'bounce_back_hero':
        return (
          <g fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M28 60 Q40 72 52 52 T72 34" />
            <polyline points="60,32 73,33 70,46" />
          </g>
        );
      case 'mistake_crusher':
        return (
          <g>
            <polygon points="50,23 60,44 48,48 56,75 36,52 48,48" fill="#fef08a" />
            <circle cx="67" cy="36" r="4" fill="#ffffff" />
            <circle cx="33" cy="64" r="3.5" fill="#ffffff" />
          </g>
        );
      case 'hint_strategist':
        return (
          <g>
            <circle cx="50" cy="43" r="15" fill="#ffffff" />
            <rect x="43" y="59" width="14" height="5" rx="2.5" fill="#fde047" />
            <rect x="45" y="67" width="10" height="4" rx="2" fill="#ffffff" />
          </g>
        );
      case 'level_climber':
        return (
          <g fill="none" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="28,66 42,52 52,58 72,34" />
            <polyline points="59,34 72,34 72,47" />
          </g>
        );
      case 'nvr_detective':
        return (
          <g>
            <rect x="29" y="29" width="17" height="17" rx="3" fill="#ffffff" />
            <rect x="54" y="29" width="17" height="17" rx="3" fill="rgba(255,255,255,0.55)" />
            <rect x="29" y="54" width="17" height="17" rx="3" fill="rgba(255,255,255,0.55)" />
            <circle cx="62.5" cy="62.5" r="8.5" fill="#fde047" />
          </g>
        );
      case 'all_rounder':
        return (
          <g>
            <circle cx="50" cy="34" r="10" fill="#ffffff" />
            <circle cx="35" cy="60" r="10" fill="#a7f3d0" />
            <circle cx="65" cy="60" r="10" fill="#bae6fd" />
          </g>
        );
      case 'exam_finisher':
        return (
          <g>
            <path d="M50 24 L70 33 V51 C70 63 61 72 50 76 C39 72 30 63 30 51 V33 Z" fill="rgba(255,255,255,0.22)" stroke="#ffffff" strokeWidth="4" />
            <polyline points="41,51 48,58 61,43" fill="none" stroke="#34d399" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      case 'kent_shield_keeper':
        return (
          <g>
            <path d="M50 22 L72 32 V52 C72 65 62 74 50 79 C38 74 28 65 28 52 V32 Z" fill="#ffffff" />
            <polygon points="50,34 54,45 66,46 57,53 60,64 50,58 40,64 43,53 34,46 46,45" fill="#f59e0b" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 select-none ${unlocked ? '' : 'grayscale opacity-55'} ${className}`}
      role="img"
      aria-label={`${badge.name} badge (${unlocked ? 'Unlocked' : 'Locked'})`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={unlocked ? badge.colors[0] : '#64748b'} />
          <stop offset="100%" stopColor={unlocked ? badge.colors[1] : '#94a3b8'} />
        </linearGradient>
      </defs>
      {/* Sleek Hexagon Shield */}
      <polygon
        points="50,5 90,27 90,73 50,95 10,73 10,27"
        fill={`url(#${gradId})`}
        stroke={unlocked ? 'rgba(255,255,255,0.7)' : '#cbd5e1'}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {renderIcon()}
    </svg>
  );
};
