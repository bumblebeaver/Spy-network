import {
  AgentXGameState,
  GAME_RULES,
  HunterUnit,
  PlayerAction,
  RoleId,
  TransitType,
} from './types';

export type SoundCue =
  | 'move'
  | 'reveal'
  | 'blackout'
  | 'double_move'
  | 'scan_hit'
  | 'scan_clear'
  | 'capture'
  | 'victory'
  | 'defeat';

export interface ActionOutcome {
  state: AgentXGameState;
  cues: Array<{ cue: SoundCue; forRole?: RoleId | 'all' }>;
}

export interface NeighborRoute {
  cityId: string;
  transit: TransitType;
  routeId: string;
}

export function getNeighborRoutes(
  state: AgentXGameState,
  cityId: string
): NeighborRoute[] {
  const out: NeighborRoute[] = [];
  for (const r of state.routes) {
    if (r.a === cityId) {
      out.push({ cityId: r.b, transit: r.type, routeId: r.id });
    } else if (r.b === cityId) {
      out.push({ cityId: r.a, transit: r.type, routeId: r.id });
    }
  }
  return out;
}

export function getHunterOccupiedSet(
  state: AgentXGameState,
  excludeHunterId?: HunterUnit['id']
): Set<string> {
  const set = new Set<string>();
  for (const h of state.hunters) {
    if (h.id !== excludeHunterId) set.add(h.cityId);
  }
  return set;
}

export function getLegalHunterMoves(
  state: AgentXGameState,
  hunterId: HunterUnit['id']
): NeighborRoute[] {
  const hunter = state.hunters.find((h) => h.id === hunterId);
  if (!hunter) return [];
  const otherHunters = getHunterOccupiedSet(state, hunterId);
  const allNeighbors = getNeighborRoutes(state, hunter.cityId);
  const filtered = allNeighbors.filter((n) => !otherHunters.has(n.cityId));
  // Deduplicate by target city (preferring road < rail < flight if multiple exist)
  const seen = new Set<string>();
  return filtered.filter((n) => {
    if (seen.has(n.cityId)) return false;
    seen.add(n.cityId);
    return true;
  });
}

export function getLegalAgentXMoves(state: AgentXGameState): NeighborRoute[] {
  const occupied = getHunterOccupiedSet(state);
  return getNeighborRoutes(state, state.agentXCityId).filter(
    (n) => !occupied.has(n.cityId)
  );
}

/**
 * Pure deduction engine: computes every city Agent X could mathematically occupy
 * right now based ONLY on public Travel Log clues since the last radar sighting.
 */
export function computePossibleAgentXCities(
  state: AgentXGameState
): Set<string> {
  if (!state.lastRevealedCityId || state.lastRevealedTurn === null) {
    return new Set();
  }

  // Find the index of the last reveal entry in travelLog
  let startIdx = -1;
  for (let i = state.travelLog.length - 1; i >= 0; i--) {
    if (state.travelLog[i].revealedCityId) {
      startIdx = i;
      break;
    }
  }
  if (startIdx === -1) return new Set();

  let candidates = new Set<string>([state.lastRevealedCityId]);

  for (let i = startIdx + 1; i < state.travelLog.length; i++) {
    const step = state.travelLog[i];
    const nextSet = new Set<string>();
    for (const cid of candidates) {
      const neighbors = getNeighborRoutes(state, cid);
      for (const n of neighbors) {
        if (step.transit === 'blackout' || step.transit === n.transit) {
          nextSet.add(n.cityId);
        }
      }
    }
    candidates = nextSet;
  }

  // Exclude cities currently occupied by a Hunter (if Agent X were there, they'd already be caught!)
  if (state.status === 'playing') {
    for (const h of state.hunters) {
      candidates.delete(h.cityId);
    }
  }

  return candidates;
}

export function getNextRevealTurn(currentTurn: number): number | null {
  for (const t of GAME_RULES.REVEAL_TURNS) {
    if (t >= currentTurn) return t;
  }
  return null;
}

export function isRevealTurn(turn: number): boolean {
  return GAME_RULES.REVEAL_TURNS.includes(turn);
}

function cloneState(state: AgentXGameState): AgentXGameState {
  return {
    ...state,
    hunters: state.hunters.map((h) => ({ ...h })),
    agentXHistory: [...state.agentXHistory],
    travelLog: state.travelLog.map((e) => ({ ...e })),
    events: [...state.events],
    pulses: [], // Fresh pulses per action so animations replay crisply
  };
}

function addEvent(
  state: AgentXGameState,
  severity: AgentXGameState['events'][number]['severity'],
  message: string
) {
  state.events.push({
    id: `ev-${state.nextSeq++}`,
    turn: state.turn,
    severity,
    message,
  });
  if (state.events.length > 45) {
    state.events.splice(0, state.events.length - 45);
  }
}

export function applyPlayerAction(
  prevState: AgentXGameState,
  role: RoleId,
  action: PlayerAction
): ActionOutcome {
  if (prevState.status !== 'playing') {
    return { state: prevState, cues: [] };
  }

  const state = cloneState(prevState);
  const cues: ActionOutcome['cues'] = [];

  if (action.type === 'AGENT_X_MOVE') {
    if (role !== 'agent_x' || state.activeTurn !== 'agent_x') {
      return { state: prevState, cues: [] };
    }

    const legal = getLegalAgentXMoves(state);
    const matched = legal.find(
      (n) => n.cityId === action.toCityId && n.transit === action.transit
    );
    if (!matched) {
      return { state: prevState, cues: [] };
    }

    const useBlackout = action.useBlackout && state.agentXBlackoutsLeft > 0;
    const isSecondStepOfDouble = state.agentXDoubleMoveActive;
    const startDouble =
      !isSecondStepOfDouble &&
      action.startDoubleMove &&
      state.agentXDoubleMovesLeft > 0;

    if (useBlackout) {
      state.agentXBlackoutsLeft -= 1;
    }
    if (startDouble) {
      state.agentXDoubleMovesLeft -= 1;
      state.agentXDoubleMoveActive = true;
    } else if (isSecondStepOfDouble) {
      state.agentXDoubleMoveActive = false;
    }

    state.agentXCityId = action.toCityId;
    state.agentXHistory.push(action.toCityId);

    const targetCity = state.nodes[action.toCityId];
    // Reveal occurs on reveal turns (on the first step of that turn so a Double Move can slip away!)
    const revealsNow = isRevealTurn(state.turn) && !isSecondStepOfDouble;

    state.travelLog.push({
      turn: state.turn,
      transit: useBlackout ? 'blackout' : action.transit,
      revealedCityId: revealsNow ? targetCity.id : null,
      revealedCityName: revealsNow ? targetCity.name : null,
      wasDoubleMoveSecondStep: isSecondStepOfDouble,
    });

    if (revealsNow) {
      state.lastRevealedCityId = targetCity.id;
      state.lastRevealedTurn = state.turn;
      state.pulses.push({
        id: `p-${state.nextSeq++}`,
        type: 'reveal',
        x: targetCity.x,
        y: targetCity.y,
        color: 'crimson',
        label: `SPOTTED · T${state.turn}`,
      });
      addEvent(
        state,
        'reveal',
        `RADAR SIGHTING: AGENT X SPOTTED IN ${targetCity.name} (TURN ${state.turn})!`
      );
      cues.push({ cue: 'reveal', forRole: 'all' });
    } else if (useBlackout) {
      addEvent(
        state,
        'alert',
        `TURN ${state.turn}: BLACKOUT SIGNAL — AGENT X TRANSIT MODE MASKED.`
      );
      cues.push({ cue: 'blackout', forRole: 'all' });
    } else {
      const modeName =
        action.transit === 'flight'
          ? 'COVERT FLIGHT'
          : action.transit === 'rail'
            ? 'EXPRESS RAIL'
            : 'LOCAL ROAD';
      addEvent(
        state,
        'info',
        `TURN ${state.turn}: AGENT X TRAVELLED BY ${modeName}${
          isSecondStepOfDouble ? ' (DOUBLE MOVE)' : ''
        }.`
      );
      cues.push({ cue: 'move', forRole: 'all' });
    }

    if (startDouble) {
      addEvent(
        state,
        'alert',
        `DOUBLE MOVE ENGAGED: AGENT X IS TAKING A SECOND STEP!`
      );
      cues.push({ cue: 'double_move', forRole: 'all' });
      // Keep activeTurn as 'agent_x' unless Agent X has no further legal moves
      if (getLegalAgentXMoves(state).length === 0) {
        state.agentXDoubleMoveActive = false;
        state.activeTurn = 'hunters';
      }
    } else {
      // Hand turn to Hunters
      state.activeTurn = 'hunters';
      for (const h of state.hunters) {
        h.movedThisTurn = false;
      }
    }

    return { state, cues };
  }

  if (action.type === 'HUNTER_RADAR_SCAN') {
    if (
      role !== 'hunters' ||
      state.activeTurn !== 'hunters' ||
      state.hunterScansLeft <= 0
    ) {
      return { state: prevState, cues: [] };
    }

    state.hunterScansLeft -= 1;

    let nearestAgent: HunterUnit | null = null;
    for (const h of state.hunters) {
      const neighbors = getNeighborRoutes(state, h.cityId);
      if (neighbors.some((n) => n.cityId === state.agentXCityId)) {
        nearestAgent = h;
        break;
      }
    }

    const detected = nearestAgent !== null;
    state.lastScanResult = {
      turn: state.turn,
      cityId: nearestAgent ? nearestAgent.cityId : state.hunters[0].cityId,
      agentLabel: nearestAgent ? nearestAgent.label : 'TASKFORCE',
      detectedNearby: detected,
      nearestAgentCode: nearestAgent ? nearestAgent.code : null,
    };

    for (const h of state.hunters) {
      const city = state.nodes[h.cityId];
      if (!city) continue;
      state.pulses.push({
        id: `p-${state.nextSeq++}`,
        type: 'scan',
        x: city.x,
        y: city.y,
        color: nearestAgent?.id === h.id ? 'amber' : 'cyan',
        label: nearestAgent?.id === h.id ? 'PROXIMITY!' : undefined,
      });
    }

    if (detected && nearestAgent) {
      addEvent(
        state,
        'reveal',
        `RADAR SCAN HIT: AGENT X IS WITHIN 1 HOP OF AGENT ${nearestAgent.label} (${state.nodes[nearestAgent.cityId].name})!`
      );
      cues.push({ cue: 'scan_hit', forRole: 'all' });
    } else {
      addEvent(
        state,
        'info',
        'RADAR SCAN CLEAR: AGENT X IS NOT ADJACENT TO ANY HUNTER.'
      );
      cues.push({ cue: 'scan_clear', forRole: 'all' });
    }

    return { state, cues };
  }

  if (action.type === 'HUNTER_MOVE') {
    if (role !== 'hunters' || state.activeTurn !== 'hunters') {
      return { state: prevState, cues: [] };
    }

    const hunter = state.hunters.find((h) => h.id === action.hunterId);
    if (!hunter || hunter.movedThisTurn) {
      return { state: prevState, cues: [] };
    }

    const legal = getLegalHunterMoves(state, hunter.id);
    if (!legal.some((n) => n.cityId === action.toCityId)) {
      return { state: prevState, cues: [] };
    }

    hunter.cityId = action.toCityId;
    hunter.movedThisTurn = true;

    const targetCity = state.nodes[action.toCityId];
    state.pulses.push({
      id: `p-${state.nextSeq++}`,
      type: 'move',
      x: targetCity.x,
      y: targetCity.y,
      color: 'cyan',
    });

    // Check immediate capture!
    if (hunter.cityId === state.agentXCityId) {
      state.status = 'finished';
      state.lastRevealedCityId = targetCity.id;
      state.lastRevealedTurn = state.turn;
      state.outcome = {
        winner: 'hunters',
        reason: 'captured',
        finalTurn: state.turn,
        captureCityName: targetCity.name,
        agentXCityId: targetCity.id,
      };
      state.pulses.push({
        id: `p-${state.nextSeq++}`,
        type: 'capture',
        x: targetCity.x,
        y: targetCity.y,
        color: 'cyan',
        label: 'CAPTURED!',
      });
      addEvent(
        state,
        'capture',
        `TARGET CAPTURED! AGENT ${hunter.label} INTERCEPTED AGENT X IN ${targetCity.name} ON TURN ${state.turn}!`
      );
      cues.push({ cue: 'capture', forRole: 'all' });
      cues.push({ cue: 'victory', forRole: 'hunters' });
      cues.push({ cue: 'defeat', forRole: 'agent_x' });
      return { state, cues };
    }

    cues.push({ cue: 'move', forRole: 'all' });

    // Check if all Hunters have moved (or remaining hunters have no legal move)
    const anyHunterRemaining = state.hunters.some(
      (h) => !h.movedThisTurn && getLegalHunterMoves(state, h.id).length > 0
    );

    if (!anyHunterRemaining) {
      // End of round!
      if (state.turn >= state.maxTurns) {
        const escapeCity = state.nodes[state.agentXCityId];
        state.status = 'finished';
        state.lastRevealedCityId = escapeCity.id;
        state.lastRevealedTurn = state.turn;
        state.outcome = {
          winner: 'agent_x',
          reason: 'evaded',
          finalTurn: state.turn,
          captureCityName: escapeCity.name,
          agentXCityId: escapeCity.id,
        };
        addEvent(
          state,
          'capture',
          `AGENT X ESCAPED! EVADED CAPTURE THROUGH TURN ${state.maxTurns} AT ${escapeCity.name}.`
        );
        cues.push({ cue: 'victory', forRole: 'agent_x' });
        cues.push({ cue: 'defeat', forRole: 'hunters' });
        return { state, cues };
      }

      // Check if Agent X is completely cornered before next turn
      if (getLegalAgentXMoves(state).length === 0) {
        const trappedCity = state.nodes[state.agentXCityId];
        state.status = 'finished';
        state.lastRevealedCityId = trappedCity.id;
        state.lastRevealedTurn = state.turn;
        state.outcome = {
          winner: 'hunters',
          reason: 'cornered',
          finalTurn: state.turn,
          captureCityName: trappedCity.name,
          agentXCityId: trappedCity.id,
        };
        addEvent(
          state,
          'capture',
          `AGENT X CORNERED IN ${trappedCity.name}! ALL ESCAPE ROUTES BLOCKED BY HUNTERS.`
        );
        cues.push({ cue: 'capture', forRole: 'all' });
        cues.push({ cue: 'victory', forRole: 'hunters' });
        cues.push({ cue: 'defeat', forRole: 'agent_x' });
        return { state, cues };
      }

      state.turn += 1;
      state.activeTurn = 'agent_x';
      for (const h of state.hunters) {
        h.movedThisTurn = false;
      }
    }

    return { state, cues };
  }

  return { state: prevState, cues: [] };
}
