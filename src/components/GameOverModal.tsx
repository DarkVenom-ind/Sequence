import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Player, TeamColor } from '../types';
import { PlayerAvatar } from './PlayerAvatar';
import { Trophy, RotateCcw, LogOut, Shield } from 'lucide-react';

interface GameOverModalProps {
  winner: Player | null;
  myPlayerId: string | null;
  onPlayAgain: () => void;
  onLeaveRoom: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  winner,
  myPlayerId,
  onPlayAgain,
  onLeaveRoom,
}) => {
  useEffect(() => {
    if (winner) {
      try {
        confetti({
          particleCount: 90,
          spread: 80,
          origin: { y: 0.6 },
        });
      } catch {
        // Ignore confetti error
      }
    }
  }, [winner]);

  if (!winner) return null;

  const isMe = winner.id === myPlayerId;
  const isMyTeam = winner.color === (sessionStorage.getItem('seq_player_color') || '');

  const colorClasses: Record<TeamColor, string> = {
    blue: 'text-cyan-200 bg-blue-500/20 border-blue-400/40 shadow-[0_0_15px_rgba(59,130,246,0.25)]',
    green: 'text-emerald-200 bg-emerald-500/20 border-emerald-400/40 shadow-[0_0_15px_rgba(16,185,129,0.25)]',
    red: 'text-rose-200 bg-rose-500/20 border-rose-400/40 shadow-[0_0_15px_rgba(244,63,94,0.25)]',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div
        className="bg-slate-900/95 backdrop-blur-2xl rounded-3xl shadow-2xl max-w-sm w-full p-6 sm:p-7 text-center border border-white/10 text-slate-200"
        id="game-over-modal"
      >
        {/* Trophy Icon */}
        <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.3)] animate-bounce">
          <Trophy className="w-8 h-8 fill-amber-400/30" />
        </div>

        <h2 className="text-2xl font-black tracking-tight text-white">
          {isMe ? 'You Won!' : winner.teamName ? `${winner.teamName} Victory!` : 'Victory!'}
        </h2>

        <p className="text-slate-400 text-xs mt-1 mb-4">
          Achieved the required Sequence lines
        </p>

        {/* Winner Showcase */}
        <div
          className={`p-3 rounded-2xl border mb-6 flex items-center justify-center gap-3 backdrop-blur-md ${
            colorClasses[winner.color]
          }`}
        >
          <PlayerAvatar avatar={winner.avatar} color={winner.color} size="md" />
          <div className="text-left">
            <div className="font-bold text-sm text-white">{winner.name}</div>
            <div className="text-xs opacity-90">
              {winner.teamName ? `${winner.teamName} Champions` : 'Match Champion'}
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 transition-transform active:scale-98 cursor-pointer"
            id="btn-play-again"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again (Rematch)</span>
          </button>

          <button
            type="button"
            onClick={onLeaveRoom}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white font-medium rounded-xl transition-colors cursor-pointer text-xs backdrop-blur-xs"
            id="btn-game-over-leave"
          >
            <LogOut className="w-4 h-4" />
            <span>Leave to Lobby</span>
          </button>
        </div>
      </div>
    </div>
  );
};
