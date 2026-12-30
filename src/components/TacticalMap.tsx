import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TacticalHint } from '../game/ai';
import {
  computePossibleAgentXCities,
  getLegalAgentXMoves,
  getLegalHunterMoves,
} from '../game/engine';
import {
  AgentXGameState,
  HunterUnit,
  RoleId,
  TransitRoute,
} from '../game/types';
import {
  AgentXSightingSvgGroup,
  AgentXSvgGroup,
  SpyHunterSvgGroup,
} from './GameIcons';

interface TacticalMapProps {
  state: AgentXGameState;
  viewerRole: RoleId;
  selectedHunterId: HunterUnit['id'] | null;
  showPossibleZones: boolean;
  highlightCityIds?: string[];
  activeHint?: TacticalHint | null;
  onCityTap: (cityId: string) => void;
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
  // Gentle outward arc so long-range purple flights cleanly clear straight road/rail lines
  const lift = Math.min(72, dist * 0.125);
  const nx = -dy / dist;
  const ny = dx / dist;
  const cx = mx + nx * lift;
  const cy = my + ny * lift;
  return `M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
}

export const TacticalMap: React.FC<TacticalMapProps> = ({
  state,
  viewerRole,
  selectedHunterId,
  showPossibleZones,
  highlightCityIds = [],
  activeHint = null,
  onCityTap,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState<{ width: number; height: number }>({
    width: 1280,
    height: 620,
  });

  // Measure actual container pixels so the map spans 100% of screen width AND height on every display ratio
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 80 && rect.height > 80) {
        setViewport({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const nodesList = useMemo(() => Object.values(state.nodes), [state.nodes]);
  const highlightSet = useMemo(() => new Set(highlightCityIds), [highlightCityIds]);

  // Compute normalized city coordinate bounds & responsive projection into live container pixels
  const { projectPoint, projectedNodes, iconScale } = useMemo(() => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const c of nodesList) {
      if (c.x < minX) minX = c.x;
      if (c.x > maxX) maxX = c.x;
      if (c.y < minY) minY = c.y;
      if (c.y > maxY) maxY = c.y;
    }

    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);

    const w = viewport.width;
    const h = viewport.height;

    const padLeft = Math.max(62, Math.min(92, w * 0.045));
    const padRight = Math.max(62, Math.min(92, w * 0.045));
    const padTop = Math.max(58, Math.min(82, h * 0.1));
    const padBottom = Math.max(48, Math.min(68, h * 0.088));

    const usableW = Math.max(160, w - padLeft - padRight);
    const usableH = Math.max(140, h - padTop - padBottom);

    const project = (rawX: number, rawY: number) => ({
      x: padLeft + ((rawX - minX) / spanX) * usableW,
      y: padTop + ((rawY - minY) / spanY) * usableH,
    });

    const mapped: Record<string, { x: number; y: number }> = {};
    for (const c of nodesList) {
      mapped[c.id] = project(c.x, c.y);
    }

    const scale = Math.max(0.86, Math.min(1.12, Math.min(w / 1150, h / 540)));

    return { projectPoint: project, projectedNodes: mapped, iconScale: scale };
  }, [nodesList, viewport.width, viewport.height]);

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
      const from = projectedNodes[history[i]];
      const to = projectedNodes[history[i + 1]];
      if (from && to) {
        segs.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y, idx: i });
      }
    }
    return segs;
  }, [showAgentXRealPosition, state.agentXHistory, projectedNodes, state.status]);

  // Render Agent X, Hunters, and Hint target AFTER empty cities so icons & badges always sit on top
  const sortedNodes = useMemo(() => {
    return [...nodesList].sort((a, b) => {
      const aScore =
        (activeHint?.toCityId === a.id ? 4 : 0) +
        (showAgentXRealPosition && state.agentXCityId === a.id ? 3 : 0) +
        (hunterByCity.has(a.id) ? 2 : 0) +
        (state.lastRevealedCityId === a.id ? 1 : 0);
      const bScore =
        (activeHint?.toCityId === b.id ? 4 : 0) +
        (showAgentXRealPosition && state.agentXCityId === b.id ? 3 : 0) +
        (hunterByCity.has(b.id) ? 2 : 0) +
        (state.lastRevealedCityId === b.id ? 1 : 0);
      return aScore - bScore;
    });
  }, [
    nodesList,
    activeHint?.toCityId,
    showAgentXRealPosition,
    state.agentXCityId,
    state.lastRevealedCityId,
    hunterByCity,
  ]);

  const centerX = viewport.width / 2;
  const centerY = viewport.height / 2;
  const maxR = Math.min(viewport.width, viewport.height) * 0.44;

  // Check if activeHint corresponds to a flight route so we match the curved geometry
  const hintFromPt = activeHint?.fromCityId ? projectedNodes[activeHint.fromCityId] : null;
  const hintToPt = activeHint?.toCityId ? projectedNodes[activeHint.toCityId] : null;
  const hintRoute =
    activeHint?.fromCityId && activeHint?.toCityId
      ? state.routes.find(
          (r) =>
            (r.a === activeHint.fromCityId && r.b === activeHint.toCityId) ||
            (r.b === activeHint.fromCityId && r.a === activeHint.toCityId)
        )
      : null;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none bg-[#070A0E]"
      style={{
        touchAction: 'none',
        backgroundImage:
          'linear-gradient(to right, rgba(148,163,184,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.055) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
      }}
    >
      <svg
        width={viewport.width}
        height={viewport.height}
        viewBox={`0 0 ${viewport.width} ${viewport.height}`}
        className="block w-full h-full"
        role="application"
        aria-label="Spy Network Agent X Tactical Transit Map"
      >
        <defs>
          <filter id="glow-cyan" x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-crimson" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-crimson-strong" x="-65%" y="-65%" width="230%" height="230%">
            <feGaussianBlur stdDeviation="6.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-amber" x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation="3.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="agentx-aura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.48" />
            <stop offset="65%" stopColor="#BE123C" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#BE123C" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="agentx-core" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#7F1D1D" />
            <stop offset="100%" stopColor="#1F040C" />
          </radialGradient>
          <marker
            id="hint-arrowhead"
            markerWidth="10"
            markerHeight="10"
            refX="7"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 8 3.5, 0 7" fill="#FDE047" />
          </marker>
        </defs>

        {/* Subtle war-room radar arcs centered on full live viewport */}
        <g pointerEvents="none" opacity="0.22" stroke="#1E293B" fill="none">
          <circle cx={centerX} cy={centerY} r={maxR * 0.45} strokeDasharray="3 8" />
          <circle cx={centerX} cy={centerY} r={maxR * 0.9} strokeDasharray="2 10" />
          <circle cx={centerX} cy={centerY} r={maxR * 1.45} strokeDasharray="2 12" />
          <line x1={centerX} y1="10" x2={centerX} y2={viewport.height - 10} strokeDasharray="3 9" />
          <line x1="12" y1={centerY} x2={viewport.width - 12} y2={centerY} strokeDasharray="3 9" />
        </g>

        {/* Transit Routes: Green Road, Amber Rail, Purple Flight */}
        <g pointerEvents="none">
          {state.routes.map((route) => {
            const a = projectedNodes[route.a];
            const b = projectedNodes[route.b];
            if (!a || !b) return null;

            const isLegalFromActive =
              activeOriginCityId !== null &&
              ((route.a === activeOriginCityId && legalTargetMap.has(route.b)) ||
                (route.b === activeOriginCityId && legalTargetMap.has(route.a)));

            const baseStroke =
              route.type === 'flight'
                ? isLegalFromActive
                  ? '#C084FC'
                  : '#A855F7'
                : route.type === 'rail'
                  ? isLegalFromActive
                    ? '#FBBF24'
                    : '#F59E0B'
                  : isLegalFromActive
                    ? '#4ADE80'
                    : '#22C55E';

            const dash =
              route.type === 'flight'
                ? '10 6'
                : route.type === 'rail'
                  ? '7 5'
                  : '2.5 5';

            const opacity = isLegalFromActive
              ? 0.98
              : route.type === 'flight'
                ? 0.46
                : route.type === 'rail'
                  ? 0.44
                  : 0.44;

            const strokeWidth = isLegalFromActive
              ? 3.2
              : route.type === 'road'
                ? 1.75
                : 1.9;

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
                strokeWidth="3"
                strokeDasharray="5 5"
                opacity="0.65"
              />
            ))}
          </g>
        )}

        {/* Tactical Hint Recommended Route Vector */}
        {hintFromPt && hintToPt && (
          <g pointerEvents="none" filter="url(#glow-amber)">
            {hintRoute?.type === 'flight' ? (
              <path
                d={getFlightCurvePath(
                  hintFromPt.x,
                  hintFromPt.y,
                  hintToPt.x,
                  hintToPt.y
                )}
                fill="none"
                stroke="#FDE047"
                strokeWidth="4.2"
                strokeDasharray="10 6"
                className="animate-dash-flow"
                markerEnd="url(#hint-arrowhead)"
              />
            ) : (
              <line
                x1={hintFromPt.x}
                y1={hintFromPt.y}
                x2={hintToPt.x}
                y2={hintToPt.y}
                stroke="#FDE047"
                strokeWidth="4.2"
                strokeDasharray="10 6"
                className="animate-dash-flow"
                markerEnd="url(#hint-arrowhead)"
              />
            )}
          </g>
        )}

        {/* Action Pulses */}
        <g pointerEvents="none">
          {state.pulses.map((p) => {
            const pt = projectPoint(p.x, p.y);
            const stroke =
              p.color === 'crimson'
                ? '#F43F5E'
                : p.color === 'amber'
                  ? '#F59E0B'
                  : '#22D3EE';
            return (
              <g key={p.id} transform={`translate(${pt.x}, ${pt.y})`}>
                <circle
                  r={38 * iconScale}
                  fill="none"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeDasharray="6 4"
                  opacity="0.88"
                />
                {p.label && p.type !== 'reveal' && (
                  <text
                    x="0"
                    y={-44 * iconScale}
                    textAnchor="middle"
                    fill={stroke}
                    fontSize="10.5"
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
          {sortedNodes.map((city) => {
            const pt = projectedNodes[city.id];
            if (!pt) return null;

            const hunterHere = hunterByCity.get(city.id) || null;
            const isAgentXHere =
              showAgentXRealPosition && state.agentXCityId === city.id;
            const isLastRevealed =
              state.lastRevealedCityId === city.id &&
              state.lastRevealedTurn !== null;
            const isFreshReveal =
              isLastRevealed && state.lastRevealedTurn === state.turn;
            const legalTransit = legalTargetMap.get(city.id) || null;
            const isPossibleZone = possibleCities.has(city.id);
            const isHighlighted = highlightSet.has(city.id);
            const isHintTarget = activeHint?.toCityId === city.id;
            const isSelectedHunterHere =
              hunterHere !== null &&
              viewerRole === 'hunters' &&
              state.activeTurn === 'hunters' &&
              hunterHere.id === selectedHunterId;

            const legalRingColor =
              legalTransit === 'flight'
                ? '#C084FC'
                : legalTransit === 'rail'
                  ? '#FBBF24'
                  : '#4ADE80';

            const labelY = isAgentXHere || hunterHere ? 36 : 29;

            return (
              <g
                key={city.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                className="cursor-pointer"
                onClick={() => onCityTap(city.id)}
              >
                <g transform={`scale(${iconScale})`}>
                  {/* Generous >= 48x48px touch hitbox */}
                  <circle r="40" fill="transparent" />

                  {/* Tactical Hint Recommended Target Ring & Badge */}
                  {isHintTarget && (
                    <g pointerEvents="none">
                      <circle
                        r="34"
                        fill="rgba(250, 204, 21, 0.14)"
                        stroke="#FDE047"
                        strokeWidth="2.8"
                        strokeDasharray="6 4"
                        filter="url(#glow-amber)"
                      />
                      <g transform="translate(0, -40)">
                        <rect
                          x="-24"
                          y="-9"
                          width="48"
                          height="16"
                          rx="3"
                          fill="#854D0E"
                          stroke="#FDE047"
                          strokeWidth="1.4"
                        />
                        <text
                          x="0"
                          y="2.5"
                          textAnchor="middle"
                          fill="#FEF9C3"
                          fontSize="9.5"
                          fontFamily="IBM Plex Mono, monospace"
                          fontWeight="800"
                          letterSpacing="0.06em"
                        >
                          HINT
                        </text>
                      </g>
                    </g>
                  )}

                  {/* Tutorial Highlight Ring */}
                  {isHighlighted && !isHintTarget && (
                    <circle
                      r="35"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="2.6"
                      strokeDasharray="6 4"
                      filter="url(#glow-amber)"
                    />
                  )}

                  {/* Deduction Helper Ring ("Possible Zones" for Hunters) */}
                  {isPossibleZone && !isHighlighted && !isHintTarget && (
                    <circle
                      r="31"
                      fill="rgba(245, 158, 11, 0.09)"
                      stroke="#F59E0B"
                      strokeWidth="1.8"
                      strokeDasharray="4 4"
                      opacity="0.9"
                    />
                  )}

                  {/* Legal Move Target Ring */}
                  {legalTransit && (
                    <circle
                      r="25"
                      fill="rgba(255, 255, 255, 0.04)"
                      stroke={legalRingColor}
                      strokeWidth="2.4"
                      strokeDasharray="5 3"
                    />
                  )}

                  {/* Base City Node Circle */}
                  <circle
                    r={city.isHub ? 15 : 12}
                    fill="#0D131D"
                    stroke={
                      isHintTarget
                        ? '#FDE047'
                        : legalTransit
                          ? legalRingColor
                          : city.isHub
                            ? '#A855F7'
                            : '#475569'
                    }
                    strokeWidth={city.isHub ? 2.2 : 1.6}
                  />
                  {city.isHub && !hunterHere && !isAgentXHere && (
                    <circle r="4.2" fill="#C084FC" opacity="0.72" />
                  )}

                  {/* Last Known Radar Sighting Beacon (for Hunters) */}
                  {isLastRevealed && !isAgentXHere && state.lastRevealedTurn !== null && (
                    <AgentXSightingSvgGroup
                      turnNumber={state.lastRevealedTurn}
                      isFreshReveal={isFreshReveal}
                      hasHunterOnNode={hunterHere !== null}
                    />
                  )}

                  {/* Hunter Piece: Classic Glowing Cyan Spy Icon with A / B / C Badge */}
                  {hunterHere && (
                    <SpyHunterSvgGroup
                      code={hunterHere.code}
                      isSelected={isSelectedHunterHere}
                      movedThisTurn={hunterHere.movedThisTurn}
                      scale={1.06}
                    />
                  )}

                  {/* Dramatic Agent X Piece (Visible to Agent X or at Game Over) */}
                  {isAgentXHere && (
                    <g transform={hunterHere ? 'translate(24, -14)' : undefined}>
                      <AgentXSvgGroup
                        isActiveTurn={
                          viewerRole === 'agent_x' &&
                          state.activeTurn === 'agent_x' &&
                          state.status === 'playing'
                        }
                        label={
                          state.status === 'finished' &&
                          state.outcome?.winner === 'hunters'
                            ? 'CAPTURED'
                            : 'AGENT X'
                        }
                      />
                    </g>
                  )}

                  {/* City Name Label */}
                  <text
                    x="0"
                    y={labelY}
                    textAnchor="middle"
                    fill={
                      isHintTarget
                        ? '#FEF08A'
                        : isAgentXHere
                          ? '#FFE4E6'
                          : hunterHere
                            ? '#A5F3FC'
                            : legalTransit
                              ? '#F8FAFC'
                              : '#94A3B8'
                    }
                    fontSize="11"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={
                      isHintTarget || hunterHere || isAgentXHere || legalTransit
                        ? '700'
                        : '600'
                    }
                    letterSpacing="0.06em"
                    pointerEvents="none"
                  >
                    {city.name}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Sleek Floating Transit Key tucked into bottom-left corner of full-bleed viewport */}
      <div
        className="pointer-events-none absolute bottom-2 left-2.5 z-10 flex items-center gap-3 px-2.5 py-1 rounded bg-[#0A0E14]/90 border border-slate-800/90 font-mono text-[10px] tracking-wider"
        aria-hidden="true"
      >
        <span className="flex items-center gap-1.5 text-emerald-300">
          <svg width="20" height="8" viewBox="0 0 20 8">
            <line x1="0" y1="4" x2="20" y2="4" stroke="#4ADE80" strokeWidth="2.2" strokeDasharray="2.5 4" />
          </svg>
          ROAD
        </span>
        <span className="flex items-center gap-1.5 text-amber-200">
          <svg width="20" height="8" viewBox="0 0 20 8">
            <line x1="0" y1="4" x2="20" y2="4" stroke="#FBBF24" strokeWidth="2.2" strokeDasharray="6 4" />
          </svg>
          RAIL
        </span>
        <span className="flex items-center gap-1.5 text-purple-300">
          <svg width="20" height="8" viewBox="0 0 20 8">
            <line x1="0" y1="4" x2="20" y2="4" stroke="#C084FC" strokeWidth="2.2" strokeDasharray="8 4" />
          </svg>
          FLIGHT
        </span>
      </div>
    </div>
  );
};
