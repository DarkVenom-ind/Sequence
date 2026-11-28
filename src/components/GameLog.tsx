import React, { useState } from 'react';
import { MoveLog, TeamColor } from '../types';
import { X, Sparkles, Trash2, RotateCw, MessageSquare, Send } from 'lucide-react';

interface GameLogProps {
  logs: MoveLog[];
  isOpen: boolean;
  onClose: () => void;
  onSendChat?: (text: string) => void;
}

export const GameLog: React.FC<GameLogProps> = ({ logs, isOpen, onClose, onSendChat }) => {
  const [chatInput, setChatInput] = useState('');

  if (!isOpen) return null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !onSendChat) return;
    onSendChat(chatInput.trim());
    setChatInput('');
  };

  const handleQuickEmote = (text: string) => {
    if (!onSendChat) return;
    onSendChat(text);
  };

  const getLogIcon = (type: MoveLog['type']) => {
    switch (type) {
      case 'sequence':
        return <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'remove':
        return <Trash2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
      case 'dead_card':
        return <RotateCw className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
      case 'chat':
        return <MessageSquare className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
      default:
        return <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />;
    }
  };

  const getTeamBadge = (color?: TeamColor) => {
    if (!color) return null;
    const colors = {
      blue: 'bg-blue-500/20 text-blue-300 border-blue-400/30',
      green: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
      red: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
    };
    return (
      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border uppercase ${colors[color]}`}>
        {color}
      </span>
    );
  };

  return (
    <div
      className="fixed inset-y-0 right-0 z-50 w-80 sm:w-96 bg-slate-950/90 backdrop-blur-2xl shadow-2xl border-l border-white/10 flex flex-col text-slate-200"
      id="game-log-panel"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-white/5">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold tracking-wide text-white uppercase">History & Chat</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
          id="btn-close-log"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick reaction chips */}
      {onSendChat && (
        <div className="px-4 py-2 border-b border-white/10 bg-white/2 flex items-center gap-1.5 overflow-x-auto text-[11px]">
          <button
            type="button"
            onClick={() => handleQuickEmote('Good move! 👍')}
            className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 shrink-0 transition-colors cursor-pointer"
          >
            Good move!
          </button>
          <button
            type="button"
            onClick={() => handleQuickEmote('Nice Sequence! ★')}
            className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 shrink-0 transition-colors cursor-pointer"
          >
            Nice Sequence!
          </button>
          <button
            type="button"
            onClick={() => handleQuickEmote('Your turn! ⏳')}
            className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 shrink-0 transition-colors cursor-pointer"
          >
            Your turn!
          </button>
          <button
            type="button"
            onClick={() => handleQuickEmote('Good Game! 🤝')}
            className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 shrink-0 transition-colors cursor-pointer"
          >
            GG!
          </button>
        </div>
      )}

      {/* Logs List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5 text-xs">
        {logs.length === 0 ? (
          <p className="text-slate-500 text-center py-8 italic">No moves recorded yet.</p>
        ) : (
          logs.map((log) => (
            <div
              key={log.id}
              className={`
                p-3 rounded-2xl border flex items-start gap-2.5 transition-colors backdrop-blur-md
                ${
                  log.type === 'sequence'
                    ? 'bg-amber-500/15 border-amber-400/40 text-amber-200 font-medium shadow-[0_0_15px_rgba(251,191,36,0.15)]'
                    : log.type === 'chat'
                    ? 'bg-cyan-500/10 border-cyan-400/30 text-cyan-100 shadow-[0_0_10px_rgba(6,182,212,0.1)]'
                    : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                }
              `}
            >
              <div className="mt-0.5">{getLogIcon(log.type)}</div>
              <div className="flex-1 leading-snug">
                <div className="flex items-center gap-1.5 mb-1">
                  {getTeamBadge(log.playerColor)}
                  <span className="text-[10px] text-slate-400 font-mono">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
                <p className={log.type === 'chat' ? 'font-medium' : ''}>{log.text}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Chat input form */}
      {onSendChat && (
        <form onSubmit={handleSend} className="p-3 border-t border-white/10 bg-white/5 flex items-center gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Type a message..."
            maxLength={100}
            className="flex-1 px-3.5 py-2 rounded-xl bg-white/5 border border-white/15 text-white placeholder:text-slate-500 text-xs focus:outline-none focus:border-cyan-400"
            id="input-chat-message"
          />
          <button
            type="submit"
            disabled={!chatInput.trim()}
            className="p-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white transition-colors cursor-pointer shrink-0"
            id="btn-send-chat"
            title="Send Message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}
    </div>
  );
};
