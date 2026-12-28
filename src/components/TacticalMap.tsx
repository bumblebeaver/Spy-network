import React, { useMemo } from 'react';
import { computeVisibility, getOpponent } from '../game/engine';
import {
  CityNode,
  CovertOpType,
  GAME_CONSTANTS,
  GameState,
  PlayerId,
} from '../game/types';

interface TacticalMapProps {
  state: GameState;
  viewer: PlayerId;
  selectedNodeId: string | null;
  armedOp: Exclude<CovertOpType, 'sweep'> | null;
  highlightNodeIds?: string[];
  onNodeTap: (nodeId: string) => void;
  onBackgroundTap: () => void;
}

function getHexagonPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function getDiamondPoints(cx: number, cy: number, r: number): string {
  return [
    `${cx},${(cy - r).toFixed(1)}`,
    `${(cx + r).toFixed(1)},${cy}`,
    `${cx},${(cy + r).toFixed(1)}`,
    `${(cx - r).toFixed(1)},${cy}`,
  ].join(' ');
}

export const TacticalMap: React.FC<TacticalMapProps> = ({
  state,
  viewer,
  selectedNodeId,
  armedOp,
  highlightNodeIds = [],
  onNodeTap,
  onBackgroundTap,
}) => {
  const visibility = useMemo(
    () => computeVisibility(state, viewer),
    [state, viewer]
  );

  const opponent = getOpponent(viewer);
  const selectedNeighbors = useMemo(() => {
    if (!selectedNodeId) return new Set<string>();
    return new Set(state.adjacency[selectedNodeId] || []);
  }, [selectedNodeId, state.adjacency]);

  const highlightSet = useMemo(() => new Set(highlightNodeIds), [highlightNodeIds]);
  const nodesList = useMemo(() => Object.values(state.nodes), [state.nodes]);

  const getOwnerPalette = (owner: CityNode['owner']) => {
    if (owner === 'cyan') {
      return {
        stroke: '#22D3EE',
        fill: '#082A36',
        text: '#ECFEFF',
        glow: 'url(#glow-cyan)',
      };
    }
    if (owner === 'crimson') {
      return {
        stroke: '#F43F5E',
        fill: '#350D17',
        text: '#FFF1F2',
        glow: 'url(#glow-crimson)',
      };
    }
    return {
      stroke: '#64748B',
      fill: '#131922',
      text: '#CBD5E1',
      glow: undefined,
    };
  };

  return (
    <div
      className="relative w-full h-full flex items-center justify-center overflow-hidden select-none"
      style={{ touchAction: 'none' }}
    >
      <svg
        viewBox={`0 0 ${GAME_CONSTANTS.MAP_WIDTH} ${GAME_CONSTANTS.MAP_HEIGHT}`}
        className="w-full h-full max-w-full max-h-full"
        preserveAspectRatio="xMidYMid meet"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onBackgroundTap();
          }
        }}
        role="application"
        aria-label="Spy Network Tactical Map"
      >
        <defs>
          <filter id="glow-cyan" x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-crimson" x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-amber" x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <pattern id="war-grid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path
              d="M 50 0 L 0 0 0 50"
              fill="none"
              stroke="rgba(148, 163, 184, 0.055)"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        {/* War-room grid background */}
        <rect
          x="0"
          y="0"
          width={GAME_CONSTANTS.MAP_WIDTH}
          height={GAME_CONSTANTS.MAP_HEIGHT}
          fill="#070A0E"
          onClick={onBackgroundTap}
        />
        <rect
          x="0"
          y="0"
          width={GAME_CONSTANTS.MAP_WIDTH}
          height={GAME_CONSTANTS.MAP_HEIGHT}
          fill="url(#war-grid)"
          pointerEvents="none"
        />

        {/* Subtle war-room meridian & framing hairlines */}
        <g pointerEvents="none" opacity="0.28">
          <line
            x1={GAME_CONSTANTS.MAP_WIDTH / 2}
            y1="24"
            x2={GAME_CONSTANTS.MAP_WIDTH / 2}
            y2={GAME_CONSTANTS.MAP_HEIGHT - 24}
            stroke="#334155"
            strokeWidth="1"
            strokeDasharray="3 8"
          />
          <line
            x1="24"
            y1={GAME_CONSTANTS.MAP_HEIGHT / 2}
            x2={GAME_CONSTANTS.MAP_WIDTH - 24}
            y2={GAME_CONSTANTS.MAP_HEIGHT / 2}
            stroke="#1E293B"
            strokeWidth="1"
            strokeDasharray="3 10"
          />
          <circle
            cx={GAME_CONSTANTS.MAP_WIDTH / 2}
            cy={GAME_CONSTANTS.MAP_HEIGHT / 2}
            r="165"
            fill="none"
            stroke="#1E293B"
            strokeWidth="1"
            strokeDasharray="2 8"
          />
        </g>

        {/* Surveillance Sweep active tint */}
        {visibility.sweepActive && (
          <rect
            x="8"
            y="8"
            width={GAME_CONSTANTS.MAP_WIDTH - 16}
            height={GAME_CONSTANTS.MAP_HEIGHT - 16}
            fill="none"
            stroke={viewer === 'cyan' ? 'rgba(34, 211, 238, 0.35)' : 'rgba(244, 63, 94, 0.35)'}
            strokeWidth="1.5"
            strokeDasharray="8 6"
            pointerEvents="none"
          />
        )}

        {/* Dotted Flight Paths */}
        <g pointerEvents="none">
          {state.edges.map((edge) => {
            const a = state.nodes[edge.a];
            const b = state.nodes[edge.b];
            if (!a || !b) return null;

            const isConnectedToSelected =
              selectedNodeId !== null &&
              (edge.a === selectedNodeId || edge.b === selectedNodeId);

            const selectedColor = viewer === 'cyan' ? '#22D3EE' : '#F43F5E';

            return (
              <g key={edge.id}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={
                    isConnectedToSelected
                      ? selectedColor
                      : 'rgba(148, 163, 184, 0.24)'
                  }
                  strokeWidth={isConnectedToSelected ? 2.2 : 1.35}
                  strokeDasharray={isConnectedToSelected ? '5 7' : '3 7'}
                  opacity={isConnectedToSelected ? 0.9 : 0.72}
                  className={isConnectedToSelected ? 'animate-dash-flow' : undefined}
                />
              </g>
            );
          })}
        </g>

        {/* Visual Effects Layer (Sonar captures, clashes, sweeps, defections) */}
        <g pointerEvents="none">
          {state.effects.map((fx) => {
            const age = Math.min(1, Math.max(0, (state.elapsedMs - fx.createdAt) / fx.duration));
            const alpha = Math.max(0, 1 - age);
            const color =
              fx.type === 'defection' || fx.type === 'jam'
                ? '#F59E0B'
                : fx.owner === 'cyan'
                  ? '#22D3EE'
                  : '#F43F5E';

            if (fx.type === 'sweep') {
              return (
                <circle
                  key={fx.id}
                  cx={fx.x}
                  cy={fx.y}
                  r={24 + age * 880}
                  fill="none"
                  stroke={color}
                  strokeWidth={2.5 * (1 - age * 0.6)}
                  opacity={alpha * 0.75}
                />
              );
            }

            if (fx.type === 'capture') {
              return (
                <g key={fx.id}>
                  <circle
                    cx={fx.x}
                    cy={fx.y}
                    r={22 + age * 46}
                    fill="none"
                    stroke={color}
                    strokeWidth={2.5}
                    opacity={alpha * 0.85}
                  />
                  <circle
                    cx={fx.x}
                    cy={fx.y}
                    r={18 + age * 26}
                    fill="none"
                    stroke={color}
                    strokeWidth={1.2}
                    opacity={alpha * 0.6}
                  />
                </g>
              );
            }

            if (fx.type === 'defection') {
              return (
                <g key={fx.id}>
                  <circle
                    cx={fx.x}
                    cy={fx.y}
                    r={12 + age * 36}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth={2.4}
                    strokeDasharray="4 3"
                    opacity={alpha}
                  />
                  {fx.label && (
                    <text
                      x={fx.x}
                      y={fx.y - 16 - age * 18}
                      textAnchor="middle"
                      fill="#FCD34D"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="700"
                      opacity={alpha}
                    >
                      {fx.label}
                    </text>
                  )}
                </g>
              );
            }

            // Clash or Jam burst
            return (
              <g key={fx.id}>
                <circle
                  cx={fx.x}
                  cy={fx.y}
                  r={8 + age * 22}
                  fill="none"
                  stroke={color}
                  strokeWidth={1.8}
                  opacity={alpha}
                />
                {fx.label && (
                  <text
                    x={fx.x}
                    y={fx.y - 12 - age * 14}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="11"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="700"
                    opacity={alpha}
                  >
                    {fx.label}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* Moving Operative Squads */}
        <g pointerEvents="none">
          {state.squads.map((sq) => {
            if (!visibility.visibleSquadIds.has(sq.id)) return null;
            const from = state.nodes[sq.fromId];
            const to = state.nodes[sq.toId];
            if (!from || !to) return null;

            const x = from.x + (to.x - from.x) * sq.progress;
            const y = from.y + (to.y - from.y) * sq.progress;
            const angleDeg = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
            const isCyan = sq.owner === 'cyan';
            const fill = isCyan ? '#22D3EE' : '#F43F5E';
            const stroke = sq.isDefector ? '#F59E0B' : '#070A0E';

            return (
              <g key={sq.id} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
                {/* Direction Chevron / Glowing Triangle */}
                <g
                  transform={`rotate(${angleDeg.toFixed(1)})`}
                  filter={isCyan ? 'url(#glow-cyan)' : 'url(#glow-crimson)'}
                >
                  <polygon
                    points="11,0 -7,-6.5 -4,0 -7,6.5"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={sq.isDefector ? 1.8 : 1.1}
                  />
                </g>

                {/* Crisp Squad Number Badge */}
                <g transform="translate(0, -16)">
                  <rect
                    x="-13"
                    y="-8.5"
                    width="26"
                    height="15"
                    rx="2"
                    fill="#090D14"
                    stroke={sq.isDefector ? '#F59E0B' : fill}
                    strokeWidth="1.1"
                  />
                  <text
                    x="0"
                    y="2.5"
                    textAnchor="middle"
                    fill={isCyan ? '#ECFEFF' : '#FFF1F2'}
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="700"
                  >
                    {sq.count}
                  </text>
                </g>
              </g>
            );
          })}
        </g>

        {/* 16 Global City Nodes */}
        <g>
          {nodesList.map((node) => {
            const isVisible = visibility.visibleNodes.has(node.id);
            const isSelected = selectedNodeId === node.id;
            const isNeighborOfSelected = selectedNeighbors.has(node.id);
            const isJammed = node.jammedUntil > state.elapsedMs;
            const jamSecondsLeft = isJammed
              ? Math.ceil((node.jammedUntil - state.elapsedMs) / 1000)
              : 0;
            const isCompromisedVisible = node.compromisedBy === viewer;
            const isValidOpTarget =
              armedOp !== null &&
              node.owner === opponent &&
              !(armedOp === 'double_agent' && node.compromisedBy === viewer);
            const isHighlighted = highlightSet.has(node.id);

            const palette = getOwnerPalette(node.owner);
            const showSpec = isVisible ? node.specialization : 'safe_house';
            const opCount = Math.floor(node.operatives);

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onNodeTap(node.id);
                }}
              >
                {/* Generous >= 48x48px touch hitbox */}
                <circle r="40" fill="transparent" />

                {/* Tutorial Highlight Beacon */}
                {isHighlighted && (
                  <circle
                    r="35"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2.4"
                    strokeDasharray="6 4"
                    filter="url(#glow-amber)"
                  />
                )}

                {/* Valid Neighbor Destination Ring when a friendly city is selected */}
                {isNeighborOfSelected && !armedOp && (
                  <circle
                    r="32"
                    fill="none"
                    stroke={viewer === 'cyan' ? '#22D3EE' : '#F43F5E'}
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    opacity="0.7"
                  />
                )}

                {/* Armed Covert Op Targeting Reticle on Enemy Cities */}
                {isValidOpTarget && (
                  <g filter="url(#glow-amber)">
                    <circle
                      r="33"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                    />
                    <line x1="-38" y1="0" x2="-28" y2="0" stroke="#F59E0B" strokeWidth="1.8" />
                    <line x1="28" y1="0" x2="38" y2="0" stroke="#F59E0B" strokeWidth="1.8" />
                    <line x1="0" y1="-38" x2="0" y2="-28" stroke="#F59E0B" strokeWidth="1.8" />
                    <line x1="0" y1="28" x2="0" y2="38" stroke="#F59E0B" strokeWidth="1.8" />
                  </g>
                )}

                {/* Selection Outer Ring */}
                {isSelected && (
                  <circle
                    r="31"
                    fill="none"
                    stroke="#F8FAFC"
                    strokeWidth="2"
                    opacity="0.95"
                  />
                )}

                {/* HQ Outer Classification Ring */}
                {node.isHQ && (
                  <circle
                    r="28.5"
                    fill="none"
                    stroke={palette.stroke}
                    strokeWidth="1.1"
                    strokeDasharray="2 3"
                    opacity="0.65"
                  />
                )}

                {/* Signal Jam Active Ring */}
                {isJammed && (
                  <circle
                    r="29"
                    fill="rgba(245, 158, 11, 0.08)"
                    stroke="#F59E0B"
                    strokeWidth="2.2"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Main Specialization Vector Shape */}
                <g filter={isVisible || node.owner !== 'neutral' ? palette.glow : undefined}>
                  {showSpec === 'intel_hub' ? (
                    <>
                      <polygon
                        points={getHexagonPoints(0, 0, 24)}
                        fill={palette.fill}
                        stroke={palette.stroke}
                        strokeWidth={isSelected ? 2.8 : 2.1}
                      />
                      <polygon
                        points={getHexagonPoints(0, 0, 18.5)}
                        fill="none"
                        stroke={palette.stroke}
                        strokeWidth="0.8"
                        opacity="0.45"
                      />
                    </>
                  ) : showSpec === 'black_site' ? (
                    <>
                      <polygon
                        points={getDiamondPoints(0, 0, 26)}
                        fill={palette.fill}
                        stroke={palette.stroke}
                        strokeWidth={isSelected ? 2.8 : 2.2}
                      />
                      <polygon
                        points={getDiamondPoints(0, 0, 20)}
                        fill="none"
                        stroke={palette.stroke}
                        strokeWidth="0.9"
                        opacity="0.55"
                      />
                    </>
                  ) : (
                    <circle
                      r="21.5"
                      fill={palette.fill}
                      stroke={palette.stroke}
                      strokeWidth={isSelected ? 2.8 : 2}
                      strokeDasharray={!isVisible ? '3 2' : undefined}
                      opacity={!isVisible ? 0.78 : 1}
                    />
                  )}
                </g>

                {/* Operative Count or Encrypted Symbol */}
                <text
                  x="0"
                  y="4.5"
                  textAnchor="middle"
                  fill={isVisible ? palette.text : '#94A3B8'}
                  fontSize={isVisible ? '14' : '13'}
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="700"
                  pointerEvents="none"
                >
                  {isVisible ? opCount : '?'}
                </text>

                {/* Specialization Tiny Indicator Icon / Code inside bottom of node */}
                {isVisible && showSpec !== 'safe_house' && (
                  <text
                    x="0"
                    y="15.5"
                    textAnchor="middle"
                    fill={palette.stroke}
                    fontSize="7"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="700"
                    pointerEvents="none"
                  >
                    {showSpec === 'intel_hub' ? '2X' : '1.5X'}
                  </text>
                )}

                {/* Double Agent Covert Marker (Visible ONLY to the planting player) */}
                {isCompromisedVisible && (
                  <g transform="translate(22, -20)" pointerEvents="none">
                    <rect
                      x="-9"
                      y="-7"
                      width="18"
                      height="13"
                      rx="2"
                      fill="#1C1917"
                      stroke="#F59E0B"
                      strokeWidth="1.2"
                    />
                    <text
                      x="0"
                      y="2.5"
                      textAnchor="middle"
                      fill="#FCD34D"
                      fontSize="8"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="700"
                    >
                      DA
                    </text>
                  </g>
                )}

                {/* Jammed Countdown Tag */}
                {isJammed && (
                  <g transform="translate(0, -33)" pointerEvents="none">
                    <rect
                      x="-25"
                      y="-7.5"
                      width="50"
                      height="13"
                      rx="2"
                      fill="#1C1308"
                      stroke="#F59E0B"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="2"
                      textAnchor="middle"
                      fill="#FBBF24"
                      fontSize="8"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="700"
                    >
                      JAM {jamSecondsLeft}S
                    </text>
                  </g>
                )}

                {/* City Name Label */}
                <g transform="translate(0, 35)" pointerEvents="none">
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    fill={
                      node.owner === 'cyan'
                        ? '#A5F3FC'
                        : node.owner === 'crimson'
                          ? '#FECDD3'
                          : '#94A3B8'
                    }
                    fontSize="10.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="600"
                    letterSpacing="0.06em"
                  >
                    {node.name}
                  </text>
                  {!isVisible && (
                    <text
                      x="0"
                      y="11"
                      textAnchor="middle"
                      fill="#64748B"
                      fontSize="8"
                      fontFamily="IBM Plex Mono, monospace"
                      letterSpacing="0.08em"
                    >
                      ENCRYPTED
                    </text>
                  )}
                  {isVisible && node.isHQ && (
                    <text
                      x="0"
                      y="11"
                      textAnchor="middle"
                      fill={palette.stroke}
                      fontSize="8"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="700"
                      letterSpacing="0.1em"
                    >
                      HQ
                    </text>
                  )}
                </g>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};
