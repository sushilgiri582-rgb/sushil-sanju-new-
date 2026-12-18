import { useId } from 'react';

interface DeveloperFloralEmblemProps {
  className?: string;
}

/**
 * Custom Floral Emblem featuring layered burgundy rose petals,
 * filigree botanical leaves, a delicate central heart, and champagne-gold detailing.
 */
export function DeveloperFloralEmblem({
  className = 'h-16 w-16',
}: DeveloperFloralEmblemProps) {
  const uid = useId().replace(/:/g, '');
  const goldStroke = `dev-gold-stroke-${uid}`;
  const goldFill = `dev-gold-fill-${uid}`;
  const roseFill = `dev-rose-fill-${uid}`;
  const innerRoseFill = `dev-inner-rose-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={goldStroke} x1="12" y1="12" x2="108" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F1DCAA" />
          <stop offset="50%" stopColor="#D9B668" />
          <stop offset="100%" stopColor="#9C7835" />
        </linearGradient>
        <linearGradient id={goldFill} x1="35" y1="25" x2="85" y2="95" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3DFB2" />
          <stop offset="55%" stopColor="#D9B668" />
          <stop offset="100%" stopColor="#A6823B" />
        </linearGradient>
        <radialGradient id={roseFill} cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor="#8E223E" />
          <stop offset="58%" stopColor="#581224" />
          <stop offset="100%" stopColor="#2B0711" />
        </radialGradient>
        <radialGradient id={innerRoseFill} cx="50%" cy="42%" r="52%">
          <stop offset="0%" stopColor="#B83B5C" />
          <stop offset="65%" stopColor="#6B162C" />
          <stop offset="100%" stopColor="#3B0D18" />
        </radialGradient>
      </defs>

      {/* Outer champagne-gold ceremonial halo */}
      <circle
        cx="60"
        cy="60"
        r="54"
        stroke={`url(#${goldStroke})`}
        strokeWidth="0.9"
        strokeOpacity="0.6"
      />
      <circle
        cx="60"
        cy="60"
        r="49"
        stroke={`url(#${goldStroke})`}
        strokeWidth="0.65"
        strokeDasharray="2 3.5"
        strokeOpacity="0.55"
      />

      {/* Cardinal champagne-gold botanical leaves */}
      <path
        d="M60 9C62.5 14.5 62.5 20.5 60 25C57.5 20.5 57.5 14.5 60 9Z"
        fill={`url(#${goldFill})`}
        fillOpacity="0.88"
      />
      <path
        d="M60 111C62.5 105.5 62.5 99.5 60 95C57.5 99.5 57.5 105.5 60 111Z"
        fill={`url(#${goldFill})`}
        fillOpacity="0.88"
      />
      <path
        d="M9 60C14.5 57.5 20.5 57.5 25 60C20.5 62.5 14.5 62.5 9 60Z"
        fill={`url(#${goldFill})`}
        fillOpacity="0.88"
      />
      <path
        d="M111 60C105.5 57.5 99.5 57.5 95 60C99.5 62.5 105.5 62.5 111 60Z"
        fill={`url(#${goldFill})`}
        fillOpacity="0.88"
      />

      {/* Eight outer rose petals */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 60 60)`}>
          <path
            d="M60 20C68.5 24 72 34 60 45C48 34 51.5 24 60 20Z"
            fill={`url(#${roseFill})`}
            stroke={`url(#${goldStroke})`}
            strokeWidth="0.9"
            strokeOpacity="0.85"
          />
        </g>
      ))}

      {/* Inner rose corolla */}
      {[22.5, 82.5, 142.5, 202.5, 262.5, 322.5].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 60 60)`}>
          <path
            d="M60 30C66 34 67.5 41.5 60 49C52.5 41.5 54 34 60 30Z"
            fill={`url(#${innerRoseFill})`}
            stroke={`url(#${goldStroke})`}
            strokeWidth="0.8"
            strokeOpacity="0.78"
          />
        </g>
      ))}

      {/* Center velvet medallion */}
      <circle
        cx="60"
        cy="60"
        r="16.5"
        fill="#19080D"
        stroke={`url(#${goldStroke})`}
        strokeWidth="1.25"
      />

      {/* Champagne-gold heart centerpiece */}
      <path
        d="M60 68.8C60 68.8 50.6 62.7 50.6 56.1C50.6 53.2 52.8 51.1 55.5 51.1C57.5 51.1 59.1 52.2 60 53.7C60.9 52.2 62.5 51.1 64.5 51.1C67.2 51.1 69.4 53.2 69.4 56.1C69.4 62.7 60 68.8 60 68.8Z"
        fill={`url(#${goldFill})`}
        stroke="#F6E6BE"
        strokeWidth="0.6"
      />

      {/* Diagonal tiny diamond sparkles */}
      <circle cx="24" cy="24" r="1.4" fill="#E6CB8E" />
      <circle cx="96" cy="24" r="1.4" fill="#E6CB8E" />
      <circle cx="24" cy="96" r="1.4" fill="#E6CB8E" />
      <circle cx="96" cy="96" r="1.4" fill="#E6CB8E" />
    </svg>
  );
}
