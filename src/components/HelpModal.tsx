import React, { useState } from 'react';
import { BookOpen, Compass, EyeOff, FastForward, Radar, X } from 'lucide-react';
import { AgentXIcon, SpyIcon } from './GameIcons';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
  inGame?: boolean;
}

type HelpTab = 'basics' | 'transit' | 'gadgets';

export const HelpModal: React.FC<HelpModalProps> = ({ open, onClose, inGame }) => {
  const [tab, setTab] = useState<HelpTab>('basics');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Spy Network Field Manual"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88dvh] bg-[#0B1017] border border-slate-700/90 rounded-md flex flex-col overflow-hidden text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="font-mono text-sm font-bold tracking-wider text-slate-100">
                AGENT X FIELD MANUAL
              </h2>
              <p className="text-xs text-slate-400">
                Turn-based hidden-movement rules — zero currency, pure deduction
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded border border-slate-700 hover:bg-slate-800 flex items-center justify-center text-slate-300 transition-colors"
            aria-label="Close help"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 pb-0 border-b border-slate-800 flex items-center gap-2 shrink-0 bg-[#080C12]">
          {(
            [
              { id: 'basics', label: 'Objective & Turns' },
              { id: 'transit', label: 'Transit & Deduction' },
              { id: 'gadgets', label: 'Tactical Tools' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] px-4 font-mono text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'border-cyan-400 text-cyan-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto war-scroll p-5 space-y-5 text-sm leading-relaxed">
          {tab === 'basics' && (
            <>
              <section className="space-y-2">
                <h3 className="font-mono text-xs font-bold tracking-wider text-cyan-300">
                  TWO ASYMMETRIC ROLES
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded bg-[#080C12] border border-cyan-500/35 space-y-1.5">
                    <div className="flex items-center gap-2 font-mono font-bold text-cyan-300">
                      <SpyIcon className="w-6 h-6 shrink-0" />
                      <span>THE HUNTERS (3 Cyan Spies: A, B, C)</span>
                    </div>
                    <p className="text-slate-300">
                      Always visible on the board. Each turn, move all 3 Agents (1 step each) to surround and land directly on Agent X&apos;s city—or block every escape route. Two Hunters cannot stand in the same city.
                    </p>
                  </div>
                  <div className="p-3.5 rounded bg-[#080C12] border border-rose-500/35 space-y-1.5">
                    <div className="flex items-center gap-2 font-mono font-bold text-rose-400">
                      <AgentXIcon className="w-6 h-6 shrink-0" />
                      <span>AGENT X (Hidden Crimson X)</span>
                    </div>
                    <p className="text-slate-300">
                      Moves secretly 1 city per turn. Your exact city is hidden from the Hunters except on <strong>Radar Reveal Turns (3, 7, 11, 15, and 19)</strong>. Survive all <strong>20 turns</strong> to escape and win!
                    </p>
                  </div>
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="font-mono text-xs font-bold tracking-wider text-cyan-300">
                  HOW A TURN WORKS
                </h3>
                <ol className="space-y-1.5 text-xs sm:text-sm text-slate-300 list-decimal list-inside">
                  <li>
                    <strong>Agent X moves first:</strong> Picks any connected city not occupied by a Hunter. Only the <em>transit type</em> used (Road, Rail, or Flight) is logged publicly.
                  </li>
                  <li>
                    <strong>Radar Reveal Check:</strong> On Turns <strong>3, 7, 11, 15, and 19</strong>, Agent X&apos;s exact city flashes on radar for the Hunters.
                  </li>
                  <li>
                    <strong>Hunters move next:</strong> Move Agents A, B, and C one by one (tap an Agent button or city, then tap a glowing destination). If any Hunter lands on Agent X, the Hunters win immediately!
                  </li>
                </ol>
              </section>
            </>
          )}

          {tab === 'transit' && (
            <>
              <section className="space-y-2.5">
                <h3 className="font-mono text-xs font-bold tracking-wider text-cyan-300">
                  THREE TRANSIT NETWORKS (UNLIMITED TRAVEL)
                </h3>
                <p className="text-xs text-slate-400">
                  There is no currency and no ticket budget to track—any piece may travel freely along any line connected to its city.
                </p>

                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded bg-[#080C12] border border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-mono font-bold text-emerald-300">LOCAL ROAD (Dotted Green)</div>
                      <p className="text-slate-400 mt-0.5">Short hops linking neighbouring cities.</p>
                    </div>
                    <svg width="64" height="16"><line x1="4" y1="8" x2="60" y2="8" stroke="#4ADE80" strokeWidth="2.4" strokeDasharray="2.5 5" /></svg>
                  </div>

                  <div className="p-3 rounded bg-[#080C12] border border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-mono font-bold text-amber-300">EXPRESS RAIL (Dashed Amber)</div>
                      <p className="text-slate-400 mt-0.5">Medium cross-region railway lines.</p>
                    </div>
                    <svg width="64" height="16"><line x1="4" y1="8" x2="60" y2="8" stroke="#FBBF24" strokeWidth="2.4" strokeDasharray="7 4" /></svg>
                  </div>

                  <div className="p-3 rounded bg-[#080C12] border border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-mono font-bold text-purple-300">COVERT FLIGHT (Curved Purple)</div>
                      <p className="text-slate-400 mt-0.5">Long-range air corridors connecting major hubs (London, Paris, Berlin, Vienna, Rome, Moscow, Istanbul).</p>
                    </div>
                    <svg width="64" height="16"><line x1="4" y1="8" x2="60" y2="8" stroke="#C084FC" strokeWidth="2.4" strokeDasharray="10 4" /></svg>
                  </div>
                </div>
              </section>

              <section className="p-3.5 rounded bg-[#080C12] border border-amber-500/35 space-y-1.5">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-amber-300">
                  <Compass className="w-4 h-4" />
                  POSSIBLE ZONES & TACTICAL HINTS
                </div>
                <p className="text-xs text-slate-300">
                  The top bar shows Agent X&apos;s last sighting plus every route type taken since. Tap <strong>Possible Zones</strong> to highlight every city Agent X could mathematically reach, or tap <strong>Hint</strong> on the bottom bar to highlight a recommended move on the map and play it in one tap!
                </p>
              </section>
            </>
          )}

          {tab === 'gadgets' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Each side starts with a fixed set of special tactical actions—no currency or upgrading required.
              </p>

              <div className="p-3.5 rounded bg-[#080C12] border border-cyan-500/35 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-cyan-300">
                    <Radar className="w-4 h-4" />
                    HUNTER RADAR SCAN
                  </div>
                  <span className="font-mono text-xs text-slate-300">2 uses per match</span>
                </div>
                <p className="text-xs text-slate-300">
                  Tap <strong>Radar Scan</strong> on your turn before moving. Sweeps around all 3 Hunters and immediately tells you whether Agent X is hiding <strong>1 hop away</strong> from Alpha, Bravo, or Charlie—without costing your turn!
                </p>
              </div>

              <div className="p-3.5 rounded bg-[#080C12] border border-amber-500/35 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-amber-300">
                    <EyeOff className="w-4 h-4" />
                    AGENT X BLACKOUT
                  </div>
                  <span className="font-mono text-xs text-slate-300">3 uses per match</span>
                </div>
                <p className="text-xs text-slate-300">
                  Toggle <strong>Blackout</strong> ON before tapping your destination city. Your move is recorded as <strong>????</strong> instead of Road, Rail, or Flight—throwing the Hunters off your trail!
                </p>
              </div>

              <div className="p-3.5 rounded bg-[#080C12] border border-rose-500/35 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-rose-300">
                    <FastForward className="w-4 h-4" />
                    AGENT X DOUBLE MOVE
                  </div>
                  <span className="font-mono text-xs text-slate-300">2 uses per match</span>
                </div>
                <p className="text-xs text-slate-300">
                  Toggle <strong>Double Move</strong> ON before tapping your destination city to take <strong>two moves in a single turn</strong>. Ideal for slipping away right after a Radar Reveal turn!
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 flex justify-end shrink-0 bg-[#080C12]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono text-xs font-bold tracking-wider transition-colors"
          >
            {inGame ? 'BACK TO MAP' : 'GOT IT'}
          </button>
        </div>
      </div>
    </div>
  );
};
