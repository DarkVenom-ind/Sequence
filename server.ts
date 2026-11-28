import express from 'express';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import {
  createRoom,
  getRoom,
  handlePlayerDisconnect,
  joinRoom,
  leaveRoom,
  playCard,
  rematchGame,
  sanitizeRoomState,
  sendChat,
  ServerRoom,
  startGame,
  subscribeRoomUpdate,
  swapDeadCard,
  updateRoomConfig,
} from './server/roomManager';

const app = express();
const PORT = 3000;

app.use(express.json());

// API health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Check if a room exists and its status
app.get('/api/room/:roomId', (req, res) => {
  const roomId = req.params.roomId;
  const room = getRoom(roomId);
  if (!room) {
    res.status(404).json({ exists: false, error: 'Room not found. Please verify the room code.' });
    return;
  }
  res.json({
    exists: true,
    roomId: room.id,
    targetPlayers: room.targetPlayers,
    currentPlayers: room.players.length,
    status: room.status,
    gameMode: room.gameMode,
    players: room.players.map((p) => ({
      name: p.name,
      color: p.color,
      isHost: p.isHost,
      isConnected: p.isConnected,
    })),
  });
});

// List all active room codes for verification
app.get('/api/rooms/active', (_req, res) => {
  const room = getRoom('H7PPAR');
  res.json({
    status: 'ok',
    h7ppar: room ? { id: room.id, status: room.status, players: room.players.length } : null,
  });
});

// Helper to broadcast personalized room state to all players via WebSocket
function broadcastRoom(room: ServerRoom) {
  for (const player of room.players) {
    if (player.wsId) {
      const ws = clients.get(player.wsId);
      if (ws && ws.readyState === WebSocket.OPEN) {
        const state = sanitizeRoomState(room, player.id);
        ws.send(JSON.stringify({ type: 'ROOM_UPDATE', roomState: state }));
      }
    }
  }
}

// 1. Create Room (HTTP)
app.post('/api/room/create', (req, res) => {
  const { hostName, targetPlayers, gameMode, avatar, sequencesToWin } = req.body;
  const chosenMode = gameMode || (targetPlayers === 3 ? '3p' : '2p');
  const seqNum = Number(sequencesToWin);
  const validSeq = seqNum >= 1 && seqNum <= 5 ? seqNum : undefined;
  const { room, hostPlayer } = createRoom(hostName || 'Player 1', chosenMode, avatar, validSeq);
  const sanitized = sanitizeRoomState(room, hostPlayer.id);
  res.json({
    success: true,
    roomId: room.id,
    playerId: hostPlayer.id,
    playerToken: hostPlayer.token,
    roomState: sanitized,
  });
});

// Update Room Configuration (e.g. sequencesToWin by Admin/Host)
app.post('/api/room/update-config', (req, res) => {
  const { roomId, playerToken, sequencesToWin } = req.body;
  const result = updateRoomConfig(roomId, playerToken, Number(sequencesToWin));
  if (!result.success || !result.room) {
    res.status(400).json({ success: false, error: result.error || 'Failed to update settings' });
    return;
  }
  broadcastRoom(result.room);
  res.json({ success: true, sequencesToWin: result.room.sequencesToWin });
});

// 2. Join Room (HTTP)
app.post('/api/room/join', (req, res) => {
  const { roomId, playerName, playerToken, avatar } = req.body;
  const result = joinRoom(roomId, playerName, playerToken, avatar);
  if (!result.success || !result.room || !result.player) {
    res.status(400).json({ success: false, error: result.error || 'Unable to join room' });
    return;
  }
  result.player.isConnected = true;
  const sanitized = sanitizeRoomState(result.room, result.player.id);
  res.json({
    success: true,
    roomId: result.room.id,
    playerId: result.player.id,
    playerToken: result.player.token,
    roomState: sanitized,
  });
  broadcastRoom(result.room);
});

// 3. Start Game (HTTP)
app.post('/api/room/start', (req, res) => {
  const { roomId, playerId } = req.body;
  const result = startGame(roomId, playerId);
  if (!result.success || !result.room) {
    res.status(400).json({ success: false, error: result.error || 'Failed to start game' });
    return;
  }
  const sanitized = sanitizeRoomState(result.room, playerId);
  res.json({ success: true, roomState: sanitized });
  broadcastRoom(result.room);
});

// 4. Play Card Move (HTTP)
app.post('/api/room/move', (req, res) => {
  const { roomId, playerId, cardId, targetRow, targetCol, actionType } = req.body;
  const result = playCard(roomId, playerId, cardId, targetRow, targetCol, actionType);
  if (!result.success || !result.room) {
    res.status(400).json({ success: false, error: result.error || 'Invalid move' });
    return;
  }
  const sanitized = sanitizeRoomState(result.room, playerId);
  res.json({ success: true, roomState: sanitized });
  broadcastRoom(result.room);
});

// 5. Swap Dead Card (HTTP)
app.post('/api/room/swap-dead', (req, res) => {
  const { roomId, playerId, cardId } = req.body;
  const result = swapDeadCard(roomId, playerId, cardId);
  if (!result.success || !result.room) {
    res.status(400).json({ success: false, error: result.error || 'Cannot swap card' });
    return;
  }
  const sanitized = sanitizeRoomState(result.room, playerId);
  res.json({ success: true, roomState: sanitized });
  broadcastRoom(result.room);
});

// 6. Rematch (HTTP)
app.post('/api/room/rematch', (req, res) => {
  const { roomId, playerId } = req.body;
  const result = rematchGame(roomId, playerId);
  if (!result.success || !result.room) {
    res.status(400).json({ success: false, error: result.error || 'Cannot rematch' });
    return;
  }
  const sanitized = sanitizeRoomState(result.room, playerId);
  res.json({ success: true, roomState: sanitized });
  broadcastRoom(result.room);
});

// 7. Send Chat (HTTP)
app.post('/api/room/chat', (req, res) => {
  const { roomId, playerId, text } = req.body;
  const result = sendChat(roomId, playerId, text);
  if (!result.success || !result.room) {
    res.status(400).json({ success: false, error: result.error || 'Cannot send chat' });
    return;
  }
  const sanitized = sanitizeRoomState(result.room, playerId);
  res.json({ success: true, roomState: sanitized });
  broadcastRoom(result.room);
});

// 8. Leave Room (HTTP)
app.post('/api/room/leave', (req, res) => {
  const { roomId, playerId } = req.body;
  const result = leaveRoom(roomId, playerId);
  if (result.room) {
    broadcastRoom(result.room);
  }
  res.json({ success: true });
});

// 9. Real-time Long-polling Sync: GET /api/room/:roomId/sync?playerId=...&token=...&version=...
app.get('/api/room/:roomId/sync', (req, res) => {
  const roomId = req.params.roomId?.toUpperCase();
  const playerId = req.query.playerId as string;
  const token = req.query.token as string;
  const clientVersion = parseInt(req.query.version as string, 10) || 0;

  const room = getRoom(roomId);
  if (!room) {
    res.status(404).json({ success: false, error: 'Room not found' });
    return;
  }

  // Mark player as active/connected
  if (playerId) {
    const player = room.players.find((p) => p.id === playerId);
    if (player && (!token || player.token === token)) {
      player.isConnected = true;
    }
  }

  // If server already has a newer version, respond immediately
  if (room.version > clientVersion) {
    const sanitized = sanitizeRoomState(room, playerId);
    res.json({ success: true, version: room.version, roomState: sanitized });
    return;
  }

  // Long poll: wait for change or timeout
  let isResolved = false;
  const unsubscribe = subscribeRoomUpdate(roomId, () => {
    if (isResolved) return;
    isResolved = true;
    clearTimeout(timer);
    unsubscribe();
    const updatedRoom = getRoom(roomId);
    if (updatedRoom) {
      const sanitized = sanitizeRoomState(updatedRoom, playerId);
      res.json({ success: true, version: updatedRoom.version, roomState: sanitized });
    } else {
      res.status(404).json({ success: false, error: 'Room deleted' });
    }
  });

  const timer = setTimeout(() => {
    if (isResolved) return;
    isResolved = true;
    unsubscribe();
    const currentRoom = getRoom(roomId);
    if (currentRoom) {
      const sanitized = sanitizeRoomState(currentRoom, playerId);
      res.json({ success: true, version: currentRoom.version, roomState: sanitized });
    } else {
      res.status(404).json({ success: false, error: 'Room not found' });
    }
  }, 10000);

  req.on('close', () => {
    if (!isResolved) {
      isResolved = true;
      clearTimeout(timer);
      unsubscribe();
    }
  });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

// Track active WebSocket connections
const clients = new Map<string, WebSocket>();

wss.on('connection', (ws) => {
  const wsId = `ws_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  clients.set(wsId, ws);

  ws.on('message', (messageRaw) => {
    try {
      const data = JSON.parse(messageRaw.toString());
      const { type } = data;

      switch (type) {
        case 'CREATE_ROOM': {
          const { hostName, targetPlayers } = data;
          const { room, hostPlayer } = createRoom(hostName, targetPlayers === 3 ? 3 : 2);
          hostPlayer.wsId = wsId;

          const sanitized = sanitizeRoomState(room, hostPlayer.id);
          ws.send(
            JSON.stringify({
              type: 'ROOM_CREATED',
              roomId: room.id,
              playerId: hostPlayer.id,
              playerToken: hostPlayer.token,
              roomState: sanitized,
            })
          );
          break;
        }

        case 'JOIN_ROOM': {
          const { roomId, playerName, playerToken } = data;
          const result = joinRoom(roomId, playerName, playerToken);

          if (!result.success || !result.room || !result.player) {
            ws.send(
              JSON.stringify({
                type: 'ERROR',
                message: result.error || 'Unable to join room',
              })
            );
            return;
          }

          result.player.wsId = wsId;
          result.player.isConnected = true;

          const sanitized = sanitizeRoomState(result.room, result.player.id);
          ws.send(
            JSON.stringify({
              type: 'ROOM_JOINED',
              roomId: result.room.id,
              playerId: result.player.id,
              playerToken: result.player.token,
              roomState: sanitized,
            })
          );

          // Broadcast to all other players in the room
          broadcastRoom(result.room);
          break;
        }

        case 'START_GAME': {
          const { roomId, playerId } = data;
          const result = startGame(roomId, playerId);

          if (!result.success || !result.room) {
            ws.send(JSON.stringify({ type: 'ERROR', message: result.error || 'Failed to start' }));
            return;
          }

          broadcastRoom(result.room);
          break;
        }

        case 'PLAY_CARD': {
          const { roomId, playerId, cardId, targetRow, targetCol, actionType } = data;
          const result = playCard(roomId, playerId, cardId, targetRow, targetCol, actionType);

          if (!result.success || !result.room) {
            ws.send(JSON.stringify({ type: 'ERROR', message: result.error || 'Invalid move' }));
            return;
          }

          broadcastRoom(result.room);
          break;
        }

        case 'SWAP_DEAD_CARD': {
          const { roomId, playerId, cardId } = data;
          const result = swapDeadCard(roomId, playerId, cardId);

          if (!result.success || !result.room) {
            ws.send(JSON.stringify({ type: 'ERROR', message: result.error || 'Cannot swap card' }));
            return;
          }

          broadcastRoom(result.room);
          break;
        }

        case 'REMATCH': {
          const { roomId, playerId } = data;
          const result = rematchGame(roomId, playerId);

          if (!result.success || !result.room) {
            ws.send(JSON.stringify({ type: 'ERROR', message: result.error || 'Cannot restart' }));
            return;
          }

          broadcastRoom(result.room);
          break;
        }

        case 'SEND_CHAT': {
          const { roomId, playerId, text } = data;
          const result = sendChat(roomId, playerId, text);

          if (result.success && result.room) {
            broadcastRoom(result.room);
          }
          break;
        }

        case 'PING': {
          ws.send(JSON.stringify({ type: 'PONG' }));
          break;
        }

        default:
          break;
      }
    } catch (err) {
      console.error('WebSocket message parsing error:', err);
    }
  });

  ws.on('close', () => {
    clients.delete(wsId);
    const { room } = handlePlayerDisconnect(wsId);
    if (room) {
      broadcastRoom(room);
    }
  });
});

// Vite Middleware for development; Static serving for production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Sequence Online Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
