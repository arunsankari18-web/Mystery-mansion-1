import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  KeyRound,
  Lightbulb,
  Moon,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { mansionAudio } from '../game/audio';
import { PuzzleType } from '../game/types';

interface PuzzleModalProps {
  puzzleType: PuzzleType;
  hintText: string;
  onSolve: () => void;
  onClose: () => void;
}

type RuneId = 'moon' | 'key' | 'star' | 'crown';

function RuneIcon({ rune, className = 'w-7 h-7' }: { rune: RuneId; className?: string }) {
  switch (rune) {
    case 'moon':
      return <Moon className={className} aria-hidden="true" />;
    case 'key':
      return <KeyRound className={className} aria-hidden="true" />;
    case 'star':
      return <Star className={className} aria-hidden="true" />;
    case 'crown':
      return <Crown className={className} aria-hidden="true" />;
  }
}

function makeShuffledDeck(): { id: number; rune: RuneId; flipped: boolean; matched: boolean }[] {
  const base: RuneId[] = ['moon', 'moon', 'key', 'key', 'star', 'star', 'crown', 'crown'];
  for (let i = base.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }
  return base.map((rune, id) => ({ id, rune, flipped: false, matched: false }));
}

export function PuzzleModal({ puzzleType, hintText, onSolve, onClose }: PuzzleModalProps) {
  const [showHint, setShowHint] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [solvedBanner, setSolvedBanner] = useState(false);

  // 1. Code Lock state (4-7-2)
  const [digits, setDigits] = useState<[number, number, number]>([0, 0, 0]);

  // 2. Clock state (target 9:30)
  const [hour, setHour] = useState(12);
  const [minute, setMinute] = useState(0);

  // 3. Symbol match state (4 pairs)
  const [deck, setDeck] = useState(() => makeShuffledDeck());
  const [firstPick, setFirstPick] = useState<number | null>(null);
  const [lockBoard, setLockBoard] = useState(false);

  // 4. Final lock state (4-7-2, 9:30, moon -> key -> star)
  const [finalCode, setFinalCode] = useState('000');
  const [finalTime, setFinalTime] = useState('12:00');
  const [sigilSeq, setSigilSeq] = useState<RuneId[]>([]);

  const triggerSuccess = () => {
    setSolvedBanner(true);
    setErrorMsg(null);
    mansionAudio.playPuzzleSolved();
    setTimeout(() => {
      onSolve();
    }, 850);
  };

  const triggerWrong = (msg: string) => {
    setErrorMsg(msg);
    mansionAudio.playWrong();
  };

  const checkCode = () => {
    const code = digits.join('');
    if (code === '472') {
      triggerSuccess();
    } else {
      triggerWrong('The brass tumblers resist. Check the clues hidden in the Library.');
    }
  };

  const checkClock = () => {
    if (hour === 9 && minute === 30) {
      triggerSuccess();
    } else {
      triggerWrong('The pendulum stays silent. Recheck the Pocket Watch and Chime Ledger.');
    }
  };

  const handleFlipCard = (index: number) => {
    if (lockBoard || solvedBanner) return;
    const card = deck[index];
    if (card.flipped || card.matched) return;
    mansionAudio.playClockTick();

    const nextDeck = deck.map((c, i) => (i === index ? { ...c, flipped: true } : c));
    setDeck(nextDeck);

    if (firstPick === null) {
      setFirstPick(index);
      return;
    }

    const prevCard = nextDeck[firstPick];
    if (prevCard.rune === card.rune) {
      mansionAudio.playClue();
      const matchedDeck = nextDeck.map((c, i) =>
        i === index || i === firstPick ? { ...c, matched: true, flipped: true } : c
      );
      setDeck(matchedDeck);
      setFirstPick(null);
      if (matchedDeck.every((c) => c.matched)) {
        triggerSuccess();
      }
    } else {
      setLockBoard(true);
      setTimeout(() => {
        setDeck((cur) =>
          cur.map((c, i) => (i === index || i === firstPick ? { ...c, flipped: false } : c))
        );
        setFirstPick(null);
        setLockBoard(false);
      }, 650);
    }
  };

  const handleAddSigil = (rune: RuneId) => {
    if (solvedBanner || sigilSeq.length >= 3) return;
    mansionAudio.playClockTick();
    setErrorMsg(null);
    setSigilSeq((prev) => [...prev, rune]);
  };

  const checkFinalLock = () => {
    const cleanCode = finalCode.replace(/\D/g, '');
    const seqMatch =
      sigilSeq.length === 3 &&
      sigilSeq[0] === 'moon' &&
      sigilSeq[1] === 'key' &&
      sigilSeq[2] === 'star';

    if (cleanCode === '472' && finalTime === '9:30' && seqMatch) {
      triggerSuccess();
    } else {
      const issues: string[] = [];
      if (cleanCode !== '472') issues.push('Library Code');
      if (finalTime !== '9:30') issues.push('Clock Time');
      if (!seqMatch) issues.push('Sigil Order');
      triggerWrong(`Check: ${issues.join(', ')}. Open your Notebook if you need to recall a clue.`);
    }
  };

  const titles: Record<PuzzleType, { title: string; sub: string }> = {
    code_lock: { title: 'Hidden Brass Safe', sub: 'Enter the 3-digit archive combination' },
    clock_set: { title: 'Grand Astronomical Clock', sub: 'Align the hands to the secret chime time' },
    symbol_match: { title: 'Alchemy Rune Pedestal', sub: 'Match all four glowing symbol pairs' },
    final_lock: {
      title: 'The Triple Celestial Seal',
      sub: 'Combine all mansion clues to unlock the Vault',
    },
  };

  // Analog clock hand angles
  const minuteDeg = minute * 6;
  const hourDeg = ((hour % 12) + minute / 60) * 30;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#07040e]/82 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#160f26] text-[#f4efe6] rounded-2xl border border-[#e8b84b]/45 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#24173c] via-[#1c1230] to-[#24173c] border-b border-[#e8b84b]/25 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-xl text-[#fde68a] tracking-wide">
              {titles[puzzleType].title}
            </h2>
            <p className="text-xs text-purple-200/80 mt-0.5">{titles[puzzleType].sub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close puzzle"
            className="h-9 w-9 rounded-lg inline-flex items-center justify-center hover:bg-white/10 text-purple-200 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {solvedBanner && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-950/70 border border-emerald-400/50 text-emerald-200 flex items-center justify-center gap-2 font-display font-bold text-sm">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              Mechanism Unlocked!
            </div>
          )}

          {/* PUZZLE 1: NUMBER CODE LOCK */}
          {puzzleType === 'code_lock' && (
            <div className="flex flex-col items-center gap-5">
              <div className="flex items-center gap-4">
                {digits.map((d, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col items-center gap-1.5 bg-[#0e091b] border border-[#e8b84b]/40 rounded-xl p-2.5 shadow-inner"
                  >
                    <button
                      type="button"
                      aria-label={`Increase digit ${idx + 1}`}
                      onClick={() => {
                        mansionAudio.playClockTick();
                        setErrorMsg(null);
                        setDigits((prev) => {
                          const next: [number, number, number] = [...prev];
                          next[idx] = (next[idx] + 1) % 10;
                          return next;
                        });
                      }}
                      className="h-8 w-14 rounded-lg bg-[#271b3d] hover:bg-[#362554] text-[#fde68a] inline-flex items-center justify-center transition-colors"
                    >
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <div className="font-mono font-bold text-4xl text-[#fef3c7] py-1.5 w-14 text-center tabular-nums">
                      {d}
                    </div>
                    <button
                      type="button"
                      aria-label={`Decrease digit ${idx + 1}`}
                      onClick={() => {
                        mansionAudio.playClockTick();
                        setErrorMsg(null);
                        setDigits((prev) => {
                          const next: [number, number, number] = [...prev];
                          next[idx] = (next[idx] + 9) % 10;
                          return next;
                        });
                      }}
                      className="h-8 w-14 rounded-lg bg-[#271b3d] hover:bg-[#362554] text-[#fde68a] inline-flex items-center justify-center transition-colors"
                    >
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={checkCode}
                disabled={solvedBanner}
                className="px-7 py-2.5 rounded-xl bg-gradient-to-b from-[#f5c85b] to-[#c9962d] hover:brightness-110 text-[#120b21] font-display font-bold text-sm shadow-lg transition-all"
              >
                Unlock Safe
              </button>
            </div>
          )}

          {/* PUZZLE 2: ANALOG CLOCK SETTER */}
          {puzzleType === 'clock_set' && (
            <div className="flex flex-col items-center gap-5">
              <div className="relative h-52 w-52">
                <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-[0_12px_28px_rgba(0,0,0,0.6)]">
                  <circle cx="100" cy="100" r="92" fill="#10091e" stroke="#e8b84b" strokeWidth="6" />
                  <circle cx="100" cy="100" r="82" fill="#fef6e4" stroke="#b4842b" strokeWidth="2" />
                  {/* Hour ticks */}
                  {[...Array(12)].map((_, i) => {
                    const ang = (i * 30 * Math.PI) / 180;
                    const x1 = 100 + Math.sin(ang) * 70;
                    const y1 = 100 - Math.cos(ang) * 70;
                    const x2 = 100 + Math.sin(ang) * 79;
                    const y2 = 100 - Math.cos(ang) * 79;
                    return (
                      <line
                        key={i}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#2d1a10"
                        strokeWidth={i % 3 === 0 ? 3.5 : 1.8}
                      />
                    );
                  })}
                  <text x="100" y="38" textAnchor="middle" fill="#2d1a10" fontSize="14" fontWeight="700">
                    12
                  </text>
                  <text x="163" y="105" textAnchor="middle" fill="#2d1a10" fontSize="14" fontWeight="700">
                    3
                  </text>
                  <text x="100" y="172" textAnchor="middle" fill="#2d1a10" fontSize="14" fontWeight="700">
                    6
                  </text>
                  <text x="36" y="105" textAnchor="middle" fill="#2d1a10" fontSize="14" fontWeight="700">
                    9
                  </text>
                  {/* Hour hand */}
                  <line
                    x1="100"
                    y1="100"
                    x2="100"
                    y2="56"
                    stroke="#1e1b4b"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    transform={`rotate(${hourDeg} 100 100)`}
                  />
                  {/* Minute hand */}
                  <line
                    x1="100"
                    y1="100"
                    x2="100"
                    y2="36"
                    stroke="#9f1239"
                    strokeWidth="4"
                    strokeLinecap="round"
                    transform={`rotate(${minuteDeg} 100 100)`}
                  />
                  <circle cx="100" cy="100" r="6" fill="#d4a43c" stroke="#1e1b4b" strokeWidth="2" />
                </svg>
              </div>

              <div className="font-mono font-bold text-2xl text-[#fde68a] tabular-nums">
                {hour}:{String(minute).padStart(2, '0')}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    mansionAudio.playClockTick();
                    setErrorMsg(null);
                    setHour((h) => (h % 12) + 1);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#271b3d] hover:bg-[#382759] border border-[#e8b84b]/35 text-xs font-semibold text-[#fef3c7] transition-colors"
                >
                  +1 Hour
                </button>
                <button
                  type="button"
                  onClick={() => {
                    mansionAudio.playClockTick();
                    setErrorMsg(null);
                    setMinute((m) => (m + 15) % 60);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#271b3d] hover:bg-[#382759] border border-[#e8b84b]/35 text-xs font-semibold text-[#fef3c7] transition-colors"
                >
                  +15 Min
                </button>
                <button
                  type="button"
                  onClick={checkClock}
                  disabled={solvedBanner}
                  className="px-6 py-2 rounded-lg bg-gradient-to-b from-[#f5c85b] to-[#c9962d] hover:brightness-110 text-[#120b21] font-display font-bold text-xs shadow-lg transition-all"
                >
                  Ring Chime
                </button>
              </div>
            </div>
          )}

          {/* PUZZLE 3: SYMBOL MATCHING PAIRS */}
          {puzzleType === 'symbol_match' && (
            <div className="grid grid-cols-4 gap-3">
              {deck.map((card, i) => {
                const revealed = card.flipped || card.matched;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => handleFlipCard(i)}
                    className={`aspect-square rounded-xl border-2 flex items-center justify-center transition-all duration-200 ${
                      card.matched
                        ? 'bg-teal-950/80 border-teal-400 text-teal-200 shadow-[0_0_16px_rgba(45,212,191,0.35)]'
                        : revealed
                          ? 'bg-[#2a1d44] border-[#f5c85b] text-[#fde68a]'
                          : 'bg-[#0e091b] hover:bg-[#1e1433] border-[#e8b84b]/30 text-[#e8b84b]/35'
                    }`}
                  >
                    {revealed ? (
                      <RuneIcon rune={card.rune} className="w-8 h-8" />
                    ) : (
                      <Sparkles className="w-5 h-5" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* PUZZLE 4: FINAL TRIPLE SEAL */}
          {puzzleType === 'final_lock' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block bg-[#0f0a1d] p-3.5 rounded-xl border border-[#e8b84b]/30">
                  <span className="block text-xs font-semibold text-[#fde68a] mb-1.5">
                    1. Archive Code
                  </span>
                  <input
                    type="text"
                    maxLength={3}
                    value={finalCode}
                    onChange={(e) => {
                      setErrorMsg(null);
                      setFinalCode(e.target.value.replace(/\D/g, '').slice(0, 3));
                    }}
                    placeholder="___"
                    className="w-full px-3 py-2 rounded-lg bg-[#1c1330] border border-[#e8b84b]/40 font-mono font-bold text-xl text-center tracking-[0.4em] text-white focus:outline-none focus:border-[#f5c85b]"
                  />
                </label>

                <label className="block bg-[#0f0a1d] p-3.5 rounded-xl border border-[#e8b84b]/30">
                  <span className="block text-xs font-semibold text-[#fde68a] mb-1.5">
                    2. Secret Chime Time
                  </span>
                  <select
                    value={finalTime}
                    onChange={(e) => {
                      setErrorMsg(null);
                      setFinalTime(e.target.value);
                    }}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#1c1330] border border-[#e8b84b]/40 font-mono font-bold text-base text-white focus:outline-none focus:border-[#f5c85b]"
                  >
                    <option value="12:00">12:00</option>
                    <option value="3:15">3:15</option>
                    <option value="6:45">6:45</option>
                    <option value="9:30">9:30</option>
                    <option value="11:00">11:00</option>
                  </select>
                </label>
              </div>

              <div className="bg-[#0f0a1d] p-3.5 rounded-xl border border-teal-400/35">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-teal-200">
                    3. Sacred Sigil Sequence (tap in order)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSigilSeq([])}
                    className="text-xs text-purple-300 hover:text-white underline"
                  >
                    Clear
                  </button>
                </div>

                {/* Selected slots */}
                <div className="flex items-center justify-center gap-3 mb-3">
                  {[0, 1, 2].map((slot) => {
                    const r = sigilSeq[slot];
                    return (
                      <div
                        key={slot}
                        className="h-12 w-12 rounded-xl border-2 border-dashed border-teal-400/40 bg-[#1a112d] flex items-center justify-center text-teal-200"
                      >
                        {r ? <RuneIcon rune={r} className="w-6 h-6" /> : <span className="text-xs opacity-40">{slot + 1}</span>}
                      </div>
                    );
                  })}
                </div>

                {/* Choice buttons */}
                <div className="grid grid-cols-3 gap-2.5">
                  {(['key', 'star', 'moon'] as RuneId[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleAddSigil(r)}
                      className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#24183b] hover:bg-[#332252] border border-[#e8b84b]/35 text-xs font-semibold text-[#fef3c7] capitalize transition-colors"
                    >
                      <RuneIcon rune={r} className="w-4 h-4 text-[#fde68a]" />
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={checkFinalLock}
                disabled={solvedBanner}
                className="w-full py-3 rounded-xl bg-gradient-to-b from-[#f5c85b] to-[#c9962d] hover:brightness-110 text-[#120b21] font-display font-bold text-base shadow-lg transition-all"
              >
                Break the Triple Seal
              </button>
            </div>
          )}

          {/* Error Feedback */}
          {errorMsg && (
            <p className="mt-4 text-xs text-center text-amber-300 bg-amber-950/50 border border-amber-500/35 rounded-lg px-3.5 py-2">
              {errorMsg}
            </p>
          )}

          {/* Hint Drawer */}
          <div className="mt-5 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#fde68a] hover:text-white transition-colors"
            >
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
              {showHint ? 'Hide Hint' : 'Need a Hint?'}
            </button>
            {showHint && (
              <p className="mt-2 text-xs text-purple-100/90 bg-[#23173a] border border-[#e8b84b]/25 rounded-lg px-3.5 py-2.5 leading-relaxed">
                {hintText}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
