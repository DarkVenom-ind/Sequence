import React, { useState } from 'react';
import { RoomState, TeamColor } from '../types';
import { PlayerAvatar } from './PlayerAvatar';
import {
  Copy,
  Check,
  Play,
  LogOut,
  Users,
  BookOpen,
  Crown,
  Link as LinkIcon,
  Shield,
  Flag,
} from 'lucide-react';

interface WaitingRoomViewProps {
  roomState: RoomState;
  myPlayerId: string | null;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onOpenRules: () => void;
  onUpdateSequencesToWin?: (sequencesToWin: number) => void;
}

export const WaitingRoomView: React.FC<WaitingRoomViewProps> = ({
  roomState,
  myPlayerId,
  onStartGame,
  onLeaveRoom,
  onOpenRules,
  onUpdateSequencesToWin,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const myPlayer = roomState.players.find((p) => p.id === myPlayerId);
  const isHost = myPlayer?.isHost ?? false;
  const isFull = roomState.players.length === roomState.targetPlayers;
  const canStart = isHost && roomState.players.length >= 2;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomState.roomId);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyLink = () => {
    const inviteUrl = `${window.location.origin}?room=${roomState.roomId}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const chipColors: Record<TeamColor, string> = {
    blue: 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.8)] border-blue-300',
    green: 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)] border-emerald-300',
    red: 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.8)] border-rose-300',
  };

  const colorLabels: Record<TeamColor, string> = {
    blue: 'Team Blue',
    green: 'Team Green',
    red: 'Team Red',
  };

  // Determine slot expected colors based on game mode
  const getSlotColor = (slotIdx: number): TeamColor => {
    if (roomState.gameMode === '3p') {
      return (['blue', 'green', 'red'] as TeamColor[])[slotIdx] || 'blue';
    }
    if (roomState.gameMode === '4p_2t') {
      return (['blue', 'green', 'blue', 'green'] as TeamColor[])[slotIdx] || 'blue';
    }
    if (roomState.gameMode === '6p_2t') {
      return (['blue', 'green', 'blue', 'green', 'blue', 'green'] as TeamColor[])[slotIdx] || 'blue';
    }
    if (roomState.gameMode === '6p_3t') {
      return (['blue', 'green', 'red', 'blue', 'green', 'red'] as TeamColor[])[slotIdx] || 'blue';
    }
    return (['blue', 'green'] as TeamColor[])[slotIdx] || 'blue';
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-3 sm:p-6 relative overflow-hidden font-sans">
      {/* Ambient background glow */}
      <div className="fixed -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed top-1/2 -right-40 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed -bottom-40 left-1/3 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

      <div
        className="relative z-10 max-w-xl w-full bg-slate-900/85 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl p-5 sm:p-7 my-4"
        id="waiting-room-card"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-cyan-400 rounded-xl flex items-center justify-center shadow-md shadow-blue-500/20">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-wide">
                Game Lobby
              </h1>
              <p className="text-xs text-slate-400">
                {roomState.targetPlayers}-Player Match • {roomState.sequencesToWin} Sequence(s) to win
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLeaveRoom}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl transition-colors cursor-pointer"
            id="btn-leave-lobby"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave</span>
          </button>
        </div>

        {/* Room Code & Invite Link Showcase */}
        <div className="mb-5 p-4 rounded-2xl bg-white/5 border border-white/10 text-center">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Room Code
          </span>
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="font-mono text-2xl sm:text-3xl font-black tracking-widest text-cyan-300 px-3 py-1 bg-cyan-950/40 rounded-xl border border-cyan-500/30">
              {roomState.roomId}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition-all cursor-pointer"
              title="Copy Room Code"
              id="btn-copy-code"
            >
              {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          {/* Share Link Button */}
          <button
            type="button"
            onClick={handleCopyLink}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-cyan-200 text-xs font-semibold rounded-xl transition-all cursor-pointer"
            id="btn-copy-link"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-300 font-bold">Invite Link Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <LinkIcon className="w-4 h-4 text-cyan-400" />
                <span>Copy Direct Invite Link for Teammates & Opponents</span>
              </>
            )}
          </button>
          <p className="text-[10px] text-slate-400 mt-2">
            Tip: Other devices should use the direct link or open the same web address to connect.
          </p>
        </div>

        {/* Target Sequences to Complete Setting (Admin / Host can adjust from 1 to 5) */}
        <div className="mb-5 p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-300 font-bold uppercase tracking-wider text-[11px]">
              <Flag className="w-3.5 h-3.5 text-cyan-400" />
              <span>Sequences to Complete</span>
              {isHost && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-400/30 font-semibold lowercase">
                  admin
                </span>
              )}
            </div>
            <span className="text-xs font-black text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded-lg border border-cyan-500/30">
              {roomState.sequencesToWin} {roomState.sequencesToWin === 1 ? 'Sequence' : 'Sequences'} to win
            </span>
          </div>

          {isHost ? (
            <div>
              <div className="grid grid-cols-5 gap-1.5 mt-1.5">
                {[1, 2, 3, 4, 5].map((num) => {
                  const isSelected = roomState.sequencesToWin === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onUpdateSequencesToWin?.(num)}
                      className={`py-1.5 px-1 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center cursor-pointer border ${
                        isSelected
                          ? 'bg-cyan-500 text-slate-950 font-black border-cyan-300 shadow-md shadow-cyan-500/25 scale-102'
                          : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/15 hover:text-white'
                      }`}
                      id={`btn-waiting-seq-${num}`}
                    >
                      <span className="text-sm font-black leading-none">{num}</span>
                      <span className="text-[9px] uppercase tracking-wider mt-0.5 opacity-85">
                        {num === 1 ? 'Seq' : 'Seqs'}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-slate-400 mt-1.5">
                As room admin, you can set how many 5-in-a-row lines are needed to win (1–5).
              </p>
            </div>
          ) : (
            <p className="text-[11px] text-slate-400">
              Room admin set the goal to {roomState.sequencesToWin} sequence{roomState.sequencesToWin > 1 ? 's' : ''} to win the game.
            </p>
          )}
        </div>

        {/* Seating / Turn Order List */}
        <div className="space-y-2 mb-5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
            <span>Turn Seating & Teams</span>
            <span className={isFull ? 'text-emerald-400' : 'text-cyan-400'}>
              {roomState.players.length} / {roomState.targetPlayers} Ready
            </span>
          </div>

          <div className="space-y-2">
            {Array.from({ length: roomState.targetPlayers }).map((_, idx) => {
              const player = roomState.players[idx];
              const slotColor = getSlotColor(idx);

              if (player) {
                const isMe = player.id === myPlayerId;
                const isMyTeammate =
                  !isMe && myPlayer && myPlayer.color === player.color;

                return (
                  <div
                    key={player.id}
                    className="flex items-center justify-between p-2.5 sm:p-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md"
                  >
                    <div className="flex items-center gap-3">
                      <PlayerAvatar
                        avatar={player.avatar}
                        color={player.color}
                        size="md"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white">{player.name}</span>
                          {isMe && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 font-medium">
                              You
                            </span>
                          )}
                          {isMyTeammate && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-medium flex items-center gap-1">
                              <Shield className="w-2.5 h-2.5" />
                              Partner
                            </span>
                          )}
                          {player.isHost && (
                            <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-400/30 font-medium">
                              <Crown className="w-2.5 h-2.5" />
                              Host
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <span className={`w-2 h-2 rounded-full ${chipColors[player.color]}`} />
                          <span>Turn #{idx + 1} • {colorLabels[player.color]}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Ready</span>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={`empty-${idx}`}
                  className="flex items-center justify-between p-2.5 sm:p-3 rounded-2xl border border-dashed border-white/15 bg-white/2 text-slate-500"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl border border-dashed border-white/20 flex items-center justify-center text-slate-600 font-mono text-xs">
                      #{idx + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${chipColors[slotColor]} opacity-70`} />
                        <span className="text-sm font-medium text-slate-400">
                          Waiting for {colorLabels[slotColor]}...
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Turn #{idx + 1} • Share room code to invite
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500 italic">Open slot</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Controls */}
        <div className="space-y-3">
          {isHost ? (
            <button
              type="button"
              disabled={!canStart}
              onClick={onStartGame}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-40 disabled:pointer-events-none text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 transition-transform active:scale-98 cursor-pointer text-sm"
              id="btn-host-start-game"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>
                {roomState.players.length < roomState.targetPlayers
                  ? `Start Game (${roomState.players.length}/${roomState.targetPlayers} Joined)`
                  : 'Start Match Now'}
              </span>
            </button>
          ) : (
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10 text-center text-xs text-slate-300">
              <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-ping mr-2" />
              <span>
                Waiting for host <strong>({roomState.players[0]?.name})</strong> to start the match...
              </span>
            </div>
          )}

          <div className="flex items-center justify-center pt-1">
            <button
              type="button"
              onClick={onOpenRules}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
              id="btn-waiting-rules"
            >
              <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
              <span>Review Sequence & Team Play Rules</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
