export type RoleId = 'hunters' | 'agent_x';
export type TransitType = 'road' | 'rail' | 'flight';
export type LoggedTransitType = TransitType | 'blackout';

export type GameMode =
  | 'solo_hunters'
  | 'solo_agent_x'
  | 'multiplayer_host'
  | 'multiplayer_guest'
  | 'tutorial';

export interface CityNode {
  id: string;
  name: string;
  x: number; // Logical 0..1000
  y: number; // Logical 0..620
  isHub: boolean; // Major air hub
}

export interface TransitRoute {
  id: string;
  a: string;
  b: string;
  type: TransitType;
}

export interface HunterUnit {
  id: 'alpha' | 'bravo' | 'charlie';
  label: string;
  code: string; // A, B, C
  cityId: string;
  movedThisTurn: boolean;
}

export interface TravelLogEntry {
  turn: number;
  transit: LoggedTransitType;
  revealedCityId: string | null;
  revealedCityName: string | null;
  wasDoubleMoveSecondStep?: boolean;
}

export interface RadarScanResult {
  turn: number;
  cityId: string;
  agentLabel: string;
  detectedNearby: boolean; // True if Agent X is within 1 hop of ANY hunter
  nearestAgentCode: string | null;
}

export interface VisualPulse {
  id: string;
  type: 'reveal' | 'move' | 'capture' | 'scan' | 'blackout';
  x: number;
  y: number;
  color: 'cyan' | 'crimson' | 'amber';
  label?: string;
}

export interface WiretapEvent {
  id: string;
  turn: number;
  severity: 'info' | 'reveal' | 'alert' | 'capture';
  message: string;
}

export interface ChatMessage {
  id: string;
  sender: string;
  role: RoleId | 'system';
  text: string;
  timestamp: string;
}

export interface MatchOutcome {
  winner: RoleId;
  reason: 'captured' | 'cornered' | 'evaded';
  finalTurn: number;
  captureCityName: string;
  agentXCityId: string;
}

export interface AgentXGameState {
  seed: number;
  turn: number; // 1..20
  maxTurns: number; // 20
  activeTurn: RoleId; // Agent X moves first each round, then Hunters move all 3 agents
  status: 'playing' | 'finished';
  nodes: Record<string, CityNode>;
  routes: TransitRoute[];
  hunters: HunterUnit[];
  agentXCityId: string;
  agentXHistory: string[]; // Secret full path of Agent X (revealed at game over)
  travelLog: TravelLogEntry[];
  lastRevealedCityId: string | null;
  lastRevealedTurn: number | null;
  // Tactical limited-use gadgets (NO currency!)
  agentXBlackoutsLeft: number;
  agentXDoubleMovesLeft: number;
  agentXDoubleMoveActive: boolean; // True after first step of a double move
  hunterScansLeft: number;
  lastScanResult: RadarScanResult | null;
  events: WiretapEvent[];
  pulses: VisualPulse[];
  outcome: MatchOutcome | null;
  codenames: Record<RoleId, string>;
  nextSeq: number;
}

export type PlayerAction =
  | {
      type: 'AGENT_X_MOVE';
      toCityId: string;
      transit: TransitType;
      useBlackout: boolean;
      startDoubleMove: boolean;
    }
  | {
      type: 'HUNTER_MOVE';
      hunterId: HunterUnit['id'];
      toCityId: string;
    }
  | {
      type: 'HUNTER_RADAR_SCAN';
    };

export const GAME_RULES = {
  MAP_WIDTH: 1280,
  MAP_HEIGHT: 620,
  MAX_TURNS: 20,
  REVEAL_TURNS: [3, 7, 11, 15, 19] as readonly number[],
  STARTING_BLACKOUTS: 3,
  STARTING_DOUBLE_MOVES: 2,
  STARTING_HUNTER_SCANS: 2,
} as const;
