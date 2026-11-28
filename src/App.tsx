import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, ValidTarget } from './types';
import { getValidTargetsForCard } from './utils/gameLogic';
import {
  isAudioMuted,
  playCardSelect,
  playChipPlace,
  playChipRemove,
  playDeadCardSwap,
  playGameWin,
  playSequenceFanfare,
  setAudioMuted,
} from './utils/audio';
import { useMultiplayer } from './utils/useMultiplayer';
import { MultiplayerLobby } from './components/MultiplayerLobby';
import { WaitingRoomView } from './components/WaitingRoomView';
import { GameHeader } from './components/GameHeader';
import { Board } from './components/Board';
import { HandView } from './components/HandView';
import { OpponentsBar } from './components/OpponentsBar';
import { GameLog } from './components/GameLog';
import { RulesModal } from './components/RulesModal';
import { GameOverModal } from './components/GameOverModal';
import { Info, Sparkles, WifiOff } from 'lucide-react';

export default function App() {
  const {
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
  } = useMultiplayer();

  // Selected card in active player's hand
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  // Dialogs
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [muted, setMuted] = useState(isAudioMuted());

  // URL query parameter for direct room link (e.g. ?room=ABCD12)
  const [initialRoomFromUrl] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room') || '';
  });

  // Keep URL updated with room code when in a room
  useEffect(() => {
    if (roomState?.roomId) {
      const url = new URL(window.location.href);
      if (url.searchParams.get('room') !== roomState.roomId) {
        url.searchParams.set('room', roomState.roomId);
        window.history.replaceState({}, '', url.toString());
      }
    }
  }, [roomState?.roomId]);

  // Audio trigger references to avoid repeated audio on initial render
  const lastMoveProcessedRef = useRef<string | null>(null);
  const lastSequenceCountRef = useRef<number>(0);
  const lastWinnerRef = useRef<string | null>(null);

  useEffect(() => {
    if (!roomState) {
      lastMoveProcessedRef.current = null;
      lastSequenceCountRef.current = 0;
      lastWinnerRef.current = null;
      return;
    }

    // Move audio
    if (roomState.lastMove) {
      const moveKey = `${roomState.lastMove.row}_${roomState.lastMove.col}_${roomState.lastMove.actionType}`;
      if (lastMoveProcessedRef.current !== moveKey) {
        lastMoveProcessedRef.current = moveKey;
        if (roomState.lastMove.actionType === 'place') {
          playChipPlace();
        } else {
          playChipRemove();
        }
      }
    }

    // Sequence fanfare
    const totalSequences = roomState.sequences.length;
    if (totalSequences > lastSequenceCountRef.current) {
      lastSequenceCountRef.current = totalSequences;
      playSequenceFanfare();
    }

    // Winner audio
    if (roomState.winner && lastWinnerRef.current !== roomState.winner.id) {
      lastWinnerRef.current = roomState.winner.id;
      playGameWin();
    }
  }, [roomState]);

  // Current client player object
  const myPlayer = roomState?.players.find((p) => p.id === myPlayerId) || null;
  const currentPlayer = roomState?.players[roomState.currentPlayerIndex] || null;
  const isMyTurn = Boolean(
    myPlayer &&
      currentPlayer &&
      myPlayer.id === currentPlayer.id &&
      roomState?.status === 'playing'
  );

  // Selected card object
  const selectedCard = myPlayer?.hand.find((c) => c.id === selectedCardId) || null;

  // Calculate valid moves on board for selected card
  const validTargets: ValidTarget[] =
    selectedCard && isMyTurn && roomState
      ? getValidTargetsForCard(selectedCard, roomState.board, myPlayer.color)
      : [];

  // Handle cell click on the board
  const handleCellClick = useCallback(
    (row: number, col: number) => {
      if (!roomState || !isMyTurn || !myPlayer) return;

      // If card already selected, verify if clicked cell is a valid move
      if (selectedCard) {
        const target = validTargets.find((t) => t.row === row && t.col === col);
        if (target) {
          playCardMove(selectedCard.id, row, col, target.actionType);
          setSelectedCardId(null);
          return;
        }
      }

      // Intuitive quick-selection: if clicked an empty cell matching a card in hand
      const cell = roomState.board[row][col];
      if (cell.isCorner) return;

      if (cell.chip === null && cell.card) {
        // Find matching regular card in hand
        const matchingCard = myPlayer.hand.find(
          (c) => c.rank === cell.card!.rank && c.suit === cell.card!.suit
        );
        if (matchingCard) {
          playCardSelect();
          setSelectedCardId(matchingCard.id);
          return;
        }

        // Two-Eyed Jack in hand
        const twoEyedJack = myPlayer.hand.find((c) => c.isTwoEyedJack);
        if (twoEyedJack) {
          playCardSelect();
          setSelectedCardId(twoEyedJack.id);
          return;
        }
      }

      // If clicked an opponent's unlocked chip and player holds a One-Eyed Jack
      if (
        cell.chip !== null &&
        cell.chip !== myPlayer.color &&
        cell.sequenceIds.length === 0
      ) {
        const oneEyedJack = myPlayer.hand.find((c) => c.isOneEyedJack);
        if (oneEyedJack) {
          playCardSelect();
          setSelectedCardId(oneEyedJack.id);
          return;
        }
      }
    },
    [isMyTurn, myPlayer, playCardMove, roomState, selectedCard, validTargets]
  );

  // Handle selecting a card from hand
  const handleSelectCard = useCallback(
    (card: Card) => {
      if (!isMyTurn) return;
      playCardSelect();
      setSelectedCardId((prev) => (prev === card.id ? null : card.id));
    },
    [isMyTurn]
  );

  // Handle dead card swap
  const handleSwapDeadCard = useCallback(
    (card: Card) => {
      if (!isMyTurn) return;
      playDeadCardSwap();
      swapDeadCardMove(card.id);
      if (selectedCardId === card.id) {
        setSelectedCardId(null);
      }
    },
    [isMyTurn, selectedCardId, swapDeadCardMove]
  );

  const toggleMute = () => {
    const next = !muted;
    setAudioMuted(next);
    setMuted(next);
  };

  // 1. Initial Lobby View (No active room joined yet)
  if (!roomState) {
    return (
      <>
        <MultiplayerLobby
          initialRoomCode={initialRoomFromUrl}
          onCreateRoom={createRoom}
          onJoinRoom={joinRoom}
          onOpenRules={() => setIsRulesOpen(true)}
          errorMessage={errorMessage}
          onClearError={clearError}
          isConnecting={!connected}
        />
        <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
      </>
    );
  }

  // 2. Waiting Room / Room Lobby View (Room created, waiting for players/host to start)
  if (roomState.status === 'lobby') {
    return (
      <>
        <WaitingRoomView
          roomState={roomState}
          myPlayerId={myPlayerId}
          onStartGame={startGame}
          onLeaveRoom={leaveRoom}
          onOpenRules={() => setIsRulesOpen(true)}
          onUpdateSequencesToWin={updateRoomConfig}
        />
        <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
      </>
    );
  }

  // Reusable Turn & Action Status Component
  const turnStatusNode = (
    <div className="w-full" id="game-turn-status-card">
      {roomState.winner ? (
        <div className="flex items-center gap-2 p-2.5 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-300 font-bold text-xs shadow-[0_0_15px_rgba(251,191,36,0.2)]">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span className="truncate">
            Match Finished! {roomState.winner.name}{' '}
            {roomState.winner.teamName ? `(${roomState.winner.teamName})` : ''} achieved victory!
          </span>
        </div>
      ) : isMyTurn ? (
        <div className="flex items-center gap-2.5 p-2.5 sm:p-3 rounded-2xl bg-cyan-500/20 border border-cyan-400/60 text-cyan-200 shadow-[0_0_15px_rgba(34,211,238,0.25)] animate-pulse">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,1)] shrink-0 animate-ping" />
          <div className="min-w-0">
            <span className="font-extrabold text-[11px] uppercase tracking-wider text-cyan-300 block">
              YOUR TURN
            </span>
            <p className="text-xs text-white font-medium truncate">
              {selectedCard ? 'Click an illuminated space on the board' : 'Select a card to play'}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-white/5 border border-white/10 text-slate-300 text-xs">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 block font-semibold">
              Current Turn
            </span>
            <p className="text-xs text-slate-200 truncate">
              Waiting for <strong className="text-white">{currentPlayer?.name}</strong>{' '}
              {currentPlayer?.teamName ? `(${currentPlayer.teamName})` : ''} to make a move...
            </p>
          </div>
        </div>
      )}
    </div>
  );

  // 3. Active Playing / Game Over View
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 relative overflow-x-hidden flex flex-col justify-between selection:bg-blue-500/30 selection:text-white font-sans antialiased">
      {/* Frosted Glass Ambient Glowing Orbs */}
      <div className="fixed -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none z-0" />
      <div className="fixed top-1/2 -right-40 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none z-0" />
      <div className="fixed -bottom-40 left-1/3 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none z-0" />

      {/* Connection warning bar if disconnected */}
      {!connected && (
        <div className="bg-amber-500/90 text-slate-950 font-bold text-xs py-1.5 px-4 text-center flex items-center justify-center gap-2 sticky top-0 z-30 shadow-md">
          <WifiOff className="w-4 h-4" />
          <span>Connection to server lost. Reconnecting...</span>
        </div>
      )}

      {/* Online Game Header */}
      <GameHeader
        roomId={roomState.roomId}
        players={roomState.players}
        currentPlayerIndex={roomState.currentPlayerIndex}
        sequencesToWin={roomState.sequencesToWin}
        myPlayerId={myPlayerId}
        onOpenRules={() => setIsRulesOpen(true)}
        onLeaveRoom={leaveRoom}
        onRematch={rematch}
        isMuted={muted}
        onToggleMute={toggleMute}
        onToggleLog={() => setIsLogOpen((prev) => !prev)}
        isLogOpen={isLogOpen}
      />

      {/* Main Board & Gameplay Area */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-2 sm:p-3 lg:p-4 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-3 lg:gap-5">
        {/* Left: 10x10 Board Area - Positioned right at the top on desktop */}
        <div className="flex-1 w-full max-w-[min(560px,calc(100vh-90px))] flex flex-col items-center">
          {/* Mobile-Only Turn Status & Opponents Bar (Hidden on desktop) */}
          <div className="w-full lg:hidden flex flex-col items-center gap-2 mb-2">
            {turnStatusNode}
            <OpponentsBar
              players={roomState.players}
              currentPlayerIndex={roomState.currentPlayerIndex}
              myPlayerId={myPlayerId}
            />
          </div>

          {/* 10x10 Sequence Board */}
          <Board
            board={roomState.board}
            validTargets={validTargets}
            currentPlayerColor={currentPlayer?.color || 'blue'}
            onCellClick={handleCellClick}
            sequences={roomState.sequences}
            lastMove={roomState.lastMove}
          />

          {/* Mobile Hand View (Visible on mobile/tablet, hidden on desktop lg+) */}
          <div className="w-full lg:hidden mt-3">
            {myPlayer && (
              <HandView
                player={myPlayer}
                selectedCardId={selectedCardId}
                onSelectCard={handleSelectCard}
                onSwapDeadCard={handleSwapDeadCard}
                board={roomState.board}
                deckCount={roomState.drawDeckCount}
                discardTopCard={roomState.discardTopCard}
                isCurrentTurn={isMyTurn}
                isDesktopSidebar={false}
              />
            )}
          </div>
        </div>

        {/* Right: Desktop Playable Hand Sidebar (Contains Turn Status, Opponents status, and all playable hand cards) */}
        <aside className="hidden lg:flex w-[400px] xl:w-[440px] flex-col gap-2 shrink-0">
          {myPlayer && (
            <HandView
              player={myPlayer}
              selectedCardId={selectedCardId}
              onSelectCard={handleSelectCard}
              onSwapDeadCard={handleSwapDeadCard}
              board={roomState.board}
              deckCount={roomState.drawDeckCount}
              discardTopCard={roomState.discardTopCard}
              isCurrentTurn={isMyTurn}
              isDesktopSidebar={true}
              turnStatusSlot={turnStatusNode}
              opponentsSlot={
                <OpponentsBar
                  players={roomState.players}
                  currentPlayerIndex={roomState.currentPlayerIndex}
                  myPlayerId={myPlayerId}
                  layout="sidebar"
                />
              }
            />
          )}
        </aside>
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-10 w-full max-w-5xl mx-auto px-4 py-2 text-center text-[11px] text-slate-500 border-t border-white/10">
        Sequence Online Multiplayer • Room {roomState.roomId} • Official 10×10 Rules
      </footer>

      {/* Drawers & Modals */}
      <GameLog
        logs={roomState.logs}
        isOpen={isLogOpen}
        onClose={() => setIsLogOpen(false)}
        onSendChat={sendChatMessage}
      />
      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
      <GameOverModal
        winner={roomState.winner}
        myPlayerId={myPlayerId}
        onPlayAgain={rematch}
        onLeaveRoom={leaveRoom}
      />
    </div>
  );
}
