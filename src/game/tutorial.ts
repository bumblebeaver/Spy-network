import { GameState } from './types';

export type TutorialHighlightControl =
  | 'dispatch'
  | 'upgrade'
  | 'sweep'
  | 'offensive_ops';

export interface TutorialStep {
  id:
    | 'briefing'
    | 'currency'
    | 'strength'
    | 'select_hq'
    | 'dispatch_capture'
    | 'upgrade'
    | 'sweep'
    | 'offensive_ops'
    | 'complete';
  stepNumber: number;
  totalSteps: number;
  title: string;
  instruction: string;
  completedMessage?: string;
  highlightNodeIds: string[];
  actionRequired: boolean;
  highlightControl?: TutorialHighlightControl;
  /** Whether the game simulation clock should tick during this step */
  allowSimulationTick: boolean;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'briefing',
    stepNumber: 1,
    totalSteps: 9,
    title: 'Mission Objective',
    instruction:
      'The timer is paused while you learn. You command the Cyan network starting at LONDON (HQ) against Crimson across 16 global cities. Win by capturing all Crimson cities—or holding more cities when the 6:00 clock reaches 00:00 (Intel breaks ties).',
    highlightNodeIds: ['L0'],
    actionRequired: false,
    allowSimulationTick: false,
  },
  {
    id: 'currency',
    stepNumber: 2,
    totalSteps: 9,
    title: 'Operatives & Intel Currency',
    instruction:
      'There are two resources: (1) OPERATIVES (the number inside each city) capture and defend cities; every city you own grows +1 Operative/sec up to 50. (2) INTEL (your currency, shown in the Comms panel) buys Upgrades and Covert Ops. Standard matches start both players with 5 Intel, and each Safe House earns +1 Intel every 2 seconds.',
    highlightNodeIds: ['L0'],
    actionRequired: false,
    allowSimulationTick: false,
  },
  {
    id: 'strength',
    stepNumber: 3,
    totalSteps: 9,
    title: 'Dispatch Strength (25% / 50% / 100%)',
    instruction:
      'Look at the 25% / 50% / 100% buttons at the bottom left. They set what share of a city’s operatives you send each tap—for example, with 18 ops in LONDON: 25% sends 4 (light probe), 50% sends 9 (balanced), and 100% sends 17 (all-out attack, always leaving 1 behind to hold the city). Tap any strength button below to try it.',
    completedMessage:
      'Strength selector tested! We recommend 50% for steady expansion and 100% for all-out pushes.',
    highlightNodeIds: [],
    actionRequired: true,
    highlightControl: 'dispatch',
    allowSimulationTick: false,
  },
  {
    id: 'select_hq',
    stepNumber: 4,
    totalSteps: 9,
    title: 'Select Your HQ City',
    instruction:
      'Tap your glowing Cyan HQ node LONDON on the far left of the map. Selecting a friendly city lights up every dotted flight path it can reach—and opens its Upgrade Bar above the bottom deck.',
    completedMessage:
      'LONDON is selected! Notice the glowing dotted flight paths pointing to connected neighbor cities.',
    highlightNodeIds: ['L0'],
    actionRequired: true,
    allowSimulationTick: false,
  },
  {
    id: 'dispatch_capture',
    stepNumber: 5,
    totalSteps: 9,
    title: 'Deploy Operatives & Capture a City',
    instruction:
      'Make sure Dispatch Strength is set to 50% or 100%, then with LONDON selected, tap VIENNA or LISBON (highlighted in amber, defended by 5 neutral ops). Your squad will fly across the dotted line and capture it.',
    completedMessage:
      'City captured! Your new Cyan city immediately begins producing +1 Operative/sec and +1 Intel every 2 seconds.',
    highlightNodeIds: ['L1', 'L2'],
    actionRequired: true,
    highlightControl: 'dispatch',
    allowSimulationTick: true,
  },
  {
    id: 'upgrade',
    stepNumber: 6,
    totalSteps: 9,
    title: 'How to Upgrade a Safe House (15 Intel)',
    instruction:
      'We gave you 20 Intel to practice. Every city starts as a Safe House (Circle). To upgrade it: (1) Tap any Cyan city on the map (such as LONDON) so the Upgrade Bar appears just above the bottom controls, then (2) tap "Intel Hub · 15" (Hexagon: 2x Intel & 2-hop vision) or "Black Site · 15" (Diamond: 1.5x defense).',
    completedMessage:
      'Safe House upgraded! Notice the city’s shape changed on the map (Hexagon = Intelligence Hub, Diamond = Black Site).',
    highlightNodeIds: ['L0'],
    actionRequired: true,
    highlightControl: 'upgrade',
    allowSimulationTick: false,
  },
  {
    id: 'sweep',
    stepNumber: 7,
    totalSteps: 9,
    title: 'Fog of War & Surveillance Sweep (10 Intel)',
    instruction:
      'Distant cities show "?" (ENCRYPTED) under Fog of War until you move closer or build an Intel Hub. Spend 10 Intel by tapping "Sweep · 10" in the bottom-right Covert Ops bar to reveal the entire global map for 8 seconds.',
    completedMessage:
      'Surveillance Sweep active! Every enemy city and moving squad across the map is now visible.',
    highlightNodeIds: [],
    actionRequired: true,
    highlightControl: 'sweep',
    allowSimulationTick: false,
  },
  {
    id: 'offensive_ops',
    stepNumber: 8,
    totalSteps: 9,
    title: 'Signal Jam (20 Intel) & Double Agent (25 Intel)',
    instruction:
      'We added 30 Intel so you can test offensive Covert Ops. "Signal Jam · 20" freezes an enemy city for 10s so it cannot launch operatives. "Double Agent · 25" secretly plants a mole—when they next dispatch from that city, 50% defect to you mid-flight! Tap EITHER button at the bottom right, then tap MOSCOW (Crimson HQ on the far right).',
    completedMessage:
      'Covert operation deployed on MOSCOW! Remember: targeted ops always take two taps—first tap the op button, then tap an enemy city.',
    highlightNodeIds: ['R0'],
    actionRequired: true,
    highlightControl: 'offensive_ops',
    allowSimulationTick: false,
  },
  {
    id: 'complete',
    stepNumber: 9,
    totalSteps: 9,
    title: 'Training Complete',
    instruction:
      'You are ready for live operations! Start a full Solo match against the AI (starting at 5 Intel), keep practicing freely on this unpaused map, or return to the Lobby to play a friend over PeerJS. You can open the Help manual anytime.',
    highlightNodeIds: [],
    actionRequired: false,
    allowSimulationTick: false,
  },
];

export interface TutorialCheckContext {
  state: GameState;
  selectedNodeId: string | null;
  hasToggledStrength: boolean;
}

export function checkTutorialStepSatisfied(
  stepIndex: number,
  ctx: TutorialCheckContext
): boolean {
  const step = TUTORIAL_STEPS[stepIndex];
  if (!step) return false;
  const { state, selectedNodeId, hasToggledStrength } = ctx;

  switch (step.id) {
    case 'strength':
      return hasToggledStrength;
    case 'select_hq':
      return selectedNodeId === 'L0';
    case 'dispatch_capture':
      return (
        Object.values(state.nodes).filter((n) => n.owner === 'cyan').length >= 2
      );
    case 'upgrade':
      return Object.values(state.nodes).some(
        (n) => n.owner === 'cyan' && n.specialization !== 'safe_house'
      );
    case 'sweep':
      return state.sweepUntil.cyan > state.elapsedMs;
    case 'offensive_ops': {
      const enemyNodes = Object.values(state.nodes).filter(
        (n) => n.owner === 'crimson'
      );
      return enemyNodes.some(
        (n) => n.jammedUntil > state.elapsedMs || n.compromisedBy === 'cyan'
      );
    }
    default:
      return false;
  }
}
