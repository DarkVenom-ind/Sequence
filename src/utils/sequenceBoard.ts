import { BoardCell, Rank, Suit } from '../types';

export const RANKS_UP: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Q', 'K', 'A'];
export const RANKS_DOWN: Rank[] = ['A', 'K', 'Q', '10', '9', '8', '7', '6', '5', '4', '3', '2'];

// Generates the 96 board cards along the official Sequence inward spiral
export function generateSpiralCards(): { rank: Rank; suit: Suit }[] {
  const cards: { rank: Rank; suit: Suit }[] = [];

  // Part 1: Spades UP (12) + Diamonds UP (12)
  for (const r of RANKS_UP) cards.push({ rank: r, suit: 'spades' });
  for (const r of RANKS_UP) cards.push({ rank: r, suit: 'diamonds' });

  // Part 2: Clubs UP (12) + Hearts UP (12)
  for (const r of RANKS_UP) cards.push({ rank: r, suit: 'clubs' });
  for (const r of RANKS_UP) cards.push({ rank: r, suit: 'hearts' });

  // Part 3: Spades DOWN (12) + Diamonds DOWN (12)
  for (const r of RANKS_DOWN) cards.push({ rank: r, suit: 'spades' });
  for (const r of RANKS_DOWN) cards.push({ rank: r, suit: 'diamonds' });

  // Part 4: Clubs DOWN (12) + Hearts DOWN (12)
  for (const r of RANKS_DOWN) cards.push({ rank: r, suit: 'clubs' });
  for (const r of RANKS_DOWN) cards.push({ rank: r, suit: 'hearts' });

  return cards; // 96 cards
}

// Generate the coordinate path of the clockwise inward spiral
export function generateSpiralCoordinates(): [number, number][] {
  const path: [number, number][] = [];

  // Ring 0: Outer perimeter (excluding 4 corners)
  for (let c = 8; c >= 1; c--) path.push([9, c]);
  for (let r = 8; r >= 1; r--) path.push([r, 0]);
  for (let c = 1; c <= 8; c++) path.push([0, c]);
  for (let r = 1; r <= 8; r++) path.push([r, 9]);

  // Ring 1: 8x8 perimeter (rows 1..8, cols 1..8)
  for (let c = 8; c >= 1; c--) path.push([8, c]);
  for (let r = 7; r >= 1; r--) path.push([r, 1]);
  for (let c = 2; c <= 8; c++) path.push([1, c]);
  for (let r = 2; r <= 7; r++) path.push([r, 8]);

  // Ring 2: 6x6 perimeter (rows 2..7, cols 2..7)
  for (let c = 7; c >= 2; c--) path.push([7, c]);
  for (let r = 6; r >= 2; r--) path.push([r, 2]);
  for (let c = 3; c <= 7; c++) path.push([2, c]);
  for (let r = 3; r <= 6; r++) path.push([r, 7]);

  // Ring 3: 4x4 perimeter (rows 3..6, cols 3..6)
  for (let c = 6; c >= 3; c--) path.push([6, c]);
  for (let r = 5; r >= 3; r--) path.push([r, 3]);
  for (let c = 4; c <= 6; c++) path.push([3, c]);
  for (let r = 4; r <= 5; r++) path.push([r, 6]);

  // Ring 4: 2x2 center (rows 4..5, cols 4..5)
  path.push([5, 5]);
  path.push([5, 4]);
  path.push([4, 4]);
  path.push([4, 5]); // Ends at top-right center with 2 of Hearts

  return path; // Exactly 96 coordinates
}

export function isCornerSpace(row: number, col: number): boolean {
  return (row === 0 && col === 0) ||
         (row === 0 && col === 9) ||
         (row === 9 && col === 0) ||
         (row === 9 && col === 9);
}

export function createInitialBoard(): BoardCell[][] {
  const board: BoardCell[][] = [];
  const spiralCards = generateSpiralCards();
  const spiralCoords = generateSpiralCoordinates();

  // Create empty 10x10 matrix
  for (let r = 0; r < 10; r++) {
    const row: BoardCell[] = [];
    for (let c = 0; c < 10; c++) {
      const isCorner = isCornerSpace(r, c);
      row.push({
        row: r,
        col: c,
        card: null,
        isCorner,
        chip: null,
        sequenceIds: [],
      });
    }
    board.push(row);
  }

  // Populate cards along the spiral
  for (let i = 0; i < spiralCoords.length; i++) {
    const [r, c] = spiralCoords[i];
    board[r][c].card = { ...spiralCards[i] };
  }

  return board;
}

export function getSuitSymbol(suit: Suit): string {
  switch (suit) {
    case 'spades': return '♠';
    case 'hearts': return '♥';
    case 'diamonds': return '♦';
    case 'clubs': return '♣';
  }
}

export function getSuitColor(suit: Suit): 'red' | 'black' {
  return suit === 'hearts' || suit === 'diamonds' ? 'red' : 'black';
}

export function formatCardLabel(rank: Rank, suit: Suit): string {
  return `${rank}${getSuitSymbol(suit)}`;
}
