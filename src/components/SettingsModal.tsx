import { Keyboard, MousePointerClick, Music, RotateCcw, Volume2, X } from 'lucide-react';
import { GameSettings } from '../game/types';

interface SettingsModalProps {
  mode: 'instructions' | 'settings';
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  mode,
  settings,
  onUpdateSettings,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#07040e]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#160f26] text-[#f4efe6] rounded-2xl border border-[#e8b84b]/45 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#221638] border-b border-[#e8b84b]/25 flex items-center justify-between">
          <h2 className="font-display font-bold text-xl text-[#fde68a]">
            {mode === 'instructions' ? 'Instructions' : 'Settings & Audio'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center hover:bg-white/10 text-purple-200 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm leading-relaxed text-purple-100/90">
          {mode === 'instructions' ? (
            <>
              <p>
                Explore all five mysterious chambers of Blackwood Mansion. Gather hidden clues,
                collect keys into your inventory, solve antique locks, and reveal the truth behind
                the glowing tower.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-[#0e091b] border border-[#e8b84b]/25">
                  <div className="flex items-center gap-2 font-display font-bold text-[#fde68a] mb-1">
                    <Keyboard className="h-4 w-4" aria-hidden="true" />
                    Keyboard Controls
                  </div>
                  <p className="text-xs text-purple-200/85">
                    Move with <strong>Arrow Keys</strong> or <strong>WASD</strong>. Press{' '}
                    <strong>E</strong> or <strong>Space</strong> near glowing objects to inspect or
                    unlock doors.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#0e091b] border border-[#e8b84b]/25">
                  <div className="flex items-center gap-2 font-display font-bold text-[#fde68a] mb-1">
                    <MousePointerClick className="h-4 w-4" aria-hidden="true" />
                    Mouse Controls
                  </div>
                  <p className="text-xs text-purple-200/85">
                    Click anywhere on the floor to walk with your lantern, or click any glowing
                    portrait, book, clock, safe, or door to inspect it directly.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#221737] border border-teal-400/25 text-xs text-teal-100">
                Tip: Open your <strong>Notebook</strong> anytime to review discovered codes, times,
                and symbols—or use the built-in <strong>Hint</strong> button inside every puzzle!
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {/* Music Control */}
              <div className="p-4 rounded-xl bg-[#0e091b] border border-[#e8b84b]/25 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-display font-bold text-sm text-[#fde68a]">
                    <Music className="h-4 w-4" aria-hidden="true" />
                    Background Music
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, musicEnabled: !settings.musicEnabled })
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      settings.musicEnabled
                        ? 'bg-[#e8b84b] text-[#120b21]'
                        : 'bg-[#2a1d42] text-purple-200'
                    }`}
                  >
                    {settings.musicEnabled ? 'On' : 'Off'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  disabled={!settings.musicEnabled}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) })
                  }
                  className="w-full accent-[#e8b84b]"
                  aria-label="Music volume"
                />
              </div>

              {/* SFX Control */}
              <div className="p-4 rounded-xl bg-[#0e091b] border border-[#e8b84b]/25 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-display font-bold text-sm text-[#fde68a]">
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Sound Effects
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, sfxEnabled: !settings.sfxEnabled })
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      settings.sfxEnabled
                        ? 'bg-[#e8b84b] text-[#120b21]'
                        : 'bg-[#2a1d42] text-purple-200'
                    }`}
                  >
                    {settings.sfxEnabled ? 'On' : 'Off'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  disabled={!settings.sfxEnabled}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) })
                  }
                  className="w-full accent-[#e8b84b]"
                  aria-label="Sound effects volume"
                />
              </div>

              <button
                type="button"
                onClick={onResetProgress}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-rose-500/40 bg-rose-950/35 hover:bg-rose-950/60 text-xs font-semibold text-rose-200 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Saved Progress
              </button>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-[#100a1c] border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-b from-[#f5c85b] to-[#c9962d] hover:brightness-110 text-[#120b21] font-display font-bold text-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
