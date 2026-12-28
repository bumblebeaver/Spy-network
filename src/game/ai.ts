import { computeVisibility, getOpponent } from './engine';
import {
  CityNode,
  GAME_CONSTANTS,
  GameAction,
  GameState,
  PlayerId,
} from './types';

export function computeAiAction(
  state: GameState,
  aiPlayer: PlayerId,
  mode: 'standard' | 'tutorial_passive' = 'standard'
): GameAction | null {
  if (state.status !== 'playing' || state.paused) return null;

  // In passive tutorial mode, only expand very slowly after 45s so the learner has time
  if (mode === 'tutorial_passive') {
    if (state.elapsedMs < 45000) return null;
  }

  const enemy = getOpponent(aiPlayer);
  const visibility = computeVisibility(state, aiPlayer);
  const allNodes = Object.values(state.nodes);
  const myNodes = allNodes.filter((n) => n.owner === aiPlayer);
  const enemyNodes = allNodes.filter((n) => n.owner === enemy);

  if (myNodes.length === 0) return null;

  const myIntel = state.intel[aiPlayer];

  // Helper: check if a friendly node borders any enemy or neutral
  const bordersHostile = (node: CityNode) =>
    (state.adjacency[node.id] || []).some((nid) => {
      const nb = state.nodes[nid];
      return nb && nb.owner === enemy;
    });

  const bordersNonFriendly = (node: CityNode) =>
    (state.adjacency[node.id] || []).some((nid) => {
      const nb = state.nodes[nid];
      return nb && nb.owner !== aiPlayer;
    });

  // 1. Covert Operations (Standard mode only)
  if (mode === 'standard') {
    // Use Double Agent on a strong visible enemy city bordering us
    if (myIntel >= GAME_CONSTANTS.DOUBLE_AGENT_COST + 4) {
      const primeDoubleTarget = enemyNodes
        .filter(
          (n) =>
            n.compromisedBy !== aiPlayer &&
            visibility.visibleNodes.has(n.id) &&
            n.operatives >= 14
        )
        .sort((a, b) => b.operatives - a.operatives)[0];

      if (primeDoubleTarget) {
        return { type: 'DOUBLE_AGENT', targetId: primeDoubleTarget.id };
      }
    }

    // Use Signal Jam on a heavily stacked enemy frontline city
    if (myIntel >= GAME_CONSTANTS.SIGNAL_JAM_COST + 2) {
      const jamTarget = enemyNodes
        .filter(
          (n) =>
            n.jammedUntil <= state.elapsedMs &&
            visibility.visibleNodes.has(n.id) &&
            n.operatives >= 16 &&
            (state.adjacency[n.id] || []).some(
              (nid) => state.nodes[nid]?.owner === aiPlayer
            )
        )
        .sort((a, b) => b.operatives - a.operatives)[0];

      if (jamTarget) {
        return { type: 'SIGNAL_JAM', targetId: jamTarget.id };
      }
    }

    // Use Surveillance Sweep if many enemy nodes are hidden and we have spare Intel
    const hiddenEnemies = enemyNodes.filter(
      (n) => !visibility.visibleNodes.has(n.id)
    );
    if (
      !visibility.sweepActive &&
      hiddenEnemies.length >= 2 &&
      myIntel >= 24 &&
      state.elapsedMs > 25000
    ) {
      return { type: 'SWEEP' };
    }

    // 2. Node Specializations (15 Intel)
    if (myIntel >= GAME_CONSTANTS.UPGRADE_COST) {
      const intelHubCount = myNodes.filter(
        (n) => n.specialization === 'intel_hub'
      ).length;
      const blackSiteCount = myNodes.filter(
        (n) => n.specialization === 'black_site'
      ).length;

      // Build an Intelligence Hub on a safe rear node or HQ first
      if (intelHubCount < 2 && myNodes.length >= 3) {
        const hubCandidate =
          myNodes.find(
            (n) => n.specialization === 'safe_house' && !bordersHostile(n)
          ) ||
          myNodes.find((n) => n.specialization === 'safe_house' && n.isHQ);
        if (hubCandidate) {
          return {
            type: 'UPGRADE',
            cityId: hubCandidate.id,
            specialization: 'intel_hub',
          };
        }
      }

      // Build a Black Site on a contested central chokepoint or frontline node
      if (blackSiteCount < 2 && myNodes.length >= 4) {
        const fortCandidate =
          myNodes.find(
            (n) =>
              n.specialization === 'safe_house' &&
              (n.isChokepoint || bordersHostile(n))
          );
        if (fortCandidate) {
          return {
            type: 'UPGRADE',
            cityId: fortCandidate.id,
            specialization: 'black_site',
          };
        }
      }
    }
  }

  // 3. Tactical Dispatches — score all candidate moves
  interface CandidateMove {
    fromId: string;
    toId: string;
    ratio: 0.25 | 0.5 | 1;
    score: number;
  }

  const moves: CandidateMove[] = [];

  for (const from of myNodes) {
    if (from.jammedUntil > state.elapsedMs) continue;
    const avail = Math.floor(from.operatives);
    if (avail < 4) continue;

    const neighbors = (state.adjacency[from.id] || [])
      .map((id) => state.nodes[id])
      .filter((n): n is CityNode => Boolean(n));

    const incomingToFrom = state.squads
      .filter((s) => s.toId === from.id && s.owner === enemy)
      .reduce((acc, s) => acc + s.count, 0);

    // Don't strip a city currently under heavy threat
    const reserveNeeded = incomingToFrom > 0 ? incomingToFrom + 2 : 2;
    const expendable = avail - reserveNeeded;
    if (expendable < 2) continue;

    for (const target of neighbors) {
      // Check already in-flight friendly squads toward this target
      const friendlyEnRoute = state.squads
        .filter((s) => s.toId === target.id && s.owner === aiPlayer)
        .reduce((acc, s) => acc + s.count, 0);

      if (target.owner === 'neutral') {
        const needed = Math.ceil(target.operatives) + 2 - friendlyEnRoute;
        if (needed <= 0) continue; // Already being captured

        if (expendable >= needed) {
          const ratio: 0.25 | 0.5 | 1 =
            Math.floor(avail * 0.5) >= needed
              ? 0.5
              : avail - 1 >= needed
                ? 1
                : 0.5;
          const chokepointBonus = target.isChokepoint ? 14 : 0;
          const score = 70 + chokepointBonus - target.operatives * 2;
          moves.push({ fromId: from.id, toId: target.id, ratio, score });
        }
      } else if (target.owner === enemy) {
        const known = visibility.visibleNodes.has(target.id);
        const defMult =
          known && target.specialization === 'black_site'
            ? GAME_CONSTANTS.BLACK_SITE_DEFENSE_MULT
            : 1.0;
        const estDefense = (known ? target.operatives : 12) * defMult;
        const needed = Math.ceil(estDefense) + 3 - friendlyEnRoute;

        if (expendable >= needed && needed > 0) {
          const ratio: 0.25 | 0.5 | 1 =
            Math.floor(avail * 0.5) >= needed ? 0.5 : 1;
          const hqBonus = target.isHQ ? 22 : 0;
          const hubBonus = known && target.specialization === 'intel_hub' ? 12 : 0;
          const score = 82 + hqBonus + hubBonus - estDefense;
          moves.push({ fromId: from.id, toId: target.id, ratio, score });
        }
      } else if (target.owner === aiPlayer) {
        // Reinforce front-line or threatened friendly city from safe rear city
        const fromIsRear = !bordersNonFriendly(from);
        const targetIsFront = bordersNonFriendly(target);
        const targetUnderAttack = state.squads.some(
          (s) => s.toId === target.id && s.owner === enemy
        );

        if (targetUnderAttack && expendable >= 5) {
          moves.push({
            fromId: from.id,
            toId: target.id,
            ratio: 0.5,
            score: 88,
          });
        } else if (
          fromIsRear &&
          targetIsFront &&
          avail >= 12 &&
          target.operatives < 38
        ) {
          moves.push({
            fromId: from.id,
            toId: target.id,
            ratio: avail >= 30 ? 1 : 0.5,
            score: 45 + (avail - target.operatives) * 0.6,
          });
        } else if (avail >= 44 && target.operatives < 30 && targetIsFront) {
          moves.push({
            fromId: from.id,
            toId: target.id,
            ratio: 0.5,
            score: 52,
          });
        }
      }
    }
  }

  if (moves.length === 0) return null;
  moves.sort((a, b) => b.score - a.score);
  const best = moves[0];

  return {
    type: 'DISPATCH',
    fromId: best.fromId,
    toId: best.toId,
    ratio: best.ratio,
  };
}
