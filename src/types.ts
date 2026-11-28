export type Suit = 'spades' | 'diamonds' | 'clubs' | 'hearts';

export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  id: string;
  rank: Rank;
  suit: Suit;
  isTwoEyedJack?: boolean; // Jack of Clubs & Diamonds (wild placement)
  isOneEyedJack?: boolean; // Jack of Spades & Hearts (removal)
}

export type TeamColor = 'blue' | 'green' | 'red';

export type GameMode =
  | '2p'
  | '3p'
  | '4p_2t'
  | '6p_2t'
  | '6p_3t';

export interface Player {
  id: string;
  name: string;
  avatar: string;
  color: TeamColor;
  isConnected?: boolean;
  isHost?: boolean;
  hand: Card[];
  handCount?: number;
  sequencesCount: number;
  teamName?: string;
  seatIndex?: number;
}

export interface BoardCell {
  row: number;
  col: number;
  card: {
    rank: Rank;
    suit: Suit;
  } | null; // null for corner free spaces
  isCorner: boolean;
  chip: TeamColor | null;
  sequenceIds: string[]; // IDs of completed sequences this chip belongs to
}

export interface SequenceLine {
  id: string;
  color: TeamColor;
  cells: [number, number][]; // Coordinates of the 5 cells
  direction: 'horizontal' | 'vertical' | 'diag-down' | 'diag-up';
}

export type RoomStatus = 'lobby' | 'playing' | 'game_over';

export interface RoomState {
  roomId: string;
  version?: number;
  status: RoomStatus;
  gameMode: GameMode;
  targetPlayers: 2 | 3 | 4 | 6;
  sequencesToWin: number;
  players: Player[];
  currentPlayerIndex: number;
  board: BoardCell[][];
  drawDeckCount: number;
  discardTopCard: Card | null;
  sequences: SequenceLine[];
  winner: Player | null;
  winningTeam?: TeamColor | null;
  lastMove: {
    row: number;
    col: number;
    actionType: 'place' | 'remove';
  } | null;
  logs: MoveLog[];
  myPlayerId?: string;
}

export interface MoveLog {
  id: string;
  text: string;
  type: 'play' | 'remove' | 'sequence' | 'dead_card' | 'win' | 'info' | 'chat';
  timestamp: number;
  playerColor?: TeamColor;
}

export interface ValidTarget {
  row: number;
  col: number;
  actionType: 'place' | 'remove';
}

export interface MoveAction {
  playerIndex: number;
  card: Card;
  targetRow: number;
  targetCol: number;
  actionType: 'place' | 'remove';
}
