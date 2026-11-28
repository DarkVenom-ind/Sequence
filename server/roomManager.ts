import fs from 'fs';
import path from 'path';
import {
  BoardCell,
  Card,
  GameMode,
  MoveLog,
  Player,
  RoomState,
  SequenceLine,
  TeamColor,
} from '../src/types';
import {
  createDeck,
  getInitialHandSize,
  isDeadCard,
  shuffleDeck,
} from '../src/utils/deck';
import { createInitialBoard } from '../src/utils/sequenceBoard';
import {
  checkAndLockNewSequences,
  checkWinCondition,
  getValidTargetsForCard,
} from '../src/utils/gameLogic';

export interface GameModeConfig {
  targetPlayers: 2 | 3 | 4 | 6;
  sequencesToWin: number;
  playerTurnColors: TeamColor[];
  label: string;
  isTeamPlay: boolean;
}

export const GAME_MODE_CONFIGS: Record<GameMode, GameModeConfig> = {
  '2p': {
    targetPlayers: 2,
    sequencesToWin: 2,
    playerTurnColors: ['blue', 'green'],
    label: '2 Players (1 vs 1)',
    isTeamPlay: false,
  },
  '3p': {
    targetPlayers: 3,
    sequencesToWin: 1,
    playerTurnColors: ['blue', 'green', 'red'],
    label: '3 Players (Free for All)',
    isTeamPlay: false,
  },
  '4p_2t': {
    targetPlayers: 4,
    sequencesToWin: 2,
    playerTurnColors: ['blue', 'green', 'blue', 'green'],
    label: '4 Players (2 Teams of 2)',
    isTeamPlay: true,
  },
  '6p_2t': {
    targetPlayers: 6,
    sequencesToWin: 2,
    playerTurnColors: ['blue', 'green', 'blue', 'green', 'blue', 'green'],
    label: '6 Players (2 Teams of 3)',
    isTeamPlay: true,
  },
  '6p_3t': {
    targetPlayers: 6,
    sequencesToWin: 1,
    playerTurnColors: ['blue', 'green', 'red', 'blue', 'green', 'red'],
    label: '6 Players (3 Teams of 2)',
    isTeamPlay: true,
  },
};

export interface ServerPlayer extends Player {
  token: string;
  wsId?: string;
  isConnected: boolean;
}

export interface ServerRoom {
  id: string;
  version: number;
  createdAt: number;
  gameMode: GameMode;
  targetPlayers: 2 | 3 | 4 | 6;
  sequencesToWin: number;
  status: 'lobby' | 'playing' | 'game_over';
  players: ServerPlayer[];
  currentPlayerIndex: number;
  board: BoardCell[][];
  drawDeck: Card[];
  discardPile: Card[];
  sequences: SequenceLine[];
  winner: Player | null;
  winningTeam: TeamColor | null;
  lastMove: {
    row: number;
    col: number;
    actionType: 'place' | 'remove';
  } | null;
  logs: MoveLog[];
  listeners: Set<() => void>;
}

const DB_FILE = path.join(process.cwd(), 'rooms_data.json');
const rooms = new Map<string, ServerRoom>();

export function saveRoomsToDisk() {
  try {
    const data: Record<string, any> = {};
    for (const [id, r] of rooms.entries()) {
      const { listeners, ...roomObj } = r;
      data[id] = roomObj;
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save rooms to disk:', err);
  }
}

export function loadRoomsFromDisk() {
  try {
    if (!fs.existsSync(DB_FILE)) return;
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(content);
    for (const id of Object.keys(parsed)) {
      const roomData = parsed[id];
      roomData.listeners = new Set();
      rooms.set(id.toUpperCase(), roomData as ServerRoom);
    }
  } catch (err) {
    console.error('Failed to load rooms from disk:', err);
  }
}

export function normalizeRoomCode(code?: string): string {
  if (!code) return '';
  return code.trim().replace(/[\s\-_]/g, '').toUpperCase();
}

export function notifyRoomChanged(room: ServerRoom) {
  room.version++;
  saveRoomsToDisk();
  room.listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // safe fallback
    }
  });
}

export function subscribeRoomUpdate(roomId: string, listener: () => void): () => void {
  const room = getRoom(roomId);
  if (!room) return () => {};
  room.listeners.add(listener);
  return () => {
    room.listeners.delete(listener);
  };
}

// Generate 6-character room code (avoid confusing chars like 0/O, 1/I)
const ROOM_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export function generateRoomId(): string {
  let id = '';
  for (let i = 0; i < 6; i++) {
    id += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  }
  return rooms.has(id) ? generateRoomId() : id;
}

function generateToken(): string {
  return `t_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function parseGameMode(rawMode?: any): GameMode {
  if (rawMode === '3p' || rawMode === 3) return '3p';
  if (rawMode === '4p_2t' || rawMode === 4) return '4p_2t';
  if (rawMode === '6p_2t') return '6p_2t';
  if (rawMode === '6p_3t' || rawMode === 6) return '6p_3t';
  return '2p';
}

export function createRoom(
  hostName: string,
  rawMode?: GameMode | number,
  avatar?: string,
  customSequencesToWin?: number
): { room: ServerRoom; hostPlayer: ServerPlayer } {
  const roomId = generateRoomId();
  const hostToken = generateToken();
  const hostPlayerId = `p_${Date.now()}_1`;

  const gameMode = parseGameMode(rawMode);
  const config = GAME_MODE_CONFIGS[gameMode];

  const parsedSeq = Number(customSequencesToWin);
  const sequencesToWin =
    parsedSeq >= 1 && parsedSeq <= 5 ? Math.floor(parsedSeq) : config.sequencesToWin;

  const playerInitial = (hostName.trim().charAt(0) || 'P').toUpperCase();

  const hostPlayer: ServerPlayer = {
    id: hostPlayerId,
    token: hostToken,
    name: hostName.trim() || 'Player 1',
    avatar: avatar && avatar.length === 1 ? avatar.toUpperCase() : playerInitial,
    color: config.playerTurnColors[0],
    teamName: `Team ${config.playerTurnColors[0].charAt(0).toUpperCase() + config.playerTurnColors[0].slice(1)}`,
    seatIndex: 0,
    isHost: true,
    isConnected: true,
    hand: [],
    sequencesCount: 0,
  };

  const room: ServerRoom = {
    id: roomId,
    version: 1,
    createdAt: Date.now(),
    gameMode,
    targetPlayers: config.targetPlayers,
    sequencesToWin,
    status: 'lobby',
    players: [hostPlayer],
    currentPlayerIndex: 0,
    board: createInitialBoard(),
    drawDeck: [],
    discardPile: [],
    sequences: [],
    winner: null,
    winningTeam: null,
    lastMove: null,
    listeners: new Set(),
    logs: [
      {
        id: `log_init_${Date.now()}`,
        text: `Room created by ${hostPlayer.name} (${config.label} • ${sequencesToWin} sequence${sequencesToWin > 1 ? 's' : ''} to win). Waiting for players.`,
        type: 'info',
        timestamp: Date.now(),
      },
    ],
  };

  rooms.set(roomId, room);
  saveRoomsToDisk();
  return { room, hostPlayer };
}

export function updateRoomConfig(
  roomId: string,
  playerToken: string,
  newSequencesToWin: number
): { success: boolean; error?: string; room?: ServerRoom } {
  const room = getRoom(roomId);
  if (!room) return { success: false, error: 'Room not found' };
  if (room.status !== 'lobby') {
    return { success: false, error: 'Cannot change settings once the game is in progress.' };
  }
  const player = room.players.find((p) => p.token === playerToken);
  if (!player || !player.isHost) {
    return { success: false, error: 'Only the room admin/host can modify game settings.' };
  }

  const seq = Math.max(1, Math.min(5, Math.floor(Number(newSequencesToWin))));
  room.sequencesToWin = seq;
  room.logs.push({
    id: `log_cfg_${Date.now()}`,
    text: `Admin ${player.name} updated target to ${seq} sequence${seq > 1 ? 's' : ''} to win.`,
    type: 'info',
    timestamp: Date.now(),
  });
  notifyRoomChanged(room);
  return { success: true, room };
}

export function ensureH7PPAR() {
  const code = 'H7PPAR';
  let room = rooms.get(code);
  if (!room) {
    const config = GAME_MODE_CONFIGS['2p'];
    const hostPlayer: ServerPlayer = {
      id: 'p_h7ppar_host',
      token: 't_h7ppar_host',
      name: 'Player 1',
      avatar: 'crown',
      color: 'blue',
      teamName: 'Team Blue',
      seatIndex: 0,
      isHost: true,
      isConnected: true,
      hand: [],
      sequencesCount: 0,
    };
    room = {
      id: code,
      version: 1,
      createdAt: Date.now(),
      gameMode: '2p',
      targetPlayers: 2,
      sequencesToWin: 2,
      status: 'lobby',
      players: [hostPlayer],
      currentPlayerIndex: 0,
      board: createInitialBoard(),
      drawDeck: [],
      discardPile: [],
      sequences: [],
      winner: null,
      winningTeam: null,
      lastMove: null,
      listeners: new Set(),
      logs: [
        {
          id: `log_init_${Date.now()}`,
          text: 'Room H7PPAR is active and waiting for Player 2 to join.',
          type: 'info',
          timestamp: Date.now(),
        },
      ],
    };
    rooms.set(code, room);
    saveRoomsToDisk();
  } else {
    // If room already existed in finished state, reset to lobby
    if (room.status === 'game_over') {
      room.status = 'lobby';
    }
    saveRoomsToDisk();
  }
}

// Initialize rooms from persistent disk
loadRoomsFromDisk();
ensureH7PPAR();

export function getRoom(roomId?: string): ServerRoom | undefined {
  if (!roomId) return undefined;
  const clean = normalizeRoomCode(roomId);
  let room = rooms.get(clean);
  if (room) return room;

  // Fuzzy match to accommodate visual ambiguity (0/O, 1/I/L)
  for (const [id, r] of rooms.entries()) {
    const normId = id.replace(/0/g, 'O').replace(/[1IL]/g, 'I');
    const normSearch = clean.replace(/0/g, 'O').replace(/[1IL]/g, 'I');
    if (normId === normSearch) {
      return r;
    }
  }
  return undefined;
}

export function joinRoom(
  roomId: string,
  playerName: string,
  existingToken?: string,
  avatar?: string
): { success: boolean; room?: ServerRoom; player?: ServerPlayer; error?: string } {
  const room = getRoom(roomId);
  if (!room) {
    return { success: false, error: 'Room not found. Please verify the room code.' };
  }

  // Reconnection check
  if (existingToken) {
    const existingPlayer = room.players.find((p) => p.token === existingToken);
    if (existingPlayer) {
      existingPlayer.isConnected = true;
      if (playerName && playerName.trim()) {
        existingPlayer.name = playerName.trim();
      }
      if (avatar) {
        existingPlayer.avatar = avatar;
      }
      notifyRoomChanged(room);
      return { success: true, room, player: existingPlayer };
    }
  }

  // If host is reconnecting to a restored lobby room
  if (
    room.status === 'lobby' &&
    room.players.length > 0 &&
    (playerName === room.players[0].name || (playerName === 'Player 1' && room.players[0].isHost))
  ) {
    const hostPlayer = room.players[0];
    hostPlayer.isConnected = true;
    if (existingToken) hostPlayer.token = existingToken;
    if (playerName && playerName.trim()) hostPlayer.name = playerName.trim();
    if (avatar) hostPlayer.avatar = avatar;
    notifyRoomChanged(room);
    return { success: true, room, player: hostPlayer };
  }

  // If game is in progress and not an existing player
  if (room.status !== 'lobby') {
    return {
      success: false,
      error: 'Game is already in progress in this room.',
    };
  }

  // Check if room is full
  if (room.players.length >= room.targetPlayers) {
    return { success: false, error: 'Room is already full.' };
  }

  const config = GAME_MODE_CONFIGS[room.gameMode];
  const slotIndex = room.players.length;
  const assignedColor = config.playerTurnColors[slotIndex] || 'blue';
  const newPlayerId = `p_${Date.now()}_${slotIndex + 1}`;
  const newToken = generateToken();

  const playerInitial = (playerName.trim().charAt(0) || 'P').toUpperCase();
  const resolvedAvatar = avatar && avatar.length === 1 ? avatar.toUpperCase() : playerInitial;

  const newPlayer: ServerPlayer = {
    id: newPlayerId,
    token: newToken,
    name: playerName.trim() || `Player ${slotIndex + 1}`,
    avatar: resolvedAvatar,
    color: assignedColor,
    teamName: `Team ${assignedColor.charAt(0).toUpperCase() + assignedColor.slice(1)}`,
    seatIndex: slotIndex,
    isHost: false,
    isConnected: true,
    hand: [],
    sequencesCount: 0,
  };

  room.players.push(newPlayer);
  const teamContext = config.isTeamPlay ? ` (${newPlayer.teamName})` : '';
  room.logs.unshift({
    id: `log_join_${Date.now()}`,
    text: `${newPlayer.name} joined the room${teamContext} as Team ${assignedColor.toUpperCase()}.`,
    type: 'info',
    playerColor: assignedColor,
    timestamp: Date.now(),
  });

  notifyRoomChanged(room);
  return { success: true, room, player: newPlayer };
}

export function startGame(
  roomId: string,
  requestingPlayerId: string
): { success: boolean; room?: ServerRoom; error?: string } {
  const room = getRoom(roomId);
  if (!room) return { success: false, error: 'Room not found' };

  if (room.players.length < 2) {
    return { success: false, error: 'At least 2 players are required to start.' };
  }

  const requestingPlayer = room.players.find((p) => p.id === requestingPlayerId);
  if (!requestingPlayer || !requestingPlayer.isHost) {
    return { success: false, error: 'Only the room host can start the game.' };
  }

  // Prepare cards & board
  const fullDeck = createDeck();
  const handSize = getInitialHandSize(room.targetPlayers);

  let deckIndex = 0;
  for (const p of room.players) {
    p.hand = fullDeck.slice(deckIndex, deckIndex + handSize);
    p.sequencesCount = 0;
    deckIndex += handSize;
  }

  room.drawDeck = fullDeck.slice(deckIndex);
  room.discardPile = [];
  room.board = createInitialBoard();
  room.sequences = [];
  room.winner = null;
  room.winningTeam = null;
  room.lastMove = null;
  room.currentPlayerIndex = 0;
  room.status = 'playing';

  const config = GAME_MODE_CONFIGS[room.gameMode];
  room.logs.unshift({
    id: `log_start_${Date.now()}`,
    text: `Game started! ${config.label}. First team to reach ${room.sequencesToWin} sequence(s) wins. ${room.players[0].name}'s turn.`,
    type: 'info',
    timestamp: Date.now(),
  });

  notifyRoomChanged(room);
  return { success: true, room };
}

export function playCard(
  roomId: string,
  playerId: string,
  cardId: string,
  targetRow: number,
  targetCol: number,
  actionType: 'place' | 'remove'
): { success: boolean; room?: ServerRoom; error?: string } {
  const room = getRoom(roomId);
  if (!room) return { success: false, error: 'Room not found' };
  if (room.status !== 'playing') return { success: false, error: 'Game is not active' };

  const currentPlayer = room.players[room.currentPlayerIndex];
  if (!currentPlayer || currentPlayer.id !== playerId) {
    return { success: false, error: 'It is not your turn' };
  }

  const cardIndex = currentPlayer.hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) {
    return { success: false, error: 'Card is not in your hand' };
  }
  const cardPlayed = currentPlayer.hand[cardIndex];

  // Validate target coordinate
  if (targetRow < 0 || targetRow >= 10 || targetCol < 0 || targetCol >= 10) {
    return { success: false, error: 'Invalid board position' };
  }

  const validTargets = getValidTargetsForCard(cardPlayed, room.board, currentPlayer.color);
  const isValid = validTargets.some(
    (t) => t.row === targetRow && t.col === targetCol && t.actionType === actionType
  );
  if (!isValid) {
    return { success: false, error: 'Invalid move according to Sequence rules' };
  }

  // Execute move
  if (actionType === 'place') {
    room.board[targetRow][targetCol].chip = currentPlayer.color;
  } else {
    room.board[targetRow][targetCol].chip = null;
  }
  room.lastMove = { row: targetRow, col: targetCol, actionType };

  // Discard card and draw new card
  currentPlayer.hand.splice(cardIndex, 1);
  let drawnCard: Card | null = null;
  if (room.drawDeck.length > 0) {
    drawnCard = room.drawDeck.shift()!;
  } else if (room.discardPile.length > 0) {
    room.drawDeck = shuffleDeck([...room.discardPile]);
    room.discardPile = [];
    drawnCard = room.drawDeck.shift()!;
    room.logs.unshift({
      id: `log_reshuffle_${Date.now()}`,
      text: 'Draw deck exhausted. Reshuffled discard pile.',
      type: 'info',
      timestamp: Date.now(),
    });
  }

  if (drawnCard) {
    currentPlayer.hand.push(drawnCard);
  }
  room.discardPile.unshift(cardPlayed);

  // Check new sequences
  const { updatedBoard, newSequences } = checkAndLockNewSequences(
    room.board,
    currentPlayer.color,
    room.sequences
  );
  room.board = updatedBoard;
  room.sequences = [...room.sequences, ...newSequences];

  // Recalculate sequences for this team
  const teamSequences = room.sequences.filter((s) => s.color === currentPlayer.color).length;
  for (const p of room.players) {
    if (p.color === currentPlayer.color) {
      p.sequencesCount = teamSequences;
    }
  }

  // Add Move Log
  const targetCardLabel = room.board[targetRow][targetCol].card
    ? `${room.board[targetRow][targetCol].card!.rank}${room.board[targetRow][targetCol].card!.suit[0].toUpperCase()}`
    : 'Corner';

  if (actionType === 'place') {
    room.logs.unshift({
      id: `log_move_${Date.now()}`,
      text: `${currentPlayer.name} played ${cardPlayed.rank}${cardPlayed.suit[0].toUpperCase()} at (${targetRow + 1}, ${targetCol + 1}) [${targetCardLabel}].`,
      type: 'play',
      playerColor: currentPlayer.color,
      timestamp: Date.now(),
    });
  } else {
    room.logs.unshift({
      id: `log_remove_${Date.now()}`,
      text: `${currentPlayer.name} used One-Eyed Jack (${cardPlayed.rank}${cardPlayed.suit[0].toUpperCase()}) to remove opponent chip at (${targetRow + 1}, ${targetCol + 1}).`,
      type: 'remove',
      playerColor: currentPlayer.color,
      timestamp: Date.now(),
    });
  }

  // Sequence completion log
  if (newSequences.length > 0) {
    const config = GAME_MODE_CONFIGS[room.gameMode];
    const teamTitle = config.isTeamPlay
      ? `Team ${currentPlayer.color.toUpperCase()}`
      : currentPlayer.name;

    room.logs.unshift({
      id: `log_seq_${Date.now()}`,
      text: `★ ${currentPlayer.name} completed a Sequence for ${teamTitle}! Total: ${teamSequences}/${room.sequencesToWin}`,
      type: 'sequence',
      playerColor: currentPlayer.color,
      timestamp: Date.now(),
    });
  }

  // Win condition check
  if (checkWinCondition(teamSequences, room.sequencesToWin)) {
    room.winner = currentPlayer;
    room.winningTeam = currentPlayer.color;
    room.status = 'game_over';

    const teammates = room.players.filter((p) => p.color === currentPlayer.color);
    const teammateNames = teammates.map((p) => p.name).join(' & ');

    room.logs.unshift({
      id: `log_win_${Date.now()}`,
      text: `🏆 Team ${currentPlayer.color.toUpperCase()} (${teammateNames}) achieved ${teamSequences} sequence(s) and WON THE MATCH!`,
      type: 'win',
      playerColor: currentPlayer.color,
      timestamp: Date.now(),
    });
    notifyRoomChanged(room);
    return { success: true, room };
  }

  // Advance turn to next connected player
  room.currentPlayerIndex = (room.currentPlayerIndex + 1) % room.players.length;

  notifyRoomChanged(room);
  return { success: true, room };
}

export function swapDeadCard(
  roomId: string,
  playerId: string,
  cardId: string
): { success: boolean; room?: ServerRoom; error?: string } {
  const room = getRoom(roomId);
  if (!room) return { success: false, error: 'Room not found' };
  if (room.status !== 'playing') return { success: false, error: 'Game is not active' };

  const currentPlayer = room.players[room.currentPlayerIndex];
  if (!currentPlayer || currentPlayer.id !== playerId) {
    return { success: false, error: 'It is not your turn' };
  }

  const cardIndex = currentPlayer.hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) {
    return { success: false, error: 'Card not in hand' };
  }
  const deadCard = currentPlayer.hand[cardIndex];

  if (!isDeadCard(deadCard, room.board)) {
    return { success: false, error: 'Card is not dead; open spaces remain on board' };
  }

  // Discard dead card and draw replacement
  currentPlayer.hand.splice(cardIndex, 1);
  let drawnCard: Card | null = null;
  if (room.drawDeck.length > 0) {
    drawnCard = room.drawDeck.shift()!;
  } else if (room.discardPile.length > 0) {
    room.drawDeck = shuffleDeck([...room.discardPile]);
    room.discardPile = [];
    drawnCard = room.drawDeck.shift()!;
  }

  if (drawnCard) {
    currentPlayer.hand.push(drawnCard);
  }
  room.discardPile.unshift(deadCard);

  room.logs.unshift({
    id: `log_dead_${Date.now()}`,
    text: `${currentPlayer.name} swapped Dead Card (${deadCard.rank}${deadCard.suit[0].toUpperCase()}) for a fresh card.`,
    type: 'dead_card',
    playerColor: currentPlayer.color,
    timestamp: Date.now(),
  });

  notifyRoomChanged(room);
  return { success: true, room };
}

export function rematchGame(
  roomId: string,
  requestingPlayerId: string
): { success: boolean; room?: ServerRoom; error?: string } {
  const room = getRoom(roomId);
  if (!room) return { success: false, error: 'Room not found' };

  const requestingPlayer = room.players.find((p) => p.id === requestingPlayerId);
  if (!requestingPlayer) {
    return { success: false, error: 'Player not in room' };
  }

  const fullDeck = createDeck();
  const handSize = getInitialHandSize(room.targetPlayers);

  let deckIndex = 0;
  for (const p of room.players) {
    p.hand = fullDeck.slice(deckIndex, deckIndex + handSize);
    p.sequencesCount = 0;
    deckIndex += handSize;
  }

  room.drawDeck = fullDeck.slice(deckIndex);
  room.discardPile = [];
  room.board = createInitialBoard();
  room.sequences = [];
  room.winner = null;
  room.winningTeam = null;
  room.lastMove = null;
  room.currentPlayerIndex = 0;
  room.status = 'playing';

  room.logs.unshift({
    id: `log_rematch_${Date.now()}`,
    text: `Rematch started by ${requestingPlayer.name}! Good luck!`,
    type: 'info',
    timestamp: Date.now(),
  });

  notifyRoomChanged(room);
  return { success: true, room };
}

export function sendChat(
  roomId: string,
  playerId: string,
  text: string
): { success: boolean; room?: ServerRoom; error?: string } {
  const room = getRoom(roomId);
  if (!room) return { success: false, error: 'Room not found' };

  const player = room.players.find((p) => p.id === playerId);
  if (!player) return { success: false, error: 'Player not in room' };

  const cleanText = text.trim().slice(0, 120);
  if (!cleanText) return { success: false, error: 'Empty message' };

  room.logs.unshift({
    id: `log_chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text: `${player.name}: ${cleanText}`,
    type: 'chat',
    playerColor: player.color,
    timestamp: Date.now(),
  });

  notifyRoomChanged(room);
  return { success: true, room };
}

export function handlePlayerDisconnect(
  wsId: string
): { room?: ServerRoom; disconnectedPlayer?: ServerPlayer } {
  for (const room of rooms.values()) {
    const player = room.players.find((p) => p.wsId === wsId);
    if (player) {
      player.isConnected = false;
      room.logs.unshift({
        id: `log_disc_${Date.now()}`,
        text: `${player.name} disconnected. Waiting for reconnection...`,
        type: 'info',
        playerColor: player.color,
        timestamp: Date.now(),
      });
      notifyRoomChanged(room);
      return { room, disconnectedPlayer: player };
    }
  }
  return {};
}

export function leaveRoom(
  roomId: string,
  playerId: string
): { success: boolean; room?: ServerRoom } {
  const room = getRoom(roomId);
  if (!room) return { success: false };
  const player = room.players.find((p) => p.id === playerId);
  if (player) {
    player.isConnected = false;
    room.logs.unshift({
      id: `log_leave_${Date.now()}`,
      text: `${player.name} left the room.`,
      type: 'info',
      playerColor: player.color,
      timestamp: Date.now(),
    });
    notifyRoomChanged(room);
    return { success: true, room };
  }
  return { success: true };
}

// Convert internal ServerRoom state to sanitized client RoomState
export function sanitizeRoomState(room: ServerRoom, forPlayerId?: string): RoomState {
  const sanitizedPlayers: Player[] = room.players.map((p) => {
    const isSelf = p.id === forPlayerId;
    return {
      id: p.id,
      name: p.name,
      avatar: p.avatar || 'crown',
      color: p.color,
      teamName: p.teamName,
      seatIndex: p.seatIndex,
      isConnected: p.isConnected,
      isHost: p.isHost,
      handCount: p.hand.length,
      // Only disclose actual card objects to the player who owns them!
      hand: isSelf ? p.hand : [],
      sequencesCount: p.sequencesCount,
    };
  });

  return {
    roomId: room.id,
    version: room.version,
    status: room.status,
    gameMode: room.gameMode,
    targetPlayers: room.targetPlayers,
    sequencesToWin: room.sequencesToWin,
    players: sanitizedPlayers,
    currentPlayerIndex: room.currentPlayerIndex,
    board: room.board,
    drawDeckCount: room.drawDeck.length,
    discardTopCard: room.discardPile.length > 0 ? room.discardPile[0] : null,
    sequences: room.sequences,
    winner: room.winner,
    winningTeam: room.winningTeam,
    lastMove: room.lastMove,
    logs: room.logs.slice(0, 50),
    myPlayerId: forPlayerId,
  };
}
