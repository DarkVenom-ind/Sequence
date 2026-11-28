import React, { useState } from 'react';
import { Player, TeamColor } from '../types';
import { PlayerAvatar } from './PlayerAvatar';
import { BookOpen, Volume2, VolumeX, RotateCcw, History, LogOut, Copy, Check, Link as LinkIcon } from 'lucide-react';

interface GameHeaderProps {
  roomId: string;
  players: Player[];
  currentPlayerIndex: number;
  sequencesToWin: number;
  myPlayerId: string | null;
  onOpenRules: () => void;
  onLeaveRoom: () => void;
  onRematch: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onToggleLog: () => void;
  isLogOpen: boolean;
}

export const GameHeader: React.FC<GameHeaderProps> = ({
  roomId,
  players,
  currentPlayerIndex,
  sequencesToWin,
  myPlayerId,
  onOpenRules,
  onLeaveRoom,
  onRematch,
  isMuted,
  onToggleMute,
  onToggleLog,
  isLogOpen,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyLink = () => {
    const inviteUrl = `${window.location.origin}?room=${roomId}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const chipBgColors: Record<TeamColor, string> = {
    blue: 'bg-blue-500 border-white/40 shadow-[0_0_8px_rgba(59,130,246,0.8)]',
    green: 'bg-emerald-500 border-white/40 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    red: 'bg-rose-500 border-white/40 shadow-[0_0_8px_rgba(244,63,94,0.8)]',
  };

  const ringColors: Record<TeamColor, string> = {
    blue: 'ring-1 ring-blue-400/60 bg-blue-500/20 text-blue-200 border-blue-400/50 shadow-[0_0_12px_rgba(59,130,246,0.3)]',
    green: 'ring-1 ring-emerald-400/60 bg-emerald-500/20 text-emerald-200 border-emerald-400/50 shadow-[0_0_12px_rgba(16,185,129,0.3)]',
    red: 'ring-1 ring-rose-400/60 bg-rose-500/20 text-rose-200 border-rose-400/50 shadow-[0_0_12px_rgba(244,63,94,0.3)]',
  };

  return (
    <header className="w-full max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2 px-3 sm:px-5 py-2 bg-slate-950/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-20">
      {/* Brand Title & Room Badge */}
      <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
            <span className="font-extrabold text-lg text-white">S</span>
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white leading-none">
              SEQUENCE
            </h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">
              Goal: {sequencesToWin} sequence{sequencesToWin > 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {/* Room Code Badge */}
        <button
          type="button"
          onClick={handleCopyLink}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs text-cyan-300 font-mono transition-colors cursor-pointer"
          title="Click to copy room invite link"
          id="btn-header-room-code"
        >
          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-sans">Room:</span>
          <strong className="font-bold tracking-wider">{roomId}</strong>
          {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
        </button>
      </div>

      {/* Players Sequence Score Tracker */}
      <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto max-w-full py-1">
        {players.map((p, idx) => {
          const isTurn = idx === currentPlayerIndex;
          const isMe = p.id === myPlayerId;
          const isOnline = p.isConnected !== false;

          return (
            <div
              key={p.id}
              className={`
                flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all backdrop-blur-md shrink-0
                ${isTurn ? `${ringColors[p.color]} font-semibold` : 'border-white/10 bg-white/5 text-slate-400'}
              `}
              id={`player-status-${p.id}`}
            >
              {/* Avatar with status indicator */}
              <div className="relative">
                <PlayerAvatar avatar={p.avatar} color={p.color} size="xs" showRing={false} />
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-slate-900 ${
                    isOnline ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                  }`}
                  title={isOnline ? 'Online' : 'Disconnected'}
                />
              </div>

              <div className="flex flex-col leading-none">
                <div className="flex items-center gap-1">
                  <span className="text-xs text-white max-w-[90px] truncate">{p.name}</span>
                  {isMe && (
                    <span className="text-[9px] px-1 rounded bg-cyan-500/20 text-cyan-300 font-medium">
                      You
                    </span>
                  )}
                </div>

                {/* Sequences Dots */}
                <div className="flex items-center gap-1 mt-1">
                  {Array.from({ length: sequencesToWin }).map((_, sIdx) => {
                    const hasSequence = sIdx < p.sequencesCount;
                    return (
                      <span
                        key={sIdx}
                        className={`w-2 h-2 rounded-full border transition-all ${
                          hasSequence
                            ? `${chipBgColors[p.color]} scale-110`
                            : 'border-white/20 bg-white/5'
                        }`}
                        title={`Sequence ${sIdx + 1} ${hasSequence ? 'Completed' : 'Needed'}`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={handleCopyLink}
          className="p-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 transition-colors cursor-pointer"
          title="Copy Room Invite Link"
          id="btn-header-copy-link"
        >
          {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <LinkIcon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onToggleLog}
          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
            isLogOpen
              ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-500/30'
              : 'text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border-white/10'
          }`}
          title="Move History & Chat"
          id="btn-toggle-log"
        >
          <History className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="p-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 transition-colors cursor-pointer"
          title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
          id="btn-toggle-mute"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenRules}
          className="p-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 transition-colors cursor-pointer"
          title="Sequence Rules"
          id="btn-open-rules"
        >
          <BookOpen className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onRematch}
          className="p-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 transition-colors cursor-pointer"
          title="Restart / Rematch"
          id="btn-restart-board"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onLeaveRoom}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 font-semibold rounded-xl transition-colors cursor-pointer"
          id="btn-header-leave"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Leave</span>
        </button>
      </div>
    </header>
  );
};
