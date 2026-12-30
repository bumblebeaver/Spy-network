import React, { useEffect, useRef, useState } from 'react';
import { Footprints, Radio, Send, X } from 'lucide-react';
import {
  AgentXGameState,
  ChatMessage,
  GAME_RULES,
  GameMode,
  RoleId,
} from '../game/types';

interface CommsSidebarProps {
  state: AgentXGameState;
  viewerRole: RoleId;
  mode: GameMode;
  messages: ChatMessage[];
  onSendChat: (text: string) => void;
  onCloseMobile?: () => void;
}

export const CommsSidebar: React.FC<CommsSidebarProps> = ({
  state,
  mode,
  messages,
  onSendChat,
  onCloseMobile,
}) => {
  const [draft, setDraft] = useState('');
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.travelLog.length]);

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

  const isMultiplayer =
    mode === 'multiplayer_host' || mode === 'multiplayer_guest';

  return (
    <aside className="h-full w-full flex flex-col bg-[#0B0F16] border-l border-slate-800/90 text-slate-200 select-none">
      {/* Top Round & Radar Reveal Schedule */}
      <div className="p-4 border-b border-slate-800/80 space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Radio className="w-4 h-4 text-cyan-400 shrink-0" />
            <h2 className="font-mono text-xs font-semibold tracking-wider text-slate-300 truncate">
              TRAVEL LOG & COMMS
            </h2>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="2xl:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded border border-slate-700/80 text-slate-300 hover:bg-slate-800"
              aria-label="Close Sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 20-Turn Radar Reveal Progress Strip */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="text-slate-300 font-semibold tabular-nums">
              Turn {state.turn} of {state.maxTurns}
            </span>
            <span className="text-rose-300">Red = Radar Reveal</span>
          </div>
          <div className="grid grid-cols-10 gap-1">
            {Array.from({ length: state.maxTurns }, (_, i) => {
              const t = i + 1;
              const isReveal = GAME_RULES.REVEAL_TURNS.includes(t);
              const isCurrent = t === state.turn;
              const isPast = t < state.turn;
              return (
                <div
                  key={t}
                  className={`h-5 rounded-[2px] flex items-center justify-center font-mono text-[10px] tabular-nums border ${
                    isCurrent
                      ? isReveal
                        ? 'bg-rose-500 border-rose-300 text-slate-950 font-bold'
                        : 'bg-cyan-400 border-cyan-200 text-slate-950 font-bold'
                      : isPast
                        ? isReveal
                          ? 'bg-rose-950/80 border-rose-500/50 text-rose-300'
                          : 'bg-slate-800/80 border-slate-700 text-slate-400'
                        : isReveal
                          ? 'bg-[#1A0C12] border-rose-500/45 text-rose-300'
                          : 'bg-[#080B10] border-slate-800 text-slate-500'
                  }`}
                >
                  {t}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Middle Agent X Travel Log */}
      <div className="flex-1 min-h-0 flex flex-col border-b border-slate-800/80">
        <div className="px-4 py-2 border-b border-slate-800/60 flex items-center justify-between shrink-0 bg-[#090D14]">
          <div className="flex items-center gap-1.5">
            <Footprints className="w-3.5 h-3.5 text-rose-400" />
            <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-300">
              AGENT X TRAVEL LOG
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            {state.travelLog.length} moves
          </span>
        </div>

        <div className="flex-1 overflow-y-auto war-scroll px-4 py-2.5 space-y-1.5 select-text">
          {state.travelLog.length === 0 ? (
            <p className="font-mono text-xs text-slate-500 pt-1">
              Awaiting Agent X&apos;s opening move...
            </p>
          ) : (
            state.travelLog.map((entry, idx) => {
              const transitColour =
                entry.transit === 'flight'
                  ? 'text-purple-300'
                  : entry.transit === 'rail'
                    ? 'text-amber-300'
                    : entry.transit === 'blackout'
                      ? 'text-rose-300'
                      : 'text-emerald-300';

              const transitText =
                entry.transit === 'blackout'
                  ? 'BLACKOUT (????)'
                  : entry.transit.toUpperCase();

              return (
                <div
                  key={`log-${idx}`}
                  className={`font-mono text-xs flex items-center justify-between gap-2 py-1 border-b border-slate-800/50 last:border-b-0 ${
                    entry.revealedCityName ? 'text-rose-200' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-slate-500 tabular-nums w-7 shrink-0">
                      T{entry.turn}
                      {entry.wasDoubleMoveSecondStep ? '+' : ''}
                    </span>
                    <span className={`font-semibold ${transitColour}`}>
                      {transitText}
                    </span>
                  </div>
                  {entry.revealedCityName && (
                    <span className="text-rose-400 font-bold truncate">
                      @ {entry.revealedCityName}
                    </span>
                  )}
                </div>
              );
            })
          )}
          <div ref={logEndRef} />
        </div>
      </div>

      {/* Bottom Live PeerJS Chat Box */}
      <div className="h-[36%] min-h-[168px] flex flex-col shrink-0 bg-[#080B11]">
        <div className="px-4 py-2 border-b border-slate-800/60 flex items-center justify-between shrink-0">
          <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-300">
            ENCRYPTED CHAT
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            {isMultiplayer ? 'PeerJS Live' : 'Local Log'}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto war-scroll px-4 py-2 space-y-2 select-text">
          {messages.length === 0 ? (
            <p className="font-mono text-xs text-slate-500 pt-1">
              {isMultiplayer
                ? 'Encrypted channel open. Message your opponent directly.'
                : 'Solo match active. Direct chat connects live in 2-player matches.'}
            </p>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="font-mono text-xs leading-snug">
                <span className="text-slate-500 tabular-nums mr-1.5">
                  {msg.timestamp}
                </span>
                <span
                  className={`font-semibold mr-1.5 ${
                    msg.role === 'hunters'
                      ? 'text-cyan-400'
                      : msg.role === 'agent_x'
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
            placeholder="Send message..."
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
