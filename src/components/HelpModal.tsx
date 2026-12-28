import React, { useState } from 'react';
import { BookOpen, Coins, Crosshair, Eye, Radio, Shield, SlidersHorizontal, X } from 'lucide-react';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
  inGame?: boolean;
}

type HelpTab = 'basics' | 'nodes' | 'covert';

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
                FIELD MANUAL
              </h2>
              <p className="text-xs text-slate-400">
                {inGame
                  ? 'Beginner guide (solo & tutorial pause automatically while open)'
                  : 'Complete guide to controls, Intel currency, city upgrades, and covert ops'}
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
              { id: 'basics', label: 'Controls & Strength' },
              { id: 'nodes', label: 'Upgrades & Combat' },
              { id: 'covert', label: 'Intel & Covert Ops' },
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
                  OBJECTIVE & VICTORY
                </h3>
                <p className="text-slate-300 text-xs sm:text-sm">
                  You command either the <span className="text-cyan-300 font-semibold">Cyan</span> or{' '}
                  <span className="text-rose-400 font-semibold">Crimson</span> network across 16 global cities. Win immediately by capturing all enemy cities, or hold more total cities when the <strong>6:00</strong> clock expires. If city counts are tied at 00:00, higher accumulated <strong>Intel</strong> wins the tiebreaker.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-mono text-xs font-bold tracking-wider text-cyan-300">
                  HOW TO MOVE OPERATIVES
                </h3>
                <ol className="space-y-1.5 text-slate-300 text-xs sm:text-sm list-decimal list-inside">
                  <li>
                    <strong>Tap a friendly city</strong> (your color) to select it. All connected dotted flight paths light up.
                  </li>
                  <li>
                    <strong>Tap any connected neighbor city</strong> to dispatch operatives along the dotted line.
                  </li>
                  <li>
                    Tap a connected friendly city you already own to send reinforcements there.
                  </li>
                </ol>
              </section>

              <section className="space-y-2.5 p-3.5 rounded bg-[#080C12] border border-slate-800">
                <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-cyan-300">
                  <SlidersHorizontal className="w-4 h-4" />
                  DISPATCH STRENGTH LEVELS (25% / 50% / 100%)
                </div>
                <p className="text-xs text-slate-300">
                  The bottom-left toggle controls what fraction of a city&apos;s operatives you send each time you tap a target. <strong>At least 1 operative always stays behind</strong> so you never lose control of your own city.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                  <div className="p-2.5 rounded bg-[#0B1017] border border-slate-800">
                    <div className="font-mono font-bold text-slate-100">25% · Light Probe</div>
                    <p className="text-slate-400 mt-1">
                      Sends a quarter of your ops (e.g., 5 out of 20). Best for grabbing weak neutral cities while keeping strong home defense.
                    </p>
                  </div>
                  <div className="p-2.5 rounded bg-[#0B1017] border border-slate-800">
                    <div className="font-mono font-bold text-cyan-300">50% · Balanced</div>
                    <p className="text-slate-400 mt-1">
                      Sends half your ops (e.g., 10 out of 20). Ideal default for expanding and reinforcing front-line cities.
                    </p>
                  </div>
                  <div className="p-2.5 rounded bg-[#0B1017] border border-slate-800">
                    <div className="font-mono font-bold text-amber-300">100% · All-Out</div>
                    <p className="text-slate-400 mt-1">
                      Sends all ops except 1 (e.g., 19 out of 20, leaving 1 behind). Best for decisive attacks or rushing rear troops forward.
                    </p>
                  </div>
                </div>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-mono text-xs font-bold tracking-wider text-cyan-300">
                  FOG OF WAR
                </h3>
                <p className="text-xs text-slate-300">
                  You only see exact operative counts on cities you control and directly connected neighbor cities. Distant cities show <span className="font-mono text-slate-400">? / ENCRYPTED</span> until you expand closer, build an <strong>Intelligence Hub</strong> (2-hop vision), or run a <strong>Surveillance Sweep</strong>.
                </p>
              </section>
            </>
          )}

          {tab === 'nodes' && (
            <>
              <section className="space-y-2.5 p-3.5 rounded bg-[#080C12] border border-cyan-500/30">
                <h3 className="font-mono text-xs font-bold tracking-wider text-cyan-300">
                  HOW TO UPGRADE A SAFE HOUSE (COSTS 15 INTEL)
                </h3>
                <ol className="space-y-1.5 text-xs text-slate-200 list-decimal list-inside">
                  <li>
                    Wait until you have at least <strong>15 Intel</strong> (shown in the top-right Comms sidebar or bottom bar).
                  </li>
                  <li>
                    <strong>Tap any friendly Circle city (Safe House)</strong> on the map to select it.
                  </li>
                  <li>
                    An <strong>Upgrade Bar</strong> automatically appears right above the bottom controls—tap either <strong>Intel Hub · 15</strong> or <strong>Black Site · 15</strong>.
                  </li>
                </ol>
              </section>

              <section className="space-y-3">
                <h3 className="font-mono text-xs font-bold tracking-wider text-cyan-300">
                  CITY TYPES & SPECIALIZATIONS
                </h3>

                <div className="space-y-2.5">
                  <div className="flex items-start gap-3.5 p-3 rounded bg-[#080C12] border border-slate-800">
                    <svg width="36" height="36" viewBox="0 0 40 40" className="shrink-0 mt-0.5">
                      <circle cx="20" cy="20" r="14" fill="#082A36" stroke="#22D3EE" strokeWidth="2.2" />
                      <text x="20" y="24" textAnchor="middle" fill="#ECFEFF" fontSize="11" fontFamily="IBM Plex Mono" fontWeight="700">12</text>
                    </svg>
                    <div>
                      <div className="font-mono text-xs font-bold text-slate-100">
                        SAFE HOUSE (Circle · Default / Free)
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Every city starts here. Generates <strong>+1 Operative/sec</strong> (soft cap 50) and <strong>+1 Intel every 2 seconds</strong> (+0.5/s).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 p-3 rounded bg-[#080C12] border border-slate-800">
                    <svg width="36" height="36" viewBox="0 0 40 40" className="shrink-0 mt-0.5">
                      <polygon points="20,4 34,12 34,28 20,36 6,28 6,12" fill="#082A36" stroke="#22D3EE" strokeWidth="2.2" />
                      <text x="20" y="24" textAnchor="middle" fill="#ECFEFF" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="700">2X</text>
                    </svg>
                    <div>
                      <div className="font-mono text-xs font-bold text-cyan-300">
                        INTELLIGENCE HUB (Hexagon · 15 Intel)
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Generates Intel <strong>2x faster</strong> (+1 Intel/sec) and pierces Fog of War <strong>2 hops away</strong>. Great on safe rear cities.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 p-3 rounded bg-[#080C12] border border-slate-800">
                    <svg width="36" height="36" viewBox="0 0 40 40" className="shrink-0 mt-0.5">
                      <polygon points="20,3 37,20 20,37 3,20" fill="#082A36" stroke="#22D3EE" strokeWidth="2.2" />
                      <text x="20" y="24" textAnchor="middle" fill="#ECFEFF" fontSize="9.5" fontFamily="IBM Plex Mono" fontWeight="700">1.5X</text>
                    </svg>
                    <div>
                      <div className="font-mono text-xs font-bold text-slate-100">
                        BLACK SITE (Diamond · 15 Intel)
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Fortified chokepoint. Defending operatives fight at <strong>1.5x strength</strong> (e.g., 10 defenders hold off up to 15 attackers).
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-mono text-xs font-bold tracking-wider text-cyan-300">
                  DETERMINISTIC COMBAT & INTERCEPTIONS
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Zero randomness: opposing squads moving in opposite directions on the same dotted path clash mid-flight, canceling out <strong>1-to-1</strong>. To capture a city, your arriving squad must outnumber its garrison (or 1.5x its garrison if it is a Black Site).
                </p>
              </section>
            </>
          )}

          {tab === 'covert' && (
            <div className="space-y-3.5">
              {/* Currency Explainer */}
              <section className="p-3.5 rounded bg-[#080C12] border border-cyan-500/30 space-y-1.5">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-cyan-300">
                  <Coins className="w-4 h-4" />
                  INTEL CURRENCY — STARTING BALANCE & EARNING
                </div>
                <ul className="text-xs text-slate-200 space-y-1 list-disc list-inside">
                  <li>
                    <strong>Starting Currency:</strong> Both players begin every standard match with <strong>5 Intel</strong>.
                  </li>
                  <li>
                    <strong>Passive Income:</strong> Each controlled Safe House or Black Site generates <strong>+1 Intel every 2 seconds</strong> (+0.5/s). Each <strong>Intelligence Hub</strong> generates <strong>+1 Intel every 1 second</strong> (2x faster).
                  </li>
                  <li>
                    <strong>What Intel Buys:</strong> City Upgrades (15), Surveillance Sweep (10), Signal Jam (20), and Double Agent (25). Your current Intel is always displayed in the Comms sidebar (or bottom bar when collapsed).
                  </li>
                </ul>
              </section>

              <div className="p-3.5 rounded bg-[#080C12] border border-slate-800 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-cyan-300">
                    <Eye className="w-4 h-4" />
                    SURVEILLANCE SWEEP (1 Tap)
                  </div>
                  <span className="font-mono text-xs text-slate-200 font-semibold">10 Intel</span>
                </div>
                <p className="text-xs text-slate-300">
                  Activates immediately when tapped. Reveals every enemy city, specialization, operative count, and moving squad across the entire map for <strong>8 seconds</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded bg-[#080C12] border border-slate-800 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-amber-300">
                    <Radio className="w-4 h-4" />
                    SIGNAL JAM (2 Taps: Button → Enemy City)
                  </div>
                  <span className="font-mono text-xs text-slate-200 font-semibold">20 Intel</span>
                </div>
                <p className="text-xs text-slate-300">
                  Tap <strong>Signal Jam · 20</strong> to arm targeting mode, then tap any enemy city to freeze it for <strong>10 seconds</strong>. Jammed cities cannot dispatch operatives and trigger an immediate wiretap alert.
                </p>
              </div>

              <div className="p-3.5 rounded bg-[#080C12] border border-slate-800 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-rose-300">
                    <Crosshair className="w-4 h-4" />
                    DOUBLE AGENT (2 Taps: Button → Enemy City)
                  </div>
                  <span className="font-mono text-xs text-slate-200 font-semibold">25 Intel</span>
                </div>
                <p className="text-xs text-slate-300">
                  Tap <strong>Double Agent · 25</strong>, then tap any enemy city to secretly compromise it (marked <span className="font-mono text-amber-300">DA</span> only for you). Invisible to your opponent—the next time they dispatch operatives from that city, <strong>50% defect to your side mid-flight</strong> and strike back at the compromised city!
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400 pt-0.5">
                <Shield className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Tip: Upgrading a rear city into an Intelligence Hub early doubles its Intel rate so you can afford Signal Jam and Double Agent faster.</span>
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
            {inGame ? 'RESUME OPERATION' : 'GOT IT'}
          </button>
        </div>
      </div>
    </div>
  );
};
