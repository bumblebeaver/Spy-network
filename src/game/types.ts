export type PlayerId = 'cyan' | 'crimson';
export type OwnerId = PlayerId | 'neutral';

export type NodeSpecialization = 'safe_house' | 'intel_hub' | 'black_site';
export type DispatchRatio = 0.25 | 0.5 | 1;
export type CovertOpType = 'sweep' | 'double_agent' | 'signal_jam';

export type GameMode = 'solo' | 'multiplayer_host' | 'multiplayer_guest' | 'tutorial';

export interface CityNode {
  id: string;
  name: string;
  x: number; // Logical map X (0..1000)
  y: number; // Logical map Y (0..620)
  owner: OwnerId;
  operatives: number; // Continuous float internally, displayed floored
  specialization: NodeSpecialization;
  isHQ: boolean;
  isChokepoint: boolean;
  jammedUntil: number; // Match elapsedMs timestamp
  compromisedBy: PlayerId | null; // Invisible to owner until dispatch triggers defection
  lastCapturedAt: number; // For sonar ring visual pulse
}

export interface MapEdge {
  id: string;
  a: string; // City ID
  b: string; // City ID
  length: number;
}

export interface OperativeSquad {
  id: string;
  owner: PlayerId;
  fromId: string;
  toId: string;
  count: number;
  progress: number; // 0 to 1
  speed: number; // Progress per second (computed from edge length)
  compromisedBy?: PlayerId | null; // If launched from a double-agent city, defects mid-flight
  defectionTriggered?: boolean;
  isDefector?: boolean;
  immuneToSquadId?: string; // Prevents newly split defectors from immediately canceling their parent squad
}

export interface VisualEffect {
  id: string;
  type: 'clash' | 'capture' | 'defection' | 'jam' | 'sweep';
  x: number;
  y: number;
  owner: PlayerId;
  createdAt: number;
  duration: number;
  label?: string;
}

export interface WiretapAlert {
  id: string;
  timestampMs: number;
  severity: 'info' | 'warning' | 'breach' | 'capture';
  message: string;
  targetPlayer?: PlayerId | 'all'; // Some alerts like covert planting are private
}

export interface ChatMessage {
  id: string;
  sender: string;
  player: PlayerId | 'system';
  text: string;
  timestamp: string;
}

export interface VictoryResult {
  winner: PlayerId | 'draw';
  reason: 'domination' | 'territorial' | 'intel_tiebreaker' | 'stalemate';
  cyanCities: number;
  crimsonCities: number;
  cyanIntel: number;
  crimsonIntel: number;
}

export interface GameState {
  seed: number;
  elapsedMs: number;
  durationMs: number; // 360_000 (6 minutes)
  paused: boolean;
  status: 'playing' | 'finished';
  nodes: Record<string, CityNode>;
  edges: MapEdge[];
  adjacency: Record<string, string[]>;
  squads: OperativeSquad[];
  effects: VisualEffect[];
  intel: Record<PlayerId, number>;
  sweepUntil: Record<PlayerId, number>;
  alerts: WiretapAlert[];
  victory: VictoryResult | null;
  codenames: Record<PlayerId, string>;
  nextSeq: number;
}

export type GameAction =
  | { type: 'DISPATCH'; fromId: string; toId: string; ratio: DispatchRatio }
  | { type: 'UPGRADE'; cityId: string; specialization: Exclude<NodeSpecialization, 'safe_house'> }
  | { type: 'SWEEP' }
  | { type: 'DOUBLE_AGENT'; targetId: string }
  | { type: 'SIGNAL_JAM'; targetId: string };

export const GAME_CONSTANTS = {
  MAP_WIDTH: 1000,
  MAP_HEIGHT: 620,
  MATCH_DURATION_MS: 6 * 60 * 1000, // 6 minutes
  OPERATIVE_SOFT_CAP: 50,
  OPERATIVE_RATE_PER_SEC: 1,
  INTEL_BASE_RATE_PER_SEC: 0.5, // +1 every 2 seconds
  INTEL_HUB_RATE_PER_SEC: 1.0, // 2x faster
  BLACK_SITE_DEFENSE_MULT: 1.5,
  UPGRADE_COST: 15,
  SWEEP_COST: 10,
  SWEEP_DURATION_MS: 8000,
  SIGNAL_JAM_COST: 20,
  SIGNAL_JAM_DURATION_MS: 10000,
  DOUBLE_AGENT_COST: 25,
  SQUAD_SPEED_UNITS_PER_SEC: 118,
  HQ_STARTING_OPERATIVES: 15,
} as const;
