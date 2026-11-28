import React from 'react';
import { X, Sparkles, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div
        className="bg-slate-900/90 backdrop-blur-2xl rounded-3xl shadow-2xl max-w-xl w-full max-h-[85vh] flex flex-col border border-white/10 overflow-hidden text-slate-200"
        id="rules-modal-dialog"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/5">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
            <h2 className="text-base font-bold text-white tracking-wide">Sequence Official Rules</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
            id="btn-close-rules"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
          {/* Section 1: Objective & Team Rules */}
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
            <h3 className="font-bold text-white flex items-center gap-2 mb-1.5">
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
              Game Objective & Team Modes
            </h3>
            <p className="text-slate-300">
              Form connected lines of <strong>5 chips</strong> (a Sequence) horizontally, vertically, or diagonally.
            </p>
            <ul className="mt-2 list-disc list-inside space-y-1 text-slate-300 pl-1">
              <li><strong>2 Players (1 vs 1):</strong> 7 cards each • 2 Sequences to win.</li>
              <li><strong>3 Players (Free for All):</strong> 6 cards each • 1 Sequence to win.</li>
              <li>
                <strong>4 Players (2 Teams of 2):</strong> 6 cards each • 2 Sequences to win.
                <div className="text-slate-400 pl-4 text-xs mt-0.5">
                  Players alternate turns strictly (Team Blue → Team Green → Team Blue → Team Green). Partners share sequence lines and color!
                </div>
              </li>
              <li>
                <strong>6 Players (2 Teams of 3):</strong> 5 cards each • 2 Sequences to win.
                <div className="text-slate-400 pl-4 text-xs mt-0.5">
                  Turns alternate between the two teams so no team plays twice in a row.
                </div>
              </li>
              <li>
                <strong>6 Players (3 Teams of 2):</strong> 5 cards each • 1 Sequence to win.
                <div className="text-slate-400 pl-4 text-xs mt-0.5">
                  Turns rotate in cycle: Team Blue → Team Green → Team Red.
                </div>
              </li>
            </ul>
          </div>

          {/* Section 2: Jacks Rules */}
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
            <h3 className="font-bold text-white flex items-center gap-2 mb-1.5">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              The Jacks (Special Cards)
            </h3>
            <p className="text-slate-300 mb-2">
              Jacks do not appear on the board. Instead, they possess special tactical powers:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
              <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-cyan-200">
                <span className="font-bold text-cyan-300 block mb-1">Two-Eyed Jacks (Wild)</span>
                <p className="text-xs text-cyan-100">
                  <strong>Jack of Clubs (♣) & Jack of Diamonds (♦)</strong>
                </p>
                <p className="text-xs text-cyan-200/80 mt-1">
                  Place one of your marker chips on <strong>any open space</strong> on the board.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/30 text-rose-200">
                <span className="font-bold text-rose-300 block mb-1">One-Eyed Jacks (Remove)</span>
                <p className="text-xs text-rose-100">
                  <strong>Jack of Spades (♠) & Jack of Hearts (♥)</strong>
                </p>
                <p className="text-xs text-rose-200/80 mt-1">
                  Remove one of your opponent&apos;s chips from the board, <em>unless</em> it is already locked in a completed sequence.
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Corner Spaces */}
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
            <h3 className="font-bold text-white flex items-center gap-2 mb-1.5">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              Corner &quot;Free&quot; Spaces
            </h3>
            <p className="text-slate-300">
              The 4 corners of the board are <strong>Free Spaces</strong> that count as a chip for all players.
              When completing a sequence using a corner, you only need <strong>4 of your own chips</strong>. Multiple players can use the same corner.
            </p>
          </div>

          {/* Section 4: Completed Sequences are Protected */}
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
            <h3 className="font-bold text-white flex items-center gap-2 mb-1.5">
              <ShieldAlert className="w-4 h-4 text-indigo-400 shrink-0" />
              Completed Sequences are Locked
            </h3>
            <p className="text-slate-300">
              Once a 5-chip sequence is formed, it is permanent and locked (marked with a lock icon 🔒). An opponent&apos;s One-Eyed Jack <strong>cannot remove</strong> any chip that belongs to a completed sequence.
            </p>
          </div>

          {/* Section 5: Intersecting Sequences */}
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
            <h3 className="font-bold text-white flex items-center gap-2 mb-1.5">
              <CheckCircle2 className="w-4 h-4 text-slate-300 shrink-0" />
              Intersecting Sequences
            </h3>
            <p className="text-slate-300">
              Two completed sequences of the same color may intersect and share <strong>at most one common chip</strong>. (A row of 6 continuous chips only counts as 1 sequence; a row of 9 chips can count as 2 sequences sharing the 5th chip).
            </p>
          </div>

          {/* Section 6: Dead Cards */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-amber-200">
            <h3 className="font-bold text-amber-300 flex items-center gap-2 mb-1.5">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              Dead Cards Rule
            </h3>
            <p className="text-amber-100/90">
              If you hold a card whose matching spaces on the board are already occupied, it is a <strong>Dead Card</strong>. On your turn, you can declare it, discard it, draw a replacement card from the deck, and then make your regular play!
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/10 bg-white/5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/25 transition-transform active:scale-95 cursor-pointer"
          >
            Got it, let&apos;s play
          </button>
        </div>
      </div>
    </div>
  );
};
