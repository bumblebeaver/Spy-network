import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { HelpModal } from './components/HelpModal';
import { LobbyScreen } from './components/LobbyScreen';
import { WarRoom } from './components/WarRoom';
import { computeAiAction } from './game/ai';
import { applyAction, getOpponent, SoundCue, stepGameState } from './game/engine';
import { createInitialGameState, generateRandomSeed } from './game/mapGenerator';
import { checkTutorialStepSatisfied, TUTORIAL_STEPS } from './game/tutorial';
import {
  ChatMessage,
  CovertOpType,
  DispatchRatio,
  GameAction,
  GameMode,
  GameState,
  PlayerId,
} from './game/types';
import {
  NetworkStatus,
  PeerNetworkManager,
  PeerPacket,
} from './network/peerManager';

const DEFAULT_CODENAMES = ['FALCON', 'SPECTRE', 'VIPER', 'CARDINAL', 'KESTREL', 'ORACLE'];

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

function playSoundCues(
  cues: Array<{ cue: SoundCue; forPlayer?: PlayerId | 'all' }>,
  viewer: PlayerId
) {
  for (const item of cues) {
    if (item.forPlayer && item.forPlayer !== 'all' && item.forPlayer !== viewer) {
      continue;
    }
    switch (item.cue) {
      case 'dispatch':
        soundEngine.playDispatch();
        break;
      case 'capture':
        soundEngine.playCapture();
        break;
      case 'clash':
        soundEngine.playClash();
        break;
      case 'upgrade':
        soundEngine.playUpgrade();
        break;
      case 'sweep':
        soundEngine.playSweep();
        break;
      case 'jam':
        soundEngine.playSignalJam();
        break;
      case 'defection':
        soundEngine.playDefection();
        break;
      case 'double_agent_plant':
        soundEngine.playCovertPlant();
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
  const [mode, setMode] = useState<GameMode>('solo');
  const [codename, setCodename] = useState<string>(loadInitialCodename);
  const [muted, setMuted] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  // Networking state
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>('idle');
  const [networkDetail, setNetworkDetail] = useState('');
  const [roomCode, setRoomCode] = useState('');

  // Match & UI state
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [dispatchRatio, setDispatchRatio] = useState<DispatchRatio>(0.5);
  const [armedOp, setArmedOp] = useState<Exclude<CovertOpType, 'sweep'> | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  // Interactive tutorial state
  const [tutorialIndex, setTutorialIndex] = useState<number | null>(null);
  const [tutorialStepCompleted, setTutorialStepCompleted] = useState(false);
  const [tutorialToggledStrength, setTutorialToggledStrength] = useState(false);
  const tutorialBonusGrantedRef = useRef<Set<string>>(new Set());

  // Mutable refs for authoritative simulation & PeerJS callbacks
  const peerRef = useRef<PeerNetworkManager | null>(null);
  const stateRef = useRef<GameState | null>(null);
  const screenRef = useRef<'lobby' | 'game'>(screen);
  const modeRef = useRef<GameMode>(mode);
  const codenameRef = useRef<string>(codename);
  const sidebarOpenRef = useRef<boolean>(sidebarOpen);
  const helpOpenRef = useRef<boolean>(helpOpen);
  const tutorialPausedRef = useRef<boolean>(false);
  const tutorialActiveRef = useRef<boolean>(false);
  const lastGuestSeqRef = useRef<number>(0);
  const lastGuestFinishedRef = useRef<boolean>(false);

  const activeTutorialStep =
    mode === 'tutorial' && tutorialIndex !== null
      ? TUTORIAL_STEPS[tutorialIndex] || null
      : null;

  const tutorialClockPaused =
    mode === 'tutorial' &&
    activeTutorialStep !== null &&
    (!activeTutorialStep.allowSimulationTick ||
      tutorialStepCompleted ||
      (activeTutorialStep.id === 'dispatch_capture' &&
        (gameState?.squads.length ?? 0) === 0));

  stateRef.current = gameState;
  screenRef.current = screen;
  modeRef.current = mode;
  codenameRef.current = codename;
  sidebarOpenRef.current = sidebarOpen;
  helpOpenRef.current = helpOpen;
  tutorialPausedRef.current = tutorialClockPaused;
  tutorialActiveRef.current = activeTutorialStep !== null;

  const localPlayer: PlayerId = mode === 'multiplayer_guest' ? 'crimson' : 'cyan';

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

  // Initialize PeerNetworkManager once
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
          // If a match is already in progress (guest reconnected), immediately resend snapshot
          if (stateRef.current && modeRef.current === 'multiplayer_host') {
            manager.send({
              type: 'STATE_SNAPSHOT',
              state: stateRef.current,
            });
          }
        }
      },
      onPeerDisconnected: () => {
        // Status updated via onStatusChange; keep match intact so player can Reconnect
      },
      onPacket: (packet: PeerPacket) => {
        const role = manager.getRole();

        if (packet.type === 'HELLO' && role === 'host') {
          // If match already running (reconnecting guest), push full state immediately
          if (stateRef.current && modeRef.current === 'multiplayer_host') {
            manager.send({
              type: 'STATE_SNAPSHOT',
              state: stateRef.current,
            });
            return;
          }

          // Start fresh multiplayer match as Host
          const seed = generateRandomSeed();
          const hostName = codenameRef.current.trim() || 'CYAN-HOST';
          const guestName = packet.codename.trim() || 'CRIMSON-GUEST';
          const initial = createInitialGameState(seed, hostName, guestName);

          setMode('multiplayer_host');
          setTutorialIndex(null);
          setSelectedNodeId(null);
          setArmedOp(null);
          setMessages([]);
          setUnreadChatCount(0);
          setGameState(initial);
          stateRef.current = initial;
          setScreen('game');
          soundEngine.playSelect();

          manager.send({
            type: 'START_MATCH',
            seed,
            hostCodename: hostName,
            guestCodename: guestName,
          });
          manager.send({ type: 'STATE_SNAPSHOT', state: initial });
          return;
        }

        if (packet.type === 'START_MATCH' && role === 'guest') {
          const initial = createInitialGameState(
            packet.seed,
            packet.hostCodename,
            packet.guestCodename
          );
          lastGuestSeqRef.current = initial.nextSeq;
          lastGuestFinishedRef.current = false;
          setMode('multiplayer_guest');
          setTutorialIndex(null);
          setSelectedNodeId(null);
          setArmedOp(null);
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
          const hostName = prev?.codenames.cyan || 'CYAN';
          const guestName = prev?.codenames.crimson || codenameRef.current || 'CRIMSON';
          const fresh = createInitialGameState(packet.seed, hostName, guestName);
          lastGuestSeqRef.current = fresh.nextSeq;
          lastGuestFinishedRef.current = false;
          setSelectedNodeId(null);
          setArmedOp(null);
          setGameState(fresh);
          stateRef.current = fresh;
          soundEngine.playSelect();
          return;
        }

        if (packet.type === 'STATE_SNAPSHOT' && role === 'guest') {
          const incoming = packet.state;
          // Trigger synthesized audio cues on guest for new effects/alerts
          const prevSeq = lastGuestSeqRef.current;
          if (incoming.nextSeq > prevSeq) {
            for (const fx of incoming.effects) {
              const num = Number(fx.id.split('-')[1] || 0);
              if (num >= prevSeq) {
                if (fx.type === 'capture') soundEngine.playCapture();
                else if (fx.type === 'jam') soundEngine.playSignalJam();
                else if (fx.type === 'defection') soundEngine.playDefection();
                else if (fx.type === 'clash') soundEngine.playClash();
                else if (fx.type === 'sweep' && fx.owner === 'crimson')
                  soundEngine.playSweep();
              }
            }
            lastGuestSeqRef.current = incoming.nextSeq;
          }

          if (incoming.status === 'finished' && !lastGuestFinishedRef.current) {
            lastGuestFinishedRef.current = true;
            if (incoming.victory?.winner === 'crimson') {
              soundEngine.playVictory();
            } else if (incoming.victory?.winner === 'cyan') {
              soundEngine.playDefeat();
            }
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
          const result = applyAction(current, 'crimson', packet.action);
          if (result.state !== current) {
            stateRef.current = result.state;
            setGameState(result.state);
            playSoundCues(result.cues, 'cyan');
            manager.send({ type: 'STATE_SNAPSHOT', state: result.state });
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

  // Cleanup PeerJS on unmount
  useEffect(() => {
    return () => {
      peerRef.current?.cleanup();
    };
  }, []);

  // Authoritative simulation loop (Host, Solo AI, and Tutorial)
  useEffect(() => {
    if (screen !== 'game') return;
    if (mode === 'multiplayer_guest') return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastBroadcastAt = 0;
    let aiCooldownMs = 1300;

    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 120);
      lastTime = now;

      const current = stateRef.current;
      const shouldPause =
        (helpOpenRef.current && (mode === 'solo' || mode === 'tutorial')) ||
        (mode === 'tutorial' && tutorialPausedRef.current);

      if (current && current.status === 'playing' && !shouldPause) {
        const stepped = stepGameState(current, dt);
        let nextState = stepped.state;
        const allCues = [...stepped.cues];

        // Smart AI decision loop in Solo mode (and in Tutorial ONLY after user finishes & enters Free Practice)
        const runAi =
          mode === 'solo' || (mode === 'tutorial' && !tutorialActiveRef.current);
        if (runAi && nextState.status === 'playing') {
          aiCooldownMs -= dt;
          if (aiCooldownMs <= 0) {
            aiCooldownMs = mode === 'tutorial' ? 3800 : 1200;
            const aiAction = computeAiAction(
              nextState,
              'crimson',
              mode === 'tutorial' ? 'tutorial_passive' : 'standard'
            );
            if (aiAction) {
              const aiRes = applyAction(nextState, 'crimson', aiAction);
              nextState = aiRes.state;
              allCues.push(...aiRes.cues);
            }
          }
        }

        stateRef.current = nextState;
        setGameState(nextState);
        if (allCues.length > 0) {
          playSoundCues(allCues, 'cyan');
        }

        // Broadcast authoritative state snapshot to Guest at ~20Hz (and immediately on match end)
        if (
          mode === 'multiplayer_host' &&
          peerRef.current?.isOpen() &&
          (now - lastBroadcastAt >= 50 || nextState.status === 'finished')
        ) {
          lastBroadcastAt = now;
          peerRef.current.send({ type: 'STATE_SNAPSHOT', state: nextState });
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [screen, mode]);

  // Interactive Tutorial progression watcher (never auto-skips—marks step complete & waits for Next Step)
  useEffect(() => {
    if (mode !== 'tutorial' || tutorialIndex === null || !gameState) return;
    const step = TUTORIAL_STEPS[tutorialIndex];
    if (!step) return;

    // Ensure learner has enough Intel to practice Upgrade, Sweep, and Offensive Covert Ops
    if (
      step.id === 'upgrade' &&
      !tutorialBonusGrantedRef.current.has('upgrade')
    ) {
      tutorialBonusGrantedRef.current.add('upgrade');
      const boosted: GameState = {
        ...gameState,
        intel: {
          ...gameState.intel,
          cyan: Math.max(gameState.intel.cyan, 20),
        },
      };
      stateRef.current = boosted;
      setGameState(boosted);
      return;
    }

    if (step.id === 'sweep' && !tutorialBonusGrantedRef.current.has('sweep')) {
      tutorialBonusGrantedRef.current.add('sweep');
      const boosted: GameState = {
        ...gameState,
        intel: {
          ...gameState.intel,
          cyan: Math.max(gameState.intel.cyan, 15),
        },
      };
      stateRef.current = boosted;
      setGameState(boosted);
      return;
    }

    if (
      step.id === 'offensive_ops' &&
      !tutorialBonusGrantedRef.current.has('offensive_ops')
    ) {
      tutorialBonusGrantedRef.current.add('offensive_ops');
      const boosted: GameState = {
        ...gameState,
        intel: {
          ...gameState.intel,
          cyan: Math.max(gameState.intel.cyan, 30),
        },
      };
      stateRef.current = boosted;
      setGameState(boosted);
      return;
    }

    if (
      step.actionRequired &&
      !tutorialStepCompleted &&
      checkTutorialStepSatisfied(tutorialIndex, {
        state: gameState,
        selectedNodeId,
        hasToggledStrength: tutorialToggledStrength,
      })
    ) {
      soundEngine.playUpgrade();
      setTutorialStepCompleted(true);
    }
  }, [
    mode,
    tutorialIndex,
    tutorialStepCompleted,
    tutorialToggledStrength,
    gameState,
    selectedNodeId,
  ]);

  // Keyboard shortcuts (1/2/3 dispatch strength, Escape cancels)
  useEffect(() => {
    if (screen !== 'game') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === '1') setDispatchRatio(0.25);
      else if (e.key === '2') setDispatchRatio(0.5);
      else if (e.key === '3') setDispatchRatio(1);
      else if (e.key === 'Escape') {
        setArmedOp(null);
        setSelectedNodeId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen]);

  // Dispatch a player action (locally on Host/Solo/Tutorial, or over PeerJS intent on Guest)
  const submitAction = useCallback(
    (action: GameAction) => {
      if (modeRef.current === 'multiplayer_guest') {
        if (action.type === 'DISPATCH') soundEngine.playDispatch();
        if (action.type === 'UPGRADE') soundEngine.playUpgrade();
        if (action.type === 'DOUBLE_AGENT') soundEngine.playCovertPlant();
        if (action.type === 'SWEEP') soundEngine.playSweep();
        peerRef.current?.send({ type: 'ACTION_INTENT', action });
        return;
      }

      const current = stateRef.current;
      if (!current) return;
      const res = applyAction(current, 'cyan', action);
      if (res.state !== current) {
        stateRef.current = res.state;
        setGameState(res.state);
        playSoundCues(res.cues, 'cyan');
        if (modeRef.current === 'multiplayer_host') {
          peerRef.current?.send({ type: 'STATE_SNAPSHOT', state: res.state });
        }
      }
    },
    []
  );

  // Lobby Actions
  const handleCreateNetwork = async () => {
    const manager = ensurePeerManager();
    try {
      const code = await manager.hostRoom();
      setRoomCode(code);
    } catch {
      // Error surfaced via networkStatus/networkDetail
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
      // Error surfaced via networkStatus/networkDetail
    }
  };

  const handleStartSolo = () => {
    peerRef.current?.cleanup();
    setNetworkStatus('idle');
    setNetworkDetail('');
    setRoomCode('');
    const seed = generateRandomSeed();
    const myName = codename.trim() || 'FALCON';
    const initial = createInitialGameState(seed, myName, 'AI-DIRECTOR');
    setMode('solo');
    setTutorialIndex(null);
    setSelectedNodeId(null);
    setArmedOp(null);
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
    tutorialBonusGrantedRef.current.clear();
    const myName = codename.trim() || 'TRAINEE';
    const initial = createInitialGameState(196201, myName, 'SIM-TARGET', {
      tutorialMode: true,
    });
    setMode('tutorial');
    setTutorialIndex(0);
    setTutorialStepCompleted(false);
    setTutorialToggledStrength(false);
    setDispatchRatio(0.5);
    setSelectedNodeId(null);
    setArmedOp(null);
    setMessages([]);
    setUnreadChatCount(0);
    setGameState(initial);
    stateRef.current = initial;
    setScreen('game');
    soundEngine.playSelect();
  };

  const handleSelectRatio = (ratio: DispatchRatio) => {
    setDispatchRatio(ratio);
    soundEngine.playSelect();
    if (mode === 'tutorial' && activeTutorialStep?.id === 'strength') {
      setTutorialToggledStrength(true);
    }
  };

  const handleTutorialContinue = () => {
    setTutorialStepCompleted(false);
    setTutorialIndex((idx) =>
      idx !== null && idx + 1 < TUTORIAL_STEPS.length ? idx + 1 : idx
    );
  };

  const handleTutorialBack = () => {
    setTutorialStepCompleted(false);
    setTutorialIndex((idx) => (idx !== null && idx > 0 ? idx - 1 : idx));
  };

  // Map Tap Handler
  const handleNodeTap = (nodeId: string) => {
    const current = stateRef.current;
    if (!current || current.status !== 'playing') return;
    const tapped = current.nodes[nodeId];
    if (!tapped) return;

    const enemy = getOpponent(localPlayer);

    // 1. If a Covert Op (Signal Jam / Double Agent) is armed, target enemy city
    if (armedOp) {
      if (tapped.owner === enemy) {
        if (armedOp === 'signal_jam') {
          submitAction({ type: 'SIGNAL_JAM', targetId: nodeId });
        } else if (armedOp === 'double_agent') {
          submitAction({ type: 'DOUBLE_AGENT', targetId: nodeId });
        }
        setArmedOp(null);
      } else {
        setArmedOp(null);
      }
      return;
    }

    // 2. If a friendly node is already selected:
    if (selectedNodeId) {
      if (selectedNodeId === nodeId) {
        setSelectedNodeId(null);
        return;
      }

      const selectedNode = current.nodes[selectedNodeId];
      const neighbors = current.adjacency[selectedNodeId] || [];

      if (
        selectedNode &&
        selectedNode.owner === localPlayer &&
        neighbors.includes(nodeId)
      ) {
        // Dispatch operatives to connected neighbor!
        submitAction({
          type: 'DISPATCH',
          fromId: selectedNodeId,
          toId: nodeId,
          ratio: dispatchRatio,
        });
        setSelectedNodeId(null);
        return;
      }
    }

    // 3. Otherwise select friendly city node
    if (tapped.owner === localPlayer) {
      setSelectedNodeId(nodeId);
      soundEngine.playSelect();
    } else {
      setSelectedNodeId(null);
    }
  };

  const handleUpgradeNode = (
    cityId: string,
    specialization: 'intel_hub' | 'black_site'
  ) => {
    submitAction({ type: 'UPGRADE', cityId, specialization });
  };

  const handleTriggerSweep = () => {
    setArmedOp(null);
    submitAction({ type: 'SWEEP' });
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
      sender: gameState?.codenames[localPlayer] || codename || 'OPERATIVE',
      player: localPlayer,
      text,
      timestamp: formatChatTime(),
    };
    appendChatMessage(msg, false);
    if (mode === 'multiplayer_host' || mode === 'multiplayer_guest') {
      peerRef.current?.send({ type: 'CHAT', message: msg });
    }
  };

  const handleRematch = () => {
    const current = stateRef.current;
    if (!current) return;
    const newSeed = generateRandomSeed();

    if (mode === 'multiplayer_host') {
      const fresh = createInitialGameState(
        newSeed,
        current.codenames.cyan,
        current.codenames.crimson
      );
      setSelectedNodeId(null);
      setArmedOp(null);
      setGameState(fresh);
      stateRef.current = fresh;
      soundEngine.playSelect();
      peerRef.current?.send({ type: 'REMATCH', seed: newSeed });
      peerRef.current?.send({ type: 'STATE_SNAPSHOT', state: fresh });
    } else if (mode === 'solo' || mode === 'tutorial') {
      const fresh = createInitialGameState(
        newSeed,
        current.codenames.cyan,
        'AI-DIRECTOR'
      );
      setMode('solo');
      setTutorialIndex(null);
      setSelectedNodeId(null);
      setArmedOp(null);
      setGameState(fresh);
      stateRef.current = fresh;
      soundEngine.playSelect();
    }
  };

  const handleReconnect = () => {
    peerRef.current?.reconnect();
  };

  const handleExitToLobby = () => {
    peerRef.current?.cleanup();
    setNetworkStatus('idle');
    setNetworkDetail('');
    setRoomCode('');
    setGameState(null);
    stateRef.current = null;
    setSelectedNodeId(null);
    setArmedOp(null);
    setTutorialIndex(null);
    setScreen('lobby');
  };

  return (
    <>
      {screen === 'lobby' || !gameState ? (
        <LobbyScreen
          codename={codename}
          onCodenameChange={handleCodenameChange}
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
          viewer={localPlayer}
          mode={mode}
          roomCode={roomCode}
          networkStatus={networkStatus}
          selectedNodeId={selectedNodeId}
          dispatchRatio={dispatchRatio}
          armedOp={armedOp}
          sidebarOpen={sidebarOpen}
          unreadChatCount={unreadChatCount}
          messages={messages}
          muted={muted}
          tutorialStep={activeTutorialStep}
          tutorialStepCompleted={tutorialStepCompleted}
          tutorialClockPaused={tutorialClockPaused}
          onTutorialContinue={handleTutorialContinue}
          onTutorialBack={handleTutorialBack}
          onTutorialDismiss={() => {
            setTutorialIndex(null);
            setTutorialStepCompleted(false);
          }}
          onTutorialStartSolo={handleStartSolo}
          onNodeTap={handleNodeTap}
          onBackgroundTap={() => {
            setSelectedNodeId(null);
            setArmedOp(null);
          }}
          onSelectRatio={handleSelectRatio}
          onUpgradeNode={handleUpgradeNode}
          onTriggerSweep={handleTriggerSweep}
          onArmOp={setArmedOp}
          onToggleSidebar={handleToggleSidebar}
          onSendChat={handleSendChat}
          onToggleMute={handleToggleMute}
          onOpenHelp={() => setHelpOpen(true)}
          onReconnect={handleReconnect}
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
