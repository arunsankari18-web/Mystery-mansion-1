import { useState } from 'react';
import { BookOpen, Check, KeyRound, Lock, Play, Settings } from 'lucide-react';
import { ROOMS } from '../game/rooms';
import { SavedMansionState } from '../game/types';

interface HomeScreenProps {
  state: SavedMansionState;
  onPlay: (roomId: number) => void;
  onOpenInstructions: () => void;
  onOpenSettings: () => void;
}

const HERO_IMG = '/src/assets/images/mystery_mansion_hero_1797936121626.jpg';

export function HomeScreen({ state, onPlay, onOpenInstructions, onOpenSettings }: HomeScreenProps) {
  const [imgErr, setImgErr] = useState(false);
  const completedCount = state.completedRooms.length;
  const resumeRoom = Math.min(state.unlockedRoom, ROOMS.length);

  return (
    <div className="relative w-full h-full min-h-screen flex flex-col justify-between overflow-y-auto bg-[#0b0714] text-[#f4efe6]">
      {/* Full-bleed Atmospheric Mansion Backdrop */}
      <div className="fixed inset-0 z-0">
        {!imgErr ? (
          <img
            src={HERO_IMG}
            alt="Moonlit gothic Blackwood Mansion with glowing golden windows behind wrought iron gates"
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-[#1a1033] via-[#120b21] to-[#07040e]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#080510] via-[#0b0714]/62 to-[#0b0714]/38" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080510]/88 via-[#0b0714]/45 to-transparent" />
      </div>

      {/* Top Navigation */}
      <header className="relative z-10 flex items-center justify-between gap-8 px-6 md:px-10 py-5 max-w-[1400px] w-full mx-auto">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e8b84b]/15 border border-[#e8b84b]/55 text-[#fde68a]">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-wider text-[#fde68a]">
            Blackwood Manor
          </span>
        </div>

        <nav className="flex items-center gap-6 text-sm font-medium text-purple-100/90">
          <button
            type="button"
            onClick={onOpenInstructions}
            className="hover:text-[#fde68a] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Instructions
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="hover:text-[#fde68a] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            Settings
          </button>
        </nav>
      </header>

      {/* Main Focal Title & CTA */}
      <main className="relative z-10 flex-1 flex flex-col justify-center px-6 md:px-10 py-6 max-w-[1400px] w-full mx-auto">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#fde68a]/90 tracking-wide mb-3">
            A 2D Adventure Puzzle Mystery · Five Sealed Chambers
          </p>

          <h1
            className="font-display font-bold tracking-wide text-white leading-[1.06] mb-5 drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]"
            style={{ fontSize: 'clamp(2.5rem, 5.2vw, 4.4rem)', textWrap: 'balance' }}
          >
            Mystery Mansion – The Hidden Secrets
          </h1>

          <p className="text-base md:text-lg text-purple-100/90 leading-relaxed max-w-xl mb-8">
            Step beyond the iron gates with your brass lantern. Explore shadowed halls, gather
            forgotten clues, crack antique locks, and uncover the secret guarded beneath Blackwood
            Mansion’s dome.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 mb-7">
            <button
              type="button"
              onClick={() => onPlay(resumeRoom)}
              className="btn-gold-glow inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-gradient-to-b from-[#f5c85b] to-[#c9962d] hover:brightness-110 active:scale-[0.99] text-[#120b21] font-display font-extrabold text-base tracking-wide transition-all whitespace-nowrap shrink-0"
            >
              <Play className="h-5 w-5 fill-current" aria-hidden="true" />
              {completedCount > 0 && completedCount < ROOMS.length
                ? `Continue Chapter ${resumeRoom}`
                : completedCount === ROOMS.length
                  ? 'Replay Mystery'
                  : 'Enter Mansion'}
            </button>

            <button
              type="button"
              onClick={onOpenInstructions}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#1a112d]/75 hover:bg-[#271b40]/85 backdrop-blur-sm border border-[#e8b84b]/35 text-[#fef3c7] font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              Instructions
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#1a112d]/65 hover:bg-[#271b40]/80 backdrop-blur-sm border border-white/15 text-purple-100 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              Settings
            </button>
          </div>

          {(state.score > 0 || state.clues.length > 0) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-purple-200 tabular-nums">
              <span>
                Score: <strong className="font-mono text-[#fde68a]">{state.score}</strong>
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span>
                Clues: <strong className="font-mono text-teal-300">{state.clues.length}</strong>
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span>
                Rooms Cleared: <strong className="text-white">{completedCount}/5</strong>
              </span>
            </div>
          )}
        </div>
      </main>

      {/* Bottom 5-Chapter Room Strip */}
      <section
        aria-label="Mansion chapters"
        className="relative z-10 px-6 md:px-10 pb-7 pt-2 max-w-[1400px] w-full mx-auto"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {ROOMS.map((room) => {
            const unlocked = room.id <= state.unlockedRoom;
            const done = state.completedRooms.includes(room.id);

            return (
              <button
                key={room.id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onPlay(room.id)}
                className={`group text-left p-4 rounded-xl border backdrop-blur-md transition-all ${
                  unlocked
                    ? 'bg-[#150d26]/78 hover:bg-[#211538]/90 border-[#e8b84b]/30 hover:border-[#f5c85b]/80 text-white'
                    : 'bg-[#0b0714]/65 border-white/10 text-purple-300/45 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono text-xs font-semibold text-[#fde68a]/90">
                    Chapter {room.id}
                  </span>
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Solved
                    </span>
                  ) : !unlocked ? (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <span className="text-xs text-[#fde68a]/70">Enter</span>
                  )}
                </div>
                <div className="font-display font-bold text-sm text-white group-hover:text-[#fde68a] transition-colors">
                  {room.shortTitle}
                </div>
                <div className="text-xs text-purple-200/70 mt-1 truncate">{room.subtitle}</div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
