import React from 'react';
import { Player, TeamColor } from '../types';
import { PlayerAvatar } from './PlayerAvatar';
import { Shield } from 'lucide-react';

interface OpponentsBarProps {
  players: Player[];
  currentPlayerIndex: number;
  myPlayerId: string | null;
  layout?: 'bar' | 'sidebar';
}

export const OpponentsBar: React.FC<OpponentsBarProps> = ({
  players,
  currentPlayerIndex,
  myPlayerId,
  layout = 'bar',
}) => {
  const myPlayer = players.find((p) => p.id === myPlayerId);
  const otherPlayers = players.filter((p) => p.id !== myPlayerId);
  if (otherPlayers.length === 0) return null;

  const chipBgColors: Record<TeamColor, string> = {
    blue: 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]',
    green: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    red: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]',
  };

  if (layout === 'sidebar') {
    return (
      <div className="w-full flex flex-col gap-1.5" id="sidebar-opponents-list">
        <div className="flex items-center justify-between px-1 text-[10px] uppercase tracking-wider font-semibold text-slate-400">
          <span>Opponent{otherPlayers.length > 1 ? 's' : ''} & Hand Status</span>
          <span className="text-slate-400 font-mono">{otherPlayers.length} Active</span>
        </div>
        <div className={`grid ${otherPlayers.length > 2 ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5 w-full`}>
          {otherPlayers.map((other) => {
            const playerIndex = players.findIndex((p) => p.id === other.id);
            const isTurn = playerIndex === currentPlayerIndex;
            const count = other.handCount ?? other.hand.length;
            const isTeammate = myPlayer && myPlayer.color === other.color;

            return (
              <div
                key={other.id}
                className={`
                  flex items-center justify-between gap-2 p-2 rounded-xl border transition-all backdrop-blur-md
                  ${
                    isTurn
                      ? 'bg-white/10 border-cyan-400/80 shadow-[0_0_12px_rgba(34,211,238,0.2)] text-white ring-1 ring-cyan-400/30'
                      : isTeammate
                      ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }
                `}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="relative shrink-0">
                    <PlayerAvatar
                      avatar={other.avatar}
                      color={other.color}
                      size="xs"
                      showRing={true}
                    />
                    {isTurn && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                    )}
                  </div>
                  <div className="leading-tight min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold truncate max-w-[95px] text-white">
                        {other.name}
                      </span>
                      {isTeammate && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-semibold flex items-center gap-0.5">
                          <Shield className="w-2.5 h-2.5" />
                          Partner
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${chipBgColors[other.color]}`} />
                      <span className={isTurn ? 'text-cyan-300 font-semibold' : 'text-slate-300'}>
                        {isTurn ? 'Playing...' : `${count} cards`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Mini Card Fan */}
                <div className="flex items-center -space-x-1.5 shrink-0 pr-1">
                  {Array.from({ length: Math.min(count, 5) }).map((_, i) => (
                    <div
                      key={i}
                      className="w-2.5 h-4 rounded-xs bg-gradient-to-br from-indigo-800 to-slate-900 border border-white/30 shadow-2xs"
                      style={{
                        transform: `rotate(${(i - Math.min(count, 5) / 2) * 4}deg)`,
                      }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-3 w-full max-w-5xl mx-auto px-2 overflow-x-auto py-1">
      {otherPlayers.map((other) => {
        const playerIndex = players.findIndex((p) => p.id === other.id);
        const isTurn = playerIndex === currentPlayerIndex;
        const count = other.handCount ?? other.hand.length;
        const isTeammate = myPlayer && myPlayer.color === other.color;

        return (
          <div
            key={other.id}
            className={`
              flex items-center gap-2.5 px-3 py-1.5 rounded-2xl border transition-all backdrop-blur-md shrink-0
              ${
                isTurn
                  ? 'bg-white/12 border-cyan-400/80 shadow-[0_0_15px_rgba(34,211,238,0.25)] text-white scale-102'
                  : isTeammate
                  ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }
            `}
          >
            {/* Avatar & Chip */}
            <div className="relative">
              <PlayerAvatar
                avatar={other.avatar}
                color={other.color}
                size="sm"
                showRing={true}
              />
              {isTurn && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
              )}
            </div>

            {/* Info */}
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold truncate max-w-[90px] sm:max-w-[120px]">
                  {other.name}
                </span>
                {isTeammate && (
                  <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-semibold flex items-center gap-0.5">
                    <Shield className="w-2.5 h-2.5" />
                    Partner
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                <span className={`w-1.5 h-1.5 rounded-full ${chipBgColors[other.color]}`} />
                <span>{isTurn ? 'Playing...' : `${count} cards`}</span>
              </div>
            </div>

            {/* Mini Visual Card Backs Fan */}
            <div className="flex items-center -space-x-2 pl-1">
              {Array.from({ length: Math.min(count, 5) }).map((_, i) => (
                <div
                  key={i}
                  className="w-3 h-4.5 rounded-xs bg-gradient-to-br from-indigo-800 to-slate-900 border border-white/30 shadow-xs"
                  style={{
                    transform: `rotate(${(i - Math.min(count, 5) / 2) * 4}deg)`,
                  }}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
