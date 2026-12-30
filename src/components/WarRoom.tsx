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
  Lightbulb,
  LogOut,
  MessageSquare,
  Play,
  Radar,
  RefreshCw,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { CommsSidebar } from './CommsSidebar';
import { AgentXIcon, SpyIcon } from './GameIcons';
import { TacticalMap } from './TacticalMap';
import { VictoryOverlay } from './VictoryOverlay';
import { TacticalHint } from '../game/ai';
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
  activeHint: TacticalHint | null;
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
  onRequestHint: () => void;
  onApplyHint: () => void;
  onDismissHint: () => void;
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
  activeHint,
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
  onRequestHint,
  onApplyHint,
  onDismissHint,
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

  // Recent travel trail since Agent X's last sighting
  const trailSinceReveal = useMemo(() => {
    if (!state.lastRevealedCityId) {
      return state.travelLog.slice(-3);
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
      {/* Main Tactical Arena — ONLY 2 Condensed Rows (Top Bar + Bottom Command Bar) for Maximum Map Height! */}
      <div className="flex-1 min-w-0 h-full flex flex-col relative">
        {/* ROW 1: Unified Compact Title, Status, Trail & Utility Header */}
        <header className="min-h-[48px] px-2.5 md:px-4 py-1 border-b border-slate-800/90 bg-[#0A0E14] flex items-center justify-between gap-2 shrink-0 z-20">
          {/* Left: Brand, Turn, Active Status & Compact Trail */}
          <div className="flex items-center gap-2.5 min-w-0 overflow-hidden">
            <span
              className="text-lg font-bold tracking-wider text-slate-100 whitespace-nowrap shrink-0"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              SPY NETWORK
            </span>

            <span className="text-slate-700 shrink-0" aria-hidden="true">
              ·
            </span>

            <span className="font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap shrink-0">
              T{state.turn}/{state.maxTurns}
              {nextReveal ? ` (Rev T${nextReveal})` : ''}
            </span>

            <span className="hidden sm:inline text-slate-700 shrink-0" aria-hidden="true">
              ·
            </span>

            <span
              className={`font-mono text-xs font-bold whitespace-nowrap shrink-0 ${
                isMyTurn
                  ? viewerRole === 'hunters'
                    ? 'text-cyan-300'
                    : 'text-rose-400'
                  : 'text-slate-400'
              }`}
            >
              {state.status === 'finished'
                ? 'COMPLETE'
                : isMyTurn
                  ? viewerRole === 'hunters'
                    ? `YOUR TURN (${remainingHuntersCount} left)`
                    : state.agentXDoubleMoveActive
                      ? 'DOUBLE MOVE STEP 2'
                      : 'YOUR TURN'
                  : state.activeTurn === 'agent_x'
                    ? 'AGENT X MOVING...'
                    : 'HUNTERS MOVING...'}
            </span>

            {/* Inline Agent X Trail */}
            <div className="hidden md:flex items-center gap-1.5 pl-2.5 border-l border-slate-800 font-mono text-xs min-w-0 truncate">
              <span className="text-slate-500 shrink-0">Trail:</span>
              {state.lastRevealedCityId ? (
                <span className="text-rose-300 font-semibold whitespace-nowrap">
                  {state.nodes[state.lastRevealedCityId]?.name} (T
                  {state.lastRevealedTurn})
                </span>
              ) : (
                <span className="text-slate-400 whitespace-nowrap">
                  Unseen until T3
                </span>
              )}
              {trailSinceReveal.length > 0 && (
                <span className="text-amber-300 truncate">
                  → {trailSinceReveal.map((e) => formatTransitWord(e.transit)).join(' → ')}
                </span>
              )}
            </div>

            {isMultiplayer && (
              <div className="hidden xl:flex items-center gap-1 pl-2 border-l border-slate-800 font-mono text-xs whitespace-nowrap shrink-0">
                {isDisconnected ? (
                  <span className="flex items-center gap-1 text-rose-400">
                    <WifiOff className="w-3.5 h-3.5" />
                    Offline
                  </span>
                ) : isReconnecting ? (
                  <span className="flex items-center gap-1 text-amber-300">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Sync
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-emerald-400">
                    <Wifi className="w-3.5 h-3.5" />
                    {roomCode}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Right: Compact Utility & Deduction Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {viewerRole === 'hunters' && state.lastRevealedCityId && (
              <button
                type="button"
                onClick={onTogglePossibleZones}
                className={`min-h-[40px] px-2.5 rounded border font-mono text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  tutorialStep?.highlightControl === 'zones' &&
                  !tutorialStepCompleted
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : showPossibleZones
                      ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                      : 'border-slate-700 bg-[#0E141E] hover:bg-slate-800 text-slate-300'
                }`}
              >
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden lg:inline">Possible Zones</span>
                <span className="lg:hidden">Zones</span>
                <span className="tabular-nums">({possibleCount})</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenHelp}
              className="min-h-[40px] px-2.5 rounded border border-slate-700/80 bg-[#0E141E] hover:bg-slate-800 text-xs font-mono font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
              aria-label="Help Manual"
            >
              <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="hidden sm:inline">Help</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="min-w-[40px] min-h-[40px] rounded border border-slate-700/80 bg-[#0E141E] hover:bg-slate-800 text-slate-200 flex items-center justify-center transition-colors"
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
              className={`relative min-h-[40px] px-2.5 rounded border text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                sidebarOpen
                  ? 'border-cyan-500/50 bg-cyan-500/12 text-cyan-200'
                  : 'border-slate-700/80 bg-[#0E141E] hover:bg-slate-800 text-slate-200'
              }`}
              aria-label="Toggle Travel Log and Chat Sidebar"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span className="hidden lg:inline">Log & Chat</span>
              {!sidebarOpen && unreadChatCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded bg-rose-500 text-[10px] font-bold text-white tabular-nums leading-none">
                  {unreadChatCount > 9 ? '9+' : unreadChatCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onExitToLobby}
              className="min-w-[40px] min-h-[40px] rounded border border-slate-700/80 bg-[#0E141E] hover:bg-rose-950/60 hover:border-rose-500/40 text-slate-300 hover:text-rose-200 flex items-center justify-center transition-colors"
              aria-label="Exit to Lobby"
              title="Exit to Lobby"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Connection Lost Banner (only appears if WebRTC drops) */}
        {(isDisconnected || isReconnecting) && (
          <div className="px-4 py-1.5 bg-rose-950/90 border-b border-rose-500/50 flex items-center justify-between gap-3 shrink-0 z-20">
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
              className="min-h-[38px] px-4 rounded bg-rose-500 hover:bg-rose-400 disabled:opacity-50 text-slate-950 font-mono text-xs font-bold whitespace-nowrap shrink-0"
            >
              Reconnect
            </button>
          </div>
        )}

        {/* Compact Self-Paced Interactive Tutorial Banner (only in Tutorial mode) */}
        {tutorialStep && (
          <div
            className={`px-3 md:px-4 py-2 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0 z-20 transition-colors ${
              tutorialStepCompleted
                ? 'bg-[#0C1915] border-emerald-500/50'
                : 'bg-[#101622] border-amber-500/45'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {tutorialStepCompleted ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <GraduationCap className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                  <span
                    className={`font-bold ${
                      tutorialStepCompleted
                        ? 'text-emerald-300'
                        : 'text-amber-300'
                    }`}
                  >
                    Step {tutorialStep.stepNumber}/{tutorialStep.totalSteps}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-100 font-semibold">
                    {tutorialStep.title}
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-snug mt-0.5">
                  {tutorialStepCompleted && tutorialStep.completedMessage
                    ? tutorialStep.completedMessage
                    : tutorialStep.instruction}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
              {tutorialStep.stepNumber > 1 && tutorialStep.id !== 'complete' && (
                <button
                  type="button"
                  onClick={onTutorialBack}
                  className="min-h-[40px] px-3 rounded border border-slate-600 hover:bg-slate-800 text-slate-200 font-mono text-xs flex items-center gap-1 whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
              )}

              {canAdvanceTutorial && (
                <button
                  type="button"
                  onClick={onTutorialContinue}
                  className={`min-h-[40px] px-3.5 rounded font-mono text-xs font-bold flex items-center gap-1 whitespace-nowrap transition-colors ${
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
                    className="min-h-[40px] px-3.5 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-mono text-xs font-bold whitespace-nowrap"
                  >
                    Start Match vs AI
                  </button>
                  <button
                    type="button"
                    onClick={onTutorialDismiss}
                    className="min-h-[40px] px-3 rounded border border-slate-600 hover:bg-slate-800 text-slate-200 font-mono text-xs whitespace-nowrap"
                  >
                    Keep Playing
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* FULL-WIDTH, FULL-HEIGHT MAP CANVAS */}
        <div className="flex-1 min-h-0 relative overflow-hidden">
          <TacticalMap
            state={state}
            viewerRole={viewerRole}
            selectedHunterId={selectedHunterId}
            showPossibleZones={showPossibleZones}
            highlightCityIds={dynamicHighlightCityIds}
            activeHint={activeHint}
            onCityTap={onCityTap}
          />

          {/* Floating Tactical Hint Advisor Card (never steals permanent vertical screen height!) */}
          {activeHint && isMyTurn && (
            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 w-[min(92%,560px)] px-3.5 py-2.5 rounded-md bg-[#131107]/95 border border-yellow-400/75 shadow-[0_10px_30px_rgba(0,0,0,0.65)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <Lightbulb className="w-4 h-4 text-yellow-300 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold text-yellow-200">
                    HINT: {activeHint.title}
                  </div>
                  <p className="text-xs text-slate-200 leading-snug mt-0.5">
                    {activeHint.reason}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={onApplyHint}
                  className="min-h-[40px] px-3.5 rounded bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-mono text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Play Move
                </button>
                <button
                  type="button"
                  onClick={onDismissHint}
                  className="min-w-[38px] min-h-[40px] rounded border border-slate-700 hover:bg-slate-800 text-slate-300 flex items-center justify-center transition-colors"
                  aria-label="Dismiss hint"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Latest Radar Scan Floating Readout (offset below hint if both active) */}
          {state.lastScanResult &&
            state.lastScanResult.turn === state.turn &&
            !activeHint && (
              <div
                className={`absolute top-2.5 left-1/2 -translate-x-1/2 z-10 px-4 py-1.5 rounded border font-mono text-xs font-semibold shadow-lg ${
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

        {/* ROW 2: Unified Bottom Tactical Command Deck (Agents + Hint + Tools) */}
        <footer className="min-h-[52px] px-2.5 md:px-4 py-1.5 border-t border-slate-800/90 bg-[#0A0E14] flex flex-wrap items-center justify-between gap-2 shrink-0 z-20">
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
                      className={`min-h-[42px] px-2.5 rounded border font-mono text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        h.movedThisTurn
                          ? 'border-slate-800 bg-[#090D13] text-slate-500'
                          : isSelected
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                            : 'border-slate-700 bg-[#0E141E] hover:bg-slate-800 text-slate-200'
                      }`}
                    >
                      <SpyIcon
                        className={`w-5 h-5 shrink-0 ${
                          h.movedThisTurn ? 'opacity-35' : ''
                        }`}
                      />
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

              {/* Right Controls: Tactical Hint + Radar Scan */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!isMyTurn}
                  onClick={onRequestHint}
                  className={`min-h-[42px] px-3.5 rounded border font-mono text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    activeHint
                      ? 'border-yellow-400 bg-yellow-400 text-slate-950 font-bold'
                      : isMyTurn
                        ? 'border-yellow-500/55 bg-yellow-500/12 hover:bg-yellow-500/22 text-yellow-200'
                        : 'border-slate-800 bg-[#0C1118] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Lightbulb className="w-4 h-4 shrink-0" />
                  <span>Hint</span>
                </button>

                <button
                  type="button"
                  disabled={!isMyTurn || state.hunterScansLeft <= 0}
                  onClick={onTriggerRadarScan}
                  className={`min-h-[42px] px-3.5 rounded border font-mono text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    tutorialStep?.highlightControl === 'scan' &&
                    !tutorialStepCompleted
                      ? 'border-amber-400 bg-amber-500/25 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.3)]'
                      : isMyTurn && state.hunterScansLeft > 0
                        ? 'border-cyan-500/50 bg-cyan-500/12 hover:bg-cyan-500/22 text-cyan-200'
                        : 'border-slate-800 bg-[#0C1118] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Radar className="w-4 h-4 shrink-0" />
                  <span>Radar Scan ({state.hunterScansLeft})</span>
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Agent X Status Prompt */}
              <div className="font-mono text-xs text-slate-200 flex items-center gap-2">
                <AgentXIcon className="w-5 h-5 shrink-0" />
                <span className="text-rose-400 font-bold">
                  {state.nodes[state.agentXCityId]?.name}
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-slate-400">
                  {isMyTurn
                    ? state.agentXDoubleMoveActive
                      ? 'Tap your 2nd destination city'
                      : 'Tap any glowing connected city to move'
                    : 'Waiting for Hunters...'}
                </span>
              </div>

              {/* Agent X Controls: Hint + Blackout + Double Move */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={!isMyTurn}
                  onClick={onRequestHint}
                  className={`min-h-[42px] px-3.5 rounded border font-mono text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    activeHint
                      ? 'border-yellow-400 bg-yellow-400 text-slate-950 font-bold'
                      : isMyTurn
                        ? 'border-yellow-500/55 bg-yellow-500/12 hover:bg-yellow-500/22 text-yellow-200'
                        : 'border-slate-800 bg-[#0C1118] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Lightbulb className="w-4 h-4 shrink-0" />
                  <span>Hint</span>
                </button>

                <button
                  type="button"
                  disabled={!isMyTurn || state.agentXBlackoutsLeft <= 0}
                  onClick={onToggleBlackout}
                  className={`min-h-[42px] px-3.5 rounded border font-mono text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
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
                      : `Blackout (${state.agentXBlackoutsLeft})`}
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
                  className={`min-h-[42px] px-3.5 rounded border font-mono text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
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
                        : `Double Move (${state.agentXDoubleMovesLeft})`}
                  </span>
                </button>
              </div>
            </>
          )}
        </footer>
      </div>

      {/* Collapsible Travel Log & Live Chat Sidebar (Overlay on tablets/laptops so map stays 100% width) */}
      {sidebarOpen && (
        <div className="fixed inset-y-0 right-0 z-30 w-[85vw] max-w-[360px] 2xl:static 2xl:w-[24%] 2xl:min-w-[290px] 2xl:max-w-[360px] h-full shrink-0 shadow-2xl 2xl:shadow-none">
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
