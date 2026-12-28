import {
  GAME_CONSTANTS,
  GameAction,
  GameState,
  OperativeSquad,
  PlayerId,
  WiretapAlert,
} from './types';

export type SoundCue =
  | 'dispatch'
  | 'capture'
  | 'clash'
  | 'upgrade'
  | 'sweep'
  | 'jam'
  | 'defection'
  | 'double_agent_plant'
  | 'victory'
  | 'defeat';

export interface StepOutcome {
  state: GameState;
  cues: Array<{ cue: SoundCue; forPlayer?: PlayerId | 'all' }>;
}

export interface VisibilityMap {
  visibleNodes: Set<string>;
  visibleSquadIds: Set<string>;
  sweepActive: boolean;
}

export function getOpponent(player: PlayerId): PlayerId {
  return player === 'cyan' ? 'crimson' : 'cyan';
}

export function getEdgeBetween(state: GameState, a: string, b: string) {
  return state.edges.find(
    (e) => (e.a === a && e.b === b) || (e.a === b && e.b === a)
  );
}

export function computeVisibility(state: GameState, viewer: PlayerId): VisibilityMap {
  const visibleNodes = new Set<string>();
  const sweepActive = state.sweepUntil[viewer] > state.elapsedMs;

  if (sweepActive) {
    Object.keys(state.nodes).forEach((id) => visibleNodes.add(id));
  } else {
    for (const node of Object.values(state.nodes)) {
      if (node.owner !== viewer) continue;
      visibleNodes.add(node.id);

      const hop1 = state.adjacency[node.id] || [];
      for (const n1 of hop1) {
        visibleNodes.add(n1);
        if (node.specialization === 'intel_hub') {
          const hop2 = state.adjacency[n1] || [];
          for (const n2 of hop2) {
            visibleNodes.add(n2);
          }
        }
      }
    }
  }

  const visibleSquadIds = new Set<string>();
  for (const sq of state.squads) {
    if (
      sweepActive ||
      sq.owner === viewer ||
      visibleNodes.has(sq.fromId) ||
      visibleNodes.has(sq.toId)
    ) {
      visibleSquadIds.add(sq.id);
    }
  }

  return { visibleNodes, visibleSquadIds, sweepActive };
}

function pushAlert(
  state: GameState,
  severity: WiretapAlert['severity'],
  message: string,
  targetPlayer: PlayerId | 'all' = 'all'
) {
  state.alerts.push({
    id: `al-${state.nextSeq++}`,
    timestampMs: state.elapsedMs,
    severity,
    message,
    targetPlayer,
  });
  if (state.alerts.length > 40) {
    state.alerts.splice(0, state.alerts.length - 40);
  }
}

function cloneStateShallow(state: GameState): GameState {
  const nodesCopy: GameState['nodes'] = {};
  for (const [k, v] of Object.entries(state.nodes)) {
    nodesCopy[k] = { ...v };
  }
  return {
    ...state,
    nodes: nodesCopy,
    squads: state.squads.map((s) => ({ ...s })),
    effects: state.effects.map((e) => ({ ...e })),
    intel: { ...state.intel },
    sweepUntil: { ...state.sweepUntil },
    alerts: [...state.alerts],
  };
}

export function applyAction(
  prevState: GameState,
  player: PlayerId,
  action: GameAction
): StepOutcome {
  if (prevState.status !== 'playing') {
    return { state: prevState, cues: [] };
  }

  const state = cloneStateShallow(prevState);
  const cues: StepOutcome['cues'] = [];

  if (action.type === 'DISPATCH') {
    const from = state.nodes[action.fromId];
    const to = state.nodes[action.toId];
    if (!from || !to) return { state: prevState, cues: [] };
    if (from.owner !== player) return { state: prevState, cues: [] };
    if (from.jammedUntil > state.elapsedMs) return { state: prevState, cues: [] };

    const edge = getEdgeBetween(state, from.id, to.id);
    if (!edge) return { state: prevState, cues: [] };

    const available = Math.floor(from.operatives);
    if (available <= 1) return { state: prevState, cues: [] };

    let sendCount: number;
    if (action.ratio === 1) {
      sendCount = available - 1;
    } else {
      sendCount = Math.floor(available * action.ratio);
      if (sendCount < 1) sendCount = 1;
      if (available - sendCount < 1) sendCount = available - 1;
    }

    if (sendCount <= 0) return { state: prevState, cues: [] };

    from.operatives -= sendCount;

    const compromisedBy =
      from.compromisedBy && from.compromisedBy !== player
        ? from.compromisedBy
        : null;
    if (compromisedBy) {
      from.compromisedBy = null;
    }

    const squad: OperativeSquad = {
      id: `sq-${state.nextSeq++}`,
      owner: player,
      fromId: from.id,
      toId: to.id,
      count: sendCount,
      progress: 0,
      speed: GAME_CONSTANTS.SQUAD_SPEED_UNITS_PER_SEC / Math.max(edge.length, 60),
      compromisedBy,
      defectionTriggered: false,
    };

    state.squads.push(squad);
    cues.push({ cue: 'dispatch', forPlayer: player });
    return { state, cues };
  }

  if (action.type === 'UPGRADE') {
    const node = state.nodes[action.cityId];
    if (!node || node.owner !== player) return { state: prevState, cues: [] };
    if (node.specialization !== 'safe_house') return { state: prevState, cues: [] };
    if (state.intel[player] < GAME_CONSTANTS.UPGRADE_COST) {
      return { state: prevState, cues: [] };
    }

    state.intel[player] -= GAME_CONSTANTS.UPGRADE_COST;
    node.specialization = action.specialization;

    const specLabel =
      action.specialization === 'intel_hub' ? 'INTELLIGENCE HUB' : 'BLACK SITE';
    pushAlert(
      state,
      'info',
      `${node.name} UPGRADED TO ${specLabel}.`,
      player
    );
    cues.push({ cue: 'upgrade', forPlayer: player });
    return { state, cues };
  }

  if (action.type === 'SWEEP') {
    if (state.intel[player] < GAME_CONSTANTS.SWEEP_COST) {
      return { state: prevState, cues: [] };
    }
    state.intel[player] -= GAME_CONSTANTS.SWEEP_COST;
    state.sweepUntil[player] = state.elapsedMs + GAME_CONSTANTS.SWEEP_DURATION_MS;

    const hq = Object.values(state.nodes).find((n) => n.owner === player) || Object.values(state.nodes)[0];
    state.effects.push({
      id: `fx-${state.nextSeq++}`,
      type: 'sweep',
      x: hq.x,
      y: hq.y,
      owner: player,
      createdAt: state.elapsedMs,
      duration: 1400,
    });

    pushAlert(
      state,
      'info',
      'SURVEILLANCE SWEEP ACTIVE: GLOBAL NETWORK DECRYPTED (8S).',
      player
    );
    cues.push({ cue: 'sweep', forPlayer: player });
    return { state, cues };
  }

  if (action.type === 'SIGNAL_JAM') {
    const target = state.nodes[action.targetId];
    const enemy = getOpponent(player);
    if (!target || target.owner !== enemy) return { state: prevState, cues: [] };
    if (state.intel[player] < GAME_CONSTANTS.SIGNAL_JAM_COST) {
      return { state: prevState, cues: [] };
    }

    state.intel[player] -= GAME_CONSTANTS.SIGNAL_JAM_COST;
    target.jammedUntil = state.elapsedMs + GAME_CONSTANTS.SIGNAL_JAM_DURATION_MS;

    state.effects.push({
      id: `fx-${state.nextSeq++}`,
      type: 'jam',
      x: target.x,
      y: target.y,
      owner: player,
      createdAt: state.elapsedMs,
      duration: 1100,
      label: 'JAMMED',
    });

    pushAlert(
      state,
      'warning',
      `WARNING: SIGNAL JAM DETECTED IN ${target.name} (10S).`,
      'all'
    );
    cues.push({ cue: 'jam', forPlayer: 'all' });
    return { state, cues };
  }

  if (action.type === 'DOUBLE_AGENT') {
    const target = state.nodes[action.targetId];
    const enemy = getOpponent(player);
    if (!target || target.owner !== enemy) return { state: prevState, cues: [] };
    if (target.compromisedBy === player) return { state: prevState, cues: [] };
    if (state.intel[player] < GAME_CONSTANTS.DOUBLE_AGENT_COST) {
      return { state: prevState, cues: [] };
    }

    state.intel[player] -= GAME_CONSTANTS.DOUBLE_AGENT_COST;
    target.compromisedBy = player;

    pushAlert(
      state,
      'info',
      `DOUBLE AGENT INSERTED IN ${target.name}. AWAITING HOSTILE DISPATCH.`,
      player
    );
    cues.push({ cue: 'double_agent_plant', forPlayer: player });
    return { state, cues };
  }

  return { state: prevState, cues: [] };
}

export function stepGameState(prevState: GameState, dtMs: number): StepOutcome {
  if (prevState.status !== 'playing' || prevState.paused) {
    return { state: prevState, cues: [] };
  }

  const clampedDt = Math.min(Math.max(dtMs, 0), 200);
  const dtSec = clampedDt / 1000;
  const state = cloneStateShallow(prevState);
  const cues: StepOutcome['cues'] = [];

  state.elapsedMs += clampedDt;

  // 1. Node Operative & Intel generation
  for (const node of Object.values(state.nodes)) {
    if (node.owner === 'neutral') continue;

    if (node.operatives < GAME_CONSTANTS.OPERATIVE_SOFT_CAP) {
      node.operatives = Math.min(
        GAME_CONSTANTS.OPERATIVE_SOFT_CAP,
        node.operatives + GAME_CONSTANTS.OPERATIVE_RATE_PER_SEC * dtSec
      );
    }

    const intelRate =
      node.specialization === 'intel_hub'
        ? GAME_CONSTANTS.INTEL_HUB_RATE_PER_SEC
        : GAME_CONSTANTS.INTEL_BASE_RATE_PER_SEC;
    state.intel[node.owner] += intelRate * dtSec;
  }

  // 2. Advance squads & trigger mid-flight Double Agent defections
  const newlySpawned: OperativeSquad[] = [];
  for (const sq of state.squads) {
    sq.progress += sq.speed * dtSec;

    if (sq.compromisedBy && !sq.defectionTriggered && sq.progress >= 0.28) {
      sq.defectionTriggered = true;
      const defectorOwner = sq.compromisedBy;
      const defectCount = Math.max(1, Math.floor(sq.count / 2));
      const loyalCount = sq.count - defectCount;
      sq.count = loyalCount;

      const fromNode = state.nodes[sq.fromId];
      const toNode = state.nodes[sq.toId];
      const defectorId = `sq-${state.nextSeq++}`;
      sq.immuneToSquadId = defectorId;

      const defector: OperativeSquad = {
        id: defectorId,
        owner: defectorOwner,
        fromId: sq.toId,
        toId: sq.fromId,
        count: defectCount,
        progress: Math.max(0.05, 1 - sq.progress),
        speed: sq.speed,
        isDefector: true,
        immuneToSquadId: sq.id,
      };
      newlySpawned.push(defector);

      if (fromNode && toNode) {
        const fxX = fromNode.x + (toNode.x - fromNode.x) * sq.progress;
        const fxY = fromNode.y + (toNode.y - fromNode.y) * sq.progress;
        state.effects.push({
          id: `fx-${state.nextSeq++}`,
          type: 'defection',
          x: fxX,
          y: fxY,
          owner: defectorOwner,
          createdAt: state.elapsedMs,
          duration: 1400,
          label: `DEFECTED ${defectCount}`,
        });
        pushAlert(
          state,
          'breach',
          `BREACH: DOUBLE AGENT DEFECTED IN ${fromNode.name} (${defectCount} OPERATIVES).`,
          'all'
        );
      }
      cues.push({ cue: 'defection', forPlayer: 'all' });
    }
  }

  if (newlySpawned.length > 0) {
    state.squads.push(...newlySpawned);
  }

  // 3. In-flight 1-to-1 interceptions along opposite directions of the same flight path
  for (let i = 0; i < state.squads.length; i++) {
    const s1 = state.squads[i];
    if (s1.count <= 0) continue;

    for (let j = i + 1; j < state.squads.length; j++) {
      const s2 = state.squads[j];
      if (s2.count <= 0) continue;
      if (s1.owner === s2.owner) continue;
      if (s1.immuneToSquadId === s2.id || s2.immuneToSquadId === s1.id) continue;

      const oppositeSameEdge = s1.fromId === s2.toId && s1.toId === s2.fromId;
      if (!oppositeSameEdge) continue;

      if (s1.progress + s2.progress >= 1.0) {
        const clashAmount = Math.min(s1.count, s2.count);
        s1.count -= clashAmount;
        s2.count -= clashAmount;

        const nFrom = state.nodes[s1.fromId];
        const nTo = state.nodes[s1.toId];
        if (nFrom && nTo) {
          const t = Math.min(1, Math.max(0, s1.progress));
          state.effects.push({
            id: `fx-${state.nextSeq++}`,
            type: 'clash',
            x: nFrom.x + (nTo.x - nFrom.x) * t,
            y: nFrom.y + (nTo.y - nFrom.y) * t,
            owner: s1.count >= s2.count ? s1.owner : s2.owner,
            createdAt: state.elapsedMs,
            duration: 700,
            label: `-${clashAmount}`,
          });
        }
        cues.push({ cue: 'clash', forPlayer: 'all' });
      }
    }
  }

  // Remove eliminated squads
  state.squads = state.squads.filter((s) => s.count > 0);

  // 4. Resolve arrivals & deterministic combat
  const remainingSquads: OperativeSquad[] = [];
  for (const sq of state.squads) {
    if (sq.progress < 1.0) {
      remainingSquads.push(sq);
      continue;
    }

    const target = state.nodes[sq.toId];
    if (!target) continue;

    if (target.owner === sq.owner) {
      target.operatives += sq.count;
    } else {
      const defenseMult =
        target.specialization === 'black_site'
          ? GAME_CONSTANTS.BLACK_SITE_DEFENSE_MULT
          : 1.0;
      const effectiveDefense = target.operatives * defenseMult;

      if (sq.count > effectiveDefense) {
        const survivors = Math.max(1, Math.ceil(sq.count - effectiveDefense - 0.0001));
        const previousOwner = target.owner;
        target.owner = sq.owner;
        target.operatives = survivors;
        target.specialization = 'safe_house';
        target.jammedUntil = 0;
        target.compromisedBy = null;
        target.lastCapturedAt = state.elapsedMs;

        state.effects.push({
          id: `fx-${state.nextSeq++}`,
          type: 'capture',
          x: target.x,
          y: target.y,
          owner: sq.owner,
          createdAt: state.elapsedMs,
          duration: 1000,
        });

        const ownerTag = state.codenames[sq.owner] || sq.owner.toUpperCase();
        pushAlert(
          state,
          'capture',
          previousOwner === 'neutral'
            ? `${target.name} SECURED BY ${ownerTag}.`
            : `${target.name} CAPTURED BY ${ownerTag}.`,
          'all'
        );
        cues.push({ cue: 'capture', forPlayer: 'all' });
      } else {
        target.operatives = Math.max(0, (effectiveDefense - sq.count) / defenseMult);
        state.effects.push({
          id: `fx-${state.nextSeq++}`,
          type: 'clash',
          x: target.x,
          y: target.y,
          owner: target.owner === 'neutral' ? sq.owner : target.owner,
          createdAt: state.elapsedMs,
          duration: 600,
        });
        cues.push({ cue: 'clash', forPlayer: 'all' });
      }
    }
  }
  state.squads = remainingSquads;

  // 5. Prune expired visual effects
  state.effects = state.effects.filter(
    (fx) => state.elapsedMs - fx.createdAt < fx.duration
  );

  // 6. Victory condition check
  let cyanCities = 0;
  let crimsonCities = 0;
  for (const node of Object.values(state.nodes)) {
    if (node.owner === 'cyan') cyanCities++;
    if (node.owner === 'crimson') crimsonCities++;
  }

  const cyanIntel = Math.floor(state.intel.cyan);
  const crimsonIntel = Math.floor(state.intel.crimson);

  if (cyanCities === 0 || crimsonCities === 0) {
    state.status = 'finished';
    const winner: PlayerId | 'draw' =
      cyanCities === 0 && crimsonCities === 0
        ? 'draw'
        : cyanCities > 0
          ? 'cyan'
          : 'crimson';
    state.victory = {
      winner,
      reason: winner === 'draw' ? 'stalemate' : 'domination',
      cyanCities,
      crimsonCities,
      cyanIntel,
      crimsonIntel,
    };
    pushAlert(
      state,
      'capture',
      winner === 'draw'
        ? 'OPERATION CONCLUDED: MUTUAL ANNIHILATION.'
        : `OPERATION COMPLETE: ${state.codenames[winner]} ACHIEVED TOTAL DOMINATION.`,
      'all'
    );
    if (winner !== 'draw') {
      cues.push({ cue: 'victory', forPlayer: winner });
      cues.push({ cue: 'defeat', forPlayer: getOpponent(winner) });
    }
  } else if (state.elapsedMs >= state.durationMs) {
    state.elapsedMs = state.durationMs;
    state.status = 'finished';
    let winner: PlayerId | 'draw' = 'draw';
    let reason: 'territorial' | 'intel_tiebreaker' | 'stalemate' = 'stalemate';

    if (cyanCities !== crimsonCities) {
      winner = cyanCities > crimsonCities ? 'cyan' : 'crimson';
      reason = 'territorial';
    } else if (cyanIntel !== crimsonIntel) {
      winner = cyanIntel > crimsonIntel ? 'cyan' : 'crimson';
      reason = 'intel_tiebreaker';
    }

    state.victory = {
      winner,
      reason,
      cyanCities,
      crimsonCities,
      cyanIntel,
      crimsonIntel,
    };

    pushAlert(
      state,
      'capture',
      winner === 'draw'
        ? 'CLOCK EXPIRED: OPERATIONAL STALEMATE.'
        : `CLOCK EXPIRED: ${state.codenames[winner]} WINS (${reason === 'intel_tiebreaker' ? 'INTEL TIEBREAKER' : 'TERRITORIAL MAJORITY'}).`,
      'all'
    );
    if (winner !== 'draw') {
      cues.push({ cue: 'victory', forPlayer: winner });
      cues.push({ cue: 'defeat', forPlayer: getOpponent(winner) });
    }
  }

  return { state, cues };
}

export function getIntelRatePerSec(state: GameState, player: PlayerId): number {
  let rate = 0;
  for (const node of Object.values(state.nodes)) {
    if (node.owner !== player) continue;
    rate +=
      node.specialization === 'intel_hub'
        ? GAME_CONSTANTS.INTEL_HUB_RATE_PER_SEC
        : GAME_CONSTANTS.INTEL_BASE_RATE_PER_SEC;
  }
  return rate;
}
