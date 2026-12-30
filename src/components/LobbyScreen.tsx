import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Cpu,
  Crosshair,
  EyeOff,
  GraduationCap,
  Radio,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RoleId } from '../game/types';
import { NetworkStatus } from '../network/peerManager';

interface LobbyScreenProps {
  codename: string;
  onCodenameChange: (val: string) => void;
  hostPreferredRole: RoleId;
  onHostRoleChange: (role: RoleId) => void;
  networkStatus: NetworkStatus;
  networkDetail: string;
  hostedRoomCode: string;
  muted: boolean;
  onToggleMute: () => void;
  onCreateNetwork: () => void;
  onCancelHost: () => void;
  onJoinNetwork: (code: string) => void;
  onStartSolo: (role: RoleId) => void;
  onStartTutorial: () => void;
  onOpenHelp: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  codename,
  onCodenameChange,
  hostPreferredRole,
  onHostRoleChange,
  networkStatus,
  networkDetail,
  hostedRoomCode,
  muted,
  onToggleMute,
  onCreateNetwork,
  onCancelHost,
  onJoinNetwork,
  onStartSolo,
  onStartTutorial,
  onOpenHelp,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const isWaitingAsHost =
    networkStatus === 'waiting_guest' || networkStatus === 'initializing';
  const isJoining = networkStatus === 'connecting';

  const handleCopyCode = async () => {
    if (!hostedRoomCode) return;
    try {
      await navigator.clipboard.writeText(hostedRoomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (clean.length === 4) {
      onJoinNetwork(clean);
    }
  };

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#070A0E] text-slate-100 flex flex-col">
      {/* Subtle Pure-SVG Cold War Radar Backdrop */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
        viewBox="0 0 1440 820"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id="lobby-grid" width="60" height="60" patternUnits="userSpaceOnUse">
            <path
              d="M 60 0 L 0 0 0 60"
              fill="none"
              stroke="rgba(148,163,184,0.12)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="1440" height="820" fill="url(#lobby-grid)" />
        <g stroke="rgba(34,211,238,0.18)" fill="none">
          <circle cx="720" cy="410" r="190" strokeDasharray="4 8" />
          <circle cx="720" cy="410" r="340" strokeDasharray="3 10" />
          <line x1="720" y1="0" x2="720" y2="820" strokeDasharray="4 10" />
          <line x1="0" y1="410" x2="1440" y2="410" strokeDasharray="4 10" />
        </g>
        <g stroke="rgba(245,158,11,0.22)" strokeDasharray="6 6" strokeWidth="1.4" fill="none">
          <line x1="220" y1="240" x2="540" y2="310" />
          <line x1="540" y1="310" x2="960" y2="270" />
          <line x1="960" y1="270" x2="1220" y2="460" />
        </g>
      </svg>

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-6 px-6 md:px-10 py-4 border-b border-slate-800/80 bg-[#070A0E]/85 shrink-0">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true">
            <polygon
              points="14,2 25,8.5 25,19.5 14,26 3,19.5 3,8.5"
              fill="rgba(244,63,94,0.14)"
              stroke="#F43F5E"
              strokeWidth="1.8"
            />
            <polygon
              points="14,8 20,14 14,20 8,14"
              fill="#22D3EE"
            />
          </svg>
          <span
            className="text-2xl font-bold tracking-wider text-slate-100 whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            SPY NETWORK
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenHelp}
            className="min-h-[44px] px-4 rounded border border-slate-700/80 bg-[#0D131D] hover:bg-slate-800/80 text-xs font-mono text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4 text-cyan-400" />
            Help
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="min-w-[44px] min-h-[44px] rounded border border-slate-700/80 bg-[#0D131D] hover:bg-slate-800/80 text-slate-200 flex items-center justify-center transition-colors shrink-0"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-cyan-400" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto war-scroll flex items-center justify-center px-6 md:px-10 py-6">
        <div className="w-full max-w-5xl space-y-6">
          {/* Title & Codename Strip */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-4 border-b border-slate-800/80">
            <div className="space-y-1.5 max-w-xl">
              <h1
                className="text-4xl md:text-5xl font-bold tracking-wide text-slate-50 leading-none"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                AGENT X MANHUNT
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                A turn-based Cold War hidden-movement game of pure deduction—no currency, no upgrades. Track the fugitive across 18 cities by Road, Rail, and Flight, or slip past three Hunters for 20 turns as Agent X.
              </p>
            </div>

            <div className="w-full md:w-72 shrink-0">
              <label
                htmlFor="codename-input"
                className="block font-mono text-xs text-slate-400 mb-1.5"
              >
                Operative Codename
              </label>
              <input
                id="codename-input"
                type="text"
                value={codename}
                onChange={(e) =>
                  onCodenameChange(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 14)
                  )
                }
                placeholder="FALCON"
                className="w-full h-12 px-4 rounded bg-[#0C1119] border border-slate-700 font-mono text-base font-semibold tracking-wider text-cyan-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* 2-Column Landscape Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Left: Solo vs AI & Interactive Tutorial */}
            <section className="bg-[#0B1017]/95 border border-slate-800 rounded-md p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Cpu className="w-5 h-5 text-cyan-400" />
                    <h2 className="text-lg font-semibold text-slate-100">
                      Solo Match vs AI & Training
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-slate-500">
                    Instant Play
                  </span>
                </div>

                <p className="text-sm text-slate-400 leading-relaxed">
                  Choose either side against an AI that plays by the exact same hidden-movement rules, or step through the calm, self-paced tutorial first.
                </p>

                <div className="space-y-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onStartSolo('hunters')}
                    className="w-full min-h-[52px] px-5 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono text-sm font-bold tracking-wider transition-colors flex items-center justify-center gap-2.5"
                  >
                    <Crosshair className="w-4 h-4" />
                    PLAY AS THE HUNTERS (VS AI)
                  </button>

                  <button
                    type="button"
                    onClick={() => onStartSolo('agent_x')}
                    className="w-full min-h-[52px] px-5 rounded bg-rose-500/18 border border-rose-500/60 hover:bg-rose-500/28 text-rose-100 font-mono text-sm font-bold tracking-wider transition-colors flex items-center justify-center gap-2.5"
                  >
                    <EyeOff className="w-4 h-4" />
                    PLAY AS AGENT X (VS AI)
                  </button>

                  <button
                    type="button"
                    onClick={onStartTutorial}
                    className="w-full min-h-[52px] px-5 rounded bg-amber-500/12 border border-amber-400/50 hover:bg-amber-500/20 text-amber-200 font-mono text-sm font-semibold tracking-wider transition-colors flex items-center justify-center gap-2.5"
                  >
                    <GraduationCap className="w-4 h-4" />
                    INTERACTIVE TUTORIAL
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800/80 grid grid-cols-2 gap-3 text-xs font-mono text-slate-400">
                <div className="flex items-center gap-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <polygon points="12,3 21,12 12,21 3,12" fill="#083344" stroke="#22D3EE" strokeWidth="2" />
                  </svg>
                  <span>3 Hunters (A, B, C)</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="#3F0A17" stroke="#F43F5E" strokeWidth="2" />
                  </svg>
                  <span>Agent X (Hidden)</span>
                </div>
              </div>
            </section>

            {/* Right: 2-Player WebRTC Network Match */}
            <section className="bg-[#0B1017]/95 border border-slate-800 rounded-md p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Users className="w-5 h-5 text-rose-400" />
                    <h2 className="text-lg font-semibold text-slate-100">
                      2-Player Network Match
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-slate-500">
                    WebRTC Peer-to-Peer
                  </span>
                </div>

                <p className="text-sm text-slate-400 leading-relaxed">
                  Play a friend on another tablet or computer using a 4-letter room code. Pick your role below—your friend automatically plays the other side.
                </p>

                {/* Host Role Selector */}
                {!isWaitingAsHost && (
                  <div className="grid grid-cols-2 gap-2 p-1 rounded bg-[#070A0E] border border-slate-800">
                    <button
                      type="button"
                      onClick={() => onHostRoleChange('hunters')}
                      className={`min-h-[42px] rounded font-mono text-xs font-bold transition-colors ${
                        hostPreferredRole === 'hunters'
                          ? 'bg-cyan-500 text-slate-950'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      Host as Hunters
                    </button>
                    <button
                      type="button"
                      onClick={() => onHostRoleChange('agent_x')}
                      className={`min-h-[42px] rounded font-mono text-xs font-bold transition-colors ${
                        hostPreferredRole === 'agent_x'
                          ? 'bg-rose-500 text-slate-950'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      Host as Agent X
                    </button>
                  </div>
                )}

                {isWaitingAsHost ? (
                  <div className="bg-[#070A0E] border border-cyan-500/40 rounded p-4 space-y-3">
                    <div className="font-mono text-xs text-cyan-300 flex items-center gap-2">
                      <Radio className="w-4 h-4 animate-pulse" />
                      {networkDetail || 'Waiting for friend to join...'}
                    </div>

                    {hostedRoomCode && (
                      <div className="flex items-center justify-between gap-3 pt-1">
                        <div className="font-mono text-3xl font-bold tracking-[0.3em] text-cyan-200 tabular-nums pl-1">
                          {hostedRoomCode}
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyCode}
                          className="min-h-[48px] px-4 rounded bg-cyan-500/15 border border-cyan-400/50 hover:bg-cyan-500/25 text-cyan-100 font-mono text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
                        >
                          {copied ? (
                            <>
                              <Check className="w-4 h-4 text-emerald-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4" />
                              Copy Code
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={onCancelHost}
                      className="min-h-[44px] px-4 rounded border border-slate-700 hover:bg-slate-800 text-xs font-mono text-slate-300 transition-colors"
                    >
                      Cancel Room
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onCreateNetwork}
                    disabled={isJoining}
                    className="w-full min-h-[50px] px-5 rounded bg-slate-100 hover:bg-white disabled:opacity-50 text-slate-950 font-mono text-sm font-bold tracking-wider transition-colors"
                  >
                    CREATE NETWORK
                  </button>
                )}
              </div>

              <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
                <label
                  htmlFor="join-code-input"
                  className="block font-mono text-xs text-slate-400"
                >
                  Join Friend&apos;s Room Code
                </label>
                <form onSubmit={handleJoinSubmit} className="flex items-center gap-3">
                  <input
                    id="join-code-input"
                    type="text"
                    value={joinCode}
                    onChange={(e) =>
                      setJoinCode(
                        e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4)
                      )
                    }
                    placeholder="ABCD"
                    maxLength={4}
                    disabled={isWaitingAsHost || isJoining}
                    className="w-36 h-12 px-4 rounded bg-[#070A0E] border border-slate-700 font-mono text-lg font-bold tracking-[0.28em] text-center text-rose-300 placeholder:text-slate-600 focus:outline-none focus:border-rose-400 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={joinCode.length !== 4 || isWaitingAsHost || isJoining}
                    className="flex-1 min-h-[48px] px-5 rounded bg-rose-500/15 border border-rose-500/50 hover:bg-rose-500/25 disabled:opacity-40 disabled:cursor-not-allowed text-rose-200 font-mono text-sm font-semibold tracking-wider transition-colors whitespace-nowrap"
                  >
                    {isJoining ? 'CONNECTING...' : 'JOIN NETWORK'}
                  </button>
                </form>

                {networkStatus === 'error' && networkDetail && (
                  <p className="font-mono text-xs text-rose-400 pt-1">
                    {networkDetail}
                  </p>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};
