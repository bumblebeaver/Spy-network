import {
  computePossibleAgentXCities,
  getLegalAgentXMoves,
  getLegalHunterMoves,
  getNeighborRoutes,
  isRevealTurn,
} from './engine';
import { AgentXGameState, PlayerAction } from './types';

function bfsDistancesFrom(
  state: AgentXGameState,
  startCityId: string
): Record<string, number> {
  const dist: Record<string, number> = { [startCityId]: 0 };
  const queue: string[] = [startCityId];
  let head = 0;

  while (head < queue.length) {
    const curr = queue[head++];
    const d = dist[curr];
    for (const nb of getNeighborRoutes(state, curr)) {
      if (dist[nb.cityId] === undefined) {
        dist[nb.cityId] = d + 1;
        queue.push(nb.cityId);
      }
    }
  }
  return dist;
}

/**
 * Smart AI for Agent X (evades 3 Hunters, uses Blackout & Double Move strategically).
 */
export function computeAgentXAiAction(
  state: AgentXGameState,
  tutorialPassive = false
): PlayerAction | null {
  if (state.status !== 'playing' || state.activeTurn !== 'agent_x') return null;

  const legal = getLegalAgentXMoves(state);
  if (legal.length === 0) return null;

  const hunterDists = state.hunters.map((h) => bfsDistancesFrom(state, h.cityId));
  const prevCity =
    state.agentXHistory.length >= 2
      ? state.agentXHistory[state.agentXHistory.length - 2]
      : null;

  const scored = legal.map((move) => {
    const dists = hunterDists.map((dm) => dm[move.cityId] ?? 5);
    const minDist = Math.min(...dists);
    const sumDist = dists.reduce((a, b) => a + b, 0);
    const degree = getNeighborRoutes(state, move.cityId).length;

    let score = minDist * 35 + sumDist * 8 + degree * 5;
    if (move.cityId === prevCity) score -= 16;
    // Slight preference for flights/rail when fleeing close hunters
    if (minDist >= 2 && move.transit === 'flight') score += 6;
    // Small deterministic tie-breaker jitter based on turn + charCode
    score += ((state.turn * 17 + move.cityId.charCodeAt(0)) % 7) * 0.5;
    return { move, score, minDist };
  });

  scored.sort((a, b) => b.score - a.score);
  const chosen = scored[0];

  if (tutorialPassive) {
    return {
      type: 'AGENT_X_MOVE',
      toCityId: chosen.move.cityId,
      transit: chosen.move.transit,
      useBlackout: false,
      startDoubleMove: false,
    };
  }

  // Decide whether to spend a Blackout (best right after a reveal turn or on a flight!)
  const justRevealed =
    state.lastRevealedTurn !== null && state.turn === state.lastRevealedTurn + 1;
  const useBlackout =
    state.agentXBlackoutsLeft > 0 &&
    !isRevealTurn(state.turn) &&
    (justRevealed || (chosen.move.transit === 'flight' && state.turn >= 5));

  // Decide whether to spend a Double Move (on a reveal turn to slip away, or when boxed close!)
  const currentHunterMinDist = Math.min(
    ...hunterDists.map((dm) => dm[state.agentXCityId] ?? 5)
  );
  const startDoubleMove =
    !state.agentXDoubleMoveActive &&
    state.agentXDoubleMovesLeft > 0 &&
    ((isRevealTurn(state.turn) && state.turn >= 7 && chosen.minDist <= 2) ||
      (currentHunterMinDist <= 1 && chosen.minDist <= 1));

  return {
    type: 'AGENT_X_MOVE',
    toCityId: chosen.move.cityId,
    transit: chosen.move.transit,
    useBlackout,
    startDoubleMove,
  };
}

/**
 * Smart AI for the 3 Hunters (strictly respects hidden movement using computePossibleAgentXCities!).
 */
export function computeHunterAiAction(
  state: AgentXGameState
): PlayerAction | null {
  if (state.status !== 'playing' || state.activeTurn !== 'hunters') return null;

  const possibleCities = Array.from(computePossibleAgentXCities(state));

  // Use Radar Scan if we haven't had a sighting in 2+ turns and have scans remaining
  const turnsSinceReveal =
    state.lastRevealedTurn !== null ? state.turn - state.lastRevealedTurn : state.turn;
  const alreadyScannedThisTurn = state.lastScanResult?.turn === state.turn;
  if (
    !alreadyScannedThisTurn &&
    state.hunterScansLeft > 0 &&
    state.turn >= 5 &&
    turnsSinceReveal >= 2 &&
    possibleCities.length >= 3 &&
    state.hunters.every((h) => !h.movedThisTurn)
  ) {
    return { type: 'HUNTER_RADAR_SCAN' };
  }

  // Pick next unmoved hunter
  const hunter = state.hunters.find(
    (h) => !h.movedThisTurn && getLegalHunterMoves(state, h.id).length > 0
  );
  if (!hunter) return null;

  const legal = getLegalHunterMoves(state, hunter.id);

  // Determine target set:
  // 1. If a Radar Scan HIT this turn near THIS hunter, prioritize its immediate neighbors that are possible!
  let targets = possibleCities;
  if (
    state.lastScanResult &&
    state.lastScanResult.turn === state.turn &&
    state.lastScanResult.detectedNearby &&
    state.lastScanResult.nearestAgentCode === hunter.code
  ) {
    const localNeighbors = new Set(legal.map((m) => m.cityId));
    const hotTargets = possibleCities.filter((cid) => localNeighbors.has(cid));
    if (hotTargets.length > 0) {
      targets = hotTargets;
    }
  }

  // 2. Before Turn 3 (first sighting), spread Hunters toward central transit hubs
  if (targets.length === 0) {
    const patrolHubs: Record<string, string[]> = {
      alpha: ['BER', 'PRG', 'PAR'],
      bravo: ['VIE', 'ZUR', 'ROM'],
      charlie: ['WAR', 'IST', 'MOS'],
    };
    targets = patrolHubs[hunter.id] || ['BER', 'VIE', 'PRG'];
  }

  // Assign each hunter a slightly rotated slice of candidate targets so they form a net instead of clumping
  const hunterIdx = state.hunters.findIndex((h) => h.id === hunter.id);
  const chosenTarget = targets[hunterIdx % targets.length];
  const distToTarget = bfsDistancesFrom(state, chosenTarget);

  const otherHunters = state.hunters.filter((h) => h.id !== hunter.id);

  let bestMove = legal[0];
  let bestScore = -Infinity;

  for (const move of legal) {
    const d = distToTarget[move.cityId] ?? 6;
    const isDirectCandidate = targets.includes(move.cityId);
    // Slight spacing bonus so Hunters don't bunch up right next to each other
    const tooClosePenalty = otherHunters.some((oh) =>
      getNeighborRoutes(state, oh.cityId).some((n) => n.cityId === move.cityId)
    )
      ? 3
      : 0;
    const hubBonus = state.nodes[move.cityId]?.isHub ? 2 : 0;

    const score =
      (isDirectCandidate ? 50 : 0) - d * 15 + hubBonus - tooClosePenalty;
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return {
    type: 'HUNTER_MOVE',
    hunterId: hunter.id,
    toCityId: bestMove.cityId,
  };
}
