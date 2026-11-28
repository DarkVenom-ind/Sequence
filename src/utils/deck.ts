import { Card, Rank, Suit, BoardCell } from '../types';

export const ALL_SUITS: Suit[] = ['spades', 'diamonds', 'clubs', 'hearts'];
export const ALL_RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

// Jack of Clubs (♣) and Jack of Diamonds (♦) have 2 eyes visible (Wild)
// Jack of Spades (♠) and Jack of Hearts (♥) have 1 eye visible in profile (Anti-wild / Remove)
export function isTwoEyedJack(rank: Rank, suit: Suit): boolean {
  return rank === 'J' && (suit === 'clubs' || suit === 'diamonds');
}

export function isOneEyedJack(rank: Rank, suit: Suit): boolean {
  return rank === 'J' && (suit === 'spades' || suit === 'hearts');
}

// Create a double standard deck (104 cards total: 2 decks of 52)
export function createDeck(): Card[] {
  const deck: Card[] = [];
  let cardId = 1;

  for (let deckNum = 1; deckNum <= 2; deckNum++) {
    for (const suit of ALL_SUITS) {
      for (const rank of ALL_RANKS) {
        deck.push({
          id: `card_${cardId++}_${rank}_${suit}`,
          rank,
          suit,
          isTwoEyedJack: isTwoEyedJack(rank, suit),
          isOneEyedJack: isOneEyedJack(rank, suit),
        });
      }
    }
  }

  return shuffleDeck(deck);
}

// Fisher-Yates shuffle
export function shuffleDeck(cards: Card[]): Card[] {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Hand size by player count (official Sequence rules)
export function getInitialHandSize(playerCount: number): number {
  switch (playerCount) {
    case 2:
      return 7;
    case 3:
      return 6;
    case 4:
      return 6;
    case 6:
      return 5;
    default:
      return 5;
  }
}

// Checks if a card is a "Dead Card":
// Neither space on the board for this card is open (both are occupied by chips)
// Note: Jacks are never dead cards because 2-eyed jack works anywhere open,
// and 1-eyed jack works on any unlocked opponent chip.
export function isDeadCard(card: Card, board: BoardCell[][]): boolean {
  if (card.rank === 'J') {
    return false;
  }

  let matchingSpaces = 0;
  let occupiedMatchingSpaces = 0;

  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      const cell = board[r][c];
      if (cell.card && cell.card.rank === card.rank && cell.card.suit === card.suit) {
        matchingSpaces++;
        if (cell.chip !== null) {
          occupiedMatchingSpaces++;
        }
      }
    }
  }

  // If all matching spaces (normally 2) are occupied, the card is dead
  return matchingSpaces > 0 && occupiedMatchingSpaces === matchingSpaces;
}
