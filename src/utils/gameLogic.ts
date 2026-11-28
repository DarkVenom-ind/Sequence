import { BoardCell, Card, SequenceLine, TeamColor } from '../types';

export interface ValidTarget {
  row: number;
  col: number;
  actionType: 'place' | 'remove';
}

// Get all valid targets on the board for a given card played by a specific player
export function getValidTargetsForCard(
  card: Card,
  board: BoardCell[][],
  playerColor: TeamColor
): ValidTarget[] {
  const targets: ValidTarget[] = [];

  // Two-Eyed Jack (Wild: place anywhere open)
  if (card.isTwoEyedJack) {
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        const cell = board[r][c];
        if (!cell.isCorner && cell.chip === null) {
          targets.push({ row: r, col: c, actionType: 'place' });
        }
      }
    }
    return targets;
  }

  // One-Eyed Jack (Anti-wild: remove opponent's unlocked chip)
  if (card.isOneEyedJack) {
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        const cell = board[r][c];
        // Must be an opponent's chip, not a corner, and not locked in a completed sequence
        if (
          !cell.isCorner &&
          cell.chip !== null &&
          cell.chip !== playerColor &&
          cell.sequenceIds.length === 0
        ) {
          targets.push({ row: r, col: c, actionType: 'remove' });
        }
      }
    }
    return targets;
  }

  // Regular card: place on matching open space
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      const cell = board[r][c];
      if (
        !cell.isCorner &&
        cell.chip === null &&
        cell.card &&
        cell.card.rank === card.rank &&
        cell.card.suit === card.suit
      ) {
        targets.push({ row: r, col: c, actionType: 'place' });
      }
    }
  }

  return targets;
}

// Direction vectors for checking sequences
const DIRECTIONS: {
  dr: number;
  dc: number;
  name: 'horizontal' | 'vertical' | 'diag-down' | 'diag-up';
}[] = [
  { dr: 0, dc: 1, name: 'horizontal' },
  { dr: 1, dc: 0, name: 'vertical' },
  { dr: 1, dc: 1, name: 'diag-down' },
  { dr: -1, dc: 1, name: 'diag-up' },
];

/**
 * Checks the entire board for newly completed sequences for a given team.
 * Follows official rules:
 * - 5 in a row of the player's color or corner (corners count for any team).
 * - Must include at least 1 actual chip of playerColor.
 * - Two sequences may intersect sharing at most 1 chip.
 * - A 6-in-a-row only counts as 1 sequence. 9-in-a-row can count as 2 sequences sharing the 5th chip.
 */
export function checkAndLockNewSequences(
  board: BoardCell[][],
  playerColor: TeamColor,
  existingSequences: SequenceLine[]
): {
  updatedBoard: BoardCell[][];
  newSequences: SequenceLine[];
} {
  // Clone board to avoid direct mutation
  const updatedBoard: BoardCell[][] = board.map(row =>
    row.map(cell => ({ ...cell, sequenceIds: [...cell.sequenceIds] }))
  );

  const newSequences: SequenceLine[] = [];
  const allSequences = [...existingSequences];

  // Helper to check if a specific 5-cell span is already recorded
  const isSequenceRecorded = (cells: [number, number][]): boolean => {
    return allSequences.some(seq => {
      if (seq.color !== playerColor) return false;
      const setA = new Set(cells.map(([r, c]) => `${r},${c}`));
      const setB = new Set(seq.cells.map(([r, c]) => `${r},${c}`));
      if (setA.size !== setB.size) return false;
      for (const item of setA) {
        if (!setB.has(item)) return false;
      }
      return true;
    });
  };

  // Helper to check sharing rule:
  // Two sequences of the same team can share AT MOST ONE common non-corner chip.
  const canFormSequenceWithSharing = (candidateCells: [number, number][]): boolean => {
    for (const seq of allSequences) {
      if (seq.color !== playerColor) continue;

      let sharedNonCornerChips = 0;
      for (const [r, c] of candidateCells) {
        const cell = updatedBoard[r][c];
        if (cell.isCorner) continue;
        if (seq.cells.some(([sr, sc]) => sr === r && sc === c)) {
          sharedNonCornerChips++;
        }
      }

      // If they share more than 1 chip, this candidate is invalid (e.g. 6-in-a-row overlap)
      if (sharedNonCornerChips > 1) {
        return false;
      }
    }
    return true;
  };

  // Search all possible 5-cell lines on the 10x10 board
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      for (const { dr, dc, name } of DIRECTIONS) {
        const endR = r + 4 * dr;
        const endC = c + 4 * dc;

        if (endR < 0 || endR >= 10 || endC < 0 || endC >= 10) {
          continue;
        }

        const candidateCells: [number, number][] = [];
        let valid = true;
        let nonCornerCount = 0;

        for (let step = 0; step < 5; step++) {
          const cr = r + step * dr;
          const cc = c + step * dc;
          const cell = updatedBoard[cr][cc];

          if (cell.isCorner) {
            candidateCells.push([cr, cc]);
          } else if (cell.chip === playerColor) {
            candidateCells.push([cr, cc]);
            nonCornerCount++;
          } else {
            valid = false;
            break;
          }
        }

        if (!valid || nonCornerCount === 0) {
          continue;
        }

        // Check if already registered
        if (isSequenceRecorded(candidateCells)) {
          continue;
        }

        // Check intersection sharing constraint (max 1 chip shared with any existing sequence)
        if (!canFormSequenceWithSharing(candidateCells)) {
          continue;
        }

        // Valid new sequence!
        const sequenceId = `seq_${playerColor}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const line: SequenceLine = {
          id: sequenceId,
          color: playerColor,
          cells: candidateCells,
          direction: name,
        };

        allSequences.push(line);
        newSequences.push(line);

        // Mark locked cells on the board
        for (const [cr, cc] of candidateCells) {
          if (!updatedBoard[cr][cc].sequenceIds.includes(sequenceId)) {
            updatedBoard[cr][cc].sequenceIds.push(sequenceId);
          }
        }
      }
    }
  }

  return { updatedBoard, newSequences };
}

// Checks if the player has won the game
export function checkWinCondition(
  playerSequencesCount: number,
  sequencesToWin: number
): boolean {
  return playerSequencesCount >= sequencesToWin;
}
