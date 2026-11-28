import React, { useRef } from 'react';
import { BoardCell, SequenceLine, TeamColor } from '../types';
import { BoardCellView } from './BoardCellView';
import { ValidTarget } from '../utils/gameLogic';

interface BoardProps {
  board: BoardCell[][];
  validTargets: ValidTarget[];
  currentPlayerColor: TeamColor;
  onCellClick: (row: number, col: number) => void;
  sequences: SequenceLine[];
  lastMove: { row: number; col: number; actionType: 'place' | 'remove' } | null;
}

export const Board: React.FC<BoardProps> = ({
  board,
  validTargets,
  currentPlayerColor,
  onCellClick,
  sequences,
  lastMove,
}) => {
  const boardRef = useRef<HTMLDivElement>(null);

  // Helper map for O(1) target checking
  const validTargetMap = new Map<string, 'place' | 'remove'>();
  for (const t of validTargets) {
    validTargetMap.set(`${t.row},${t.col}`, t.actionType);
  }

  const sequenceLineColors: Record<TeamColor, string> = {
    blue: '#38bdf8',
    green: '#34d399',
    red: '#fb7185',
  };

  return (
    <div
      ref={boardRef}
      className="relative w-full max-w-[min(560px,calc(100vh-90px))] aspect-square mx-auto bg-white/5 backdrop-blur-md rounded-3xl p-1.5 sm:p-2.5 shadow-2xl border border-white/10"
      id="sequence-game-board"
    >
      {/* 10x10 Grid */}
      <div className="grid grid-cols-10 grid-rows-10 gap-0.5 sm:gap-1 w-full h-full">
        {board.map((row, r) =>
          row.map((cell, c) => {
            const targetAction = validTargetMap.get(`${r},${c}`);
            const isValid = targetAction !== undefined;
            const isLast = lastMove ? lastMove.row === r && lastMove.col === c : false;

            return (
              <BoardCellView
                key={`${r}-${c}`}
                cell={cell}
                isValidTarget={isValid}
                targetAction={targetAction}
                currentPlayerColor={currentPlayerColor}
                isLastPlayed={isLast}
                onClick={() => onCellClick(r, c)}
              />
            );
          })
        )}
      </div>

      {/* SVG Overlay for Completed Sequence Indicator Lines */}
      <svg
        className="absolute inset-1.5 sm:inset-2.5 pointer-events-none w-[calc(100%-12px)] h-[calc(100%-12px)] sm:w-[calc(100%-20px)] sm:h-[calc(100%-20px)]"
        viewBox="0 0 1000 1000"
      >
        <defs>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>
        {sequences.map((seq) => {
          const first = seq.cells[0];
          const last = seq.cells[seq.cells.length - 1];

          // Center coordinate for cell (col, row):
          // Each cell width is 100, center is col*100 + 50
          const x1 = first[1] * 100 + 50;
          const y1 = first[0] * 100 + 50;
          const x2 = last[1] * 100 + 50;
          const y2 = last[0] * 100 + 50;

          const color = sequenceLineColors[seq.color];

          return (
            <g key={seq.id}>
              {/* Outer Glow */}
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={color}
                strokeWidth="18"
                strokeLinecap="round"
                opacity="0.35"
                filter="url(#glow)"
              />
              {/* Core Line */}
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#fbbf24" // Amber/golden highlight
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray="8 6"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
};
