import { GameSettings, SavedMansionState } from './types';

const STORAGE_KEY = 'mystery_mansion_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.35,
  sfxVolume: 0.72,
};

export const INITIAL_STATE: SavedMansionState = {
  unlockedRoom: 1,
  completedRooms: [],
  currentRoom: 1,
  score: 0,
  clues: [],
  inventory: [],
  interactedIds: [],
  solvedPuzzles: [],
  unlockedDoors: [],
  settings: { ...DEFAULT_SETTINGS },
};

export function loadMansionState(): SavedMansionState {
  if (typeof window === 'undefined') return cloneInitial();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneInitial();
    const p = JSON.parse(raw) as Partial<SavedMansionState>;
    return {
      unlockedRoom: Math.max(1, Math.min(5, Number(p.unlockedRoom) || 1)),
      completedRooms: Array.isArray(p.completedRooms) ? p.completedRooms : [],
      currentRoom: Math.max(1, Math.min(5, Number(p.currentRoom) || 1)),
      score: Number(p.score) || 0,
      clues: Array.isArray(p.clues) ? p.clues : [],
      inventory: Array.isArray(p.inventory) ? p.inventory : [],
      interactedIds: Array.isArray(p.interactedIds) ? p.interactedIds : [],
      solvedPuzzles: Array.isArray(p.solvedPuzzles) ? p.solvedPuzzles : [],
      unlockedDoors: Array.isArray(p.unlockedDoors) ? p.unlockedDoors : [],
      settings: {
        musicEnabled:
          typeof p.settings?.musicEnabled === 'boolean'
            ? p.settings.musicEnabled
            : DEFAULT_SETTINGS.musicEnabled,
        sfxEnabled:
          typeof p.settings?.sfxEnabled === 'boolean'
            ? p.settings.sfxEnabled
            : DEFAULT_SETTINGS.sfxEnabled,
        musicVolume:
          typeof p.settings?.musicVolume === 'number'
            ? p.settings.musicVolume
            : DEFAULT_SETTINGS.musicVolume,
        sfxVolume:
          typeof p.settings?.sfxVolume === 'number'
            ? p.settings.sfxVolume
            : DEFAULT_SETTINGS.sfxVolume,
      },
    };
  } catch {
    return cloneInitial();
  }
}

export function saveMansionState(state: SavedMansionState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function resetMansionState(preserveSettings?: GameSettings): SavedMansionState {
  const next: SavedMansionState = {
    ...cloneInitial(),
    settings: preserveSettings ? { ...preserveSettings } : { ...DEFAULT_SETTINGS },
  };
  saveMansionState(next);
  return next;
}

function cloneInitial(): SavedMansionState {
  return {
    ...INITIAL_STATE,
    completedRooms: [],
    clues: [],
    inventory: [],
    interactedIds: [],
    solvedPuzzles: [],
    unlockedDoors: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}
