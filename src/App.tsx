import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { HelpModal } from './components/HelpModal';
import { LobbyScreen } from './components/LobbyScreen';
import { WarRoom } from './components/WarRoom';
import {
  computeAgentXAiAction,
  computeHunterAiAction,
  computeTacticalHint,
  TacticalHint,
} from './game/ai';
import {
  applyPlayerAction,
  getLegalAgentXMoves,
  getLegalHunterMoves,
  SoundCue,
} from './game/engine';
import { createAgentXGameState, generateRandomSeed } from './game/mapGenerator';
import { checkTutorialStepSatisfied, TUTORIAL_STEPS } from './game/tutorial';
import {
  AgentXGameState,
  ChatMessage,
  GameMode,
  HunterUnit,
  PlayerAction,
  RoleId,
} from './game/types';
import {
  NetworkStatus,
  PeerNetworkManager,
  PeerPacket,
} from './network/peerManager';

const DEFAULT_CODENAMES = [
  'FALCON',
  'SPECTRE',
  'VIPER',
  'CARDINAL',
  'KESTREL',
  'ORACLE',
];

function loadInitialCodename(): string {
  try {
    const saved = localStorage.getItem('spynet_codename');
    if (saved && saved.trim()) return saved.trim().toUpperCase().slice(0, 14);
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CODENAMES[Math.floor(Math.random() * DEFAULT_CODENAMES.length)];
}

function formatChatTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function otherRole(role: RoleId): RoleId {
  return role === 'hunters' ? 'agent_x' : 'hunters';
}

function playSoundCues(
  cues: Array<{ cue: SoundCue; forRole?: RoleId | 'all' }>,
  viewerRole: RoleId
) {
  for (const item of cues) {
    if (item.forRole && item.forRole !== 'all' && item.forRole !== viewerRole) {
      continue;
    }
    switch (item.cue) {
      case 'move':
        soundEngine.playDispatch();
        break;
      case 'reveal':
        soundEngine.playCapture();
        break;
      case 'blackout':
        soundEngine.playSignalJam();
        break;
      case 'double_move':
        soundEngine.playDefection();
        break;
      case 'scan_hit':
        soundEngine.playSweep();
        break;
      case 'scan_clear':
        soundEngine.playSelect();
        break;
      case 'capture':
        soundEngine.playCapture();
        break;
      case 'victory':
        soundEngine.playVictory();
        break;
      case 'defeat':
        soundEngine.playDefeat();
        break;
    }
  }
}

export default function App() {
  const [screen, setScreen] = useState<'lobby' | 'game'>('lobby');
  const [mode, setMode] = useState<GameMode>('solo_hunters');
  const [hostRole, setHostRole] = useState<RoleId>('hunters');
  const [codename, setCodename] = useState<string>(loadInitialCodename);
  const [muted, setMuted] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  // Networking state
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>('idle');
  const [networkDetail, setNetworkDetail] = useState('');
  const [roomCode, setRoomCode] = useState('');

  // Match & War Room UI state
  const [gameState, setGameState] = useState<AgentXGameState | null>(null);
  const [selectedHunterId, setSelectedHunterId] =
    useState<HunterUnit['id'] | null>('alpha');
  const [blackoutArmed, setBlackoutArmed] = useState(false);
  const [doubleMoveArmed, setDoubleMoveArmed] = useState(false);
  const [showPossibleZones, setShowPossibleZones] = useState(false);
  const [activeHint, setActiveHint] = useState<TacticalHint | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1440 : false
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  // Interactive Tutorial state
  const [tutorialIndex, setTutorialIndex] = useState<number | null>(null);
  const [tutorialStepCompleted, setTutorialStepCompleted] = useState(false);
  const [toggledZonesInTutorial, setToggledZonesInTutorial] = useState(false);

  // Refs for PeerJS callbacks & AI timers
  const peerRef = useRef<PeerNetworkManager | null>(null);
  const stateRef = useRef<AgentXGameState | null>(null);
  const screenRef = useRef<'lobby' | 'game'>(screen);
  const modeRef = useRef<GameMode>(mode);
  const hostRoleRef = useRef<RoleId>(hostRole);
  const codenameRef = useRef<string>(codename);
  const sidebarOpenRef = useRef<boolean>(sidebarOpen);
  const lastGuestSeqRef = useRef<number>(0);

  stateRef.current = gameState;
  screenRef.current = screen;
  modeRef.current = mode;
  hostRoleRef.current = hostRole;
  codenameRef.current = codename;
  sidebarOpenRef.current = sidebarOpen;

  const viewerRole: RoleId =
    mode === 'solo_agent_x'
      ? 'agent_x'
      : mode === 'multiplayer_host'
        ? hostRole
        : mode === 'multiplayer_guest'
          ? otherRole(hostRole)
          : 'hunters';

  const activeTutorialStep =
    mode === 'tutorial' && tutorialIndex !== null
      ? TUTORIAL_STEPS[tutorialIndex] || null
      : null;

  const handleCodenameChange = (next: string) => {
    setCodename(next);
    try {
      localStorage.setItem('spynet_codename', next);
    } catch {
      // ignore
    }
  };

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  };

  const appendChatMessage = useCallback(
    (msg: ChatMessage, isIncomingFromPeer: boolean) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev.slice(-79), msg];
      });
      if (isIncomingFromPeer) {
        soundEngine.playMorseChat();
        if (!sidebarOpenRef.current) {
          setUnreadChatCount((c) => c + 1);
        }
      }
    },
    []
  );

  // Auto-select the next unmoved Hunter whenever Hunters' turn updates
  useEffect(() => {
    if (!gameState || gameState.status !== 'playing') return;
    if (viewerRole !== 'hunters' || gameState.activeTurn !== 'hunters') return;

    const currentSelected = gameState.hunters.find(
      (h) => h.id === selectedHunterId
    );
    if (
      !currentSelected ||
      currentSelected.movedThisTurn ||
      getLegalHunterMoves(gameState, currentSelected.id).length === 0
    ) {
      const nextAvailable = gameState.hunters.find(
        (h) => !h.movedThisTurn && getLegalHunterMoves(gameState, h.id).length > 0
      );
      setSelectedHunterId(nextAvailable ? nextAvailable.id : null);
    }
  }, [gameState, viewerRole, selectedHunterId]);

  // Clear any displayed hint whenever the game state advances
  useEffect(() => {
    setActiveHint(null);
  }, [gameState]);

  // PeerJS network manager setup
  const ensurePeerManager = useCallback(() => {
    if (peerRef.current) return peerRef.current;

    const manager = new PeerNetworkManager({
      onStatusChange: (status, detail) => {
        setNetworkStatus(status);
        setNetworkDetail(detail || '');
      },
      onPeerConnected: () => {
        const role = manager.getRole();
        const myName = codenameRef.current.trim() || 'OPERATIVE';
        if (role === 'guest') {
          manager.send({ type: 'HELLO', codename: myName });
        } else if (role === 'host') {
          if (stateRef.current && modeRef.current === 'multiplayer_host') {
            manager.send({
              type: 'STATE_SNAPSHOT',
              state: stateRef.current,
              hostRole: hostRoleRef.current,
            });
          }
        }
      },
      onPeerDisconnected: () => {
        // Reconnect UI appears automatically
      },
      onPacket: (packet: PeerPacket) => {
        const role = manager.getRole();

        if (packet.type === 'HELLO' && role === 'host') {
          if (stateRef.current && modeRef.current === 'multiplayer_host') {
            manager.send({
              type: 'STATE_SNAPSHOT',
              state: stateRef.current,
              hostRole: hostRoleRef.current,
            });
            return;
          }

          const seed = generateRandomSeed();
          const chosenHostRole = hostRoleRef.current;
          const hostName = codenameRef.current.trim() || 'HOST';
          const guestName = packet.codename.trim() || 'GUEST';
          const huntersName =
            chosenHostRole === 'hunters' ? hostName : guestName;
          const agentXName =
            chosenHostRole === 'agent_x' ? hostName : guestName;

          const initial = createAgentXGameState(seed, huntersName, agentXName);
          setMode('multiplayer_host');
          setTutorialIndex(null);
          setBlackoutArmed(false);
          setDoubleMoveArmed(false);
          setShowPossibleZones(false);
          setMessages([]);
          setUnreadChatCount(0);
          setGameState(initial);
          stateRef.current = initial;
          setScreen('game');
          soundEngine.playSelect();

          manager.send({
            type: 'START_MATCH',
            seed,
            hostRole: chosenHostRole,
            huntersCodename: huntersName,
            agentXCodename: agentXName,
          });
          manager.send({
            type: 'STATE_SNAPSHOT',
            state: initial,
            hostRole: chosenHostRole,
          });
          return;
        }

        if (packet.type === 'START_MATCH' && role === 'guest') {
          const initial = createAgentXGameState(
            packet.seed,
            packet.huntersCodename,
            packet.agentXCodename
          );
          lastGuestSeqRef.current = initial.nextSeq;
          setHostRole(packet.hostRole);
          hostRoleRef.current = packet.hostRole;
          setMode('multiplayer_guest');
          setTutorialIndex(null);
          setBlackoutArmed(false);
          setDoubleMoveArmed(false);
          setShowPossibleZones(false);
          setMessages([]);
          setUnreadChatCount(0);
          setGameState(initial);
          stateRef.current = initial;
          setScreen('game');
          soundEngine.playSelect();
          return;
        }

        if (packet.type === 'REMATCH' && role === 'guest') {
          const prev = stateRef.current;
          const huntersName = prev?.codenames.hunters || 'HUNTERS';
          const agentXName = prev?.codenames.agent_x || 'AGENT-X';
          const swapped = packet.hostRole !== hostRoleRef.current;
          const nextHuntersName = swapped ? agentXName : huntersName;
          const nextAgentXName = swapped ? huntersName : agentXName;

          const fresh = createAgentXGameState(
            packet.seed,
            nextHuntersName,
            nextAgentXName
          );
          lastGuestSeqRef.current = fresh.nextSeq;
          setHostRole(packet.hostRole);
          hostRoleRef.current = packet.hostRole;
          setBlackoutArmed(false);
          setDoubleMoveArmed(false);
          setGameState(fresh);
          stateRef.current = fresh;
          soundEngine.playSelect();
          return;
        }

        if (packet.type === 'STATE_SNAPSHOT' && role === 'guest') {
          const incoming = packet.state;
          const guestRole = otherRole(packet.hostRole);
          setHostRole(packet.hostRole);
          hostRoleRef.current = packet.hostRole;

          if (incoming.nextSeq > lastGuestSeqRef.current) {
            if (incoming.status === 'finished' && incoming.outcome) {
              if (incoming.outcome.winner === guestRole) {
                soundEngine.playVictory();
              } else {
                soundEngine.playDefeat();
              }
            } else if (incoming.pulses.some((p) => p.type === 'reveal')) {
              soundEngine.playCapture();
            } else if (incoming.pulses.some((p) => p.type === 'scan')) {
              soundEngine.playSweep();
            } else {
              soundEngine.playDispatch();
            }
            lastGuestSeqRef.current = incoming.nextSeq;
          }

          setGameState(incoming);
          stateRef.current = incoming;
          if (screenRef.current !== 'game') {
            setMode('multiplayer_guest');
            setScreen('game');
          }
          return;
        }

        if (packet.type === 'ACTION_INTENT' && role === 'host') {
          const current = stateRef.current;
          if (!current) return;
          const guestRole = otherRole(hostRoleRef.current);
          const result = applyPlayerAction(current, guestRole, packet.action);
          if (result.state !== current) {
            stateRef.current = result.state;
            setGameState(result.state);
            playSoundCues(result.cues, hostRoleRef.current);
            manager.send({
              type: 'STATE_SNAPSHOT',
              state: result.state,
              hostRole: hostRoleRef.current,
            });
          }
          return;
        }

        if (packet.type === 'CHAT') {
          appendChatMessage(packet.message, true);
        }
      },
    });

    peerRef.current = manager;
    return manager;
  }, [appendChatMessage]);

  useEffect(() => {
    return () => {
      peerRef.current?.cleanup();
    };
  }, []);

  // Solo / Tutorial AI Turn Runner (calm, readable 700ms cadence per AI step)
  useEffect(() => {
    if (screen !== 'game' || !gameState || gameState.status !== 'playing') {
      return;
    }

    const isAiTurn =
      (mode === 'solo_hunters' && gameState.activeTurn === 'agent_x') ||
      (mode === 'tutorial' && gameState.activeTurn === 'agent_x') ||
      (mode === 'solo_agent_x' && gameState.activeTurn === 'hunters');

    if (!isAiTurn) return;

    const timer = window.setTimeout(() => {
      const current = stateRef.current;
      if (!current || current.status !== 'playing') return;

      const aiRole: RoleId = current.activeTurn;
      const aiAction =
        aiRole === 'agent_x'
          ? computeAgentXAiAction(current, mode === 'tutorial')
          : computeHunterAiAction(current);

      if (!aiAction) return;
      const res = applyPlayerAction(current, aiRole, aiAction);
      if (res.state !== current) {
        stateRef.current = res.state;
        setGameState(res.state);
        playSoundCues(res.cues, viewerRole);
      }
    }, 680);

    return () => window.clearTimeout(timer);
  }, [screen, mode, gameState, viewerRole]);

  // Self-Paced Tutorial Step Completion Watcher
  useEffect(() => {
    if (mode !== 'tutorial' || tutorialIndex === null || !gameState) return;
    const step = TUTORIAL_STEPS[tutorialIndex];
    if (!step || !step.actionRequired || tutorialStepCompleted) return;

    if (
      checkTutorialStepSatisfied(tutorialIndex, gameState, toggledZonesInTutorial)
    ) {
      soundEngine.playUpgrade();
      setTutorialStepCompleted(true);
    }
  }, [
    mode,
    tutorialIndex,
    tutorialStepCompleted,
    toggledZonesInTutorial,
    gameState,
  ]);

  // Submit local player action
  const submitAction = useCallback(
    (action: PlayerAction) => {
      if (modeRef.current === 'multiplayer_guest') {
        soundEngine.playDispatch();
        peerRef.current?.send({ type: 'ACTION_INTENT', action });
        return;
      }

      const current = stateRef.current;
      if (!current) return;
      const activeRole =
        modeRef.current === 'solo_agent_x'
          ? 'agent_x'
          : modeRef.current === 'multiplayer_host'
            ? hostRoleRef.current
            : 'hunters';

      const res = applyPlayerAction(current, activeRole, action);
      if (res.state !== current) {
        stateRef.current = res.state;
        setGameState(res.state);
        playSoundCues(res.cues, activeRole);
        if (modeRef.current === 'multiplayer_host') {
          peerRef.current?.send({
            type: 'STATE_SNAPSHOT',
            state: res.state,
            hostRole: hostRoleRef.current,
          });
        }
      }
    },
    []
  );

  // Lobby Handlers
  const handleCreateNetwork = async () => {
    const manager = ensurePeerManager();
    try {
      const code = await manager.hostRoom();
      setRoomCode(code);
    } catch {
      // handled in networkStatus
    }
  };

  const handleCancelHost = () => {
    peerRef.current?.cleanup();
    setRoomCode('');
    setNetworkStatus('idle');
    setNetworkDetail('');
  };

  const handleJoinNetwork = async (code: string) => {
    const manager = ensurePeerManager();
    setRoomCode(code);
    try {
      await manager.joinRoom(code);
    } catch {
      // handled in networkStatus
    }
  };

  const handleStartSolo = (role: RoleId) => {
    peerRef.current?.cleanup();
    setNetworkStatus('idle');
    setNetworkDetail('');
    setRoomCode('');
    const seed = generateRandomSeed();
    const myName = codename.trim() || 'FALCON';
    const initial =
      role === 'hunters'
        ? createAgentXGameState(seed, myName, 'AI-AGENT-X')
        : createAgentXGameState(seed, 'AI-HUNTERS', myName);

    setMode(role === 'hunters' ? 'solo_hunters' : 'solo_agent_x');
    setTutorialIndex(null);
    setTutorialStepCompleted(false);
    setBlackoutArmed(false);
    setDoubleMoveArmed(false);
    setShowPossibleZones(false);
    setSelectedHunterId('alpha');
    setMessages([]);
    setUnreadChatCount(0);
    setGameState(initial);
    stateRef.current = initial;
    setScreen('game');
    soundEngine.playSelect();
  };

  const handleStartTutorial = () => {
    peerRef.current?.cleanup();
    setNetworkStatus('idle');
    setNetworkDetail('');
    setRoomCode('');
    const myName = codename.trim() || 'TRAINEE';
    const initial = createAgentXGameState(196209, myName, 'SIM-AGENT-X', {
      tutorialMode: true,
    });
    setMode('tutorial');
    setTutorialIndex(0);
    setTutorialStepCompleted(false);
    setToggledZonesInTutorial(false);
    setBlackoutArmed(false);
    setDoubleMoveArmed(false);
    setShowPossibleZones(false);
    setSelectedHunterId('alpha');
    setMessages([]);
    setUnreadChatCount(0);
    setGameState(initial);
    stateRef.current = initial;
    setScreen('game');
    soundEngine.playSelect();
  };

  // Map Tap Handler
  const handleCityTap = (cityId: string) => {
    const current = stateRef.current;
    if (!current || current.status !== 'playing') return;
    if (current.activeTurn !== viewerRole) return;

    if (viewerRole === 'agent_x') {
      const legal = getLegalAgentXMoves(current);
      const target = legal.find((m) => m.cityId === cityId);
      if (!target) return;

      submitAction({
        type: 'AGENT_X_MOVE',
        toCityId: cityId,
        transit: target.transit,
        useBlackout: blackoutArmed,
        startDoubleMove: doubleMoveArmed,
      });
      setBlackoutArmed(false);
      setDoubleMoveArmed(false);
      return;
    }

    // Viewer is Hunters:
    // 1. If tapping an unmoved Hunter's city, switch selection to that Hunter
    const hunterAtCity = current.hunters.find((h) => h.cityId === cityId);
    if (hunterAtCity && !hunterAtCity.movedThisTurn) {
      setSelectedHunterId(hunterAtCity.id);
      soundEngine.playSelect();
      return;
    }

    // 2. Otherwise move the currently selected Hunter to tapped city if legal
    if (selectedHunterId) {
      const legal = getLegalHunterMoves(current, selectedHunterId);
      if (legal.some((m) => m.cityId === cityId)) {
        submitAction({
          type: 'HUNTER_MOVE',
          hunterId: selectedHunterId,
          toCityId: cityId,
        });
      }
    }
  };

  const handleSelectHunter = (hunterId: HunterUnit['id']) => {
    setSelectedHunterId(hunterId);
    setActiveHint(null);
    soundEngine.playSelect();
  };

  const handleRequestHint = () => {
    const current = stateRef.current;
    if (!current || current.status !== 'playing') return;
    if (activeHint) {
      setActiveHint(null);
      return;
    }
    const hint = computeTacticalHint(current, viewerRole, selectedHunterId);
    if (!hint) return;
    if (hint.hunterId && viewerRole === 'hunters') {
      setSelectedHunterId(hint.hunterId);
    }
    setActiveHint(hint);
    soundEngine.playSelect();
  };

  const handleApplyHint = () => {
    if (!activeHint) return;
    const actionToRun = activeHint.action;
    setActiveHint(null);
    setBlackoutArmed(false);
    setDoubleMoveArmed(false);
    submitAction(actionToRun);
  };

  const handleTriggerRadarScan = () => {
    setActiveHint(null);
    submitAction({ type: 'HUNTER_RADAR_SCAN' });
  };

  const handleTogglePossibleZones = () => {
    setShowPossibleZones((prev) => !prev);
    soundEngine.playSelect();
    if (mode === 'tutorial' && activeTutorialStep?.id === 'possible_zones') {
      setToggledZonesInTutorial(true);
    }
  };

  const handleToggleSidebar = () => {
    setSidebarOpen((prev) => {
      const next = !prev;
      if (next) setUnreadChatCount(0);
      return next;
    });
  };

  const handleSendChat = (text: string) => {
    const msg: ChatMessage = {
      id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sender: gameState?.codenames[viewerRole] || codename || 'OPERATIVE',
      role: viewerRole,
      text,
      timestamp: formatChatTime(),
    };
    appendChatMessage(msg, false);
    if (mode === 'multiplayer_host' || mode === 'multiplayer_guest') {
      peerRef.current?.send({ type: 'CHAT', message: msg });
    }
  };

  const handleRematch = (swapRoles = false) => {
    const current = stateRef.current;
    if (!current) return;
    const newSeed = generateRandomSeed();

    if (mode === 'multiplayer_host') {
      const nextHostRole = swapRoles ? otherRole(hostRole) : hostRole;
      const nextHuntersName = swapRoles
        ? current.codenames.agent_x
        : current.codenames.hunters;
      const nextAgentXName = swapRoles
        ? current.codenames.hunters
        : current.codenames.agent_x;

      const fresh = createAgentXGameState(
        newSeed,
        nextHuntersName,
        nextAgentXName
      );
      setHostRole(nextHostRole);
      hostRoleRef.current = nextHostRole;
      setBlackoutArmed(false);
      setDoubleMoveArmed(false);
      setGameState(fresh);
      stateRef.current = fresh;
      soundEngine.playSelect();

      peerRef.current?.send({
        type: 'REMATCH',
        seed: newSeed,
        hostRole: nextHostRole,
      });
      peerRef.current?.send({
        type: 'STATE_SNAPSHOT',
        state: fresh,
        hostRole: nextHostRole,
      });
      return;
    }

    // Solo / Tutorial rematch
    const nextSoloRole: RoleId = swapRoles
      ? otherRole(viewerRole)
      : viewerRole;
    handleStartSolo(nextSoloRole);
  };

  const handleExitToLobby = () => {
    peerRef.current?.cleanup();
    setNetworkStatus('idle');
    setNetworkDetail('');
    setRoomCode('');
    setGameState(null);
    stateRef.current = null;
    setTutorialIndex(null);
    setTutorialStepCompleted(false);
    setBlackoutArmed(false);
    setDoubleMoveArmed(false);
    setScreen('lobby');
  };

  return (
    <>
      {screen === 'lobby' || !gameState ? (
        <LobbyScreen
          codename={codename}
          onCodenameChange={handleCodenameChange}
          hostPreferredRole={hostRole}
          onHostRoleChange={setHostRole}
          networkStatus={networkStatus}
          networkDetail={networkDetail}
          hostedRoomCode={roomCode}
          muted={muted}
          onToggleMute={handleToggleMute}
          onCreateNetwork={handleCreateNetwork}
          onCancelHost={handleCancelHost}
          onJoinNetwork={handleJoinNetwork}
          onStartSolo={handleStartSolo}
          onStartTutorial={handleStartTutorial}
          onOpenHelp={() => setHelpOpen(true)}
        />
      ) : (
        <WarRoom
          state={gameState}
          viewerRole={viewerRole}
          mode={mode}
          roomCode={roomCode}
          networkStatus={networkStatus}
          selectedHunterId={selectedHunterId}
          blackoutArmed={blackoutArmed}
          doubleMoveArmed={doubleMoveArmed}
          showPossibleZones={showPossibleZones}
          activeHint={activeHint}
          sidebarOpen={sidebarOpen}
          unreadChatCount={unreadChatCount}
          messages={messages}
          muted={muted}
          tutorialStep={activeTutorialStep}
          tutorialStepCompleted={tutorialStepCompleted}
          onTutorialContinue={() => {
            setTutorialStepCompleted(false);
            setTutorialIndex((idx) =>
              idx !== null && idx + 1 < TUTORIAL_STEPS.length ? idx + 1 : idx
            );
          }}
          onTutorialBack={() => {
            setTutorialStepCompleted(false);
            setTutorialIndex((idx) => (idx !== null && idx > 0 ? idx - 1 : idx));
          }}
          onTutorialDismiss={() => {
            setTutorialIndex(null);
            setTutorialStepCompleted(false);
          }}
          onTutorialStartSolo={() => handleStartSolo('hunters')}
          onSelectHunter={handleSelectHunter}
          onCityTap={handleCityTap}
          onTriggerRadarScan={handleTriggerRadarScan}
          onToggleBlackout={() => {
            setBlackoutArmed((v) => !v);
            soundEngine.playSelect();
          }}
          onToggleDoubleMove={() => {
            setDoubleMoveArmed((v) => !v);
            soundEngine.playSelect();
          }}
          onTogglePossibleZones={handleTogglePossibleZones}
          onRequestHint={handleRequestHint}
          onApplyHint={handleApplyHint}
          onDismissHint={() => setActiveHint(null)}
          onToggleSidebar={handleToggleSidebar}
          onSendChat={handleSendChat}
          onToggleMute={handleToggleMute}
          onOpenHelp={() => setHelpOpen(true)}
          onReconnect={() => peerRef.current?.reconnect()}
          onRematch={handleRematch}
          onExitToLobby={handleExitToLobby}
        />
      )}

      <HelpModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        inGame={screen === 'game'}
      />
    </>
  );
}
