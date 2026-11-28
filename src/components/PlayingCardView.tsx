import React from 'react';
import { motion } from 'motion/react';
import { Card } from '../types';
import { getSuitColor, getSuitSymbol } from '../utils/sequenceBoard';

interface PlayingCardViewProps {
  card: Card;
  isSelected?: boolean;
  isDead?: boolean;
  isPlayable?: boolean;
  onClick?: () => void;
  onSwapDead?: () => void;
  size?: 'sm' | 'md' | 'lg' | 'responsive';
  disabled?: boolean;
}

export const PlayingCardView: React.FC<PlayingCardViewProps> = ({
  card,
  isSelected = false,
  isDead = false,
  isPlayable = true,
  onClick,
  onSwapDead,
  size = 'md',
  disabled = false,
}) => {
  const isRed = getSuitColor(card.suit) === 'red';
  const symbol = getSuitSymbol(card.suit);

  const sizeClasses = {
    sm: 'w-14 h-20 text-xs p-1.5',
    md: 'w-20 h-28 sm:w-22 sm:h-34 text-sm p-2.5',
    lg: 'w-24 h-36 text-base p-3',
    responsive: 'w-full min-w-[70px] max-w-[96px] aspect-[5/7] text-xs p-2',
  }[size];

  return (
    <motion.div
      layout
      whileHover={!disabled ? { y: -8, scale: 1.04 } : undefined}
      whileTap={!disabled ? { scale: 0.97 } : undefined}
      onClick={!disabled ? onClick : undefined}
      className={`
        relative rounded-2xl border select-none transition-all duration-200 cursor-pointer flex flex-col justify-between backdrop-blur-md
        ${sizeClasses}
        ${
          isSelected
            ? 'border-blue-400 ring-2 ring-blue-400/50 shadow-xl shadow-blue-500/30 -translate-y-3 bg-white/20'
            : 'border-white/15 hover:border-white/35 shadow-lg bg-white/10 hover:bg-white/15'
        }
        ${isDead ? 'opacity-70 border-amber-400/60 bg-amber-500/10' : ''}
        ${disabled ? 'opacity-40 cursor-not-allowed' : ''}
      `}
      id={`card-${card.id}`}
    >
      {/* Top Corner Value */}
      <div className={`flex flex-col items-center leading-none self-start ${isRed ? 'text-rose-400' : 'text-slate-100'}`}>
        <span className="font-bold tracking-tight">{card.rank}</span>
        <span className="text-base sm:text-lg leading-none mt-0.5">{symbol}</span>
      </div>

      {/* Center Graphic */}
      <div className="flex-1 flex flex-col items-center justify-center pointer-events-none">
        {card.rank === 'J' ? (
          card.isTwoEyedJack ? (
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 bg-cyan-500/20 px-1.5 py-0.5 rounded-md border border-cyan-400/40 shadow-xs">
                Wild
              </span>
              <span className="text-[9px] text-cyan-200/70 mt-0.5 font-mono">2 Eyes</span>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded-md border border-amber-400/40 shadow-xs">
                Remove
              </span>
              <span className="text-[9px] text-amber-200/70 mt-0.5 font-mono">1 Eye</span>
            </div>
          )
        ) : (
          <span className={`text-2xl sm:text-3xl opacity-20 ${isRed ? 'text-rose-400' : 'text-slate-100'}`}>
            {symbol}
          </span>
        )}
      </div>

      {/* Bottom Corner (inverted) */}
      <div className={`flex flex-col items-center leading-none self-end rotate-180 ${isRed ? 'text-rose-400' : 'text-slate-100'}`}>
        <span className="font-bold tracking-tight">{card.rank}</span>
        <span className="text-base sm:text-lg leading-none mt-0.5">{symbol}</span>
      </div>

      {/* Dead Card Badge with action */}
      {isDead && (
        <div className="absolute inset-x-0 -bottom-3 flex justify-center z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSwapDead?.();
            }}
            className="px-2.5 py-0.5 text-[10px] font-bold bg-amber-500/90 hover:bg-amber-500 text-white rounded-full shadow-lg shadow-amber-500/30 border border-amber-300/40 transition-transform active:scale-95 whitespace-nowrap cursor-pointer backdrop-blur-sm"
            title="Both board spaces are filled! Click to swap for a fresh card."
          >
            Swap Dead Card ↺
          </button>
        </div>
      )}

      {/* Playable indicator dot */}
      {!isDead && isPlayable && isSelected && (
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-cyan-400 rounded-full ring-2 ring-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.8)] animate-pulse" />
      )}
    </motion.div>
  );
};
