import {
  BookOpen,
  Home,
  Lightbulb,
  Map,
  Pause,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ItemGlyph } from './InspectModal';
import { InventoryItem, RoomDef } from '../game/types';

interface MansionHUDProps {
  room: RoomDef;
  score: number;
  cluesCount: number;
  inventory: InventoryItem[];
  musicEnabled: boolean;
  showHint: boolean;
  toastText: string | null;
  onToggleHint: () => void;
  onOpenNotebook: (tab: 'clues' | 'map') => void;
  onOpenSettings: () => void;
  onToggleMusic: () => void;
  onPause: () => void;
  onRestart: () => void;
  onHome: () => void;
}

export function MansionHUD({
  room,
  score,
  cluesCount,
  inventory,
  musicEnabled,
  showHint,
  toastText,
  onToggleHint,
  onOpenNotebook,
  onOpenSettings,
  onToggleMusic,
  onPause,
  onRestart,
  onHome,
}: MansionHUDProps) {
  return (
    <>
      {/* TOP BAR */}
      <header className="relative z-30 w-full bg-[#120b21]/96 border-b border-[#e8b84b]/25 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-3">
        {/* Left: Home + Room Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onHome}
            aria-label="Back to Home"
            className="h-9 w-9 rounded-lg border border-[#e8b84b]/25 bg-[#1d1332] hover:bg-[#2a1d44] text-[#fde68a] inline-flex items-center justify-center transition-colors shrink-0"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display font-bold text-xs sm:text-base text-[#fde68a] truncate leading-tight">
              {room.title}
            </h1>
            <p className="text-[11px] text-purple-200/75 truncate leading-tight hidden sm:block">
              {room.subtitle}
            </p>
          </div>
        </div>

        {/* Center: Unboxed Score & Clues */}
        <div className="hidden md:flex items-center gap-4 text-xs text-purple-200 tabular-nums shrink-0">
          <span>
            Score <strong className="font-mono text-sm text-[#fde68a] ml-1">{score}</strong>
          </span>
          <span aria-hidden="true" className="text-white/20">
            ·
          </span>
          <span>
            Clues <strong className="font-mono text-sm text-teal-300 ml-1">{cluesCount}</strong>
          </span>
          <span aria-hidden="true" className="text-white/20">
            ·
          </span>
          <span>
            Room <strong className="font-mono text-sm text-white ml-1">{room.id}/5</strong>
          </span>
        </div>

        {/* Right: Utility Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenNotebook('clues')}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#e8b84b]/30 bg-[#1d1332] hover:bg-[#2a1d44] text-xs font-semibold text-[#fef3c7] transition-colors whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#fde68a]" aria-hidden="true" />
            <span className="hidden sm:inline">Notebook</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenNotebook('map')}
            aria-label="Open Room Map"
            className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg border border-[#e8b84b]/25 bg-[#1d1332] hover:bg-[#2a1d44] text-xs font-semibold text-purple-100 transition-colors whitespace-nowrap"
          >
            <Map className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
            <span className="hidden lg:inline">Map</span>
          </button>

          <button
            type="button"
            onClick={onToggleHint}
            aria-label="Show room hint"
            className={`inline-flex items-center justify-center h-9 w-9 rounded-lg border transition-colors ${
              showHint
                ? 'border-[#f5c85b] bg-[#e8b84b] text-[#120b21]'
                : 'border-[#e8b84b]/25 bg-[#1d1332] hover:bg-[#2a1d44] text-[#fde68a]'
            }`}
          >
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicEnabled ? 'Mute background music' : 'Play background music'}
            className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-[#e8b84b]/25 bg-[#1d1332] hover:bg-[#2a1d44] text-purple-100 transition-colors"
          >
            {musicEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-[#e8b84b]/25 bg-[#1d1332] hover:bg-[#2a1d44] text-purple-100 transition-colors"
          >
            <Pause className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onRestart}
            aria-label="Restart room"
            className="hidden sm:inline-flex items-center justify-center h-9 w-9 rounded-lg border border-[#e8b84b]/25 bg-[#1d1332] hover:bg-[#2a1d44] text-purple-100 transition-colors"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Settings"
            className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-[#e8b84b]/25 bg-[#1d1332] hover:bg-[#2a1d44] text-purple-100 transition-colors"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* OBJECTIVE & HINT STRIP */}
      <div className="relative z-20 px-4 py-1.5 bg-[#0e0919]/95 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <p className="text-purple-100/90 truncate">
          <strong className="text-[#fde68a] mr-1.5">Objective:</strong>
          {room.objective}
        </p>
        {showHint && (
          <p className="text-teal-200 font-medium">
            Hint: {room.hint}
          </p>
        )}
      </div>

      {/* FLOATING TOAST */}
      {toastText && (
        <div className="pointer-events-none fixed left-1/2 -translate-x-1/2 top-[104px] z-30 max-w-md px-4">
          <div className="px-4 py-2 rounded-xl bg-[#1a112d]/95 border border-[#f5c85b]/60 text-xs font-semibold text-[#fde68a] shadow-xl text-center">
            {toastText}
          </div>
        </div>
      )}

      {/* BOTTOM INVENTORY BAR */}
      <footer className="relative z-30 w-full bg-[#120b21]/96 border-t border-[#e8b84b]/25 px-4 py-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-x-auto">
          <span className="font-display font-bold text-xs text-[#fde68a] shrink-0 mr-1">
            Inventory
          </span>
          {inventory.length === 0 ? (
            <span className="text-xs text-purple-300/60 italic whitespace-nowrap">
              Empty — inspect objects to collect keys &amp; artifacts
            </span>
          ) : (
            inventory.map((item) => (
              <div
                key={item.id}
                title={`${item.name}: ${item.shortDesc}`}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1e1433] border border-[#e8b84b]/35 text-xs text-[#fef3c7] whitespace-nowrap shrink-0"
              >
                <span
                  className="h-5 w-5 rounded inline-flex items-center justify-center text-[#120b21] shrink-0"
                  style={{ backgroundColor: item.color }}
                >
                  <ItemGlyph icon={item.icon} className="w-3.5 h-3.5" />
                </span>
                <span className="font-medium">{item.name}</span>
              </div>
            ))
          )}
        </div>

        <div className="hidden lg:block text-[11px] text-purple-300/75 whitespace-nowrap shrink-0">
          Arrow Keys / WASD · E or Click to Inspect
        </div>
      </footer>
    </>
  );
}
