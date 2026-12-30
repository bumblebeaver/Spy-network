import React, { useMemo } from 'react';
import {
  computePossibleAgentXCities,
  getLegalAgentXMoves,
  getLegalHunterMoves,
} from '../game/engine';
import {
  AgentXGameState,
  GAME_RULES,
  HunterUnit,
  RoleId,
  TransitRoute,
} from '../game/types';

interface TacticalMapProps {
  state: AgentXGameState;
  viewerRole: RoleId;
  selectedHunterId: HunterUnit['id'] | null;
  showPossibleZones: boolean;
  highlightCityIds?: string[];
  onCityTap: (cityId: string) => void;
}

function getHexagonPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    pts.push(
      `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`
    );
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

function getFlightCurvePath(
  ax: number,
  ay: number,
  bx: number,
  by: number
): string {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy) || 1;
  // Gentle upward/outward arc so long-range flights never collide visually with roads
  const lift = Math.min(62, dist * 0.14);
  const nx = -dy / dist;
  const ny = dx / dist;
  const cx = mx + nx * lift;
  const cy = my + ny * lift;
  return `M ${ax} ${ay} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${bx} ${by}`;
}

export const TacticalMap: React.FC<TacticalMapProps> = ({
  state,
  viewerRole,
  selectedHunterId,
  showPossibleZones,
  highlightCityIds = [],
  onCityTap,
}) => {
  const nodesList = useMemo(() => Object.values(state.nodes), [state.nodes]);
  const highlightSet = useMemo(() => new Set(highlightCityIds), [highlightCityIds]);

  const showAgentXRealPosition =
    viewerRole === 'agent_x' || state.status === 'finished';

  const possibleCities = useMemo(() => {
    if (!showPossibleZones || viewerRole !== 'hunters' || state.status !== 'playing') {
      return new Set<string>();
    }
    return computePossibleAgentXCities(state);
  }, [showPossibleZones, viewerRole, state]);

  // Compute legal destinations and active origin city for the current player's turn
  const { activeOriginCityId, legalTargetMap } = useMemo(() => {
    const map = new Map<string, TransitRoute['type']>();
    if (state.status !== 'playing' || state.activeTurn !== viewerRole) {
      return { activeOriginCityId: null as string | null, legalTargetMap: map };
    }

    if (viewerRole === 'agent_x') {
      for (const m of getLegalAgentXMoves(state)) {
        map.set(m.cityId, m.transit);
      }
      return { activeOriginCityId: state.agentXCityId, legalTargetMap: map };
    }

    if (selectedHunterId) {
      const hunter = state.hunters.find((h) => h.id === selectedHunterId);
      if (hunter && !hunter.movedThisTurn) {
        for (const m of getLegalHunterMoves(state, hunter.id)) {
          map.set(m.cityId, m.transit);
        }
        return { activeOriginCityId: hunter.cityId, legalTargetMap: map };
      }
    }

    return { activeOriginCityId: null as string | null, legalTargetMap: map };
  }, [state, viewerRole, selectedHunterId]);

  const hunterByCity = useMemo(() => {
    const map = new Map<string, HunterUnit>();
    for (const h of state.hunters) {
      map.set(h.cityId, h);
    }
    return map;
  }, [state.hunters]);

  // Recent secret trail shown only to Agent X (or to everyone after match ends)
  const revealedHistorySegments = useMemo(() => {
    if (!showAgentXRealPosition || state.agentXHistory.length < 2) return [];
    const history =
      state.status === 'finished'
        ? state.agentXHistory
        : state.agentXHistory.slice(-5);
    const segs: Array<{ x1: number; y1: number; x2: number; y2: number; idx: number }> = [];
    for (let i = 0; i < history.length - 1; i++) {
      const from = state.nodes[history[i]];
      const to = state.nodes[history[i + 1]];
      if (from && to) {
        segs.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y, idx: i });
      }
    }
    return segs;
  }, [showAgentXRealPosition, state.agentXHistory, state.nodes, state.status]);

  return (
    <div
      className="relative w-full h-full flex items-center justify-center overflow-hidden select-none bg-[#070A0E]"
      style={{ touchAction: 'none' }}
    >
      <svg
        viewBox={`0 0 ${GAME_RULES.MAP_WIDTH} ${GAME_RULES.MAP_HEIGHT}`}
        className="w-full h-full max-w-full max-h-full"
        preserveAspectRatio="xMidYMid meet"
        role="application"
        aria-label="Spy Network Agent X Tactical Transit Map"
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
            <feGaussianBlur stdDeviation="4.5" result="blur" />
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
          <pattern id="agentx-grid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path
              d="M 50 0 L 0 0 0 50"
              fill="none"
              stroke="rgba(148, 163, 184, 0.055)"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        {/* War-room grid backdrop */}
        <rect
          x="0"
          y="0"
          width={GAME_RULES.MAP_WIDTH}
          height={GAME_RULES.MAP_HEIGHT}
          fill="#070A0E"
        />
        <rect
          x="0"
          y="0"
          width={GAME_RULES.MAP_WIDTH}
          height={GAME_RULES.MAP_HEIGHT}
          fill="url(#agentx-grid)"
          pointerEvents="none"
        />

        {/* Subtle war-room radar arcs */}
        <g pointerEvents="none" opacity="0.22" stroke="#1E293B" fill="none">
          <circle cx="500" cy="310" r="140" strokeDasharray="3 8" />
          <circle cx="500" cy="310" r="280" strokeDasharray="2 10" />
          <line x1="500" y1="18" x2="500" y2="602" strokeDasharray="3 9" />
          <line x1="18" y1="310" x2="982" y2="310" strokeDasharray="3 9" />
        </g>

        {/* Transit Routes: Road, Rail, Flight */}
        <g pointerEvents="none">
          {state.routes.map((route) => {
            const a = state.nodes[route.a];
            const b = state.nodes[route.b];
            if (!a || !b) return null;

            const isLegalFromActive =
              activeOriginCityId !== null &&
              ((route.a === activeOriginCityId && legalTargetMap.has(route.b)) ||
                (route.b === activeOriginCityId && legalTargetMap.has(route.a)));

            const baseStroke =
              route.type === 'flight'
                ? '#22D3EE'
                : route.type === 'rail'
                  ? '#F59E0B'
                  : '#64748B';

            const dash =
              route.type === 'flight'
                ? '10 6'
                : route.type === 'rail'
                  ? '6 5'
                  : '2 5';

            const opacity = isLegalFromActive
              ? 0.96
              : route.type === 'flight'
                ? 0.34
                : route.type === 'rail'
                  ? 0.42
                  : 0.48;

            const strokeWidth = isLegalFromActive
              ? 2.8
              : route.type === 'road'
                ? 1.4
                : 1.65;

            if (route.type === 'flight') {
              return (
                <path
                  key={route.id}
                  d={getFlightCurvePath(a.x, a.y, b.x, b.y)}
                  fill="none"
                  stroke={baseStroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dash}
                  opacity={opacity}
                  className={isLegalFromActive ? 'animate-dash-flow' : undefined}
                />
              );
            }

            return (
              <line
                key={route.id}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={baseStroke}
                strokeWidth={strokeWidth}
                strokeDasharray={dash}
                opacity={opacity}
                className={isLegalFromActive ? 'animate-dash-flow' : undefined}
              />
            );
          })}
        </g>

        {/* Agent X Trail (Visible to Agent X during match, or to everyone on debrief) */}
        {revealedHistorySegments.length > 0 && (
          <g pointerEvents="none">
            {revealedHistorySegments.map((seg) => (
              <line
                key={`trail-${seg.idx}`}
                x1={seg.x1}
                y1={seg.y1}
                x2={seg.x2}
                y2={seg.y2}
                stroke="#F43F5E"
                strokeWidth="2.4"
                strokeDasharray="4 4"
                opacity="0.55"
              />
            ))}
          </g>
        )}

        {/* Action Pulses */}
        <g pointerEvents="none">
          {state.pulses.map((p) => {
            const stroke =
              p.color === 'crimson'
                ? '#F43F5E'
                : p.color === 'amber'
                  ? '#F59E0B'
                  : '#22D3EE';
            return (
              <g key={p.id} transform={`translate(${p.x}, ${p.y})`}>
                <circle
                  r="34"
                  fill="none"
                  stroke={stroke}
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  opacity="0.85"
                />
                {p.label && (
                  <text
                    x="0"
                    y="-38"
                    textAnchor="middle"
                    fill={stroke}
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="700"
                  >
                    {p.label}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* 18 Global City Nodes & Active Pieces */}
        <g>
          {nodesList.map((city) => {
            const hunterHere = hunterByCity.get(city.id) || null;
            const isAgentXHere =
              showAgentXRealPosition && state.agentXCityId === city.id;
            const isLastRevealed =
              state.lastRevealedCityId === city.id &&
              state.lastRevealedTurn !== null;
            const legalTransit = legalTargetMap.get(city.id) || null;
            const isPossibleZone = possibleCities.has(city.id);
            const isHighlighted = highlightSet.has(city.id);
            const isSelectedHunterHere =
              hunterHere !== null &&
              viewerRole === 'hunters' &&
              state.activeTurn === 'hunters' &&
              hunterHere.id === selectedHunterId;

            const legalRingColor =
              legalTransit === 'flight'
                ? '#22D3EE'
                : legalTransit === 'rail'
                  ? '#F59E0B'
                  : '#E2E8F0';

            return (
              <g
                key={city.id}
                transform={`translate(${city.x}, ${city.y})`}
                className="cursor-pointer"
                onClick={() => onCityTap(city.id)}
              >
                {/* Generous >= 48x48px touch hitbox */}
                <circle r="38" fill="transparent" />

                {/* Tutorial Highlight Ring */}
                {isHighlighted && (
                  <circle
                    r="32"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                    filter="url(#glow-amber)"
                  />
                )}

                {/* Deduction Helper Ring ("Possible Zones" for Hunters) */}
                {isPossibleZone && !isHighlighted && (
                  <circle
                    r="27"
                    fill="rgba(245, 158, 11, 0.08)"
                    stroke="#F59E0B"
                    strokeWidth="1.6"
                    strokeDasharray="3 4"
                    opacity="0.85"
                  />
                )}

                {/* Last Known Radar Sighting Beacon (for Hunters) */}
                {isLastRevealed && !isAgentXHere && (
                  <g pointerEvents="none">
                    <circle
                      r="25"
                      fill="rgba(244, 63, 94, 0.1)"
                      stroke="#F43F5E"
                      strokeWidth="1.8"
                      strokeDasharray="4 3"
                    />
                    <text
                      x="0"
                      y="-29"
                      textAnchor="middle"
                      fill="#FDA4AF"
                      fontSize="8.5"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="700"
                    >
                      SEEN T{state.lastRevealedTurn}
                    </text>
                  </g>
                )}

                {/* Legal Move Target Ring */}
                {legalTransit && (
                  <circle
                    r="23"
                    fill="rgba(34, 211, 238, 0.08)"
                    stroke={legalRingColor}
                    strokeWidth="2.2"
                    strokeDasharray="4 3"
                  />
                )}

                {/* Base City Node Circle */}
                <circle
                  r={city.isHub ? 14.5 : 11.5}
                  fill="#0D131D"
                  stroke={
                    legalTransit
                      ? legalRingColor
                      : city.isHub
                        ? '#94A3B8'
                        : '#475569'
                  }
                  strokeWidth={city.isHub ? 2 : 1.5}
                />
                {city.isHub && !hunterHere && !isAgentXHere && (
                  <circle r="4" fill="#22D3EE" opacity="0.6" />
                )}

                {/* Hunter Piece (Glowing Cyan Diamond with A / B / C) */}
                {hunterHere && (
                  <g filter="url(#glow-cyan)">
                    {isSelectedHunterHere && (
                      <circle
                        r="24"
                        fill="none"
                        stroke="#F8FAFC"
                        strokeWidth="2"
                      />
                    )}
                    <polygon
                      points={getDiamondPoints(0, 0, 19)}
                      fill={hunterHere.movedThisTurn ? '#0A2530' : '#083344'}
                      stroke={hunterHere.movedThisTurn ? '#38BDF8' : '#22D3EE'}
                      strokeWidth={isSelectedHunterHere ? 2.6 : 2}
                      opacity={hunterHere.movedThisTurn ? 0.72 : 1}
                    />
                    <text
                      x="0"
                      y="4.5"
                      textAnchor="middle"
                      fill="#ECFEFF"
                      fontSize="13"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="700"
                      pointerEvents="none"
                    >
                      {hunterHere.code}
                    </text>
                  </g>
                )}

                {/* Agent X Piece (Glowing Crimson Hexagon with X — visible to Agent X or at Game Over) */}
                {isAgentXHere && (
                  <g
                    transform={hunterHere ? 'translate(14, -14)' : undefined}
                    filter="url(#glow-crimson)"
                  >
                    {viewerRole === 'agent_x' && state.activeTurn === 'agent_x' && (
                      <circle
                        r="24"
                        fill="none"
                        stroke="#F8FAFC"
                        strokeWidth="2"
                      />
                    )}
                    <polygon
                      points={getHexagonPoints(0, 0, 19)}
                      fill="#3F0A17"
                      stroke="#F43F5E"
                      strokeWidth="2.4"
                    />
                    <text
                      x="0"
                      y="4.5"
                      textAnchor="middle"
                      fill="#FFF1F2"
                      fontSize="13"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="700"
                      pointerEvents="none"
                    >
                      X
                    </text>
                  </g>
                )}

                {/* City Name Label */}
                <text
                  x="0"
                  y="31"
                  textAnchor="middle"
                  fill={
                    hunterHere
                      ? '#A5F3FC'
                      : isAgentXHere
                        ? '#FECDD3'
                        : legalTransit
                          ? '#F8FAFC'
                          : '#94A3B8'
                  }
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight={hunterHere || isAgentXHere || legalTransit ? '700' : '600'}
                  letterSpacing="0.06em"
                  pointerEvents="none"
                >
                  {city.name}
                </text>
              </g>
            );
          })}
        </g>

        {/* Compact Map Transit Key (Bottom-Left of SVG) */}
        <g transform="translate(18, 578)" pointerEvents="none">
          <rect
            x="0"
            y="0"
            width="282"
            height="28"
            rx="3"
            fill="rgba(11, 16, 23, 0.9)"
            stroke="rgba(51, 65, 85, 0.8)"
            strokeWidth="1"
          />
          {/* Road */}
          <line x1="12" y1="14" x2="34" y2="14" stroke="#94A3B8" strokeWidth="2" strokeDasharray="2 4" />
          <text x="40" y="17.5" fill="#CBD5E1" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            ROAD
          </text>
          {/* Rail */}
          <line x1="94" y1="14" x2="118" y2="14" stroke="#F59E0B" strokeWidth="2.2" strokeDasharray="6 4" />
          <text x="124" y="17.5" fill="#FDE68A" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            RAIL
          </text>
          {/* Flight */}
          <line x1="176" y1="14" x2="202" y2="14" stroke="#22D3EE" strokeWidth="2.2" strokeDasharray="9 4" />
          <text x="208" y="17.5" fill="#A5F3FC" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            FLIGHT
          </text>
        </g>
      </svg>
    </div>
  );
};
