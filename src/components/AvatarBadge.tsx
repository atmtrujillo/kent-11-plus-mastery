import React, { useId } from 'react';
import { AvatarId } from '../types/domain';
import { getAvatarById } from '../data/studioCatalog';

interface AvatarBadgeProps {
  avatarId?: AvatarId;
  size?: number;
  className?: string;
}

/**
 * Sleek, modern geometric SVG avatars tailored for ages 9-11 (never babyish).
 */
export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  avatarId = 'explorer',
  size = 56,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const meta = getAvatarById(avatarId);
  const gradId = `av-grad-${uid}`;

  const renderArt = () => {
    switch (avatarId) {
      case 'explorer':
        return (
          <g>
            {/* Geometric Compass Star */}
            <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="3" />
            <polygon points="50,16 58,42 84,50 58,58 50,84 42,58 16,50 42,42" fill="#ffffff" />
            <polygon points="50,16 58,42 50,50 42,42" fill="#fbbf24" />
            <circle cx="50" cy="50" r="6" fill="#1e3a8a" />
          </g>
        );
      case 'fox':
        return (
          <g>
            {/* Geometric Origami Fox */}
            <polygon points="24,24 40,40 24,54" fill="#fff7ed" />
            <polygon points="76,24 60,40 76,54" fill="#ffedd5" />
            <polygon points="28,31 37,40 28,47" fill="#9a3412" />
            <polygon points="72,31 63,40 72,47" fill="#9a3412" />
            <polygon points="24,46 50,36 76,46 50,80" fill="#ffffff" />
            <polygon points="24,46 50,36 50,64" fill="#fed7aa" opacity="0.45" />
            <polygon points="44,68 56,68 50,78" fill="#1e293b" />
            <circle cx="40" cy="54" r="3.5" fill="#1e293b" />
            <circle cx="60" cy="54" r="3.5" fill="#1e293b" />
          </g>
        );
      case 'owl':
        return (
          <g>
            {/* Geometric Night Owl */}
            <polygon points="26,26 38,34 30,44" fill="#e0e7ff" />
            <polygon points="74,26 62,34 70,44" fill="#e0e7ff" />
            <ellipse cx="50" cy="56" rx="25" ry="26" fill="#ffffff" />
            <circle cx="40" cy="49" r="9.5" fill="#312e81" />
            <circle cx="60" cy="49" r="9.5" fill="#312e81" />
            <circle cx="40" cy="49" r="5" fill="#fbbf24" />
            <circle cx="60" cy="49" r="5" fill="#fbbf24" />
            <circle cx="41" cy="48" r="2" fill="#0f172a" />
            <circle cx="61" cy="48" r="2" fill="#0f172a" />
            <polygon points="46,56 54,56 50,64" fill="#f59e0b" />
          </g>
        );
      case 'robot':
        return (
          <g>
            {/* Sleek Logic Bot */}
            <line x1="50" y1="16" x2="50" y2="28" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
            <circle cx="50" cy="16" r="4.5" fill="#fde047" />
            <rect x="24" y="28" width="52" height="44" rx="12" fill="#ffffff" />
            <rect x="31" y="38" width="38" height="17" rx="8" fill="#0f172a" />
            <circle cx="42" cy="46.5" r="4" fill="#22d3ee" />
            <circle cx="58" cy="46.5" r="4" fill="#22d3ee" />
            <rect x="38" y="61" width="24" height="4.5" rx="2.2" fill="#0f766e" />
            <rect x="17" y="42" width="5" height="16" rx="2.5" fill="#99f6e4" />
            <rect x="78" y="42" width="5" height="16" rx="2.5" fill="#99f6e4" />
          </g>
        );
      case 'astronaut':
        return (
          <g>
            {/* Star Navigator Helmet */}
            <circle cx="23" cy="24" r="2" fill="#fde047" />
            <circle cx="77" cy="22" r="2.5" fill="#93c5fd" />
            <circle cx="50" cy="52" r="28" fill="#ffffff" />
            <rect x="30" y="37" width="40" height="27" rx="13" fill="#0f172a" />
            <path d="M36 44 Q46 39 58 43" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="62" cy="55" r="3" fill="#fde047" />
            <rect x="36" y="72" width="28" height="8" rx="4" fill="#60a5fa" />
          </g>
        );
      case 'dragon':
        return (
          <g>
            {/* Geometric Emerald Dragon Emblem */}
            <polygon points="24,22 42,36 32,46" fill="#a7f3d0" />
            <polygon points="76,22 58,36 68,46" fill="#a7f3d0" />
            <polygon points="50,24 72,46 62,78 50,84 38,78 28,46" fill="#ffffff" />
            <polygon points="50,24 58,42 50,52 42,42" fill="#34d399" />
            <polygon points="35,48 45,52 38,56" fill="#064e3b" />
            <polygon points="65,48 55,52 62,56" fill="#064e3b" />
            <circle cx="43" cy="68" r="2.5" fill="#047857" />
            <circle cx="57" cy="68" r="2.5" fill="#047857" />
          </g>
        );
      case 'knight':
        return (
          <g>
            {/* Cyber Knight Visor Shield */}
            <path d="M50 18 L74 30 V54 C74 69 62 79 50 84 C38 79 26 69 26 54 V30 Z" fill="#ffffff" />
            <polygon points="32,42 68,42 64,53 36,53" fill="#1e1b4b" />
            <line x1="37" y1="47.5" x2="63" y2="47.5" stroke="#f472b6" strokeWidth="3.5" strokeLinecap="round" />
            <polygon points="50,22 56,36 44,36" fill="#f472b6" />
            <line x1="50" y1="58" x2="50" y2="75" stroke="#4338ca" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        );
      case 'phoenix':
        return (
          <g>
            {/* Solar Phoenix Crest */}
            <polygon points="50,14 60,34 50,42 40,34" fill="#fef08a" />
            <path d="M18 46 Q34 32 48 50 L36 68 Q22 60 18 46 Z" fill="#ffffff" />
            <path d="M82 46 Q66 32 52 50 L64 68 Q78 60 82 46 Z" fill="#ffffff" />
            <polygon points="50,34 62,56 50,82 38,56" fill="#fde047" />
            <polygon points="50,44 55,56 50,70 45,56" fill="#dc2626" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 select-none ${className}`}
      role="img"
      aria-label={meta.name}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={meta.bgGradient[0]} />
          <stop offset="100%" stopColor={meta.bgGradient[1]} />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="47" fill={`url(#${gradId})`} stroke="rgba(255,255,255,0.45)" strokeWidth="4" />
      {renderArt()}
    </svg>
  );
};
