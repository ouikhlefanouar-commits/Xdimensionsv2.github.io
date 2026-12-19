import React from 'react';

interface OuipannelsLogoProps {
  dark?: boolean;
  compact?: boolean;
  hero?: boolean;
  palette?: 'default' | 'navy-beige-gold';
}

export const OuipannelsLogo: React.FC<OuipannelsLogoProps> = ({
  dark = false,
  compact = false,
  hero = false,
  palette = 'default',
}) => {
  const isNbg = palette === 'navy-beige-gold';
  const ink = isNbg || dark ? '#E8DCC8' : '#1F2A44';
  const orbitStroke = isNbg || dark ? '#E8DCC8' : '#1F2A44';
  const orbitAccent = '#C6A75E';

  if (hero) {
    return (
      <div className="inline-flex items-center justify-center select-none animate-logo-entrance py-4">
        {/* Clean OUIPANNELS Wordmark + Orbital Loop + Red Shining Gemini Star */}
        <div className="relative px-14 sm:px-24 py-12 flex items-center justify-center">
          <svg
            viewBox="0 0 500 184"
            className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="heroOrbitGrad"
                x1="40"
                y1="140"
                x2="460"
                y2="40"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={orbitStroke} stopOpacity="0.95" />
                <stop offset="55%" stopColor={orbitAccent} stopOpacity="0.95" />
                <stop offset="100%" stopColor={orbitStroke} stopOpacity="0.45" />
              </linearGradient>

              <linearGradient
                id="redGeminiGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#E9D5FF" />
                <stop offset="45%" stopColor="#9333EA" />
                <stop offset="100%" stopColor="#581C87" />
              </linearGradient>
            </defs>

            {/* Clean Tilted Orbital Loop */}
            <path
              d="M 270 156 C 160 166, 56 146, 48 102 C 40 58, 146 24, 266 28 C 386 32, 460 66, 448 104 C 438 134, 376 150, 312 153"
              stroke="url(#heroOrbitGrad)"
              strokeWidth="2.4"
              strokeLinecap="round"
              className="animate-nasa-orbit"
            />
            <path
              d="M 114 52 C 180 18, 318 16, 396 48"
              stroke={orbitAccent}
              strokeOpacity="0.48"
              strokeWidth="1.2"
              strokeLinecap="round"
            />

            {/* Orbital droplet node */}
            <circle cx="270" cy="156" r="4.2" fill={orbitAccent} />

            {/* Shining Purple Gemini-Style 4-Point Concave Star */}
            <g className="animate-red-star-shine">
              <path
                d="M 414 22 Q 417.5 40 435.5 43.5 Q 417.5 47 414 65 Q 410.5 47 392.5 43.5 Q 410.5 40 414 22 Z"
                fill="url(#redGeminiGrad)"
                stroke="#F3E8FF"
                strokeWidth="0.9"
              />
            </g>

            {/* Companion Tiny Shining Purple Gemini Glint */}
            <g className="animate-red-star-shine">
              <path
                d="M 86 128 Q 87.5 135 94.5 136.5 Q 87.5 138 86 145 Q 84.5 138 77.5 136.5 Q 84.5 135 86 128 Z"
                fill="#A855F7"
              />
            </g>
          </svg>

          <span
            className="font-display font-bold tracking-[0.14em] text-3xl sm:text-5xl leading-none relative z-10 drop-shadow-[0_4px_18px_rgba(0,0,0,0.45)] inline-flex items-baseline"
            style={{ color: ink }}
          >
            <span
              className="text-[#9333EA] drop-shadow-[0_0_16px_rgba(147,51,234,0.65)]"
              style={{ color: isNbg || dark ? '#A855F7' : '#9333EA' }}
            >
              X
            </span>
            <span>dimensions</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center select-none whitespace-nowrap shrink-0">
      <div
        className={`relative flex items-center justify-center ${
          compact ? 'px-5 py-2' : 'px-6 py-2.5'
        }`}
      >
        <svg
          viewBox="0 0 220 64"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
          fill="none"
          aria-hidden="true"
        >
          {/* Compact Orbit Loop Around Wordmark */}
          <path
            d="M 118 54 C 66 58, 16 50, 12 33 C 8 16, 58 6, 114 7 C 170 8, 208 20, 204 34 C 200 46, 170 51, 138 52"
            stroke={orbitStroke}
            strokeOpacity={dark ? 0.78 : 0.65}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle
            cx="118"
            cy="54"
            r="2"
            fill="#C6A75E"
          />

          {/* Shining Purple Gemini 4-Point Star */}
          <path
            d="M 191 5 Q 192.6 13 200.5 14.5 Q 192.6 16 191 24 Q 189.4 16 181.5 14.5 Q 189.4 13 191 5 Z"
            fill="#9333EA"
            className="animate-red-star-shine"
          />
        </svg>

        <span
          className={`font-display font-bold tracking-[0.1em] leading-none relative z-10 inline-flex items-baseline ${
            compact ? 'text-[14px]' : 'text-[16px]'
          }`}
          style={{ color: ink }}
        >
          <span style={{ color: isNbg || dark ? '#A855F7' : '#9333EA' }}>X</span>
          <span>dimensions</span>
        </span>
      </div>
    </div>
  );
};
