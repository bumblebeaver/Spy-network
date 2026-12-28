import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Send, ShieldAlert, Radio, X } from 'lucide-react';
import { getIntelRatePerSec } from '../game/engine';
import { ChatMessage, GameMode, GameState, PlayerId } from '../game/types';

interface CommsSidebarProps {
  state: GameState;
  viewer: PlayerId;
  mode: GameMode;
  messages: ChatMessage[];
  onSendChat: (text: string) => void;
  onCloseMobile?: () => void;
}

function formatClock(ms: number): string {
  const clamped = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const CommsSidebar: React.FC<CommsSidebarProps> = ({
  state,
  viewer,
  mode,
  messages,
  onSendChat,
  onCloseMobile,
}) => {
  const [draft, setDraft] = useState('');
  const alertsEndRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const remainingMs = Math.max(0, state.durationMs - state.elapsedMs);
  const myIntel = Math.floor(state.intel[viewer]);
  const myIntelRate = getIntelRatePerSec(state, viewer);

  const { cyanCount, crimsonCount, neutralCount, totalCount } = useMemo(() => {
    let cyan = 0;
    let crimson = 0;
    let neutral = 0;
    for (const node of Object.values(state.nodes)) {
      if (node.owner === 'cyan') cyan++;
      else if (node.owner === 'crimson') crimson++;
      else neutral++;
    }
    return {
      cyanCount: cyan,
      crimsonCount: crimson,
      neutralCount: neutral,
      totalCount: cyan + crimson + neutral,
    };
  }, [state.nodes]);

  const visibleAlerts = useMemo(
    () =>
      state.alerts.filter(
        (a) => a.targetPlayer === 'all' || !a.targetPlayer || a.targetPlayer === viewer
      ),
    [state.alerts, viewer]
  );

  useEffect(() => {
    alertsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleAlerts.length]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setDraft('');
  };

  const timerUrgent = remainingMs <= 20000;
  const timerWarn = remainingMs <= 60000 && !timerUrgent;

  return (
    <aside className="h-full w-full flex flex-col bg-[#0B0F16] border-l border-slate-800/90 text-slate-200 select-none">
      {/* Top Status Panel */}
      <div className="p-4 border-b border-slate-800/80 space-y-3.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Radio className="w-4 h-4 text-cyan-400 shrink-0" />
            <h2 className="font-mono text-xs font-semibold tracking-wider text-slate-300 truncate">
              ENCRYPTED COMMS
            </h2>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded border border-slate-700/80 text-slate-300 hover:bg-slate-800"
              aria-label="Close Comms Sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Operation Clock & Intel Row */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="bg-[#070A0E] border border-slate-800/90 rounded px-3 py-2">
            <div className="text-[11px] font-mono text-slate-400">Clock</div>
            <div
              className={`font-mono text-2xl font-bold tabular-nums leading-tight mt-0.5 ${
                timerUrgent
                  ? 'text-rose-400'
                  : timerWarn
                    ? 'text-amber-300'
                    : 'text-slate-100'
              }`}
            >
              {formatClock(remainingMs)}
            </div>
          </div>

          <div className="bg-[#070A0E] border border-slate-800/90 rounded px-3 py-2">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-[11px] font-mono text-slate-400">Intel</span>
              <span className="text-[11px] font-mono text-cyan-400 tabular-nums">
                +{myIntelRate.toFixed(1)}/s
              </span>
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums text-cyan-300 leading-tight mt-0.5">
              {myIntel}
            </div>
          </div>
        </div>

        {/* City Control Tug-of-War Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-cyan-300 font-semibold">
              {state.codenames.cyan.slice(0, 8)} {cyanCount}
            </span>
            <span className="text-slate-500">Neutral {neutralCount}</span>
            <span className="text-rose-400 font-semibold">
              {crimsonCount} {state.codenames.crimson.slice(0, 8)}
            </span>
          </div>
          <div className="h-2.5 w-full bg-slate-900 rounded-sm overflow-hidden flex border border-slate-800">
            <div
              className="bg-cyan-400 h-full transition-all duration-300"
              style={{ width: `${(cyanCount / totalCount) * 100}%` }}
            />
            <div
              className="bg-slate-700/60 h-full transition-all duration-300"
              style={{ width: `${(neutralCount / totalCount) * 100}%` }}
            />
            <div
              className="bg-rose-500 h-full transition-all duration-300"
              style={{ width: `${(crimsonCount / totalCount) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Middle Wiretap Log */}
      <div className="flex-1 min-h-0 flex flex-col border-b border-slate-800/80">
        <div className="px-4 py-2 border-b border-slate-800/60 flex items-center justify-between shrink-0 bg-[#090D14]">
          <div className="flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-300">
              WIRETAP LOG
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            {visibleAlerts.length} events
          </span>
        </div>

        <div className="flex-1 overflow-y-auto war-scroll px-4 py-2.5 space-y-2 select-text">
          {visibleAlerts.map((alert) => {
            const colorClass =
              alert.severity === 'breach'
                ? 'text-amber-300'
                : alert.severity === 'warning'
                  ? 'text-rose-300'
                  : alert.severity === 'capture'
                    ? 'text-cyan-200'
                    : 'text-slate-400';

            return (
              <div
                key={alert.id}
                className="font-mono text-[11.5px] leading-relaxed border-b border-slate-800/40 pb-1.5 last:border-b-0"
              >
                <span className="text-slate-500 tabular-nums mr-1.5">
                  [{formatClock(alert.timestampMs)}]
                </span>
                <span className={colorClass}>{alert.message}</span>
              </div>
            );
          })}
          <div ref={alertsEndRef} />
        </div>
      </div>

      {/* Bottom Live Chat Box */}
      <div className="h-[38%] min-h-[175px] flex flex-col shrink-0 bg-[#080B11]">
        <div className="px-4 py-2 border-b border-slate-800/60 flex items-center justify-between shrink-0">
          <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-300">
            DIRECT CHANNEL
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            {mode === 'multiplayer_host' || mode === 'multiplayer_guest'
              ? 'PeerJS Live'
              : 'Local Log'}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto war-scroll px-4 py-2 space-y-2 select-text">
          {messages.length === 0 ? (
            <p className="font-mono text-xs text-slate-500 pt-2">
              {mode === 'multiplayer_host' || mode === 'multiplayer_guest'
                ? 'Channel open. Send encrypted dispatches to your opponent.'
                : 'Solo operation active. Live peer messaging activates in 2-player matches.'}
            </p>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="font-mono text-xs leading-snug">
                <span className="text-slate-500 tabular-nums mr-1.5">
                  {msg.timestamp}
                </span>
                <span
                  className={`font-semibold mr-1.5 ${
                    msg.player === 'cyan'
                      ? 'text-cyan-400'
                      : msg.player === 'crimson'
                        ? 'text-rose-400'
                        : 'text-amber-400'
                  }`}
                >
                  {msg.sender}:
                </span>
                <span className="text-slate-200 break-words">{msg.text}</span>
              </div>
            ))
          )}
          <div ref={chatEndRef} />
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-2.5 border-t border-slate-800/80 flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={140}
            placeholder="Transmit message..."
            className="flex-1 min-w-0 h-11 px-3 rounded bg-[#0E141E] border border-slate-700/80 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="min-w-[44px] h-11 px-3 rounded bg-cyan-500/15 border border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors shrink-0"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </aside>
  );
};
