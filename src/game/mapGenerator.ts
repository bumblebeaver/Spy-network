import {
  CityNode,
  GAME_CONSTANTS,
  GameState,
  MapEdge,
} from './types';

const GLOBAL_CITIES = [
  'LONDON',
  'BERLIN',
  'TOKYO',
  'CAIRO',
  'VIENNA',
  'HAVANA',
  'GENEVA',
  'PRAGUE',
  'ISTANBUL',
  'LISBON',
  'MOSCOW',
  'REYKJAVIK',
  'HONG KONG',
  'BEIRUT',
  'ZURICH',
  'SINGAPORE',
  'HELSINKI',
  'WARSAW',
  'TANGIER',
  'STOCKHOLM',
];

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

function shuffled<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function jitter(rng: () => number, amount: number): number {
  return Math.round((rng() * 2 - 1) * amount);
}

interface NodeBlueprint {
  id: string;
  x: number;
  y: number;
  isHQ: boolean;
  isChokepoint: boolean;
  owner: 'cyan' | 'crimson' | 'neutral';
  garrison: number;
}

export function createInitialGameState(
  seed: number,
  cyanCodename = 'ALPHA',
  crimsonCodename = 'OMEGA',
  options?: { tutorialMode?: boolean }
): GameState {
  const rng = createSeededRng(seed);
  const cityNames = options?.tutorialMode
    ? [
        'LONDON',
        'VIENNA',
        'LISBON',
        'BERLIN',
        'GENEVA',
        'PRAGUE',
        'CAIRO',
        'HAVANA',
        'TOKYO',
        'ZURICH',
        'WARSAW',
        'ISTANBUL',
        'BEIRUT',
        'HELSINKI',
        'TANGIER',
        'MOSCOW',
      ]
    : shuffled(GLOBAL_CITIES, rng).slice(0, 16);

  const W = GAME_CONSTANTS.MAP_WIDTH;
  const H = GAME_CONSTANTS.MAP_HEIGHT;

  // Deterministic mirrored jitter so left and right halves are strictly symmetrical
  const jFlankX = options?.tutorialMode ? 0 : jitter(rng, 16);
  const jFlankY = options?.tutorialMode ? 0 : jitter(rng, 22);
  const jOuterX = options?.tutorialMode ? 0 : jitter(rng, 20);
  const jOuterY = options?.tutorialMode ? 0 : jitter(rng, 16);
  const jMidX = options?.tutorialMode ? 0 : jitter(rng, 18);
  const jMidY = options?.tutorialMode ? 0 : jitter(rng, 26);
  const jChokeX = options?.tutorialMode ? 0 : jitter(rng, 10);
  const jChokeY = options?.tutorialMode ? 0 : jitter(rng, 18);

  // Garrisons: outer flanks 5-6, mid ring 6-8, central chokepoints 8-10 (strictly mirrored)
  const gFlankTop = options?.tutorialMode ? 5 : 5 + Math.floor(rng() * 2); // 5..6
  const gFlankBot = options?.tutorialMode ? 5 : 5 + Math.floor(rng() * 2); // 5..6
  const gMidTop = options?.tutorialMode ? 7 : 6 + Math.floor(rng() * 3); // 6..8
  const gMidCenter = options?.tutorialMode ? 6 : 6 + Math.floor(rng() * 2); // 6..7
  const gMidBot = options?.tutorialMode ? 7 : 6 + Math.floor(rng() * 3); // 6..8
  const gChokeTop = options?.tutorialMode ? 8 : 8 + Math.floor(rng() * 3); // 8..10
  const gChokeBot = options?.tutorialMode ? 9 : 8 + Math.floor(rng() * 3); // 8..10

  const blueprints: NodeBlueprint[] = [
    // Left half (Cyan side)
    { id: 'L0', x: 76, y: H / 2, isHQ: true, isChokepoint: false, owner: 'cyan', garrison: options?.tutorialMode ? 18 : GAME_CONSTANTS.HQ_STARTING_OPERATIVES },
    { id: 'L1', x: 198 + jFlankX, y: 152 + jFlankY, isHQ: false, isChokepoint: false, owner: 'neutral', garrison: gFlankTop },
    { id: 'L2', x: 198 + jFlankX, y: H - (152 + jFlankY), isHQ: false, isChokepoint: false, owner: 'neutral', garrison: gFlankBot },
    { id: 'L3', x: 336 + jOuterX, y: 94 + jOuterY, isHQ: false, isChokepoint: false, owner: 'neutral', garrison: gMidTop },
    { id: 'L4', x: 304 + jMidX, y: H / 2 + jMidY, isHQ: false, isChokepoint: false, owner: 'neutral', garrison: gMidCenter },
    { id: 'L5', x: 336 + jOuterX, y: H - (94 + jOuterY), isHQ: false, isChokepoint: false, owner: 'neutral', garrison: gMidBot },
    { id: 'CL0', x: 444 + jChokeX, y: 204 + jChokeY, isHQ: false, isChokepoint: true, owner: 'neutral', garrison: gChokeTop },
    { id: 'CL1', x: 444 + jChokeX, y: H - (204 + jChokeY), isHQ: false, isChokepoint: true, owner: 'neutral', garrison: gChokeBot },

    // Right half (Crimson side — exact mirror across X = W / 2)
    { id: 'R0', x: W - 76, y: H / 2, isHQ: true, isChokepoint: false, owner: 'crimson', garrison: options?.tutorialMode ? 10 : GAME_CONSTANTS.HQ_STARTING_OPERATIVES },
    { id: 'R1', x: W - (198 + jFlankX), y: 152 + jFlankY, isHQ: false, isChokepoint: false, owner: 'neutral', garrison: gFlankTop },
    { id: 'R2', x: W - (198 + jFlankX), y: H - (152 + jFlankY), isHQ: false, isChokepoint: false, owner: 'neutral', garrison: gFlankBot },
    { id: 'R3', x: W - (336 + jOuterX), y: 94 + jOuterY, isHQ: false, isChokepoint: false, owner: 'neutral', garrison: gMidTop },
    { id: 'R4', x: W - (304 + jMidX), y: H / 2 + jMidY, isHQ: false, isChokepoint: false, owner: 'neutral', garrison: gMidCenter },
    { id: 'R5', x: W - (336 + jOuterX), y: H - (94 + jOuterY), isHQ: false, isChokepoint: false, owner: 'neutral', garrison: gMidBot },
    { id: 'CR0', x: W - (444 + jChokeX), y: 204 + jChokeY, isHQ: false, isChokepoint: true, owner: 'neutral', garrison: gChokeTop },
    { id: 'CR1', x: W - (444 + jChokeX), y: H - (204 + jChokeY), isHQ: false, isChokepoint: true, owner: 'neutral', garrison: gChokeBot },
  ];

  const nodes: Record<string, CityNode> = {};
  blueprints.forEach((bp, idx) => {
    nodes[bp.id] = {
      id: bp.id,
      name: cityNames[idx],
      x: bp.x,
      y: bp.y,
      owner: bp.owner,
      operatives: bp.garrison,
      specialization: 'safe_house',
      isHQ: bp.isHQ,
      isChokepoint: bp.isChokepoint,
      jammedUntil: 0,
      compromisedBy: null,
      lastCapturedAt: -10000,
    };
  });

  // Symmetrical base edges + seed-selected tactical corridor variant
  const basePairs: [string, string][] = [
    // Left wing
    ['L0', 'L1'],
    ['L0', 'L2'],
    ['L0', 'L4'],
    ['L1', 'L3'],
    ['L1', 'L4'],
    ['L2', 'L4'],
    ['L2', 'L5'],
    ['L3', 'CL0'],
    ['L4', 'CL0'],
    ['L4', 'CL1'],
    ['L5', 'CL1'],
    // Right wing (exact mirror)
    ['R0', 'R1'],
    ['R0', 'R2'],
    ['R0', 'R4'],
    ['R1', 'R3'],
    ['R1', 'R4'],
    ['R2', 'R4'],
    ['R2', 'R5'],
    ['R3', 'CR0'],
    ['R4', 'CR0'],
    ['R4', 'CR1'],
    ['R5', 'CR1'],
    // Central bridges
    ['CL0', 'CR0'],
    ['CL1', 'CR1'],
  ];

  const variant = options?.tutorialMode ? 0 : Math.floor(rng() * 3);
  if (variant === 0) {
    // Vertical chokepoint spine + outer express routes
    basePairs.push(['CL0', 'CL1'], ['CR0', 'CR1'], ['L3', 'R3'], ['L5', 'R5']);
  } else if (variant === 1) {
    // Diagonal central cross + flank vertical connections
    basePairs.push(['CL0', 'CR1'], ['CL1', 'CR0'], ['L1', 'L2'], ['R1', 'R2']);
  } else {
    // Express northern/southern corridors + central spine + mid link
    basePairs.push(['CL0', 'CL1'], ['CR0', 'CR1'], ['L3', 'R3'], ['L5', 'R5'], ['L1', 'L2'], ['R1', 'R2']);
  }

  const edges: MapEdge[] = [];
  const adjacency: Record<string, string[]> = {};
  Object.keys(nodes).forEach((id) => {
    adjacency[id] = [];
  });

  const seenEdge = new Set<string>();
  for (const [a, b] of basePairs) {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (seenEdge.has(key)) continue;
    seenEdge.add(key);

    const na = nodes[a];
    const nb = nodes[b];
    const length = Math.hypot(nb.x - na.x, nb.y - na.y);
    edges.push({ id: key, a, b, length });
    adjacency[a].push(b);
    adjacency[b].push(a);
  }

  return {
    seed,
    elapsedMs: 0,
    durationMs: GAME_CONSTANTS.MATCH_DURATION_MS,
    paused: false,
    status: 'playing',
    nodes,
    edges,
    adjacency,
    squads: [],
    effects: [],
    intel: {
      cyan: 5,
      crimson: 5,
    },
    sweepUntil: {
      cyan: 0,
      crimson: 0,
    },
    alerts: [
      {
        id: 'init-1',
        timestampMs: 0,
        severity: 'info',
        message: 'NETWORK ONLINE. CAPTURE ENEMY SECTORS TO SECURE DOMINANCE.',
        targetPlayer: 'all',
      },
    ],
    victory: null,
    codenames: {
      cyan: cyanCodename.toUpperCase(),
      crimson: crimsonCodename.toUpperCase(),
    },
    nextSeq: 1,
  };
}

export function generateRandomSeed(): number {
  return Math.floor(Math.random() * 900000) + 100000;
}
