import { useCallback, useEffect, useRef, useState } from 'react';
import { Home, Play, RotateCcw } from 'lucide-react';
import { HomeScreen } from './components/HomeScreen';
import { InspectModal } from './components/InspectModal';
import { MansionHUD } from './components/MansionHUD';
import { NotebookModal } from './components/NotebookModal';
import { PhaserMansion, PhaserMansionHandle } from './components/PhaserMansion';
import { PuzzleModal } from './components/PuzzleModal';
import { SettingsModal } from './components/SettingsModal';
import { VictoryModal } from './components/VictoryModal';
import { mansionAudio } from './game/audio';
import { REWARD_ITEMS, ROOMS } from './game/rooms';
import { loadMansionState, resetMansionState, saveMansionState } from './game/storage';
import {
  ActiveInspection,
  GameScreen,
  GameSettings,
  InteractableDef,
  PuzzleType,
  SavedMansionState,
} from './game/types';

export default function App() {
  const [state, setState] = useState<SavedMansionState>(() => {
    const loaded = loadMansionState();
    mansionAudio.updateSettings(loaded.settings);
    return loaded;
  });

  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [inspection, setInspection] = useState<ActiveInspection | null>(null);
  const [activePuzzle, setActivePuzzle] = useState<{
    type: PuzzleType;
    hint: string;
    sourceId: string;
  } | null>(null);
  const [notebookTab, setNotebookTab] = useState<'clues' | 'map' | null>(null);
  const [settingsMode, setSettingsMode] = useState<'instructions' | 'settings' | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const phaserRef = useRef<PhaserMansionHandle | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const currentRoom = ROOMS.find((r) => r.id === state.currentRoom) ?? ROOMS[0];

  const showToast = useCallback((text: string) => {
    setToast(text);
    window.setTimeout(() => {
      setToast((cur) => (cur === text ? null : cur));
    }, 3400);
  }, []);

  const persistUpdate = useCallback((updater: (prev: SavedMansionState) => SavedMansionState) => {
    setState((prev) => {
      const next = updater(prev);
      saveMansionState(next);
      return next;
    });
  }, []);

  // Cleanup music timer on unmount
  useEffect(() => {
    return () => {
      mansionAudio.stopMusic();
    };
  }, []);

  const handleStartRoom = useCallback(
    (roomId: number) => {
      mansionAudio.unlock();
      mansionAudio.playButton();
      setInspection(null);
      setActivePuzzle(null);
      setNotebookTab(null);
      setSettingsMode(null);
      setShowHint(false);

      persistUpdate((prev) => ({ ...prev, currentRoom: roomId }));
      if (screen === 'PLAYING' && phaserRef.current) {
        phaserRef.current.switchRoom(roomId, stateRef.current.interactedIds, stateRef.current.unlockedDoors);
      } else {
        setScreen('PLAYING');
      }
    },
    [persistUpdate, screen]
  );

  const handleAdvanceRoom = useCallback(
    (targetRoomId: number, doorId: string, bonusPoints: number) => {
      const cur = stateRef.current;
      const completedSet = new Set(cur.completedRooms);
      completedSet.add(cur.currentRoom);
      const doorsSet = new Set(cur.unlockedDoors);
      doorsSet.add(doorId);

      const next: SavedMansionState = {
        ...cur,
        unlockedRoom: Math.max(cur.unlockedRoom, targetRoomId),
        completedRooms: Array.from(completedSet).sort((a, b) => a - b),
        unlockedDoors: Array.from(doorsSet),
        score: cur.unlockedDoors.includes(doorId) ? cur.score : cur.score + bonusPoints,
      };
      setState(next);
      saveMansionState(next);

      mansionAudio.playDoorUnlock();
      phaserRef.current?.openDoor(doorId);
      showToast(`Door Unlocked! Entering Room ${targetRoomId}…`);

      window.setTimeout(() => {
        setState((prev) => {
          const moved = { ...prev, currentRoom: targetRoomId };
          saveMansionState(moved);
          return moved;
        });
        setShowHint(false);
        phaserRef.current?.switchRoom(targetRoomId, next.interactedIds, next.unlockedDoors);
      }, 950);
    },
    [showToast]
  );

  const handleInteract = useCallback(
    (obj: InteractableDef) => {
      const cur = stateRef.current;
      const room = ROOMS.find((r) => r.id === cur.currentRoom) ?? ROOMS[0];

      // 1. Handle Door Objects
      if (obj.isDoor) {
        // Final Vault Door requires final_lock puzzle
        if (obj.requiresPuzzleSolved) {
          if (cur.solvedPuzzles.includes('final_lock')) {
            mansionAudio.playVictory();
            setScreen('VICTORY');
            return;
          }
          mansionAudio.playInspect();
          setActivePuzzle({
            type: 'final_lock',
            hint: obj.hintText ?? room.hint,
            sourceId: obj.id,
          });
          return;
        }

        // Standard locked room door
        if (obj.requiresItemId) {
          const hasKey = cur.inventory.some((i) => i.id === obj.requiresItemId);
          if (cur.unlockedDoors.includes(obj.id) && obj.doorTargetRoom) {
            handleAdvanceRoom(obj.doorTargetRoom, obj.id, 0);
            return;
          }
          if (!hasKey) {
            mansionAudio.playWrong();
            setInspection({
              title: obj.inspectTitle,
              text: obj.inspectText,
              flavorNote: 'Search the room carefully to find the key or solve its lock.',
              tone: 'warning',
            });
            return;
          }
          if (obj.doorTargetRoom) {
            handleAdvanceRoom(obj.doorTargetRoom, obj.id, obj.points ?? 150);
            return;
          }
        }
        return;
      }

      // 2. Handle Puzzle-triggering objects (Safe, Clock, Rune Pedestal)
      if (obj.triggersPuzzle) {
        if (cur.solvedPuzzles.includes(obj.triggersPuzzle)) {
          mansionAudio.playInspect();
          setInspection({
            title: `${obj.label} (Solved)`,
            text: 'You have already unlocked this antique mechanism and claimed its secret reward.',
            tone: 'teal',
          });
          return;
        }
        mansionAudio.playInspect();
        setActivePuzzle({
          type: obj.triggersPuzzle,
          hint: obj.hintText ?? room.hint,
          sourceId: obj.id,
        });
        return;
      }

      // 3. Regular Clue / Key / Lore Object
      const alreadyDone = cur.interactedIds.includes(obj.id);
      let gainedPoints = 0;
      let gainedItem = undefined;
      let gainedClue = undefined;

      if (!alreadyDone) {
        gainedPoints = obj.points ?? 0;
        const newInteracted = [...cur.interactedIds, obj.id];
        const newInventory = [...cur.inventory];
        const newClues = [...cur.clues];

        if (obj.givesItem && !newInventory.some((i) => i.id === obj.givesItem!.id)) {
          newInventory.push(obj.givesItem);
          gainedItem = obj.givesItem;
          mansionAudio.playPickupKey();
        } else if (obj.clue) {
          mansionAudio.playClue();
        } else {
          mansionAudio.playInspect();
        }

        if (obj.clue && !newClues.some((c) => c.id === obj.clue!.id)) {
          const entry = {
            ...obj.clue,
            roomId: room.id,
            roomName: room.shortTitle,
          };
          newClues.push(entry);
          gainedClue = entry;
        }

        const updated: SavedMansionState = {
          ...cur,
          score: cur.score + gainedPoints,
          interactedIds: newInteracted,
          inventory: newInventory,
          clues: newClues,
        };
        setState(updated);
        saveMansionState(updated);
        phaserRef.current?.syncState(newInteracted, cur.unlockedDoors);
        phaserRef.current?.celebrate(obj.givesItem ? 0xf5c85b : 0x2dd4bf);
      } else {
        mansionAudio.playInspect();
      }

      setInspection({
        title: obj.inspectTitle,
        text: obj.inspectText,
        flavorNote: obj.flavorNote,
        itemGained: gainedItem,
        clueGained: gainedClue,
        pointsGained: gainedPoints > 0 ? gainedPoints : undefined,
        tone: obj.kind === 'potions' || obj.kind === 'telescope' ? 'teal' : 'gold',
      });
    },
    [handleAdvanceRoom]
  );

  const handlePuzzleSolved = useCallback(() => {
    if (!activePuzzle) return;
    const { type, sourceId } = activePuzzle;
    setActivePuzzle(null);

    const cur = stateRef.current;
    const room = ROOMS.find((r) => r.id === cur.currentRoom) ?? ROOMS[0];
    const solvedSet = new Set(cur.solvedPuzzles);
    solvedSet.add(type);
    const interactedSet = new Set(cur.interactedIds);
    interactedSet.add(sourceId);

    if (type === 'final_lock') {
      const completedSet = new Set(cur.completedRooms);
      completedSet.add(5);
      const doorsSet = new Set(cur.unlockedDoors);
      doorsSet.add('door_observatory');

      const victoryState: SavedMansionState = {
        ...cur,
        score: cur.score + 350,
        completedRooms: Array.from(completedSet).sort((a, b) => a - b),
        solvedPuzzles: Array.from(solvedSet),
        interactedIds: Array.from(interactedSet),
        unlockedDoors: Array.from(doorsSet),
      };
      setState(victoryState);
      saveMansionState(victoryState);
      phaserRef.current?.openDoor('door_observatory');
      mansionAudio.playVictory();
      showToast('The Vault opens! Golden starlight pours forth…');

      window.setTimeout(() => {
        setScreen('VICTORY');
      }, 1250);
      return;
    }

    // Grant key & clue rewards for puzzles 1-3
    const rewardKey =
      type === 'code_lock'
        ? 'key_library'
        : type === 'clock_set'
          ? 'key_clock'
          : 'key_lab';
    const reward = REWARD_ITEMS[rewardKey];
    const newInventory = cur.inventory.some((i) => i.id === reward.item.id)
      ? cur.inventory
      : [...cur.inventory, reward.item];
    const newClues = cur.clues.some((c) => c.id === reward.clue.id)
      ? cur.clues
      : [...cur.clues, { ...reward.clue, roomId: room.id, roomName: room.shortTitle }];
    const pts = type === 'symbol_match' ? 260 : type === 'clock_set' ? 250 : 220;

    const updated: SavedMansionState = {
      ...cur,
      score: cur.score + pts,
      solvedPuzzles: Array.from(solvedSet),
      interactedIds: Array.from(interactedSet),
      inventory: newInventory,
      clues: newClues,
    };
    setState(updated);
    saveMansionState(updated);
    phaserRef.current?.syncState(updated.interactedIds, updated.unlockedDoors);
    phaserRef.current?.celebrate(type === 'symbol_match' ? 0x2dd4bf : 0xf5c85b);

    setInspection({
      title: reward.clue.title,
      text: reward.clue.text,
      itemGained: reward.item,
      clueGained: { ...reward.clue, roomId: room.id, roomName: room.shortTitle },
      pointsGained: pts,
      tone: type === 'symbol_match' ? 'teal' : 'gold',
    });
  }, [activePuzzle, showToast]);

  const handleUpdateSettings = useCallback((nextSettings: GameSettings) => {
    mansionAudio.updateSettings(nextSettings);
    setState((prev) => {
      const next = { ...prev, settings: nextSettings };
      saveMansionState(next);
      return next;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    mansionAudio.unlock();
    const nextEnabled = !stateRef.current.settings.musicEnabled;
    handleUpdateSettings({ ...stateRef.current.settings, musicEnabled: nextEnabled });
  }, [handleUpdateSettings]);

  const handleRestartRoom = useCallback(() => {
    mansionAudio.playButton();
    setInspection(null);
    setActivePuzzle(null);
    setShowHint(false);
    setScreen('PLAYING');
    phaserRef.current?.switchRoom(
      stateRef.current.currentRoom,
      stateRef.current.interactedIds,
      stateRef.current.unlockedDoors
    );
    showToast('Room reloaded');
  }, [showToast]);

  const handlePlayAgain = useCallback(() => {
    mansionAudio.unlock();
    mansionAudio.playButton();
    const fresh = resetMansionState(stateRef.current.settings);
    setState(fresh);
    setInspection(null);
    setActivePuzzle(null);
    setNotebookTab(null);
    setShowHint(false);
    setScreen('PLAYING');
    window.setTimeout(() => {
      phaserRef.current?.switchRoom(1, [], []);
    }, 30);
  }, []);

  const handleResetProgress = useCallback(() => {
    mansionAudio.playButton();
    const fresh = resetMansionState(stateRef.current.settings);
    setState(fresh);
    setSettingsMode(null);
    setScreen('TITLE_MENU');
  }, []);

  const modalOpen =
    screen === 'PAUSED' ||
    Boolean(inspection) ||
    Boolean(activePuzzle) ||
    Boolean(notebookTab) ||
    Boolean(settingsMode);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#0b0714] text-[#f4efe6]">
      {screen === 'TITLE_MENU' ? (
        <HomeScreen
          state={state}
          onPlay={handleStartRoom}
          onOpenInstructions={() => {
            mansionAudio.unlock();
            mansionAudio.playButton();
            setSettingsMode('instructions');
          }}
          onOpenSettings={() => {
            mansionAudio.unlock();
            mansionAudio.playButton();
            setSettingsMode('settings');
          }}
        />
      ) : (
        <div className="flex flex-col w-full h-full">
          <MansionHUD
            room={currentRoom}
            score={state.score}
            cluesCount={state.clues.length}
            inventory={state.inventory}
            musicEnabled={state.settings.musicEnabled}
            showHint={showHint}
            toastText={toast}
            onToggleHint={() => {
              mansionAudio.playButton();
              setShowHint((h) => !h);
            }}
            onOpenNotebook={(tab) => {
              mansionAudio.playButton();
              setNotebookTab(tab);
            }}
            onOpenSettings={() => {
              mansionAudio.playButton();
              setSettingsMode('settings');
            }}
            onToggleMusic={handleToggleMusic}
            onPause={() => {
              mansionAudio.playButton();
              setScreen('PAUSED');
            }}
            onRestart={handleRestartRoom}
            onHome={() => {
              mansionAudio.playButton();
              setScreen('TITLE_MENU');
            }}
          />

          <main className="relative flex-1 min-h-0 w-full overflow-hidden">
            <PhaserMansion
              ref={phaserRef}
              initialRoomId={state.currentRoom}
              interactedIds={state.interactedIds}
              unlockedDoors={state.unlockedDoors}
              modalPaused={modalOpen || screen === 'VICTORY'}
              onInteract={handleInteract}
            />
          </main>
        </div>
      )}

      {/* Clue / Item Inspection Modal */}
      {inspection && (
        <InspectModal inspection={inspection} onClose={() => setInspection(null)} />
      )}

      {/* Interactive Puzzle Window */}
      {activePuzzle && (
        <PuzzleModal
          puzzleType={activePuzzle.type}
          hintText={activePuzzle.hint}
          onSolve={handlePuzzleSolved}
          onClose={() => setActivePuzzle(null)}
        />
      )}

      {/* Clue Notebook & Mansion Map */}
      {notebookTab && (
        <NotebookModal
          initialTab={notebookTab}
          clues={state.clues}
          unlockedRoom={state.unlockedRoom}
          currentRoom={state.currentRoom}
          completedRooms={state.completedRooms}
          onSelectRoom={(rid) => {
            setNotebookTab(null);
            handleStartRoom(rid);
          }}
          onClose={() => setNotebookTab(null)}
        />
      )}

      {/* Pause Menu Overlay */}
      {screen === 'PAUSED' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#07040e]/78 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xs bg-[#170f28] rounded-2xl border border-[#e8b84b]/45 p-6 text-center shadow-2xl space-y-4">
            <h2 className="font-display font-bold text-2xl text-[#fde68a]">Game Paused</h2>
            <p className="text-xs text-purple-200/80">
              {currentRoom.shortTitle} · Score {state.score}
            </p>
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  mansionAudio.playButton();
                  setScreen('PLAYING');
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-b from-[#f5c85b] to-[#c9962d] text-[#120b21] font-display font-bold text-sm"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Resume
              </button>
              <button
                type="button"
                onClick={handleRestartRoom}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#24183b] hover:bg-[#312150] border border-[#e8b84b]/25 text-sm font-semibold text-purple-100"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Restart Room
              </button>
              <button
                type="button"
                onClick={() => {
                  mansionAudio.playButton();
                  setScreen('TITLE_MENU');
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#110a1f] hover:bg-[#1e1333] border border-white/15 text-sm font-semibold text-purple-200"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                Home Screen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instructions / Settings Modal */}
      {settingsMode && (
        <SettingsModal
          mode={settingsMode}
          settings={state.settings}
          onUpdateSettings={handleUpdateSettings}
          onResetProgress={handleResetProgress}
          onClose={() => setSettingsMode(null)}
        />
      )}

      {/* Mystery Solved Finale */}
      {screen === 'VICTORY' && (
        <VictoryModal
          state={state}
          onPlayAgain={handlePlayAgain}
          onHome={() => {
            mansionAudio.playButton();
            setScreen('TITLE_MENU');
          }}
        />
      )}
    </div>
  );
}
