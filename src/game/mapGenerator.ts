import {
  AgentXGameState,
  CityNode,
  GAME_RULES,
  HunterUnit,
  TransitRoute,
  TransitType,
} from './types';

function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CityBlueprint {
  id: string;
  name: string;
  x: number;
  y: number;
  isHub: boolean;
}

// 18 iconic Cold War European & Mediterranean cities generously spaced across a full-screen 1280x620 widescreen map
const CITY_BLUEPRINTS: CityBlueprint[] = [
  { id: 'LON', name: 'LONDON', x: 112, y: 158, isHub: true },
  { id: 'LIS', name: 'LISBON', x: 82, y: 446, isHub: false },
  { id: 'PAR', name: 'PARIS', x: 274, y: 266, isHub: true },
  { id: 'MAD', name: 'MADRID', x: 254, y: 472, isHub: false },
  { id: 'TAN', name: 'TANGIER', x: 210, y: 560, isHub: false },
  { id: 'AMS', name: 'AMSTERDAM', x: 404, y: 116, isHub: false },
  { id: 'ZUR', name: 'ZURICH', x: 454, y: 314, isHub: false },
  { id: 'GEN', name: 'GENEVA', x: 432, y: 436, isHub: false },
  { id: 'BER', name: 'BERLIN', x: 616, y: 136, isHub: true },
  { id: 'PRG', name: 'PRAGUE', x: 676, y: 268, isHub: false },
  { id: 'VIE', name: 'VIENNA', x: 716, y: 388, isHub: true },
  { id: 'ROM', name: 'ROME', x: 632, y: 526, isHub: true },
  { id: 'STO', name: 'STOCKHOLM', x: 828, y: 74, isHub: false },
  { id: 'WAR', name: 'WARSAW', x: 882, y: 192, isHub: false },
  { id: 'ATH', name: 'ATHENS', x: 896, y: 534, isHub: false },
  { id: 'HEL', name: 'HELSINKI', x: 1068, y: 88, isHub: false },
  { id: 'MOS', name: 'MOSCOW', x: 1192, y: 214, isHub: true },
  { id: 'IST', name: 'ISTANBUL', x: 1118, y: 454, isHub: true },
];

// Clean multi-layered transit network:
// - ROAD: short local corridors
// - RAIL: medium regional express lines
// - FLIGHT: long-range covert air links between major hubs
const ROUTE_BLUEPRINTS: Array<[string, string, TransitType]> = [
  // Local Road Network (short 1-hop connections)
  ['LON', 'PAR', 'road'],
  ['LON', 'AMS', 'road'],
  ['LIS', 'MAD', 'road'],
  ['LIS', 'TAN', 'road'],
  ['MAD', 'TAN', 'road'],
  ['MAD', 'PAR', 'road'],
  ['MAD', 'GEN', 'road'],
  ['PAR', 'AMS', 'road'],
  ['PAR', 'ZUR', 'road'],
  ['PAR', 'GEN', 'road'],
  ['AMS', 'BER', 'road'],
  ['AMS', 'ZUR', 'road'],
  ['ZUR', 'GEN', 'road'],
  ['ZUR', 'BER', 'road'],
  ['ZUR', 'PRG', 'road'],
  ['ZUR', 'VIE', 'road'],
  ['GEN', 'ROM', 'road'],
  ['BER', 'PRG', 'road'],
  ['BER', 'WAR', 'road'],
  ['BER', 'STO', 'road'],
  ['PRG', 'VIE', 'road'],
  ['PRG', 'WAR', 'road'],
  ['VIE', 'ROM', 'road'],
  ['VIE', 'ATH', 'road'],
  ['VIE', 'IST', 'road'],
  ['ROM', 'ATH', 'road'],
  ['STO', 'HEL', 'road'],
  ['STO', 'WAR', 'road'],
  ['WAR', 'MOS', 'road'],
  ['WAR', 'IST', 'road'],
  ['HEL', 'MOS', 'road'],
  ['ATH', 'IST', 'road'],
  ['MOS', 'IST', 'road'],

  // Express Rail Lines (medium cross-region corridors)
  ['LON', 'BER', 'rail'],
  ['LIS', 'GEN', 'rail'],
  ['PAR', 'VIE', 'rail'],
  ['MAD', 'ROM', 'rail'],
  ['AMS', 'STO', 'rail'],
  ['ZUR', 'ROM', 'rail'],
  ['BER', 'MOS', 'rail'],
  ['PRG', 'IST', 'rail'],
  ['WAR', 'HEL', 'rail'],
  ['GEN', 'ATH', 'rail'],

  // Covert Air Flights (long-range hub hops)
  ['LON', 'ROM', 'flight'],
  ['LON', 'MOS', 'flight'],
  ['PAR', 'IST', 'flight'],
  ['BER', 'IST', 'flight'],
  ['VIE', 'MOS', 'flight'],
  ['ROM', 'MOS', 'flight'],
  ['LON', 'VIE', 'flight'],
];

export function generateRandomSeed(): number {
  return Math.floor(Math.random() * 900000) + 100000;
}

export function createAgentXGameState(
  seed: number,
  huntersCodename = 'MI6-CONTROL',
  agentXCodename = 'AGENT-X',
  options?: { tutorialMode?: boolean }
): AgentXGameState {
  const rng = createSeededRng(seed);

  const nodes: Record<string, CityNode> = {};
  for (const bp of CITY_BLUEPRINTS) {
    nodes[bp.id] = { ...bp };
  }

  const routes: TransitRoute[] = ROUTE_BLUEPRINTS.map(([a, b, type], idx) => ({
    id: `r-${idx}-${a}-${b}-${type}`,
    a,
    b,
    type,
  }));

  // Deterministic starting positions:
  // Hunters start spread across three regions; Agent X starts at least 2 hops away
  let hunterStarts: [string, string, string];
  let agentXStart: string;

  if (options?.tutorialMode) {
    // Crisp, friendly tutorial positions: Hunters closing in around central Europe, Agent X at PRAGUE
    hunterStarts = ['LON', 'ROM', 'WAR'];
    agentXStart = 'PRG';
  } else {
    const startPresets: Array<{
      hunters: [string, string, string];
      agentXPool: string[];
    }> = [
      { hunters: ['LON', 'ROM', 'HEL'], agentXPool: ['PRG', 'VIE', 'IST', 'MAD'] },
      { hunters: ['LIS', 'BER', 'IST'], agentXPool: ['STO', 'MOS', 'GEN', 'PAR'] },
      { hunters: ['PAR', 'STO', 'ATH'], agentXPool: ['MOS', 'LIS', 'TAN', 'WAR'] },
      { hunters: ['AMS', 'TAN', 'MOS'], agentXPool: ['VIE', 'ROM', 'ATH', 'PRG'] },
    ];
    const preset = startPresets[Math.floor(rng() * startPresets.length)];
    hunterStarts = preset.hunters;
    agentXStart =
      preset.agentXPool[Math.floor(rng() * preset.agentXPool.length)];
  }

  const hunters: HunterUnit[] = [
    {
      id: 'alpha',
      label: 'ALPHA',
      code: 'A',
      cityId: hunterStarts[0],
      movedThisTurn: false,
    },
    {
      id: 'bravo',
      label: 'BRAVO',
      code: 'B',
      cityId: hunterStarts[1],
      movedThisTurn: false,
    },
    {
      id: 'charlie',
      label: 'CHARLIE',
      code: 'C',
      cityId: hunterStarts[2],
      movedThisTurn: false,
    },
  ];

  // In tutorial mode, start directly on Hunters' turn with Agent X already spotted at PRAGUE on Turn 1!
  const isTutorial = Boolean(options?.tutorialMode);

  return {
    seed,
    turn: 1,
    maxTurns: GAME_RULES.MAX_TURNS,
    activeTurn: isTutorial ? 'hunters' : 'agent_x',
    status: 'playing',
    nodes,
    routes,
    hunters,
    agentXCityId: agentXStart,
    agentXHistory: [agentXStart],
    travelLog: isTutorial
      ? [
          {
            turn: 1,
            transit: 'road',
            revealedCityId: agentXStart,
            revealedCityName: nodes[agentXStart].name,
          },
        ]
      : [],
    lastRevealedCityId: isTutorial ? agentXStart : null,
    lastRevealedTurn: isTutorial ? 1 : null,
    agentXBlackoutsLeft: GAME_RULES.STARTING_BLACKOUTS,
    agentXDoubleMovesLeft: GAME_RULES.STARTING_DOUBLE_MOVES,
    agentXDoubleMoveActive: false,
    hunterScansLeft: GAME_RULES.STARTING_HUNTER_SCANS,
    lastScanResult: null,
    events: [
      {
        id: 'ev-0',
        turn: 1,
        severity: 'info',
        message: isTutorial
          ? 'TRAINING MANHUNT: AGENT X SPOTTED IN PRAGUE. COORDINATE YOUR 3 HUNTERS.'
          : 'OPERATION ACTIVE. AGENT X MOVES FIRST. RADAR REVEALS ON TURNS 3, 7, 11, 15, 19.',
      },
    ],
    pulses: isTutorial
      ? [
          {
            id: 'p-0',
            type: 'reveal',
            x: nodes[agentXStart].x,
            y: nodes[agentXStart].y,
            color: 'crimson',
            label: 'SPOTTED',
          },
        ]
      : [],
    outcome: null,
    codenames: {
      hunters: huntersCodename.toUpperCase(),
      agent_x: agentXCodename.toUpperCase(),
    },
    nextSeq: 1,
  };
}
