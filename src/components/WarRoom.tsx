import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  GraduationCap,
  LogOut,
  MessageSquare,
  Radio,
  RefreshCw,
  Shield,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { CommsSidebar } from './CommsSidebar';
import { TacticalMap } from './TacticalMap';
import { VictoryOverlay } from './VictoryOverlay';
import { TutorialStep } from '../game/tutorial';
import {
  ChatMessage,
  CovertOpType,
  DispatchRatio,
  GAME_CONSTANTS,
  GameMode,
  GameState,
  PlayerId,
} from '../game/types';
import { NetworkStatus } from '../network/peerManager';

interface WarRoomProps {
  state: GameState;
  viewer: PlayerId;
  mode: GameMode;
  roomCode: string;
  networkStatus: NetworkStatus;
  selectedNodeId: string | null;
  dispatchRatio: DispatchRatio;
  armedOp: Exclude<CovertOpType, 'sweep'> | null;
  sidebarOpen: boolean;
  unreadChatCount: number;
  messages: ChatMessage[];
  muted: boolean;
  tutorialStep: TutorialStep | null;
  tutorialStepCompleted: boolean;
  tutorialClockPaused: boolean;
  onTutorialContinue: () => void;
  onTutorialBack: () => void;
  onTutorialDismiss: () => void;
  onTutorialStartSolo: () => void;
  onNodeTap: (nodeId: string) => void;
  onBackgroundTap: () => void;
  onSelectRatio: (ratio: DispatchRatio) => void;
  onUpgradeNode: (cityId: string, spec: 'intel_hub' | 'black_site') => void;
  onTriggerSweep: () => void;
  onArmOp: (op: Exclude<CovertOpType, 'sweep'> | null) => void;
  onToggleSidebar: () => void;
  onSendChat: (text: string) => void;
  onToggleMute: () => void;
  onOpenHelp: () => void;
  onReconnect: () => void;
  onRematch: () => void;
  onExitToLobby: () => void;
}

export const WarRoom: React.FC<WarRoomProps> = ({
  state,
  viewer,
  mode,
  roomCode,
  networkStatus,
  selectedNodeId,
  dispatchRatio,
  armedOp,
  sidebarOpen,
  unreadChatCount,
  messages,
  muted,
  tutorialStep,
  tutorialStepCompleted,
  tutorialClockPaused,
  onTutorialContinue,
  onTutorialBack,
  onTutorialDismiss,
  onTutorialStartSolo,
  onNodeTap,
  onBackgroundTap,
  onSelectRatio,
  onUpgradeNode,
  onTriggerSweep,
  onArmOp,
  onToggleSidebar,
  onSendChat,
  onToggleMute,
  onOpenHelp,
  onReconnect,
  onRematch,
  onExitToLobby,
}) => {
  const isMultiplayer =
    mode === 'multiplayer_host' || mode === 'multiplayer_guest';
  const isDisconnected =
    isMultiplayer &&
    (networkStatus === 'disconnected' || networkStatus === 'error');
  const isReconnecting = isMultiplayer && networkStatus === 'reconnecting';

  const myIntel = Math.floor(state.intel[viewer]);
  const sweepRemainingSec = Math.max(
    0,
    Math.ceil((state.sweepUntil[viewer] - state.elapsedMs) / 1000)
  );
  const selectedNode = selectedNodeId ? state.nodes[selectedNodeId] : null;
  const canUpgradeSelected =
    selectedNode &&
    selectedNode.owner === viewer &&
    selectedNode.specialization === 'safe_house';
  const selectedIsJammed =
    selectedNode && selectedNode.jammedUntil > state.elapsedMs;

  // Dynamic map node highlights for interactive tutorial
  const dynamicHighlightNodeIds = (() => {
    if (!tutorialStep || tutorialStepCompleted) return [];
    if (tutorialStep.id === 'dispatch_capture') {
      // If LONDON isn't selected yet, highlight LONDON first so the user knows to tap it before VIENNA/LISBON
      if (!selectedNode || selectedNode.owner !== viewer) {
        return ['L0'];
      }
      return tutorialStep.highlightNodeIds;
    }
    if (tutorialStep.id === 'upgrade') {
      // Highlight all friendly Safe Houses until one is selected
      if (canUpgradeSelected) return [];
      return Object.values(state.nodes)
        .filter((n) => n.owner === viewer && n.specialization === 'safe_house')
        .map((n) => n.id);
    }
    if (tutorialStep.id === 'offensive_ops') {
      // Only highlight MOSCOW after they arm Signal Jam or Double Agent
      return armedOp ? ['R0'] : [];
    }
    return tutorialStep.highlightNodeIds;
  })();

  const canAdvanceTutorial =
    tutorialStep !== null &&
    tutorialStep.id !== 'complete' &&
    (!tutorialStep.actionRequired || tutorialStepCompleted);

  return (
    <div className="h-dvh w-screen overflow-hidden bg-[#070A0E] text-slate-100 flex">
      {/* Main Tactical Arena (~72% width when sidebar open on landscape tablets) */}
      <div className="flex-1 min-w-0 h-full flex flex-col relative">
        {/* Top Slim Tactical Header */}
        <header className="h-14 px-3 md:px-5 border-b border-slate-800/90 bg-[#0A0E14] flex items-center justify-between gap-3 shrink-0 z-20">
          {/* Left: Brand & Side Identity */}
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="text-xl font-bold tracking-wider text-slate-100 whitespace-nowrap shrink-0"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              SPY NETWORK
            </span>
            <span className="text-slate-700 hidden sm:inline" aria-hidden="true">
              /
            </span>
            <span
              className={`font-mono text-xs font-semibold whitespace-nowrap truncate ${
                viewer === 'cyan' ? 'text-cyan-300' : 'text-rose-400'
              }`}
            >
              {viewer === 'cyan' ? 'CYAN' : 'CRIMSON'} · {state.codenames[viewer]}
            </span>

            {/* Real WebRTC Connection Status (Multiplayer Only) */}
            {isMultiplayer && (
              <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-800 font-mono text-xs whitespace-nowrap shrink-0">
                {isDisconnected ? (
                  <span className="flex items-center gap-1.5 text-rose-400">
                    <WifiOff className="w-3.5 h-3.5" />
                    Disconnected
                  </span>
                ) : isReconnecting ? (
                  <span className="flex items-center gap-1.5 text-amber-300">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Reconnecting
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-emerald-400">
                    <Wifi className="w-3.5 h-3.5" />
                    Room {roomCode}
                  </span>
                )}
              </div>
            )}

            {mode === 'tutorial' && (
              <span className="hidden md:inline font-mono text-xs text-amber-300 pl-2 border-l border-slate-800 whitespace-nowrap">
                Tutorial {tutorialClockPaused ? '· Paused' : '· Live'}
              </span>
            )}
          </div>

          {/* Right: Utility Controls (All >= 44px touch targets) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenHelp}
              className="min-h-[44px] px-3.5 rounded border border-slate-700/80 bg-[#0E141E] hover:bg-slate-800 text-xs font-mono font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
              title="Field Manual & Beginner Help"
            >
              <BookOpen className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline">Help</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="min-w-[44px] min-h-[44px] rounded border border-slate-700/80 bg-[#0E141E] hover:bg-slate-800 text-slate-200 flex items-center justify-center transition-colors"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-cyan-400" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleSidebar}
              className={`relative min-h-[44px] px-3.5 rounded border text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                sidebarOpen
                  ? 'border-cyan-500/50 bg-cyan-500/12 text-cyan-200'
                  : 'border-slate-700/80 bg-[#0E141E] hover:bg-slate-800 text-slate-200'
              }`}
              aria-label="Toggle Encrypted Comms Sidebar"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Comms</span>
              {!sidebarOpen && unreadChatCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded bg-rose-500 text-[10px] font-bold text-white tabular-nums leading-none">
                  {unreadChatCount > 9 ? '9+' : unreadChatCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onExitToLobby}
              className="min-w-[44px] min-h-[44px] rounded border border-slate-700/80 bg-[#0E141E] hover:bg-rose-950/60 hover:border-rose-500/40 text-slate-300 hover:text-rose-200 flex items-center justify-center transition-colors"
              aria-label="Exit to Lobby"
              title="Exit to Lobby"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Connection Lost / Reconnect Banner */}
        {(isDisconnected || isReconnecting) && (
          <div className="px-4 py-2.5 bg-rose-950/90 border-b border-rose-500/50 flex items-center justify-between gap-3 shrink-0 z-20">
            <div className="flex items-center gap-2 font-mono text-xs text-rose-100">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                {isReconnecting
                  ? `Reconnecting to channel ${roomCode}...`
                  : `Connection lost on channel ${roomCode}. Tap Reconnect to restore the WebRTC session.`}
              </span>
            </div>
            <button
              type="button"
              onClick={onReconnect}
              disabled={isReconnecting}
              className="min-h-[40px] px-4 rounded bg-rose-500 hover:bg-rose-400 disabled:opacity-50 text-slate-950 font-mono text-xs font-bold tracking-wider flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isReconnecting ? 'animate-spin' : ''}`}
              />
              Reconnect
            </button>
          </div>
        )}

        {/* Interactive Tutorial Guided Banner (Self-Paced) */}
        {tutorialStep && (
          <div
            className={`px-4 py-3 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 z-20 transition-colors ${
              tutorialStepCompleted
                ? 'bg-[#0C1915] border-emerald-500/50'
                : 'bg-[#101622] border-amber-500/45'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              {tutorialStepCompleted ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <GraduationCap className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span
                    className={`font-bold ${
                      tutorialStepCompleted
                        ? 'text-emerald-300'
                        : 'text-amber-300'
                    }`}
                  >
                    Step {tutorialStep.stepNumber} of {tutorialStep.totalSteps}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-100 font-semibold">
                    {tutorialStep.title}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-400">
                    {tutorialClockPaused ? 'Clock paused' : 'Squad in flight'}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-200 leading-snug">
                  {tutorialStepCompleted && tutorialStep.completedMessage
                    ? tutorialStep.completedMessage
                    : tutorialStep.instruction}
                </p>

                {/* Live Sub-Hint for Multi-Tap Steps */}
                {!tutorialStepCompleted && tutorialStep.id === 'dispatch_capture' && (
                  <p className="font-mono text-xs text-amber-300">
                    {state.squads.some((s) => s.owner === viewer)
                      ? 'Squad dispatched! Watch it travel along the dotted flight path to capture the city...'
                      : !selectedNode || selectedNode.owner !== viewer
                        ? 'Action: First tap LONDON (highlighted in amber) to select it.'
                        : 'Action: LONDON is selected—now tap VIENNA or LISBON to dispatch your squad.'}
                  </p>
                )}

                {!tutorialStepCompleted && tutorialStep.id === 'upgrade' && (
                  <p className="font-mono text-xs text-amber-300">
                    {canUpgradeSelected
                      ? `Action: ${selectedNode.name} is selected! Tap "Intel Hub · 15" or "Black Site · 15" in the bar at the bottom of the map.`
                      : 'Action: First tap any Cyan Safe House (like LONDON) on the map to open its Upgrade Bar.'}
                  </p>
                )}

                {!tutorialStepCompleted && tutorialStep.id === 'offensive_ops' && (
                  <p className="font-mono text-xs text-amber-300">
                    {armedOp
                      ? `Action: ${armedOp === 'signal_jam' ? 'Signal Jam' : 'Double Agent'} is armed—now tap MOSCOW (Crimson HQ on the far right).`
                      : 'Action: Tap "Signal Jam · 20" or "Double Agent · 25" in the bottom-right Covert Ops bar.'}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              {tutorialStep.stepNumber > 1 && tutorialStep.id !== 'complete' && (
                <button
                  type="button"
                  onClick={onTutorialBack}
                  className="min-h-[44px] px-3 rounded border border-slate-600 hover:bg-slate-800 text-slate-200 font-mono text-xs flex items-center gap-1 whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
              )}

              {canAdvanceTutorial && (
                <button
                  type="button"
                  onClick={onTutorialContinue}
                  className={`min-h-[44px] px-4 rounded font-mono text-xs font-bold flex items-center gap-1 whitespace-nowrap transition-colors ${
                    tutorialStepCompleted
                      ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  Next Step
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}

              {tutorialStep.id === 'complete' && (
                <>
                  <button
                    type="button"
                    onClick={onTutorialStartSolo}
                    className="min-h-[44px] px-4 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-mono text-xs font-bold whitespace-nowrap"
                  >
                    Play Solo vs AI
                  </button>
                  <button
                    type="button"
                    onClick={onTutorialDismiss}
                    className="min-h-[44px] px-3.5 rounded border border-slate-600 hover:bg-slate-800 text-slate-200 font-mono text-xs whitespace-nowrap"
                  >
                    Free Practice Here
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Map Canvas Container */}
        <div className="flex-1 min-h-0 relative overflow-hidden">
          <TacticalMap
            state={state}
            viewer={viewer}
            selectedNodeId={selectedNodeId}
            armedOp={armedOp}
            highlightNodeIds={dynamicHighlightNodeIds}
            onNodeTap={onNodeTap}
            onBackgroundTap={onBackgroundTap}
          />

          {/* Active Covert Op Targeting Banner */}
          {armedOp && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-[#17120A]/95 border border-amber-400/70 rounded px-4 py-2 flex items-center gap-3 shadow-lg">
              <span className="font-mono text-xs font-semibold text-amber-200 whitespace-nowrap">
                {armedOp === 'signal_jam'
                  ? 'Select an enemy city to Signal Jam (10s)'
                  : 'Select an enemy city to insert Double Agent'}
              </span>
              <button
                type="button"
                onClick={() => onArmOp(null)}
                className="min-h-[36px] px-2.5 rounded border border-amber-400/50 hover:bg-amber-400/20 text-amber-200 font-mono text-xs flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            </div>
          )}

          {/* Contextual Selected Node Upgrade Bar */}
          {selectedNode && selectedNode.owner === viewer && !armedOp && (
            <div
              className={`absolute bottom-3 left-1/2 -translate-x-1/2 z-10 max-w-[96%] bg-[#0B1018]/95 border rounded px-3.5 py-2 flex flex-wrap items-center justify-center gap-3 ${
                tutorialStep?.highlightControl === 'upgrade' &&
                !tutorialStepCompleted &&
                canUpgradeSelected
                  ? 'border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.3)]'
                  : 'border-slate-700/90'
              }`}
            >
              <div className="font-mono text-xs whitespace-nowrap flex items-center gap-2">
                <span
                  className={`font-bold ${
                    viewer === 'cyan' ? 'text-cyan-300' : 'text-rose-400'
                  }`}
                >
                  {selectedNode.name}
                </span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300 tabular-nums">
                  {Math.floor(selectedNode.operatives)} ops
                </span>
                {selectedIsJammed && (
                  <>
                    <span className="text-slate-500">·</span>
                    <span className="text-amber-300 font-semibold">
                      SIGNAL JAMMED
                    </span>
                  </>
                )}
              </div>

              {canUpgradeSelected ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={myIntel < GAME_CONSTANTS.UPGRADE_COST}
                    onClick={() => onUpgradeNode(selectedNode.id, 'intel_hub')}
                    className={`min-h-[44px] px-3 rounded border font-mono text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      tutorialStep?.highlightControl === 'upgrade' &&
                      !tutorialStepCompleted
                        ? 'border-amber-400 bg-amber-500/25 hover:bg-amber-500/35 text-amber-100'
                        : myIntel >= GAME_CONSTANTS.UPGRADE_COST
                          ? 'border-cyan-400/60 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-100'
                          : 'border-slate-700 bg-slate-900/60 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Intel Hub · {GAME_CONSTANTS.UPGRADE_COST}
                  </button>
                  <button
                    type="button"
                    disabled={myIntel < GAME_CONSTANTS.UPGRADE_COST}
                    onClick={() => onUpgradeNode(selectedNode.id, 'black_site')}
                    className={`min-h-[44px] px-3 rounded border font-mono text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      tutorialStep?.highlightControl === 'upgrade' &&
                      !tutorialStepCompleted
                        ? 'border-amber-400 bg-amber-500/20 hover:bg-amber-500/30 text-amber-100'
                        : myIntel >= GAME_CONSTANTS.UPGRADE_COST
                          ? 'border-slate-500/70 bg-slate-800/80 hover:bg-slate-700/80 text-slate-100'
                          : 'border-slate-700 bg-slate-900/60 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    Black Site · {GAME_CONSTANTS.UPGRADE_COST}
                  </button>
                </div>
              ) : (
                <span className="font-mono text-xs text-slate-400 whitespace-nowrap">
                  {selectedNode.specialization === 'intel_hub'
                    ? 'Intelligence Hub (2x Intel · 2-Hop Vision)'
                    : 'Black Site (1.5x Defense)'}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Bottom Command Deck (Dispatch Strength + Covert Ops Bar) */}
        <footer className="px-3 md:px-5 py-2.5 border-t border-slate-800/90 bg-[#0A0E14] flex flex-wrap items-center justify-between gap-3 shrink-0 z-20">
          {/* Left: 25% / 50% / 100% Dispatch Toggle */}
          <div className="flex items-center gap-2">
            <span className="hidden xl:inline font-mono text-[11px] text-slate-400 mr-1 whitespace-nowrap">
              Strength
            </span>
            <div
              className={`inline-flex items-center p-1 rounded bg-[#070A0E] border ${
                tutorialStep?.highlightControl === 'dispatch' &&
                !tutorialStepCompleted
                  ? 'border-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.3)]'
                  : 'border-slate-800'
              }`}
              role="group"
              aria-label="Dispatch strength percentage"
            >
              {([0.25, 0.5, 1] as DispatchRatio[]).map((ratio) => {
                const active = dispatchRatio === ratio;
                const label = `${Math.round(ratio * 100)}%`;
                return (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => onSelectRatio(ratio)}
                    className={`min-w-[54px] min-h-[44px] px-3 rounded font-mono text-xs font-bold tabular-nums transition-colors whitespace-nowrap ${
                      active
                        ? viewer === 'cyan'
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-rose-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Covert Ops Bar */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Compact inline Intel readout when sidebar is collapsed */}
            {!sidebarOpen && (
              <div className="font-mono text-xs font-bold text-cyan-300 tabular-nums px-2 whitespace-nowrap">
                Intel: {myIntel}
              </div>
            )}

            <button
              type="button"
              disabled={myIntel < GAME_CONSTANTS.SWEEP_COST}
              onClick={onTriggerSweep}
              className={`min-h-[48px] px-3.5 rounded border font-mono text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap ${
                tutorialStep?.highlightControl === 'sweep' &&
                !tutorialStepCompleted
                  ? 'border-amber-400 bg-amber-500/25 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.3)]'
                  : sweepRemainingSec > 0
                    ? 'border-cyan-400 bg-cyan-500/25 text-cyan-100'
                    : myIntel >= GAME_CONSTANTS.SWEEP_COST
                      ? 'border-cyan-500/45 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-800 bg-[#0C1118] text-slate-500 cursor-not-allowed'
              }`}
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span>
                {sweepRemainingSec > 0
                  ? `Sweep Active (${sweepRemainingSec}s)`
                  : `Sweep · ${GAME_CONSTANTS.SWEEP_COST}`}
              </span>
            </button>

            <button
              type="button"
              disabled={
                armedOp !== 'signal_jam' &&
                myIntel < GAME_CONSTANTS.SIGNAL_JAM_COST
              }
              onClick={() =>
                onArmOp(armedOp === 'signal_jam' ? null : 'signal_jam')
              }
              className={`min-h-[48px] px-3.5 rounded border font-mono text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap ${
                armedOp === 'signal_jam'
                  ? 'border-amber-400 bg-amber-400 text-slate-950 font-bold'
                  : tutorialStep?.highlightControl === 'offensive_ops' &&
                      !tutorialStepCompleted &&
                      !armedOp
                    ? 'border-amber-400 bg-amber-500/25 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.3)]'
                    : myIntel >= GAME_CONSTANTS.SIGNAL_JAM_COST
                      ? 'border-amber-500/45 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200'
                      : 'border-slate-800 bg-[#0C1118] text-slate-500 cursor-not-allowed'
              }`}
            >
              <Radio className="w-4 h-4 shrink-0" />
              <span>Signal Jam · {GAME_CONSTANTS.SIGNAL_JAM_COST}</span>
            </button>

            <button
              type="button"
              disabled={
                armedOp !== 'double_agent' &&
                myIntel < GAME_CONSTANTS.DOUBLE_AGENT_COST
              }
              onClick={() =>
                onArmOp(armedOp === 'double_agent' ? null : 'double_agent')
              }
              className={`min-h-[48px] px-3.5 rounded border font-mono text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap ${
                armedOp === 'double_agent'
                  ? 'border-amber-400 bg-amber-400 text-slate-950 font-bold'
                  : tutorialStep?.highlightControl === 'offensive_ops' &&
                      !tutorialStepCompleted &&
                      !armedOp
                    ? 'border-amber-400 bg-amber-500/25 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.3)]'
                    : myIntel >= GAME_CONSTANTS.DOUBLE_AGENT_COST
                      ? 'border-rose-500/50 bg-rose-500/12 hover:bg-rose-500/22 text-rose-200'
                      : 'border-slate-800 bg-[#0C1118] text-slate-500 cursor-not-allowed'
              }`}
            >
              <Crosshair className="w-4 h-4 shrink-0" />
              <span>Double Agent · {GAME_CONSTANTS.DOUBLE_AGENT_COST}</span>
            </button>
          </div>
        </footer>
      </div>

      {/* Right-Hand Collapsible Encrypted Comms Sidebar (~28% width on landscape tablets) */}
      {sidebarOpen && (
        <div className="fixed inset-y-0 right-0 z-30 w-[85vw] max-w-[360px] lg:static lg:w-[28%] lg:min-w-[290px] lg:max-w-[390px] h-full shrink-0 shadow-2xl lg:shadow-none">
          <CommsSidebar
            state={state}
            viewer={viewer}
            mode={mode}
            messages={messages}
            onSendChat={onSendChat}
            onCloseMobile={onToggleSidebar}
          />
        </div>
      )}

      {/* Match Victory / Debrief Overlay */}
      <VictoryOverlay
        state={state}
        viewer={viewer}
        mode={mode}
        onRematch={onRematch}
        onReturnToLobby={onExitToLobby}
      />
    </div>
  );
};
