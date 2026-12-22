import { useState } from 'react';
import { BookOpen, Check, Lock, Map, X } from 'lucide-react';
import { ROOMS } from '../game/rooms';
import { ClueEntry } from '../game/types';

interface NotebookModalProps {
  initialTab?: 'clues' | 'map';
  clues: ClueEntry[];
  unlockedRoom: number;
  currentRoom: number;
  completedRooms: number[];
  onSelectRoom: (roomId: number) => void;
  onClose: () => void;
}

export function NotebookModal({
  initialTab = 'clues',
  clues,
  unlockedRoom,
  currentRoom,
  completedRooms,
  onSelectRoom,
  onClose,
}: NotebookModalProps) {
  const [tab, setTab] = useState<'clues' | 'map'>(initialTab);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#07040e]/78 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#160f26] text-[#f4efe6] rounded-2xl border border-[#e8b84b]/45 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#221638] border-b border-[#e8b84b]/25 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-[#120b21] p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setTab('clues')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'clues'
                  ? 'bg-[#e8b84b] text-[#120b21]'
                  : 'text-purple-200 hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Clue Notebook ({clues.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('map')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'map'
                  ? 'bg-[#e8b84b] text-[#120b21]'
                  : 'text-purple-200 hover:text-white'
              }`}
            >
              <Map className="h-3.5 w-3.5" aria-hidden="true" />
              Mansion Map
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notebook"
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center hover:bg-white/10 text-purple-200 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 max-h-[65vh] overflow-y-auto">
          {tab === 'clues' ? (
            clues.length === 0 ? (
              <div className="text-center py-10 text-sm text-purple-200/75">
                No clues recorded yet. Inspect glowing objects around the mansion to gather secrets.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {clues.map((clue) => (
                  <article
                    key={clue.id}
                    className="p-4 rounded-xl bg-[#221737] border border-[#e8b84b]/25 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="text-[11px] font-medium text-[#fde68a]/80 mb-1">
                        Room {clue.roomId} · {clue.roomName}
                      </div>
                      <h4 className="font-display font-bold text-sm text-white mb-1">
                        {clue.title}
                      </h4>
                      <p className="text-xs text-purple-100/85 leading-relaxed">{clue.text}</p>
                    </div>
                    {clue.highlight && (
                      <div className="font-mono text-xs font-bold text-teal-300 pt-2 border-t border-white/10">
                        {clue.highlight}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-purple-200/80">
                Select any unlocked chamber to travel there immediately.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ROOMS.map((r) => {
                  const unlocked = r.id <= unlockedRoom;
                  const active = r.id === currentRoom;
                  const done = completedRooms.includes(r.id);

                  return (
                    <button
                      key={r.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => unlocked && onSelectRoom(r.id)}
                      className={`text-left p-4 rounded-xl border transition-all ${
                        active
                          ? 'bg-[#2e1e4d] border-[#f5c85b] shadow-[0_0_20px_rgba(232,184,75,0.2)]'
                          : unlocked
                            ? 'bg-[#1e1433] hover:bg-[#281b44] border-[#e8b84b]/25 text-white'
                            : 'bg-[#100a1d] border-white/10 text-purple-300/40 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono text-xs font-bold text-[#fde68a]">
                          Floor {r.id}
                        </span>
                        {done ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Cleared
                          </span>
                        ) : !unlocked ? (
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : active ? (
                          <span className="text-xs text-[#fde68a]">Here</span>
                        ) : null}
                      </div>
                      <div className="font-display font-bold text-sm">{r.shortTitle}</div>
                      <div className="text-xs text-purple-200/75 mt-0.5">{r.subtitle}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
