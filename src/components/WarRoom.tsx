import React, { useMemo } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  EyeOff,
  FastForward,
  GraduationCap,
  LogOut,
  MessageSquare,
  Radar,
  RefreshCw,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { CommsSidebar } from './CommsSidebar';
import { TacticalMap } from './TacticalMap';
import { VictoryOverlay } from './VictoryOverlay';
import {
  computePossibleAgentXCities,
  getNextRevealTurn,
} from '../game/engine';
import { TutorialStep } from '../game/tutorial';
import {
  AgentXGameState,
  ChatMessage,
  GameMode,
  HunterUnit,
  RoleId,
} from '../game/types';
import { NetworkStatus } from '../network/peerManager';

interface WarRoomProps {
  state: AgentXGameState;
  viewerRole: RoleId;
  mode: GameMode;
  roomCode: string;
  networkStatus: NetworkStatus;
  selectedHunterId: HunterUnit['id'] | null;
  blackoutArmed: boolean;
  doubleMoveArmed: boolean;
  showPossibleZones: boolean;
  sidebarOpen: boolean;
  unreadChatCount: number;
  messages: ChatMessage[];
  muted: boolean;
  tutorialStep: TutorialStep | null;
  tutorialStepCompleted: boolean;
  onTutorialContinue: () => void;
  onTutorialBack: () => void;
  onTutorialDismiss: () => void;
  onTutorialStartSolo: () => void;
  onSelectHunter: (hunterId: HunterUnit['id']) => void;
  onCityTap: (cityId: string) => void;
  onTriggerRadarScan: () => void;
  onToggleBlackout: () => void;
  onToggleDoubleMove: () => void;
  onTogglePossibleZones: () => void;
  onToggleSidebar: () => void;
  onSendChat: (text: string) => void;
  onToggleMute: () => void;
  onOpenHelp: () => void;
  onReconnect: () => void;
  onRematch: (swapRoles?: boolean) => void;
  onExitToLobby: () => void;
}

function formatTransitWord(t: string): string {
  if (t === 'blackout') return '????';
  return t.toUpperCase();
}

export const WarRoom: React.FC<WarRoomProps> = ({
  state,
  viewerRole,
  mode,
  roomCode,
  networkStatus,
  selectedHunterId,
  blackoutArmed,
  doubleMoveArmed,
  showPossibleZones,
  sidebarOpen,
  unreadChatCount,
  messages,
  muted,
  tutorialStep,
  tutorialStepCompleted,
  onTutorialContinue,
  onTutorialBack,
  onTutorialDismiss,
  onTutorialStartSolo,
  onSelectHunter,
  onCityTap,
  onTriggerRadarScan,
  onToggleBlackout,
  onToggleDoubleMove,
  onTogglePossibleZones,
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

  const isMyTurn = state.status === 'playing' && state.activeTurn === viewerRole;
  const nextReveal = getNextRevealTurn(state.turn);
  const possibleCount = useMemo(
    () =>
      viewerRole === 'hunters' ? computePossibleAgentXCities(state).size : 0,
    [viewerRole, state]
  );

  // Recent travel trail since Agent X's last sighting (displayed directly above the map!)
  const trailSinceReveal = useMemo(() => {
    if (!state.lastRevealedCityId) {
      return state.travelLog.slice(-4);
    }
    let idx = -1;
    for (let i = state.travelLog.length - 1; i >= 0; i--) {
      if (state.travelLog[i].revealedCityId) {
        idx = i;
        break;
      }
    }
    return idx >= 0 ? state.travelLog.slice(idx + 1) : [];
  }, [state.travelLog, state.lastRevealedCityId]);

  const selectedHunter =
    state.hunters.find((h) => h.id === selectedHunterId) || null;
  const remainingHuntersCount = state.hunters.filter(
    (h) => !h.movedThisTurn
  ).length;

  const dynamicHighlightCityIds = (() => {
    if (!tutorialStep || tutorialStepCompleted) return [];
    if (tutorialStep.id === 'move_hunter') {
      return ['PAR', 'BER', 'VIE', 'PRG', 'ZUR'];
    }
    return tutorialStep.highlightCityIds;
  })();

  const canAdvanceTutorial =
    tutorialStep !== null &&
    tutorialStep.id !== 'complete' &&
    (!tutorialStep.actionRequired || tutorialStepCompleted);

  return (
    <div className="h-dvh w-screen overflow-hidden bg-[#070A0E] text-slate-100 flex">
      {/* Main Tactical Arena */}
      <div className="flex-1 min-w-0 h-full flex flex-col relative">
        {/* Top Slim Header */}
        <header className="h-14 px-3 md:px-5 border-b border-slate-800/90 bg-[#0A0E14] flex items-center justify-between gap-3 shrink-0 z-20">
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
                viewerRole === 'hunters' ? 'text-cyan-300' : 'text-rose-400'
              }`}
            >
              {viewerRole === 'hunters' ? 'HUNTERS' : 'AGENT X'} ·{' '}
              {state.codenames[viewerRole]}
            </span>

            <span className="hidden md:inline text-slate-700" aria-hidden="true">
              ·
            </span>
            <span className="hidden md:inline font-mono text-xs text-slate-200 tabular-nums whitespace-nowrap">
              Turn {state.turn}/{state.maxTurns}
              {nextReveal ? ` · Reveal T${nextReveal}` : ''}
            </span>

            {isMultiplayer && (
              <div className="hidden lg:flex items-center gap-1.5 pl-2 border-l border-slate-800 font-mono text-xs whitespace-nowrap shrink-0">
                {isDisconnected ? (
                  <span className="flex items-center gap-1 text-rose-400">
                    <WifiOff className="w-3.5 h-3.5" />
                    Offline
                  </span>
                ) : isReconnecting ? (
                  <span className="flex items-center gap-1 text-amber-300">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Reconnecting
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-emerald-400">
                    <Wifi className="w-3.5 h-3.5" />
                    Room {roomCode}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenHelp}
              className="min-h-[44px] px-3.5 rounded border border-slate-700/80 bg-[#0E141E] hover:bg-slate-800 text-xs font-mono font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline">Help</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="min-w-[44px] min-h-[44px] rounded border border-slate-700/80 bg-[#0E141E] hover:bg-slate-800 text-slate-200 flex items-center justify-center transition-colors"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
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
              aria-label="Toggle Travel Log and Chat Sidebar"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Log & Chat</span>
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

        {/* Connection Lost Banner */}
        {(isDisconnected || isReconnecting) && (
          <div className="px-4 py-2 bg-rose-950/90 border-b border-rose-500/50 flex items-center justify-between gap-3 shrink-0 z-20">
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
              className="min-h-[40px] px-4 rounded bg-rose-500 hover:bg-rose-400 disabled:opacity-50 text-slate-950 font-mono text-xs font-bold whitespace-nowrap shrink-0"
            >
              Reconnect
            </button>
          </div>
        )}

        {/* Always-Visible Turn & Sighting Strip (Nothing Hidden in Sidebar!) */}
        <div className="px-3 md:px-5 py-2 border-b border-slate-800/80 bg-[#080C12] flex flex-wrap items-center justify-between gap-2.5 shrink-0 z-10">
          {/* Active Turn Indicator */}
          <div className="flex items-center gap-2.5 font-mono text-xs min-w-0">
            <span
              className={`font-bold whitespace-nowrap ${
                isMyTurn
                  ? viewerRole === 'hunters'
                    ? 'text-cyan-300'
                    : 'text-rose-400'
                  : 'text-slate-400'
              }`}
            >
              {state.status === 'finished'
                ? 'OPERATION COMPLETE'
                : isMyTurn
                  ? viewerRole === 'hunters'
                    ? `YOUR TURN · MOVE ${remainingHuntersCount} AGENT${remainingHuntersCount > 1 ? 'S' : ''}`
                    : state.agentXDoubleMoveActive
                      ? 'YOUR TURN · DOUBLE MOVE STEP 2'
                      : 'YOUR TURN · MOVE AGENT X'
                  : state.activeTurn === 'agent_x'
                    ? 'AGENT X IS MOVING...'
                    : 'HUNTERS ARE CLOSING IN...'}
            </span>
          </div>

          {/* Agent X Last Sighting & Trail Clues */}
          <div className="flex items-center gap-3 flex-wrap font-mono text-xs">
            <div className="flex items-center gap-1.5 text-slate-300">
              <span className="text-slate-500">Trail:</span>
              {state.lastRevealedCityId ? (
                <span className="text-rose-300 font-semibold">
                  {state.nodes[state.lastRevealedCityId]?.name} (T
                  {state.lastRevealedTurn})
                </span>
              ) : (
                <span className="text-slate-400">
                  Unseen until Turn 3
                </span>
              )}
              {trailSinceReveal.length > 0 && (
                <span className="text-amber-300">
                  → {trailSinceReveal.map((e) => formatTransitWord(e.transit)).join(' → ')}
                </span>
              )}
            </div>

            {viewerRole === 'hunters' && state.lastRevealedCityId && (
              <button
                type="button"
                onClick={onTogglePossibleZones}
                className={`min-h-[36px] px-2.5 rounded border font-mono text-[11px] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  tutorialStep?.highlightControl === 'zones' &&
                  !tutorialStepCompleted
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : showPossibleZones
                      ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                      : 'border-slate-700 bg-[#0E141E] hover:bg-slate-800 text-slate-300'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                Possible Zones ({possibleCount})
              </button>
            )}
          </div>
        </div>

        {/* Self-Paced Interactive Tutorial Banner */}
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
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-snug">
                  {tutorialStepCompleted && tutorialStep.completedMessage
                    ? tutorialStep.completedMessage
                    : tutorialStep.instruction}
                </p>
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
                    Start Full Match vs AI
                  </button>
                  <button
                    type="button"
                    onClick={onTutorialDismiss}
                    className="min-h-[44px] px-3.5 rounded border border-slate-600 hover:bg-slate-800 text-slate-200 font-mono text-xs whitespace-nowrap"
                  >
                    Keep Playing Here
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
            viewerRole={viewerRole}
            selectedHunterId={selectedHunterId}
            showPossibleZones={showPossibleZones}
            highlightCityIds={dynamicHighlightCityIds}
            onCityTap={onCityTap}
          />

          {/* Latest Radar Scan Floating Readout (visible when scan just ran this turn) */}
          {state.lastScanResult && state.lastScanResult.turn === state.turn && (
            <div
              className={`absolute top-3 left-1/2 -translate-x-1/2 z-10 px-4 py-2 rounded border font-mono text-xs font-semibold shadow-lg ${
                state.lastScanResult.detectedNearby
                  ? 'bg-[#1C1207]/95 border-amber-400 text-amber-200'
                  : 'bg-[#0B121D]/95 border-cyan-500/50 text-cyan-200'
              }`}
            >
              {state.lastScanResult.detectedNearby
                ? `RADAR PING: Agent X is 1 hop from Agent ${state.lastScanResult.agentLabel}!`
                : 'RADAR SCAN CLEAR: Agent X is not adjacent to any Hunter.'}
            </div>
          )}
        </div>

        {/* Bottom Command Deck (ZERO CURRENCY — Pure Tactical Controls!) */}
        <footer className="px-3 md:px-5 py-2.5 border-t border-slate-800/90 bg-[#0A0E14] flex flex-wrap items-center justify-between gap-3 shrink-0 z-20">
          {viewerRole === 'hunters' ? (
            <>
              {/* 3 Hunter Agent Selector Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                {state.hunters.map((h) => {
                  const isSelected = selectedHunter?.id === h.id && isMyTurn;
                  const cityName = state.nodes[h.cityId]?.name || h.cityId;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      disabled={!isMyTurn || h.movedThisTurn}
                      onClick={() => onSelectHunter(h.id)}
                      className={`min-h-[48px] px-3.5 rounded border font-mono text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap ${
                        h.movedThisTurn
                          ? 'border-slate-800 bg-[#090D13] text-slate-500'
                          : isSelected
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                            : 'border-slate-700 bg-[#0E141E] hover:bg-slate-800 text-slate-200'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-sm flex items-center justify-center text-[11px] font-bold ${
                          h.movedThisTurn
                            ? 'bg-slate-800 text-slate-500'
                            : isSelected
                              ? 'bg-cyan-400 text-slate-950'
                              : 'bg-cyan-500/20 text-cyan-300'
                        }`}
                      >
                        {h.movedThisTurn ? <Check className="w-3.5 h-3.5" /> : h.code}
                      </span>
                      <span>{cityName}</span>
                    </button>
                  );
                })}
              </div>

              {/* Hunter Radar Scan Tool (Limited uses, no currency) */}
              <button
                type="button"
                disabled={!isMyTurn || state.hunterScansLeft <= 0}
                onClick={onTriggerRadarScan}
                className={`min-h-[48px] px-4 rounded border font-mono text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap ${
                  tutorialStep?.highlightControl === 'scan' &&
                  !tutorialStepCompleted
                    ? 'border-amber-400 bg-amber-500/25 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.3)]'
                    : isMyTurn && state.hunterScansLeft > 0
                      ? 'border-cyan-500/50 bg-cyan-500/12 hover:bg-cyan-500/22 text-cyan-200'
                      : 'border-slate-800 bg-[#0C1118] text-slate-500 cursor-not-allowed'
                }`}
              >
                <Radar className="w-4 h-4 shrink-0" />
                <span>Radar Scan ({state.hunterScansLeft} left)</span>
              </button>
            </>
          ) : (
            <>
              {/* Agent X Status Prompt */}
              <div className="font-mono text-xs text-slate-200 flex items-center gap-2">
                <span className="text-rose-400 font-bold">
                  {state.nodes[state.agentXCityId]?.name}
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-slate-400">
                  {isMyTurn
                    ? state.agentXDoubleMoveActive
                      ? 'Tap your 2nd destination city'
                      : 'Tap any glowing connected city to move'
                    : 'Waiting for Hunters to finish their turn...'}
                </span>
              </div>

              {/* Agent X Gadgets (Blackout & Double Move — Limited Tokens, Zero Currency) */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={!isMyTurn || state.agentXBlackoutsLeft <= 0}
                  onClick={onToggleBlackout}
                  className={`min-h-[48px] px-4 rounded border font-mono text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap ${
                    blackoutArmed
                      ? 'border-amber-400 bg-amber-400 text-slate-950 font-bold'
                      : isMyTurn && state.agentXBlackoutsLeft > 0
                        ? 'border-amber-500/50 bg-amber-500/12 hover:bg-amber-500/22 text-amber-200'
                        : 'border-slate-800 bg-[#0C1118] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <EyeOff className="w-4 h-4 shrink-0" />
                  <span>
                    {blackoutArmed
                      ? `Blackout Armed (${state.agentXBlackoutsLeft})`
                      : `Blackout (${state.agentXBlackoutsLeft} left)`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={
                    !isMyTurn ||
                    state.agentXDoubleMoveActive ||
                    state.agentXDoubleMovesLeft <= 0
                  }
                  onClick={onToggleDoubleMove}
                  className={`min-h-[48px] px-4 rounded border font-mono text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap ${
                    doubleMoveArmed || state.agentXDoubleMoveActive
                      ? 'border-rose-400 bg-rose-500 text-slate-950 font-bold'
                      : isMyTurn && state.agentXDoubleMovesLeft > 0
                        ? 'border-rose-500/50 bg-rose-500/12 hover:bg-rose-500/22 text-rose-200'
                        : 'border-slate-800 bg-[#0C1118] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <FastForward className="w-4 h-4 shrink-0" />
                  <span>
                    {state.agentXDoubleMoveActive
                      ? 'Double Move: Step 2'
                      : doubleMoveArmed
                        ? `Double Move Armed (${state.agentXDoubleMovesLeft})`
                        : `Double Move (${state.agentXDoubleMovesLeft} left)`}
                  </span>
                </button>
              </div>
            </>
          )}
        </footer>
      </div>

      {/* Collapsible Travel Log & Live Chat Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-y-0 right-0 z-30 w-[85vw] max-w-[360px] lg:static lg:w-[27%] lg:min-w-[285px] lg:max-w-[375px] h-full shrink-0 shadow-2xl lg:shadow-none">
          <CommsSidebar
            state={state}
            viewerRole={viewerRole}
            mode={mode}
            messages={messages}
            onSendChat={onSendChat}
            onCloseMobile={onToggleSidebar}
          />
        </div>
      )}

      {/* Match Debrief Overlay */}
      <VictoryOverlay
        state={state}
        viewerRole={viewerRole}
        mode={mode}
        onRematch={onRematch}
        onReturnToLobby={onExitToLobby}
      />
    </div>
  );
};
