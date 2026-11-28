import React from 'react';
import { motion } from 'motion/react';
import { BoardCell, TeamColor } from '../types';
import { getSuitColor, getSuitSymbol } from '../utils/sequenceBoard';
import { Lock, Sparkles, X } from 'lucide-react';

interface BoardCellViewProps {
  cell: BoardCell;
  isValidTarget: boolean;
  targetAction?: 'place' | 'remove';
  currentPlayerColor: TeamColor;
  onClick: () => void;
  isLastPlayed?: boolean;
}

export const BoardCellView: React.FC<BoardCellViewProps> = ({
  cell,
  isValidTarget,
  targetAction,
  currentPlayerColor,
  onClick,
  isLastPlayed = false,
}) => {
  const isCorner = cell.isCorner;
  const isLockedInSequence = cell.sequenceIds.length > 0;
  const card = cell.card;

  const suitColor = card ? getSuitColor(card.suit) : 'black';
  const suitSymbol = card ? getSuitSymbol(card.suit) : '';

  // Team chip gradient styling with glowing frosted shadows
  const chipStyles: Record<TeamColor, string> = {
    blue: 'from-blue-500 via-indigo-600 to-blue-600 text-white shadow-[0_0_14px_rgba(59,130,246,0.6)] border-white/40',
    green: 'from-emerald-500 via-teal-600 to-emerald-600 text-white shadow-[0_0_14px_rgba(16,185,129,0.6)] border-white/40',
    red: 'from-rose-500 via-red-600 to-rose-600 text-white shadow-[0_0_14px_rgba(244,63,94,0.6)] border-white/40',
  };

  const highlightBorderColor: Record<TeamColor, string> = {
    blue: 'border-blue-400/80 bg-blue-500/20 ring-2 ring-blue-400/50 shadow-lg shadow-blue-500/20',
    green: 'border-emerald-400/80 bg-emerald-500/20 ring-2 ring-emerald-400/50 shadow-lg shadow-emerald-500/20',
    red: 'border-rose-400/80 bg-rose-500/20 ring-2 ring-rose-400/50 shadow-lg shadow-rose-500/20',
  };

  return (
    <motion.div
      whileHover={isValidTarget ? { scale: 1.08 } : undefined}
      whileTap={isValidTarget ? { scale: 0.95 } : undefined}
      onClick={onClick}
      id={`board-cell-${cell.row}-${cell.col}`}
      className={`
        relative aspect-square rounded-md sm:rounded-lg border select-none transition-all duration-150 flex flex-col items-center justify-center p-0.5 sm:p-1 backdrop-blur-xs
        ${
          isCorner
            ? 'bg-slate-800/50 border-dashed border-white/20 text-amber-300 shadow-inner'
            : 'bg-white/5 border-white/10 text-slate-100 hover:border-white/25 hover:bg-white/10'
        }
        ${
          isValidTarget
            ? targetAction === 'remove'
              ? 'border-rose-500 bg-rose-500/25 ring-2 ring-rose-400/80 cursor-pointer shadow-lg shadow-rose-500/30 animate-pulse'
              : `${highlightBorderColor[currentPlayerColor]} cursor-pointer`
            : ''
        }
        ${isLastPlayed ? 'ring-2 ring-cyan-400 ring-offset-1 ring-offset-slate-950' : ''}
      `}
    >
      {/* Corner Graphic */}
      {isCorner ? (
        <div className="flex flex-col items-center justify-center w-full h-full">
          <Sparkles className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-amber-400 fill-amber-400/30" />
          <span className="text-[8px] sm:text-[10px] font-bold tracking-wider uppercase text-amber-300/90 mt-0.5">
            Free
          </span>
        </div>
      ) : (
        /* Regular Card Label */
        <div className="flex flex-col items-center justify-center leading-none pointer-events-none">
          <span
            className={`font-semibold tracking-tight text-[11px] sm:text-xs md:text-sm ${
              suitColor === 'red' ? 'text-rose-400' : 'text-slate-100'
            }`}
          >
            {card?.rank}
          </span>
          <span
            className={`text-xs sm:text-sm md:text-base leading-none mt-0.5 ${
              suitColor === 'red' ? 'text-rose-400' : 'text-slate-100'
            }`}
          >
            {suitSymbol}
          </span>
        </div>
      )}

      {/* Placed Chip with spring animation */}
      {cell.chip && (
        <motion.div
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 450, damping: 25 }}
          className={`
            absolute inset-1 sm:inset-1.5 rounded-full bg-gradient-to-b flex items-center justify-center border-2
            ${chipStyles[cell.chip]}
            ${
              isLockedInSequence
                ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.8)]'
                : ''
            }
          `}
        >
          {/* Subtle 3D glossy highlight */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-white/20 to-white/40 pointer-events-none" />

          {/* Locked in Sequence Badge */}
          {isLockedInSequence && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="z-10 bg-amber-400 text-slate-950 rounded-full p-0.5 shadow-sm"
              title="Protected in a completed sequence"
            >
              <Lock className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[2.5]" />
            </motion.div>
          )}
        </motion.div>
      )}

      {/* Target Action Overlay when cell is valid move */}
      {isValidTarget && (
        <div className="absolute inset-0 rounded-md sm:rounded-lg pointer-events-none flex items-center justify-center">
          {targetAction === 'remove' ? (
            <div className="bg-rose-500 text-white rounded-full p-1 shadow-lg shadow-rose-500/50 animate-bounce">
              <X className="w-3 h-3 sm:w-4 sm:h-4 stroke-[3]" />
            </div>
          ) : (
            !cell.chip && (
              <span
                className={`w-3 h-3 sm:w-4 sm:h-4 rounded-full border-2 border-dashed animate-spin ${
                  currentPlayerColor === 'blue'
                    ? 'border-cyan-300'
                    : currentPlayerColor === 'green'
                    ? 'border-emerald-300'
                    : 'border-rose-300'
                }`}
              />
            )
          )}
        </div>
      )}
    </motion.div>
  );
};
