import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Cpu,
  GraduationCap,
  Radio,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { NetworkStatus } from '../network/peerManager';

interface LobbyScreenProps {
  codename: string;
  onCodenameChange: (val: string) => void;
  networkStatus: NetworkStatus;
  networkDetail: string;
  hostedRoomCode: string;
  muted: boolean;
  onToggleMute: () => void;
  onCreateNetwork: () => void;
  onCancelHost: () => void;
  onJoinNetwork: (code: string) => void;
  onStartSolo: () => void;
  onStartTutorial: () => void;
  onOpenHelp: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  codename,
  onCodenameChange,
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
      // Clipboard fallback ignored cleanly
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
          <circle cx="720" cy="410" r="180" strokeDasharray="4 8" />
          <circle cx="720" cy="410" r="320" strokeDasharray="3 10" />
          <circle cx="720" cy="410" r="460" strokeDasharray="2 12" />
          <line x1="720" y1="0" x2="720" y2="820" strokeDasharray="4 10" />
          <line x1="0" y1="410" x2="1440" y2="410" strokeDasharray="4 10" />
        </g>
        {/* Decorative vector nodes & flight paths */}
        <g stroke="rgba(244,63,94,0.22)" strokeDasharray="4 7" strokeWidth="1.2">
          <line x1="210" y1="220" x2="460" y2="330" />
          <line x1="460" y1="330" x2="980" y2="330" />
          <line x1="980" y1="330" x2="1230" y2="210" />
          <line x1="210" y1="590" x2="520" y2="510" />
          <line x1="520" y1="510" x2="1230" y2="590" />
        </g>
        <circle cx="210" cy="220" r="6" fill="#22D3EE" opacity="0.45" />
        <circle cx="460" cy="330" r="5" fill="#64748B" opacity="0.45" />
        <circle cx="980" cy="330" r="5" fill="#64748B" opacity="0.45" />
        <circle cx="1230" cy="210" r="6" fill="#F43F5E" opacity="0.45" />
      </svg>

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-6 px-6 md:px-10 py-4 border-b border-slate-800/80 bg-[#070A0E]/85 shrink-0">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true">
            <polygon
              points="14,2 25,8.5 25,19.5 14,26 3,19.5 3,8.5"
              fill="rgba(34,211,238,0.12)"
              stroke="#22D3EE"
              strokeWidth="1.8"
            />
            <circle cx="14" cy="14" r="4" fill="#F43F5E" />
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
            title={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto war-scroll flex items-center justify-center px-6 md:px-10 py-6">
        <div className="w-full max-w-5xl space-y-6">
          {/* Header & Codename Strip */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-4 border-b border-slate-800/80">
            <div className="space-y-1.5 max-w-xl">
              <h1
                className="text-4xl md:text-5xl font-bold tracking-wide text-slate-50 leading-none"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                COVERT INFLUENCE WAR ROOM
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                Capture rival city sectors across a 16-node global network in real time. Deploy operatives, specialize cities, and run covert ops under Fog of War.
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

          {/* 2-Column Landscape Action Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Left: Peer-to-Peer 2-Player Network */}
            <section className="bg-[#0B1017]/95 border border-slate-800 rounded-md p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Users className="w-5 h-5 text-cyan-400" />
                    <h2 className="text-lg font-semibold text-slate-100">
                      2-Player Network Match
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-slate-500">
                    WebRTC Peer-to-Peer
                  </span>
                </div>

                <p className="text-sm text-slate-400 leading-relaxed">
                  Host a direct encrypted room and share your 4-letter frequency code with a friend anywhere in the world—no server or account needed.
                </p>

                {/* Host / Waiting State */}
                {isWaitingAsHost ? (
                  <div className="bg-[#070A0E] border border-cyan-500/40 rounded p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs text-cyan-300 flex items-center gap-2">
                        <Radio className="w-4 h-4 animate-pulse" />
                        {networkDetail || 'Waiting for opponent...'}
                      </span>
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

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={onCancelHost}
                        className="min-h-[44px] px-4 rounded border border-slate-700 hover:bg-slate-800 text-xs font-mono text-slate-300 transition-colors"
                      >
                        Cancel Channel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onCreateNetwork}
                    disabled={isJoining}
                    className="w-full min-h-[52px] px-5 rounded bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-mono text-sm font-bold tracking-wider transition-colors flex items-center justify-center gap-2"
                  >
                    CREATE NETWORK
                  </button>
                )}
              </div>

              {/* Divider + Join Existing Room */}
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

            {/* Right: Solo AI & Interactive Tutorial */}
            <section className="bg-[#0B1017]/95 border border-slate-800 rounded-md p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Cpu className="w-5 h-5 text-rose-400" />
                    <h2 className="text-lg font-semibold text-slate-100">
                      Solo Operation & Training
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-slate-500">
                    Instant Start
                  </span>
                </div>

                <p className="text-sm text-slate-400 leading-relaxed">
                  Test your strategy immediately against an adaptive AI adversary that respects Fog of War, builds fortifications, and runs covert ops—or complete our guided interactive training.
                </p>

                <div className="space-y-3 pt-1">
                  <button
                    type="button"
                    onClick={onStartSolo}
                    className="w-full min-h-[52px] px-5 rounded bg-slate-100 hover:bg-white text-slate-950 font-mono text-sm font-bold tracking-wider transition-colors flex items-center justify-center gap-2.5"
                  >
                    <Cpu className="w-4 h-4" />
                    SOLO SIMULATION VS AI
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

              {/* Compact Visual Legend Strip */}
              <div className="pt-4 border-t border-slate-800/80 grid grid-cols-3 gap-3 text-xs font-mono text-slate-400">
                <div className="flex items-center gap-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="8" fill="#082A36" stroke="#22D3EE" strokeWidth="2" />
                  </svg>
                  <span className="truncate">Safe House</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="#082A36" stroke="#22D3EE" strokeWidth="2" />
                  </svg>
                  <span className="truncate">Intel Hub</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <polygon points="12,3 21,12 12,21 3,12" fill="#082A36" stroke="#22D3EE" strokeWidth="2" />
                  </svg>
                  <span className="truncate">Black Site</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};
