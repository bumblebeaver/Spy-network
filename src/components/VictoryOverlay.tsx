import React from 'react';
import { Award, Home, Repeat, RotateCcw } from 'lucide-react';
import { AgentXGameState, GameMode, RoleId } from '../game/types';

interface VictoryOverlayProps {
  state: AgentXGameState;
  viewerRole: RoleId;
  mode: GameMode;
  onRematch: (swapRoles?: boolean) => void;
  onReturnToLobby: () => void;
}

export const VictoryOverlay: React.FC<VictoryOverlayProps> = ({
  state,
  viewerRole,
  mode,
  onRematch,
  onReturnToLobby,
}) => {
  if (state.status !== 'finished' || !state.outcome) return null;

  const { winner, reason, finalTurn, captureCityName } = state.outcome;
  const didWin = winner === viewerRole;
  const isGuest = mode === 'multiplayer_guest';

  const summaryText =
    reason === 'captured'
      ? `Agent X was intercepted in ${captureCityName} on Turn ${finalTurn}.`
      : reason === 'cornered'
        ? `Agent X was completely cornered in ${captureCityName} on Turn ${finalTurn}.`
        : `Agent X evaded all 3 Hunters through Turn ${finalTurn}, slipping away in ${captureCityName}.`;

  const trailNames = state.agentXHistory
    .slice(-8)
    .map((id) => state.nodes[id]?.name || id)
    .join(' → ');

  return (
    <div
      className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Manhunt Debrief"
    >
      <div className="w-full max-w-lg bg-[#0B1017] border border-slate-700 rounded-md p-6 space-y-5 text-slate-100">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-900 border border-slate-700 mb-1">
            <Award
              className={`w-6 h-6 ${didWin ? 'text-cyan-400' : 'text-rose-400'}`}
            />
          </div>
          <h2
            className={`text-4xl font-bold tracking-wider ${
              winner === 'hunters' ? 'text-cyan-300' : 'text-rose-400'
            }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {winner === 'hunters' ? 'AGENT X CAPTURED' : 'AGENT X ESCAPED'}
          </h2>
          <p className="font-mono text-xs text-slate-300 leading-relaxed">
            {summaryText}
          </p>
        </div>

        {/* Revealed Agent X Final Route */}
        <div className="p-4 rounded bg-[#070A0E] border border-slate-800 space-y-1.5">
          <div className="font-mono text-[11px] font-semibold text-rose-300">
            AGENT X&apos;S SECRET TRAIL (FINAL MOVES)
          </div>
          <p className="font-mono text-xs text-slate-300 leading-relaxed break-words">
            {trailNames}
          </p>
        </div>

        {/* Rematch & Swap Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
          {isGuest ? (
            <div className="flex-1 min-h-[48px] px-4 rounded bg-slate-900 border border-slate-700 flex items-center justify-center font-mono text-xs text-slate-300 text-center">
              Waiting for host to start rematch...
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onRematch(false)}
                className="flex-1 min-h-[48px] px-4 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono text-xs font-bold tracking-wider flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                REMATCH
              </button>
              <button
                type="button"
                onClick={() => onRematch(true)}
                className="flex-1 min-h-[48px] px-4 rounded bg-rose-500/18 border border-rose-500/55 hover:bg-rose-500/28 text-rose-100 font-mono text-xs font-bold tracking-wider flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Repeat className="w-4 h-4" />
                SWAP SIDES
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onReturnToLobby}
            className="min-h-[48px] px-4 rounded border border-slate-700 hover:bg-slate-800 text-slate-200 font-mono text-xs font-semibold tracking-wider flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            LOBBY
          </button>
        </div>
      </div>
    </div>
  );
};
