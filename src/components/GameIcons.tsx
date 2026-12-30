import React from 'react';

interface SpyHunterSvgGroupProps {
  code: string;
  isSelected?: boolean;
  movedThisTurn?: boolean;
  scale?: number;
}

/**
 * Pure-SVG classic Cold War Spy icon (glowing cyan fedora, white hatband,
 * wide curved brim, upturned trench-coat collar, subtle dashed perimeter ring)
 * with a crisp corner agent badge (A / B / C).
 */
export const SpyHunterSvgGroup: React.FC<SpyHunterSvgGroupProps> = ({
  code,
  isSelected = false,
  movedThisTurn = false,
  scale = 1,
}) => {
  const strokeColor = isSelected
    ? '#67E8F9'
    : movedThisTurn
      ? '#38BDF8'
      : '#22D3EE';
  const fillDark = movedThisTurn ? '#091B26' : '#072230';

  return (
    <g
      transform={scale !== 1 ? `scale(${scale})` : undefined}
      opacity={movedThisTurn ? 0.62 : 1}
    >
      {/* Active selection bright ring */}
      {isSelected && (
        <>
          <circle
            r="30"
            fill="rgba(34, 211, 238, 0.14)"
            stroke="#F8FAFC"
            strokeWidth="2.2"
          />
          <circle
            r="34"
            fill="none"
            stroke="#22D3EE"
            strokeWidth="1.2"
            strokeDasharray="6 5"
            opacity="0.75"
          />
        </>
      )}

      {/* Subtle dashed cyan perimeter ring matching the classic spy badge */}
      <circle
        r="24.5"
        fill="rgba(6, 24, 36, 0.72)"
        stroke={strokeColor}
        strokeWidth="1.6"
        strokeDasharray="3.8 4.2"
        opacity={isSelected ? 0.92 : 0.62}
      />

      {/* Classic Spy Silhouette (Fedora + Hatband + Brim + Upturned Collar) */}
      <g filter={movedThisTurn ? undefined : 'url(#glow-cyan)'}>
        {/* Upturned trench-coat collar & lapels */}
        <path
          d="M -11.5 4.2 C -15.4 6.6 -15.2 12.2 -11.6 14.4 L -9.9 17.8 C -8.6 19.7 -5.6 20.1 0 20.1 C 5.6 20.1 8.6 19.7 9.9 17.8 L 11.6 14.4 C 15.2 12.2 15.4 6.6 11.5 4.2 C 7.2 5.4 4.2 11.1 0 11.1 C -4.2 11.1 -7.2 5.4 -11.5 4.2 Z"
          fill={fillDark}
          stroke={strokeColor}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />

        {/* Shadowed face / chin curve under the brim */}
        <path
          d="M -6.4 4.3 Q 0 10.6 6.4 4.3"
          fill="rgba(34, 211, 238, 0.14)"
          stroke="#67E8F9"
          strokeWidth="1.65"
          strokeLinecap="round"
        />

        {/* Fedora crown with classic notched top */}
        <path
          d="M -9.8 -4.8 L -8 -16.2 C -7.2 -19.2 -4.5 -19.9 -2 -18.5 C -0.6 -17.7 0.6 -17.7 2 -18.5 C 4.5 -19.9 7.2 -19.2 8 -16.2 L 9.8 -4.8 Z"
          fill={fillDark}
          stroke={strokeColor}
          strokeWidth="2.35"
          strokeLinejoin="round"
        />

        {/* Wide curved fedora brim */}
        <path
          d="M -16.8 -1.8 C -17.3 -5.3 -12.7 -5.9 -9.7 -5.1 Q 0 -2.7 9.7 -5.1 C 12.7 -5.9 17.3 -5.3 16.8 -1.8 C 16 2.8 8.5 4.1 0 4.1 C -8.5 4.1 -16 2.8 -16.8 -1.8 Z"
          fill={fillDark}
          stroke={strokeColor}
          strokeWidth="2.35"
          strokeLinejoin="round"
        />

        {/* Crisp white/silver hatband */}
        <path
          d="M -9.6 -5.3 Q 0 -3.1 9.6 -5.3"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>

      {/* Corner Agent Identifier Badge (A / B / C or Tick when moved) */}
      <g transform="translate(18, -17)" pointerEvents="none">
        <circle
          r="9"
          fill={
            movedThisTurn
              ? '#0F172A'
              : isSelected
                ? '#22D3EE'
                : '#082F49'
          }
          stroke={
            movedThisTurn
              ? '#475569'
              : isSelected
                ? '#F8FAFC'
                : '#22D3EE'
          }
          strokeWidth="1.8"
        />
        {movedThisTurn ? (
          <path
            d="M -3.5 0.2 L -1 2.8 L 3.8 -2.6"
            fill="none"
            stroke="#94A3B8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <text
            x="0"
            y="3.8"
            textAnchor="middle"
            fill={isSelected ? '#020617' : '#ECFEFF'}
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="800"
          >
            {code}
          </text>
        )}
      </g>
    </g>
  );
};

interface AgentXSvgGroupProps {
  isActiveTurn?: boolean;
  label?: string;
}

/**
 * Dramatic, high-contrast Agent X board marker:
 * dual pulsing crimson radar waves, rotating target reticle,
 * dark crimson octagonal shield, and a blazing crimson-and-white X.
 */
export const AgentXSvgGroup: React.FC<AgentXSvgGroupProps> = ({
  isActiveTurn = false,
  label = 'AGENT X',
}) => {
  return (
    <g>
      {/* Dual animated pulsing crimson radar waves */}
      <circle
        r="24"
        fill="none"
        stroke="#F43F5E"
        strokeWidth="2.4"
        className="animate-agentx-pulse"
        pointerEvents="none"
      />
      <circle
        r="24"
        fill="none"
        stroke="#FB7185"
        strokeWidth="1.8"
        className="animate-agentx-pulse-delay"
        pointerEvents="none"
      />

      {/* Ambient crimson aura */}
      <circle
        r="31"
        fill="url(#agentx-aura)"
        pointerEvents="none"
      />

      {/* Slowly rotating segmented targeting reticle */}
      <circle
        r="27.5"
        fill="none"
        stroke={isActiveTurn ? '#FFF1F2' : '#FB7185'}
        strokeWidth={isActiveTurn ? 2.1 : 1.7}
        strokeDasharray="9 5"
        opacity="0.92"
        className="animate-agentx-spin"
        pointerEvents="none"
      />

      {/* 4 sharp N/S/E/W crosshair ticks */}
      <g stroke="#FDA4AF" strokeWidth="2.2" strokeLinecap="round" pointerEvents="none">
        <line x1="0" y1="-32" x2="0" y2="-23" />
        <line x1="0" y1="23" x2="0" y2="32" />
        <line x1="-32" y1="0" x2="-23" y2="0" />
        <line x1="23" y1="0" x2="32" y2="0" />
      </g>

      {/* Deep crimson-black octagonal core emblem */}
      <polygon
        points="0,-22 15.5,-15.5 22,0 15.5,15.5 0,22 -15.5,15.5 -22,0 -15.5,-15.5"
        fill="url(#agentx-core)"
        stroke="#FF2E5B"
        strokeWidth="2.8"
        filter="url(#glow-crimson-strong)"
      />

      {/* Dramatic blazing dual-layer X */}
      <g filter="url(#glow-crimson-strong)" pointerEvents="none">
        {/* Thick vivid crimson outer X blades */}
        <path
          d="M -11 -11 L 11 11 M 11 -11 L -11 11"
          stroke="#FF1E4D"
          strokeWidth="7.4"
          strokeLinecap="square"
        />
        {/* Bright white-rose inner razor X */}
        <path
          d="M -10.5 -10.5 L 10.5 10.5 M 10.5 -10.5 L -10.5 10.5"
          stroke="#FFF1F2"
          strokeWidth="3.2"
          strokeLinecap="square"
        />
      </g>

      {/* Bold top callout pill so Agent X is instantly spotted */}
      <g transform="translate(0, -40)" pointerEvents="none">
        <rect
          x="-34"
          y="-9"
          width="68"
          height="17"
          rx="3"
          fill="#881337"
          stroke="#FDA4AF"
          strokeWidth="1.4"
        />
        <text
          x="0"
          y="3"
          textAnchor="middle"
          fill="#FFF1F2"
          fontSize="9.5"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="800"
          letterSpacing="0.08em"
        >
          {label}
        </text>
      </g>
    </g>
  );
};

interface AgentXSightingSvgGroupProps {
  turnNumber: number;
  isFreshReveal: boolean;
  hasHunterOnNode: boolean;
}

/**
 * Dramatic Radar Reveal sighting beacon shown to Hunters when Agent X
 * surfaces on Reveal Turns (3, 7, 11, 15, 19).
 */
export const AgentXSightingSvgGroup: React.FC<AgentXSightingSvgGroupProps> = ({
  turnNumber,
  isFreshReveal,
  hasHunterOnNode,
}) => {
  return (
    <g pointerEvents="none">
      {/* Pulsing radar wave when sighting is active */}
      <circle
        r="24"
        fill="none"
        stroke="#F43F5E"
        strokeWidth={isFreshReveal ? 2.5 : 1.6}
        className="animate-agentx-pulse"
      />

      {/* Crimson sighting target circle */}
      <circle
        r="27"
        fill={isFreshReveal ? 'rgba(244, 63, 94, 0.22)' : 'rgba(244, 63, 94, 0.12)'}
        stroke="#F43F5E"
        strokeWidth={isFreshReveal ? 2.4 : 1.8}
        strokeDasharray="6 4"
      />

      {/* Dramatic X crosshair directly over the sighting city when no Hunter is covering it */}
      {!hasHunterOnNode && (
        <g
          opacity={isFreshReveal ? 0.96 : 0.72}
          filter="url(#glow-crimson-strong)"
        >
          <path
            d="M -13 -13 L 13 13 M 13 -13 L -13 13"
            stroke="#FF2E5B"
            strokeWidth="5.4"
            strokeLinecap="square"
          />
          <path
            d="M -12.5 -12.5 L 12.5 12.5 M 12.5 -12.5 L -12.5 12.5"
            stroke="#FFE4E6"
            strokeWidth="2.1"
            strokeLinecap="square"
          />
        </g>
      )}

      {/* High-contrast SEEN T# badge */}
      <g transform={`translate(0, ${hasHunterOnNode ? -42 : -36})`}>
        <rect
          x="-38"
          y="-9"
          width="76"
          height="17"
          rx="3"
          fill={isFreshReveal ? '#9F1239' : '#4C0519'}
          stroke={isFreshReveal ? '#FDA4AF' : '#F43F5E'}
          strokeWidth="1.4"
        />
        <text
          x="0"
          y="3"
          textAnchor="middle"
          fill="#FFF1F2"
          fontSize="9.5"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="800"
          letterSpacing="0.06em"
        >
          X · SEEN T{turnNumber}
        </text>
      </g>
    </g>
  );
};

/**
 * Compact standalone Spy SVG icon for UI chrome (Lobby, Command Deck, Help Manual).
 */
export const SpyIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="-28 -28 56 56"
    className={className}
    aria-hidden="true"
  >
    <circle
      r="24.5"
      fill="rgba(6, 24, 36, 0.72)"
      stroke="#22D3EE"
      strokeWidth="1.8"
      strokeDasharray="4 4"
      opacity="0.7"
    />
    <path
      d="M -11.5 4.2 C -15.4 6.6 -15.2 12.2 -11.6 14.4 L -9.9 17.8 C -8.6 19.7 -5.6 20.1 0 20.1 C 5.6 20.1 8.6 19.7 9.9 17.8 L 11.6 14.4 C 15.2 12.2 15.4 6.6 11.5 4.2 C 7.2 5.4 4.2 11.1 0 11.1 C -4.2 11.1 -7.2 5.4 -11.5 4.2 Z"
      fill="#072230"
      stroke="#22D3EE"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M -6.4 4.3 Q 0 10.6 6.4 4.3"
      fill="none"
      stroke="#67E8F9"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M -9.8 -4.8 L -8 -16.2 C -7.2 -19.2 -4.5 -19.9 -2 -18.5 C -0.6 -17.7 0.6 -17.7 2 -18.5 C 4.5 -19.9 7.2 -19.2 8 -16.2 L 9.8 -4.8 Z"
      fill="#072230"
      stroke="#22D3EE"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M -16.8 -1.8 C -17.3 -5.3 -12.7 -5.9 -9.7 -5.1 Q 0 -2.7 9.7 -5.1 C 12.7 -5.9 17.3 -5.3 16.8 -1.8 C 16 2.8 8.5 4.1 0 4.1 C -8.5 4.1 -16 2.8 -16.8 -1.8 Z"
      fill="#072230"
      stroke="#22D3EE"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M -9.6 -5.3 Q 0 -3.1 9.6 -5.3"
      fill="none"
      stroke="#E2E8F0"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Compact standalone Dramatic Agent X SVG icon for UI chrome.
 */
export const AgentXIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="-28 -28 56 56"
    className={className}
    aria-hidden="true"
  >
    <polygon
      points="0,-22 15.5,-15.5 22,0 15.5,15.5 0,22 -15.5,15.5 -22,0 -15.5,-15.5"
      fill="#4C0519"
      stroke="#FF2E5B"
      strokeWidth="2.8"
    />
    <path
      d="M -11 -11 L 11 11 M 11 -11 L -11 11"
      stroke="#FF1E4D"
      strokeWidth="7.2"
      strokeLinecap="square"
    />
    <path
      d="M -10.5 -10.5 L 10.5 10.5 M 10.5 -10.5 L -10.5 10.5"
      stroke="#FFF1F2"
      strokeWidth="3.2"
      strokeLinecap="square"
    />
  </svg>
);
