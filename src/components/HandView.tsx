import React from 'react';
import { Card, Player, BoardCell } from '../types';
import { PlayingCardView } from './PlayingCardView';
import { PlayerAvatar } from './PlayerAvatar';
import { isDeadCard } from '../utils/deck';
import { Layers, RotateCcw, Sparkles, AlertCircle, Shield } from 'lucide-react';

interface HandViewProps {
  player: Player;
  selectedCardId: string | null;
  onSelectCard: (card: Card) => void;
  onSwapDeadCard: (card: Card) => void;
  board: BoardCell[][];
  deckCount: number;
  discardTopCard: Card | null;
  isCurrentTurn: boolean;
  isDesktopSidebar?: boolean;
  turnStatusSlot?: React.ReactNode;
  opponentsSlot?: React.ReactNode;
}

export const HandView: React.FC<HandViewProps> = ({
  player,
  selectedCardId,
  onSelectCard,
  onSwapDeadCard,
  board,
  deckCount,
  discardTopCard,
  isCurrentTurn,
  isDesktopSidebar = false,
  turnStatusSlot,
  opponentsSlot,
}) => {
  const selectedCard = player.hand.find((c) => c.id === selectedCardId);

  // DESKTOP SIDEBAR VIEW
  if (isDesktopSidebar) {
    return (
      <div
        className="w-full bg-slate-900/85 backdrop-blur-2xl border border-white/10 rounded-3xl p-3 sm:p-4 shadow-2xl flex flex-col gap-2.5"
        id="desktop-hand-sidebar"
      >
        {/* Turn & Status Indicator (Relocated from above board) */}
        {turnStatusSlot}

        {/* Opponents Preview Card (Relocated from above board) */}
        {opponentsSlot}

        {/* Deck & Discard Overview Bar */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Layers className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-[11px]">Draw Deck</span>
            </div>
            <strong className="font-mono text-white text-sm">{deckCount}</strong>
          </div>

          <div className="p-2 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-300">
              <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-[11px]">Discard</span>
            </div>
            {discardTopCard ? (
              <span className="font-mono font-bold text-xs text-cyan-300">
                {discardTopCard.rank}
                {discardTopCard.suit === 'hearts'
                  ? '♥'
                  : discardTopCard.suit === 'diamonds'
                  ? '♦'
                  : discardTopCard.suit === 'clubs'
                  ? '♣'
                  : '♠'}
              </span>
            ) : (
              <span className="text-[11px] text-slate-500 italic">Empty</span>
            )}
          </div>
        </div>

        {/* Selected Card Hint Box */}
        {selectedCard && isCurrentTurn && (
          <div className="p-2 rounded-xl bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs shadow-xs flex flex-col gap-0.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-cyan-300">
                Selected: {selectedCard.rank}
                {selectedCard.suit === 'hearts'
                  ? '♥'
                  : selectedCard.suit === 'diamonds'
                  ? '♦'
                  : selectedCard.suit === 'clubs'
                  ? '♣'
                  : '♠'}
              </span>
              <span className="text-[10px] text-cyan-300/80">Click board to play</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-tight">
              {selectedCard.isTwoEyedJack
                ? 'Two-Eyed Jack (Wild): Click any unoccupied board space!'
                : selectedCard.isOneEyedJack
                ? "One-Eyed Jack: Click an opponent's chip to remove it!"
                : 'Click an illuminated matching board tile to place your chip.'}
            </p>
          </div>
        )}

        {/* Hand Cards Header */}
        <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-400">
          <div className="flex items-center gap-1.5">
            <PlayerAvatar avatar={player.avatar} color={player.color} size="xs" />
            <span className="uppercase tracking-wider text-[11px] text-slate-200 font-bold">
              Your Playable Cards
            </span>
          </div>
          <span className="font-mono text-[11px] text-cyan-300 font-bold">{player.hand.length} Cards</span>
        </div>

        {/* Desktop Cards Grid: 4 columns so all up to 7 cards fit cleanly without scrolling */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 justify-items-center p-2 rounded-2xl bg-white/2 border border-white/5">
          {player.hand.map((card) => {
            const isDead = isDeadCard(card, board);
            const isSelected = card.id === selectedCardId;

            return (
              <PlayingCardView
                key={card.id}
                card={card}
                isSelected={isSelected}
                isDead={isDead}
                onClick={() => onSelectCard(card)}
                onSwapDead={() => onSwapDeadCard(card)}
                size="responsive"
                disabled={!isCurrentTurn}
              />
            );
          })}
        </div>
      </div>
    );
  }

  // MOBILE / BOTTOM VIEW
  return (
    <div
      className="w-full max-w-4xl mx-auto bg-white/5 backdrop-blur-xl border border-white/10 rounded-[28px] sm:rounded-[32px] p-3 sm:p-4 shadow-2xl"
      id="player-hand-container"
    >
      {/* Top Banner & Deck Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1">
        <div className="flex items-center gap-2">
          <PlayerAvatar avatar={player.avatar} color={player.color} size="xs" />
          <span className="text-sm font-bold tracking-wide text-slate-200">
            {player.name}&apos;s Hand
          </span>
          <span className="text-xs text-slate-400 font-mono">
            ({player.hand.length} cards)
          </span>
        </div>

        {/* Deck & Discard Mini Status */}
        <div className="flex items-center gap-2.5 text-xs text-slate-300">
          <div className="flex items-center gap-1.5 bg-white/5 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 shadow-xs">
            <Layers className="w-3.5 h-3.5 text-blue-400" />
            <span>
              Deck: <strong className="font-mono text-white ml-1">{deckCount}</strong>
            </span>
          </div>
          {discardTopCard && (
            <div className="flex items-center gap-1.5 bg-white/5 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 shadow-xs">
              <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
              <span>
                Discard:{' '}
                <strong className="font-mono text-white ml-1">
                  {discardTopCard.rank}
                  {discardTopCard.suit[0].toUpperCase()}
                </strong>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Selected Card Helper Hint Banner */}
      {selectedCard && isCurrentTurn && (
        <div className="mb-2 px-3 py-1.5 rounded-xl text-xs flex items-center justify-between transition-colors bg-blue-500/10 backdrop-blur-md border border-blue-500/25 text-blue-200 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="font-bold text-cyan-300">
              Selected: {selectedCard.rank}
              {selectedCard.suit === 'hearts'
                ? '♥'
                : selectedCard.suit === 'diamonds'
                ? '♦'
                : selectedCard.suit === 'clubs'
                ? '♣'
                : '♠'}
            </span>
            <span className="text-slate-500">•</span>
            <span className="truncate max-w-[200px] sm:max-w-none">
              {selectedCard.isTwoEyedJack
                ? 'Two-Eyed Jack (Wild): Click any open space!'
                : selectedCard.isOneEyedJack
                ? "One-Eyed Jack: Click an opponent's chip to remove!"
                : 'Click an available matching space on the board.'}
            </span>
          </div>
          <span className="text-[10px] text-cyan-300/80 font-medium hidden sm:inline">
            Click another to switch
          </span>
        </div>
      )}

      {/* Horizontal Cards List */}
      <div className="flex items-end justify-center gap-2 sm:gap-3 overflow-x-auto py-2 px-1">
        {player.hand.map((card) => {
          const isDead = isDeadCard(card, board);
          const isSelected = card.id === selectedCardId;

          return (
            <PlayingCardView
              key={card.id}
              card={card}
              isSelected={isSelected}
              isDead={isDead}
              onClick={() => onSelectCard(card)}
              onSwapDead={() => onSwapDeadCard(card)}
              disabled={!isCurrentTurn}
            />
          );
        })}
      </div>
    </div>
  );
};
