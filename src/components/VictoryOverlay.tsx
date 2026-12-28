import React from 'react';
import { Award, RotateCcw, Home } from 'lucide-react';
import { GameMode, GameState, PlayerId } from '../game/types';

interface VictoryOverlayProps {
  state: GameState;
  viewer: PlayerId;
  mode: GameMode;
  onRematch: () => void;
  onReturnToLobby: () => void;
}

export const VictoryOverlay: React.FC<VictoryOverlayProps> = ({
  state,
  viewer,
  mode,
  onRematch,
  onReturnToLobby,
}) => {
  if (state.status !== 'finished' || !state.victory) return null;

  const { winner, reason, cyanCities, crimsonCities, cyanIntel, crimsonIntel } =
    state.victory;
  const didWin = winner === viewer;
  const isDraw = winner === 'draw';
  const isGuest = mode === 'multiplayer_guest';

  const reasonLabel =
    reason === 'domination'
      ? 'Total Network Domination'
      : reason === 'territorial'
        ? 'Territorial Majority at Clock Expiry'
        : reason === 'intel_tiebreaker'
          ? 'Accumulated Intel Tiebreaker'
          : 'Operational Stalemate';

  return (
    <div
      className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Match Debrief"
    >
      <div className="w-full max-w-lg bg-[#0B1017] border border-slate-700 rounded-md p-6 space-y-6 text-slate-100">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-900 border border-slate-700 mb-1">
            <Award
              className={`w-6 h-6 ${
                isDraw
                  ? 'text-amber-300'
                  : didWin
                    ? 'text-cyan-400'
                    : 'text-rose-400'
              }`}
            />
          </div>
          <h2
            className={`text-4xl font-bold tracking-wider ${
              isDraw
                ? 'text-amber-300'
                : didWin
                  ? 'text-cyan-300'
                  : 'text-rose-400'
            }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {isDraw
              ? 'STALEMATE'
              : didWin
                ? 'OPERATION SUCCESSFUL'
                : 'NETWORK COMPROMISED'}
          </h2>
          <p className="font-mono text-xs text-slate-400">{reasonLabel}</p>
        </div>

        {/* Comparison Table */}
        <div className="grid grid-cols-2 gap-3 font-mono">
          <div className="p-4 rounded bg-[#070A0E] border border-cyan-500/35 space-y-2">
            <div className="text-xs font-bold text-cyan-300 truncate">
              {state.codenames.cyan} {viewer === 'cyan' ? '(YOU)' : ''}
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-400">Cities</span>
              <span className="text-2xl font-bold tabular-nums text-cyan-200">
                {cyanCities}
              </span>
            </div>
            <div className="flex items-baseline justify-between border-t border-slate-800 pt-2">
              <span className="text-xs text-slate-400">Intel</span>
              <span className="text-sm font-semibold tabular-nums text-slate-200">
                {cyanIntel}
              </span>
            </div>
          </div>

          <div className="p-4 rounded bg-[#070A0E] border border-rose-500/35 space-y-2">
            <div className="text-xs font-bold text-rose-400 truncate">
              {state.codenames.crimson} {viewer === 'crimson' ? '(YOU)' : ''}
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-400">Cities</span>
              <span className="text-2xl font-bold tabular-nums text-rose-200">
                {crimsonCities}
              </span>
            </div>
            <div className="flex items-baseline justify-between border-t border-slate-800 pt-2">
              <span className="text-xs text-slate-400">Intel</span>
              <span className="text-sm font-semibold tabular-nums text-slate-200">
                {crimsonIntel}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
          {isGuest ? (
            <div className="flex-1 min-h-[48px] px-4 rounded bg-slate-900 border border-slate-700 flex items-center justify-center font-mono text-xs text-slate-300 text-center">
              Waiting for host to initiate rematch...
            </div>
          ) : (
            <button
              type="button"
              onClick={onRematch}
              className="flex-1 min-h-[48px] px-5 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono text-xs font-bold tracking-wider flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              REMATCH
            </button>
          )}

          <button
            type="button"
            onClick={onReturnToLobby}
            className="min-h-[48px] px-5 rounded border border-slate-700 hover:bg-slate-800 text-slate-200 font-mono text-xs font-semibold tracking-wider flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            LOBBY
          </button>
        </div>
      </div>
    </div>
  );
};
