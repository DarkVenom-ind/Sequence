import React, { useState, useEffect } from 'react';
import { GameMode } from '../types';
import { PlayerAvatar } from './PlayerAvatar';
import {
  PlusCircle,
  LogIn,
  Users,
  Crown,
  Sparkles,
  BookOpen,
  Shield,
  Layers,
  Flag,
} from 'lucide-react';

interface MultiplayerLobbyProps {
  initialRoomCode?: string;
  onCreateRoom: (hostName: string, gameMode: GameMode, sequencesToWin?: number) => void;
  onJoinRoom: (roomId: string, playerName: string) => void;
  onOpenRules: () => void;
  errorMessage: string | null;
  onClearError: () => void;
  isConnecting: boolean;
}

interface GameModeItem {
  mode: GameMode;
  title: string;
  badge: string;
  players: number;
  teams: string;
  rules: string;
  colorScheme: 'blue' | 'purple' | 'emerald';
}

const GAME_MODES: GameModeItem[] = [
  {
    mode: '2p',
    title: '2 Players',
    badge: '1 vs 1',
    players: 2,
    teams: 'Blue vs Green',
    rules: '7 cards each • 2 sequences default',
    colorScheme: 'blue',
  },
  {
    mode: '3p',
    title: '3 Players',
    badge: 'Free for All',
    players: 3,
    teams: 'Blue vs Green vs Red',
    rules: '6 cards each • 1 sequence default',
    colorScheme: 'purple',
  },
  {
    mode: '4p_2t',
    title: '4 Players',
    badge: '2 Teams of 2',
    players: 4,
    teams: 'Team Blue (P1, P3) vs Team Green (P2, P4)',
    rules: '6 cards each • 2 sequences • Alternating turns',
    colorScheme: 'emerald',
  },
  {
    mode: '6p_2t',
    title: '6 Players',
    badge: '2 Teams of 3',
    players: 6,
    teams: 'Team Blue (3 players) vs Team Green (3 players)',
    rules: '5 cards each • 2 sequences • Alternating turns',
    colorScheme: 'blue',
  },
  {
    mode: '6p_3t',
    title: '6 Players',
    badge: '3 Teams of 2',
    players: 6,
    teams: 'Team Blue vs Team Green vs Team Red',
    rules: '5 cards each • 1 sequence • 3-way rotation',
    colorScheme: 'purple',
  },
];

export const MultiplayerLobby: React.FC<MultiplayerLobbyProps> = ({
  initialRoomCode = '',
  onCreateRoom,
  onJoinRoom,
  onOpenRules,
  errorMessage,
  onClearError,
  isConnecting,
}) => {
  const [tab, setTab] = useState<'create' | 'join'>(initialRoomCode ? 'join' : 'create');
  const [name, setName] = useState(() => sessionStorage.getItem('seq_player_name') || '');
  // Default to 2 players as requested
  const [gameMode, setGameMode] = useState<GameMode>('2p');
  const [sequencesToWin, setSequencesToWin] = useState<number>(2);
  const [roomCode, setRoomCode] = useState(initialRoomCode);

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode.toUpperCase());
      setTab('join');
    }
  }, [initialRoomCode]);

  const handleGameModeSelect = (mode: GameMode) => {
    setGameMode(mode);
    if (mode === '3p' || mode === '6p_3t') {
      setSequencesToWin(1);
    } else {
      setSequencesToWin(2);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    onClearError();
    const finalName = name.trim() || 'Player 1';
    onCreateRoom(finalName, gameMode, sequencesToWin);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    onClearError();
    const cleanCode = roomCode.trim().replace(/[\s\-_]/g, '').toUpperCase();
    if (!cleanCode) return;
    const finalName = name.trim() || 'Player 2';
    onJoinRoom(cleanCode, finalName);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-3 sm:p-6 relative overflow-hidden font-sans">
      {/* Ambient background glow */}
      <div className="fixed -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed top-1/2 -right-40 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed -bottom-40 left-1/3 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
      <div
        className="relative z-10 max-w-xl w-full bg-slate-900/85 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl p-5 sm:p-7 my-4"
        id="multiplayer-lobby-card"
      >
        {/* Brand Header */}
        <div className="text-center mb-5">
          <div className="w-14 h-14 mx-auto mb-2.5 bg-gradient-to-tr from-blue-600 via-cyan-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30">
            <span className="font-black text-2xl text-white tracking-wider">S</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            SEQUENCE
          </h1>
          <p className="text-xs text-slate-400 mt-0.5 uppercase tracking-widest font-semibold">
            Online Multiplayer Card & Board Game
          </p>
        </div>

        {/* Invited banner if room code detected in URL */}
        {initialRoomCode && (
          <div className="mb-4 p-3 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-xs flex items-center gap-2.5 shadow-xs">
            <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
            <div>
              <p className="font-semibold">
                You were invited to room <strong>{initialRoomCode.toUpperCase()}</strong>!
              </p>
              <p className="text-cyan-300/80 text-[11px]">Enter your nickname and join.</p>
            </div>
          </div>
        )}

        {/* Error message banner */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs flex items-center justify-between shadow-xs">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={onClearError}
              className="text-rose-300 hover:text-white font-bold px-1.5 py-0.5"
            >
              ×
            </button>
          </div>
        )}

        {/* Tabs: Create Room / Join Room */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-white/5 border border-white/10 mb-5">
          <button
            type="button"
            onClick={() => {
              onClearError();
              setTab('create');
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              tab === 'create'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
            id="tab-create-room"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Room</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClearError();
              setTab('join');
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              tab === 'join'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
            id="tab-join-room"
          >
            <LogIn className="w-4 h-4" />
            <span>Join Room</span>
          </button>
        </div>

        {/* Form Content */}
        {tab === 'create' ? (
          <form onSubmit={handleCreate} className="space-y-4 text-xs">
            {/* Nickname Input with dynamic initial avatar */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                  Your Nickname
                </label>
                <span className="text-[10px] text-slate-400">
                  Initial used as avatar
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <PlayerAvatar name={name || 'Player 1'} color="blue" size="md" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter nickname (e.g. Maverick)"
                  maxLength={20}
                  required
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all font-medium text-sm"
                  id="input-create-name"
                />
              </div>
            </div>

            {/* Admin Option: Set Number of Sequences to Complete (1 to 5) */}
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                  <Flag className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Sequences to Complete (Win Target)</span>
                </div>
                <span className="text-xs font-black text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded-lg border border-cyan-500/30">
                  {sequencesToWin} {sequencesToWin === 1 ? 'Sequence' : 'Sequences'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Number of 5-in-a-row chip lines a player or team must form to win:
              </p>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((num) => {
                  const isSelected = sequencesToWin === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setSequencesToWin(num)}
                      className={`py-2 px-1 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center cursor-pointer border ${
                        isSelected
                          ? 'bg-cyan-500 text-slate-950 font-black border-cyan-300 shadow-md shadow-cyan-500/25 scale-102'
                          : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/15 hover:text-white'
                      }`}
                      id={`btn-seq-target-${num}`}
                    >
                      <span className="text-sm font-black leading-none">{num}</span>
                      <span className="text-[9px] uppercase tracking-wider mt-0.5 opacity-85">
                        {num === 1 ? 'Seq' : 'Seqs'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Game Mode & Teams Selection */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                  Game Mode & Teams
                </label>
                <span className="text-[10px] text-cyan-400 font-semibold">
                  Default: 2 Players
                </span>
              </div>

              <div className="space-y-2">
                {GAME_MODES.map((item) => {
                  const isSelected = gameMode === item.mode;
                  return (
                    <button
                      key={item.mode}
                      type="button"
                      onClick={() => handleGameModeSelect(item.mode)}
                      className={`w-full p-2.5 sm:p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-cyan-400 bg-blue-500/20 text-cyan-200 ring-2 ring-cyan-400/40 shadow-md shadow-blue-500/10'
                          : 'border-white/10 bg-white/5 text-slate-400 hover:text-white hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                            isSelected
                              ? 'bg-cyan-400 text-slate-950 shadow-xs'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {item.players}P
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-xs sm:text-sm">
                              {item.title}
                            </span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold ${
                                isSelected
                                  ? 'bg-cyan-400/20 text-cyan-300'
                                  : 'bg-white/10 text-slate-400'
                              }`}
                            >
                              {item.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">
                            {item.teams}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-slate-400 block font-mono">
                          {item.rules.split('•')[1]?.trim() || ''}
                        </span>
                        <span className="text-[10px] text-cyan-300 font-medium">
                          {item.rules.split('•')[0]?.trim() || ''}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={isConnecting}
              className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 transition-transform active:scale-98 cursor-pointer flex items-center justify-center gap-2 text-sm"
              id="btn-submit-create"
            >
              <Crown className="w-4 h-4" />
              <span>{isConnecting ? 'Creating Room...' : 'Create Room & Play'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-400 font-bold uppercase tracking-wider mb-1.5 text-[11px]">
                Room Code
              </label>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.replace(/[\s\-_]/g, '').toUpperCase())}
                placeholder="6-character code (e.g. H7PPAR)"
                maxLength={10}
                required
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all font-mono tracking-widest text-base uppercase font-bold text-center"
                id="input-join-code"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                  Your Nickname
                </label>
                <span className="text-[10px] text-slate-400">
                  Initial used as avatar
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <PlayerAvatar name={name || 'Player 2'} color="green" size="md" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter nickname (e.g. Hunter)"
                  maxLength={20}
                  required
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all font-medium text-sm"
                  id="input-join-name"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isConnecting || !roomCode.trim()}
              className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 transition-transform active:scale-98 cursor-pointer flex items-center justify-center gap-2 text-sm"
              id="btn-submit-join"
            >
              <LogIn className="w-4 h-4" />
              <span>{isConnecting ? 'Connecting...' : 'Join Game Room'}</span>
            </button>
          </form>
        )}

        {/* Footer actions */}
        <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <button
            type="button"
            onClick={onOpenRules}
            className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
            id="btn-lobby-rules"
          >
            <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
            <span>Rules & Team Play Guide</span>
          </button>
          <span className="text-[11px] text-slate-500">Official Sequence Rules</span>
        </div>
      </div>
    </div>
  );
};
