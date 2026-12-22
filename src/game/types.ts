export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY';

export type PuzzleType = 'code_lock' | 'clock_set' | 'symbol_match' | 'final_lock';

export type InteractableKind =
  | 'painting'
  | 'drawer'
  | 'bookshelf'
  | 'desk'
  | 'globe'
  | 'safe'
  | 'pocketwatch'
  | 'ledger'
  | 'grandfather_clock'
  | 'potions'
  | 'alchemy_desk'
  | 'telescope'
  | 'rune_pedestal'
  | 'pedestal_1'
  | 'pedestal_2'
  | 'pedestal_3'
  | 'candelabra'
  | 'door';

export interface InventoryItem {
  id: string;
  name: string;
  shortDesc: string;
  icon: 'key' | 'note' | 'watch' | 'elixir' | 'seal' | 'lens';
  color: string;
}

export interface ClueEntry {
  id: string;
  roomId: number;
  roomName: string;
  title: string;
  text: string;
  highlight?: string;
}

export interface InteractableDef {
  id: string;
  label: string;
  kind: InteractableKind;
  x: number;
  y: number;
  w: number;
  h: number;
  actionLabel: string;
  inspectTitle: string;
  inspectText: string;
  flavorNote?: string;
  clue?: Omit<ClueEntry, 'roomId' | 'roomName'>;
  givesItem?: InventoryItem;
  requiresItemId?: string;
  requiresPuzzleSolved?: boolean;
  triggersPuzzle?: PuzzleType;
  isDoor?: boolean;
  doorTargetRoom?: number;
  points?: number;
  hintText?: string;
}

export interface SconceDef {
  x: number;
  y: number;
  radius?: number;
}

export interface RugDef {
  x: number;
  y: number;
  w: number;
  h: number;
  primary: number;
  trim: number;
}

export interface WindowDef {
  x: number;
  w: number;
}

export interface PropDef {
  kind: 'pillar' | 'chair' | 'plant' | 'table' | 'vase' | 'crate' | 'carpet_runner';
  x: number;
  y: number;
  w?: number;
  h?: number;
  color?: number;
}

export interface RoomDef {
  id: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  objective: string;
  hint: string;
  floorStyle: 'marble' | 'oak' | 'parquet' | 'slate' | 'celestial';
  floorColorA: number;
  floorColorB: number;
  wallColor: number;
  trimColor: number;
  ambientColor: number;
  playerStart: { x: number; y: number };
  windows: WindowDef[];
  sconces: SconceDef[];
  rugs: RugDef[];
  props: PropDef[];
  interactables: InteractableDef[];
  puzzleType?: PuzzleType;
  doorId: string;
}

export interface GameSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
}

export interface SavedMansionState {
  unlockedRoom: number;
  completedRooms: number[];
  currentRoom: number;
  score: number;
  clues: ClueEntry[];
  inventory: InventoryItem[];
  interactedIds: string[];
  solvedPuzzles: PuzzleType[];
  unlockedDoors: string[];
  settings: GameSettings;
}

export interface ActiveInspection {
  title: string;
  text: string;
  flavorNote?: string;
  itemGained?: InventoryItem;
  clueGained?: ClueEntry;
  pointsGained?: number;
  tone?: 'gold' | 'teal' | 'warning';
}

export interface MansionHudState {
  roomId: number;
  roomTitle: string;
  roomSubtitle: string;
  objective: string;
  score: number;
  cluesCount: number;
  inventoryCount: number;
  doorUnlocked: boolean;
  puzzleSolved: boolean;
  toastText: string | null;
}
