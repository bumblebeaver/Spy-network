import { AgentXGameState } from './types';

export interface TutorialStep {
  id:
    | 'welcome'
    | 'transit_lines'
    | 'move_hunter'
    | 'radar_scan'
    | 'possible_zones'
    | 'complete';
  stepNumber: number;
  totalSteps: number;
  title: string;
  instruction: string;
  completedMessage?: string;
  highlightCityIds: string[];
  actionRequired: boolean;
  highlightControl?: 'scan' | 'zones';
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    stepNumber: 1,
    totalSteps: 6,
    title: 'Welcome to the Agent X Manhunt',
    instruction:
      'This is a turn-based game of deduction—no timers rushing you and zero currency to manage. You control 3 Cyan Hunters (A, B, C) trying to land on the hidden rogue spy Agent X within 20 turns. Agent X reveals their exact city on Turns 3, 7, 11, 15, and 19 (and for training, Agent X has just been spotted in PRAGUE!).',
    highlightCityIds: ['PRG'],
    actionRequired: false,
  },
  {
    id: 'transit_lines',
    stepNumber: 2,
    totalSteps: 6,
    title: 'Road, Rail & Flight Routes',
    instruction:
      'Cities are linked by 3 transit lines: dotted grey ROAD (short hops), dashed amber RAIL (medium jumps), and curved cyan FLIGHT (long-range air routes). Hunters can travel freely along any connected line. Every time Agent X moves, the Travel Log reveals WHICH transport type they used—helping you deduce where they went!',
    highlightCityIds: ['LON', 'ROM', 'WAR'],
    actionRequired: false,
  },
  {
    id: 'move_hunter',
    stepNumber: 3,
    totalSteps: 6,
    title: 'Move Your First Hunter',
    instruction:
      'Look at the bottom left: Agent A (in LONDON) is already selected, and every city they can reach is glowing on the map. Tap BERLIN (by Rail) or VIENNA (by Flight) to close in towards PRAGUE!',
    completedMessage:
      'Great move! Notice Agent A now has a tick mark, and Agent B is automatically selected next.',
    highlightCityIds: ['BER', 'VIE'],
    actionRequired: true,
  },
  {
    id: 'radar_scan',
    stepNumber: 4,
    totalSteps: 6,
    title: 'Use Your Radar Scan',
    instruction:
      'Hunters start every match with 2 free Radar Scans (no currency needed!). Tap "Radar Scan" at the bottom right to check whether Agent X is hiding 1 hop away from any of your 3 Hunters.',
    completedMessage:
      'Radar Scan complete! Check the ping banner at the top of the map to see whether Agent X is adjacent to one of your Agents.',
    highlightCityIds: [],
    actionRequired: true,
    highlightControl: 'scan',
  },
  {
    id: 'possible_zones',
    stepNumber: 5,
    totalSteps: 6,
    title: 'Track the Trail & Possible Zones',
    instruction:
      'Look at the Trail bar above the map—it shows Agent X’s last sighting plus every transport type used since. Tap "Possible Zones" above the map (highlighted in amber) to see the deduction rings, OR move Agents B and C to finish the round and watch Agent X slip away!',
    completedMessage:
      'Deduction overlay ready! Whenever Agent X moves, those amber rings narrow down every mathematically possible hideout.',
    highlightCityIds: [],
    actionRequired: true,
    highlightControl: 'zones',
  },
  {
    id: 'complete',
    stepNumber: 6,
    totalSteps: 6,
    title: 'Ready for the Hunt',
    instruction:
      'You know everything needed to play! You can also play AS Agent X—using 3 Blackouts (to hide your transport type as ????) and 2 Double Moves (to take two steps in one turn). Start a full match against the AI, or keep playing this training board!',
    highlightCityIds: [],
    actionRequired: false,
  },
];

export function checkTutorialStepSatisfied(
  stepIndex: number,
  state: AgentXGameState,
  toggledPossibleZones: boolean
): boolean {
  const step = TUTORIAL_STEPS[stepIndex];
  if (!step) return false;

  switch (step.id) {
    case 'move_hunter':
      return state.hunters.some((h) => h.movedThisTurn) || state.turn > 1;
    case 'radar_scan':
      return state.lastScanResult !== null;
    case 'possible_zones':
      return toggledPossibleZones || state.turn > 1;
    default:
      return false;
  }
}
