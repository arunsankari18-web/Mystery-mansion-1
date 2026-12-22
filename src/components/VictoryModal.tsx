import { useState } from 'react';
import { CheckCircle2, Home, RotateCcw, Sparkles } from 'lucide-react';
import { ROOMS } from '../game/rooms';
import { SavedMansionState } from '../game/types';

interface VictoryModalProps {
  state: SavedMansionState;
  onPlayAgain: () => void;
  onHome: () => void;
}

const VICTORY_IMG = '/src/assets/images/mystery_mansion_victory_1797936123737.jpg';

export function VictoryModal({ state, onPlayAgain, onHome }: VictoryModalProps) {
  const [imgErr, setImgErr] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#06030c]/88 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mystery-solved-title"
    >
      <div className="w-full max-w-3xl bg-[#150d26] text-[#f4efe6] rounded-2xl border border-[#f5c85b]/55 shadow-[0_32px_100px_rgba(0,0,0,0.9)] overflow-hidden my-auto">
        {/* Hero Reveal Illustration */}
        <div className="relative h-56 sm:h-64 w-full overflow-hidden">
          {!imgErr ? (
            <img
              src={VICTORY_IMG}
              alt="The hidden golden celestial observatory revealed inside Blackwood Mansion"
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#2d1a4c] via-[#4c2864] to-[#a16c1c]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#150d26] via-[#150d26]/35 to-transparent" />
          <div className="absolute bottom-4 left-6 right-6 text-center">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#fde68a] tracking-wide mb-1">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              All Secrets Uncovered
            </div>
            <h2
              id="mystery-solved-title"
              className="font-display font-extrabold text-3xl sm:text-4xl text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]"
            >
              Mystery Solved!
            </h2>
          </div>
        </div>

        {/* Truth Story & Metrics */}
        <div className="px-6 sm:px-8 py-5 space-y-5">
          <p className="text-sm sm:text-base text-purple-100/95 leading-relaxed text-center max-w-2xl mx-auto">
            As the Vault doors swing wide, golden morning starlight floods across a breathtaking{' '}
            <strong className="text-[#fde68a]">hidden celestial observatory</strong>. There was
            never a curse inside Blackwood Mansion—Lord Blackwood crafted the haunted legend to
            shield his priceless brass astrolabe, rare star maps, and life’s astronomical research
            until a curious mind proved worthy to reopen the dome for the world.
          </p>

          <div className="grid grid-cols-3 gap-3 text-center py-3.5 px-4 rounded-xl bg-[#0e091b] border border-[#e8b84b]/25 tabular-nums">
            <div>
              <div className="text-xs text-purple-200/70">Total Score</div>
              <div className="font-mono font-bold text-xl sm:text-2xl text-[#fde68a] mt-0.5">
                {state.score.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-purple-200/70">Clues Found</div>
              <div className="font-mono font-bold text-xl sm:text-2xl text-teal-300 mt-0.5">
                {state.clues.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-purple-200/70">Chambers Solved</div>
              <div className="font-mono font-bold text-xl sm:text-2xl text-emerald-300 mt-0.5">
                5/5
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {ROOMS.map((r) => (
              <div
                key={r.id}
                className="p-2.5 rounded-lg bg-[#211538] border border-emerald-400/25 text-center"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-400 mx-auto mb-1" aria-hidden="true" />
                <div className="font-display font-bold text-[11px] text-white leading-tight">
                  {r.shortTitle}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onHome}
              className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl border border-[#e8b84b]/35 bg-[#1f1535] hover:bg-[#2c1e4a] text-sm font-semibold text-[#fef3c7] transition-colors"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Return Home
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-gradient-to-b from-[#f5c85b] to-[#c9962d] hover:brightness-110 text-[#120b21] font-display font-extrabold text-sm shadow-lg transition-all"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Play Again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
