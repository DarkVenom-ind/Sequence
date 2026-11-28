import { useState, useEffect, useRef, useCallback } from 'react';
import { GameMode, RoomState } from '../types';

export function useMultiplayer() {
  const [connected, setConnected] = useState(true);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(() => {
    return sessionStorage.getItem('seq_player_id') || null;
  });
  const [myToken, setMyToken] = useState<string | null>(() => {
    return sessionStorage.getItem('seq_player_token') || null;
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const roomVersionRef = useRef<number>(0);
  useEffect(() => {
    if (roomState?.version !== undefined) {
      roomVersionRef.current = roomState.version;
    }
  }, [roomState?.version]);

  // Initial health check and auto-rejoin on mount
  useEffect(() => {
    let isMounted = true;

    async function initConnection() {
      try {
        const healthRes = await fetch('/api/health');
        if (healthRes.ok && isMounted) {
          setConnected(true);
        }
      } catch {
        if (isMounted) setConnected(false);
      }

      // Check if player has an existing session in room
      const savedRoomId = sessionStorage.getItem('seq_room_id');
      const savedToken = sessionStorage.getItem('seq_player_token');
      const savedName = sessionStorage.getItem('seq_player_name');
      const savedAvatar = sessionStorage.getItem('seq_player_avatar') || undefined;

      if (savedRoomId && savedToken && savedName && isMounted) {
        try {
          const joinRes = await fetch('/api/room/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              roomId: savedRoomId,
              playerName: savedName,
              playerToken: savedToken,
              avatar: savedAvatar,
            }),
          });

          if (joinRes.ok && isMounted) {
            const data = await joinRes.json();
            if (data.success && data.roomState) {
              setRoomState(data.roomState);
              setMyPlayerId(data.playerId);
              setMyToken(data.playerToken);
              setErrorMessage(null);
            }
          } else {
            // Room might have expired or ended, clear session
            sessionStorage.removeItem('seq_room_id');
            sessionStorage.removeItem('seq_player_id');
            sessionStorage.removeItem('seq_player_token');
          }
        } catch {
          // Ignore network errors on auto-rejoin
        }
      }
    }

    initConnection();

    return () => {
      isMounted = false;
    };
  }, []);

  // Real-time synchronization loop while inside a room
  useEffect(() => {
    const currentRoomId = roomState?.roomId;
    if (!currentRoomId || !myPlayerId) return;

    let isSubscribed = true;
    const abortController = new AbortController();

    async function syncLoop() {
      while (isSubscribed) {
        try {
          const url = `/api/room/${currentRoomId}/sync?playerId=${encodeURIComponent(
            myPlayerId!
          )}&token=${encodeURIComponent(myToken || '')}&version=${roomVersionRef.current}`;

          const res = await fetch(url, { signal: abortController.signal });
          if (!isSubscribed) break;

          if (res.ok) {
            setConnected(true);
            const data = await res.json();
            if (data.success && data.roomState) {
              setRoomState(data.roomState);
              if (data.version !== undefined) {
                roomVersionRef.current = data.version;
              }
            }
          } else if (res.status === 404) {
            // Room expired or deleted
            setErrorMessage('Room session has concluded.');
            break;
          } else {
            // Transient HTTP error, wait slightly before next sync
            await new Promise((resolve) => setTimeout(resolve, 1200));
          }
        } catch (err: any) {
          if (err?.name === 'AbortError') break;
          // Network interruption, wait before retrying
          await new Promise((resolve) => setTimeout(resolve, 1500));
        }
      }
    }

    syncLoop();

    return () => {
      isSubscribed = false;
      abortController.abort();
    };
  }, [roomState?.roomId, myPlayerId, myToken]);

  // Action: Create Room
  const createRoom = useCallback(
    async (hostName: string, gameMode: GameMode, sequencesToWin?: number) => {
      setErrorMessage(null);
      const cleanName = hostName.trim() || 'Player 1';
      const initial = (cleanName.charAt(0) || 'P').toUpperCase();
      try {
        sessionStorage.setItem('seq_player_name', cleanName);
        sessionStorage.setItem('seq_player_avatar', initial);
        const res = await fetch('/api/room/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            hostName: cleanName,
            gameMode,
            avatar: initial,
            sequencesToWin,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          setErrorMessage(data.error || 'Failed to create room.');
          return;
        }

        setRoomState(data.roomState);
        setMyPlayerId(data.playerId);
        setMyToken(data.playerToken);
        sessionStorage.setItem('seq_room_id', data.roomId);
        sessionStorage.setItem('seq_player_id', data.playerId);
        sessionStorage.setItem('seq_player_token', data.playerToken);
      } catch {
        setErrorMessage('Could not connect to game server. Please try again.');
      }
    },
    []
  );

  // Action: Join Room
  const joinRoom = useCallback(
    async (roomId: string, playerName: string) => {
      setErrorMessage(null);
      const cleanRoomId = roomId.trim().replace(/[\s\-_]/g, '').toUpperCase();
      const cleanName = playerName.trim() || 'Player 2';
      const initial = (cleanName.charAt(0) || 'P').toUpperCase();
      try {
        sessionStorage.setItem('seq_player_name', cleanName);
        sessionStorage.setItem('seq_player_avatar', initial);
        const res = await fetch('/api/room/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomId: cleanRoomId,
            playerName: cleanName,
            playerToken: myToken || undefined,
            avatar: initial,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          setErrorMessage(data.error || 'Unable to join room. Please check room code.');
          return;
        }

        setRoomState(data.roomState);
        setMyPlayerId(data.playerId);
        setMyToken(data.playerToken);
        sessionStorage.setItem('seq_room_id', data.roomId);
        sessionStorage.setItem('seq_player_id', data.playerId);
        sessionStorage.setItem('seq_player_token', data.playerToken);
      } catch {
        setErrorMessage('Could not connect to game server. Please try again.');
      }
    },
    [myToken]
  );

  // Action: Update Room Config (Admin / Host only)
  const updateRoomConfig = useCallback(
    async (sequencesToWin: number) => {
      if (!roomState?.roomId || !myToken) return;
      try {
        const res = await fetch('/api/room/update-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomId: roomState.roomId,
            playerToken: myToken,
            sequencesToWin,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setErrorMessage(data.error || 'Failed to update sequences to win.');
        }
      } catch {
        setErrorMessage('Failed to communicate with game server.');
      }
    },
    [roomState?.roomId, myToken]
  );

  // Action: Start Game
  const startGame = useCallback(async () => {
    if (!roomState || !myPlayerId) return;
    try {
      const res = await fetch('/api/room/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: roomState.roomId,
          playerId: myPlayerId,
        }),
      });
      const data = await res.json();
      if (data.success && data.roomState) {
        setRoomState(data.roomState);
      } else if (data.error) {
        setErrorMessage(data.error);
      }
    } catch {
      setErrorMessage('Failed to start game.');
    }
  }, [roomState, myPlayerId]);

  // Action: Play Card Move
  const playCardMove = useCallback(
    async (cardId: string, row: number, col: number, actionType: 'place' | 'remove') => {
      if (!roomState || !myPlayerId) return;
      try {
        const res = await fetch('/api/room/move', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomId: roomState.roomId,
            playerId: myPlayerId,
            cardId,
            targetRow: row,
            targetCol: col,
            actionType,
          }),
        });
        const data = await res.json();
        if (data.success && data.roomState) {
          setRoomState(data.roomState);
        } else if (data.error) {
          setErrorMessage(data.error);
        }
      } catch {
        setErrorMessage('Failed to execute move.');
      }
    },
    [roomState, myPlayerId]
  );

  // Action: Swap Dead Card
  const swapDeadCardMove = useCallback(
    async (cardId: string) => {
      if (!roomState || !myPlayerId) return;
      try {
        const res = await fetch('/api/room/swap-dead', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomId: roomState.roomId,
            playerId: myPlayerId,
            cardId,
          }),
        });
        const data = await res.json();
        if (data.success && data.roomState) {
          setRoomState(data.roomState);
        } else if (data.error) {
          setErrorMessage(data.error);
        }
      } catch {
        setErrorMessage('Failed to swap dead card.');
      }
    },
    [roomState, myPlayerId]
  );

  // Action: Rematch
  const rematch = useCallback(async () => {
    if (!roomState || !myPlayerId) return;
    try {
      const res = await fetch('/api/room/rematch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: roomState.roomId,
          playerId: myPlayerId,
        }),
      });
      const data = await res.json();
      if (data.success && data.roomState) {
        setRoomState(data.roomState);
      } else if (data.error) {
        setErrorMessage(data.error);
      }
    } catch {
      setErrorMessage('Failed to restart match.');
    }
  }, [roomState, myPlayerId]);

  // Action: Send Chat
  const sendChatMessage = useCallback(
    async (text: string) => {
      if (!roomState || !myPlayerId) return;
      try {
        const res = await fetch('/api/room/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomId: roomState.roomId,
            playerId: myPlayerId,
            text,
          }),
        });
        const data = await res.json();
        if (data.success && data.roomState) {
          setRoomState(data.roomState);
        }
      } catch {
        // Silently handle chat failure
      }
    },
    [roomState, myPlayerId]
  );

  // Action: Leave Room
  const leaveRoom = useCallback(async () => {
    const roomId = roomState?.roomId || sessionStorage.getItem('seq_room_id');
    const playerId = myPlayerId || sessionStorage.getItem('seq_player_id');

    if (roomId && playerId) {
      try {
        await fetch('/api/room/leave', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomId, playerId }),
        });
      } catch {
        // Ignore leave room errors
      }
    }

    sessionStorage.removeItem('seq_room_id');
    sessionStorage.removeItem('seq_player_id');
    sessionStorage.removeItem('seq_player_token');
    setRoomState(null);
    setMyPlayerId(null);
    setMyToken(null);
    setErrorMessage(null);

    // Remove ?room= from URL without reloading
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.pathname);
  }, [roomState?.roomId, myPlayerId]);

  const clearError = useCallback(() => {
    setErrorMessage(null);
  }, []);

  return {
    connected,
    roomState,
    myPlayerId,
    errorMessage,
    createRoom,
    joinRoom,
    updateRoomConfig,
    startGame,
    playCardMove,
    swapDeadCardMove,
    rematch,
    sendChatMessage,
    leaveRoom,
    clearError,
  };
}
