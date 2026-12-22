import Phaser from 'phaser';
import { mansionAudio } from './audio';
import { ROOM_HEIGHT, ROOM_WIDTH, ROOMS } from './rooms';
import { InteractableDef, RoomDef } from './types';

export interface MansionSceneCallbacks {
  onInteract: (obj: InteractableDef) => void;
}

interface DustMote {
  obj: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

interface SconceFlame {
  flame: Phaser.GameObjects.Ellipse;
  halo: Phaser.GameObjects.Ellipse;
  phase: number;
  baseScale: number;
}

interface InteractiveVisual {
  def: InteractableDef;
  container: Phaser.GameObjects.Container;
  halo: Phaser.GameObjects.Ellipse;
  tag: Phaser.GameObjects.Text;
  leftDoor?: Phaser.GameObjects.Rectangle;
  rightDoor?: Phaser.GameObjects.Rectangle;
  lightShaft?: Phaser.GameObjects.Polygon;
  sparkleDot?: Phaser.GameObjects.Arc;
  checkmark?: Phaser.GameObjects.Text;
  doorOpened?: boolean;
}

export class MansionScene extends Phaser.Scene {
  private callbacks: MansionSceneCallbacks;
  private roomDef: RoomDef = ROOMS[0];
  private interactedIds = new Set<string>();
  private unlockedDoors = new Set<string>();
  private modalPaused = false;

  private player!: Phaser.GameObjects.Container;
  private playerBody!: Phaser.GameObjects.Container;
  private playerLanternGlow!: Phaser.GameObjects.Ellipse;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private playerFacing = { x: 0, y: -1 };
  private walkPhase = 0;
  private stepCooldown = 0;
  private walkTarget: { x: number; y: number; pendingObj?: InteractableDef } | null = null;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
  };

  private interactables: Map<string, InteractiveVisual> = new Map();
  private dustMotes: DustMote[] = [];
  private flames: SconceFlame[] = [];
  private pendulum?: Phaser.GameObjects.Rectangle;

  private promptBox!: Phaser.GameObjects.Container;
  private promptText!: Phaser.GameObjects.Text;
  private nearestObj: InteractableDef | null = null;

  private readonly bounds = { minX: 98, maxX: ROOM_WIDTH - 98, minY: 208, maxY: ROOM_HEIGHT - 68 };

  constructor(callbacks: MansionSceneCallbacks) {
    super('MansionScene');
    this.callbacks = callbacks;
  }

  public configure(
    roomId: number,
    interactedIds: string[],
    unlockedDoors: string[],
    modalPaused = false
  ) {
    this.roomDef = ROOMS.find((r) => r.id === roomId) ?? ROOMS[0];
    this.interactedIds = new Set(interactedIds);
    this.unlockedDoors = new Set(unlockedDoors);
    this.modalPaused = modalPaused;
  }

  public switchRoom(roomId: number, interactedIds: string[], unlockedDoors: string[]) {
    this.configure(roomId, interactedIds, unlockedDoors, false);
    this.scene.restart();
  }

  public setModalPaused(paused: boolean) {
    this.modalPaused = paused;
    if (paused) {
      this.walkTarget = null;
    }
  }

  public syncState(interactedIds: string[], unlockedDoors: string[]) {
    this.interactedIds = new Set(interactedIds);
    this.unlockedDoors = new Set(unlockedDoors);
    this.refreshInteractableStates();
  }

  public playDoorOpenAnimation(doorId: string) {
    const vis = this.interactables.get(doorId);
    if (!vis || vis.doorOpened) return;
    vis.doorOpened = true;
    if (vis.lightShaft) {
      this.tweens.add({ targets: vis.lightShaft, alpha: 0.72, duration: 600, ease: 'Cubic.easeOut' });
    }
    if (vis.leftDoor) {
      this.tweens.add({ targets: vis.leftDoor, scaleX: 0.14, x: vis.leftDoor.x - 16, duration: 680, ease: 'Cubic.easeInOut' });
    }
    if (vis.rightDoor) {
      this.tweens.add({ targets: vis.rightDoor, scaleX: 0.14, x: vis.rightDoor.x + 16, duration: 680, ease: 'Cubic.easeInOut' });
    }
    this.spawnGoldenBurst(vis.def.x, vis.def.y, 0xf5c85b, 22);
  }

  public spawnCelebrationBurst(x?: number, y?: number, color = 0xe8b84b) {
    this.spawnGoldenBurst(x ?? this.player.x, y ?? this.player.y - 20, color, 20);
  }

  create() {
    this.interactables.clear();
    this.dustMotes = [];
    this.flames = [];
    this.pendulum = undefined;
    this.walkTarget = null;
    this.nearestObj = null;

    // 1. Soft dark vignette base
    this.cameras.main.setBackgroundColor(this.roomDef.ambientColor);
    this.cameras.main.fadeIn(420, 11, 7, 20);

    // 2. Room architecture & patterned floor
    this.drawRoomFloor();
    this.drawRoomWalls();
    this.drawWindowsAndMoonbeams();
    this.drawRugs();
    this.drawProps();
    this.drawSconces();

    // 3. Interactive objects & doors
    this.createInteractables();

    // 4. Player character with handheld glowing brass lantern
    this.createPlayer();

    // 5. Floating dust motes / atmospheric embers
    this.createDustMotes();

    // 6. Floating proximity prompt
    this.createPrompt();

    // 7. Gentle perimeter vignette border overlay
    this.drawVignette();

    // 8. Input bindings
    this.setupInputs();

    this.refreshInteractableStates();
  }

  private drawRoomFloor() {
    const g = this.add.graphics().setDepth(0);
    const fx = 56;
    const fy = 186;
    const fw = ROOM_WIDTH - 112;
    const fh = ROOM_HEIGHT - 216;

    // Deep baseboard border
    g.fillStyle(0x0c0714, 1);
    g.fillRect(fx - 8, fy - 4, fw + 16, fh + 14);

    if (this.roomDef.floorStyle === 'marble') {
      const size = 56;
      for (let y = fy; y < fy + fh; y += size) {
        for (let x = fx; x < fx + fw; x += size) {
          const even = (Math.floor(x / size) + Math.floor(y / size)) % 2 === 0;
          g.fillStyle(even ? this.roomDef.floorColorA : this.roomDef.floorColorB, 1);
          g.fillRect(x, y, Math.min(size, fx + fw - x), Math.min(size, fy + fh - y));
        }
      }
      // Subtle gold vein lines
      g.lineStyle(1, 0xd4a43c, 0.08);
      for (let y = fy; y <= fy + fh; y += size) g.lineBetween(fx, y, fx + fw, y);
      for (let x = fx; x <= fx + fw; x += size) g.lineBetween(x, fy, x, fy + fh);
    } else if (this.roomDef.floorStyle === 'oak') {
      g.fillStyle(this.roomDef.floorColorB, 1);
      g.fillRect(fx, fy, fw, fh);
      const plankH = 28;
      for (let row = 0; row * plankH < fh; row++) {
        const y = fy + row * plankH;
        g.fillStyle(row % 2 === 0 ? this.roomDef.floorColorA : this.roomDef.floorColorB, 1);
        g.fillRect(fx, y, fw, plankH - 1);
        g.lineStyle(1, 0x0f0808, 0.45);
        g.lineBetween(fx, y, fx + fw, y);
        const offset = (row % 2) * 70;
        for (let x = fx + offset; x < fx + fw; x += 140) {
          g.lineBetween(x, y, x, y + plankH);
        }
      }
    } else if (this.roomDef.floorStyle === 'parquet') {
      const size = 64;
      for (let y = fy; y < fy + fh; y += size) {
        for (let x = fx; x < fx + fw; x += size) {
          const even = (Math.floor(x / size) + Math.floor(y / size)) % 2 === 0;
          g.fillStyle(even ? this.roomDef.floorColorA : this.roomDef.floorColorB, 1);
          g.fillRect(x, y, Math.min(size, fx + fw - x), Math.min(size, fy + fh - y));
          g.lineStyle(1, 0xe8b84b, 0.12);
          g.strokeRect(x + 8, y + 8, Math.min(size, fx + fw - x) - 16, Math.min(size, fy + fh - y) - 16);
        }
      }
    } else if (this.roomDef.floorStyle === 'slate') {
      const size = 70;
      for (let y = fy; y < fy + fh; y += size) {
        for (let x = fx; x < fx + fw; x += size) {
          const tint = ((x * 7 + y * 13) % 3) === 0 ? 0x1b2432 : this.roomDef.floorColorA;
          g.fillStyle(tint, 1);
          g.fillRoundedRect(x + 2, y + 2, Math.min(size, fx + fw - x) - 4, Math.min(size, fy + fh - y) - 4, 4);
        }
      }
      // Arcane alchemy brass floor circle
      const cx = ROOM_WIDTH / 2;
      const cy = 368;
      g.lineStyle(2.5, 0x2dd4bf, 0.42);
      g.strokeCircle(cx, cy, 132);
      g.lineStyle(1.5, 0xe8b84b, 0.35);
      g.strokeCircle(cx, cy, 108);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        g.lineBetween(cx + Math.cos(a) * 108, cy + Math.sin(a) * 108, cx + Math.cos(a) * 132, cy + Math.sin(a) * 132);
      }
    } else {
      // Celestial Vault floor
      g.fillStyle(this.roomDef.floorColorB, 1);
      g.fillRect(fx, fy, fw, fh);
      const cx = ROOM_WIDTH / 2;
      const cy = 378;
      g.lineStyle(2, 0xe8b84b, 0.32);
      g.strokeCircle(cx, cy, 200);
      g.lineStyle(1.5, 0xc084fc, 0.25);
      g.strokeCircle(cx, cy, 145);
      // Star compass lines
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        g.lineBetween(cx, cy, cx + Math.cos(a) * 200, cy + Math.sin(a) * 200);
      }
      // Subtle floor starlight dots
      g.fillStyle(0xfef08a, 0.35);
      for (let i = 0; i < 36; i++) {
        const sx = fx + 40 + ((i * 197) % (fw - 80));
        const sy = fy + 24 + ((i * 127) % (fh - 48));
        g.fillCircle(sx, sy, (i % 3) + 1);
      }
    }
  }

  private drawRoomWalls() {
    const g = this.add.graphics().setDepth(2);

    // Back wall upper surface
    g.fillStyle(this.roomDef.wallColor, 1);
    g.fillRect(56, 36, ROOM_WIDTH - 112, 150);

    // Ornate wainscoting panels along lower wall
    g.fillStyle(0x0f091a, 0.52);
    g.fillRect(56, 134, ROOM_WIDTH - 112, 52);

    g.lineStyle(2, this.roomDef.trimColor, 0.38);
    for (let px = 80; px < ROOM_WIDTH - 90; px += 92) {
      g.strokeRoundedRect(px, 142, 72, 34, 3);
      g.lineStyle(1, this.roomDef.trimColor, 0.14);
      g.strokeRoundedRect(px + 4, 52, 64, 72, 3);
      g.lineStyle(2, this.roomDef.trimColor, 0.38);
    }

    // Golden crown molding & dado rail
    g.fillStyle(this.roomDef.trimColor, 0.65);
    g.fillRect(48, 34, ROOM_WIDTH - 96, 6);
    g.fillRect(52, 132, ROOM_WIDTH - 104, 3);
    g.fillRect(52, 184, ROOM_WIDTH - 104, 4);

    // Thick side stone walls framing the room
    g.fillStyle(0x10091c, 1);
    g.fillRect(0, 0, 56, ROOM_HEIGHT);
    g.fillRect(ROOM_WIDTH - 56, 0, 56, ROOM_HEIGHT);
    g.fillRect(0, 0, ROOM_WIDTH, 36);
    g.fillRect(0, ROOM_HEIGHT - 30, ROOM_WIDTH, 30);

    g.lineStyle(2.5, this.roomDef.trimColor, 0.42);
    g.lineBetween(56, 36, 56, ROOM_HEIGHT - 30);
    g.lineBetween(ROOM_WIDTH - 56, 36, ROOM_WIDTH - 56, ROOM_HEIGHT - 30);
    g.lineBetween(56, ROOM_HEIGHT - 30, ROOM_WIDTH - 56, ROOM_HEIGHT - 30);
  }

  private drawWindowsAndMoonbeams() {
    this.roomDef.windows.forEach((win) => {
      const g = this.add.graphics().setDepth(3);
      const wx = win.x - win.w / 2;
      const wy = 48;
      const wh = 98;

      // Arched gothic window frame
      g.fillStyle(0x1e2b5c, 0.92);
      g.fillRoundedRect(wx, wy, win.w, wh, { tl: 42, tr: 42, bl: 4, br: 4 });
      // Moonlit sky glow inside glass
      g.fillStyle(0x6d7bd1, 0.35);
      g.fillRoundedRect(wx + 8, wy + 10, win.w - 16, wh - 18, { tl: 34, tr: 34, bl: 2, br: 2 });
      // Tiny glowing crescent moon / stars in upper pane
      g.fillStyle(0xfef08a, 0.72);
      g.fillCircle(win.x - 10, wy + 34, 8);
      g.fillStyle(0x313e76, 1);
      g.fillCircle(win.x - 6, wy + 32, 7);

      // Mullions
      g.lineStyle(3, 0x0f091a, 0.92);
      g.lineBetween(win.x, wy + 2, win.x, wy + wh);
      g.lineBetween(wx, wy + 52, wx + win.w, wy + 52);
      g.lineStyle(2.5, this.roomDef.trimColor, 0.65);
      g.strokeRoundedRect(wx, wy, win.w, wh, { tl: 42, tr: 42, bl: 4, br: 4 });

      // Slanted moonlight shaft falling softly across the floor
      const beam = this.add.graphics().setDepth(4);
      beam.fillStyle(0x9cb4ff, 0.065);
      beam.beginPath();
      beam.moveTo(wx + 6, wy + wh + 38);
      beam.lineTo(wx + win.w - 6, wy + wh + 38);
      beam.lineTo(wx + win.w + 48, 430);
      beam.lineTo(wx - 28, 430);
      beam.closePath();
      beam.fillPath();
    });
  }

  private drawRugs() {
    this.roomDef.rugs.forEach((rug) => {
      const g = this.add.graphics().setDepth(5);
      const x = rug.x - rug.w / 2;
      const y = rug.y - rug.h / 2;

      // Shadow
      g.fillStyle(0x000000, 0.3);
      g.fillRoundedRect(x + 4, y + 6, rug.w, rug.h, 8);
      // Base velvet rug
      g.fillStyle(rug.primary, 0.94);
      g.fillRoundedRect(x, y, rug.w, rug.h, 8);
      // Golden border frame
      g.lineStyle(3, rug.trim, 0.72);
      g.strokeRoundedRect(x + 8, y + 8, rug.w - 16, rug.h - 16, 5);
      g.lineStyle(1.5, rug.trim, 0.35);
      g.strokeRoundedRect(x + 18, y + 18, rug.w - 36, rug.h - 36, 4);

      // Center diamond medallion
      g.fillStyle(rug.trim, 0.16);
      g.beginPath();
      g.moveTo(rug.x, rug.y - 26);
      g.lineTo(rug.x + 38, rug.y);
      g.lineTo(rug.x, rug.y + 26);
      g.lineTo(rug.x - 38, rug.y);
      g.closePath();
      g.fillPath();
    });
  }

  private drawProps() {
    this.roomDef.props.forEach((p) => {
      const g = this.add.graphics().setDepth(8);
      if (p.kind === 'pillar') {
        g.fillStyle(0x000000, 0.35);
        g.fillEllipse(p.x + 4, p.y + 26, 46, 18);
        g.fillStyle(0x2d2142, 1);
        g.fillRoundedRect(p.x - 18, p.y - 54, 36, 80, 4);
        g.fillStyle(this.roomDef.trimColor, 0.65);
        g.fillRoundedRect(p.x - 22, p.y - 58, 44, 10, 3);
        g.fillRoundedRect(p.x - 22, p.y + 18, 44, 10, 3);
      } else if (p.kind === 'plant') {
        g.fillStyle(0x000000, 0.3);
        g.fillEllipse(p.x + 3, p.y + 16, 36, 16);
        g.fillStyle(0x4c2e1c, 1);
        g.fillRoundedRect(p.x - 12, p.y, 24, 20, 4);
        g.fillStyle(0x1f5c43, 1);
        g.fillCircle(p.x - 10, p.y - 10, 14);
        g.fillCircle(p.x + 10, p.y - 10, 14);
        g.fillCircle(p.x, p.y - 18, 15);
        g.fillStyle(0x2dd4bf, 0.2);
        g.fillCircle(p.x - 4, p.y - 16, 7);
      } else if (p.kind === 'vase') {
        g.fillStyle(0x000000, 0.26);
        g.fillEllipse(p.x + 3, p.y + 14, 26, 12);
        g.fillStyle(0x521d46, 1);
        g.fillEllipse(p.x, p.y, 22, 28);
        g.fillStyle(this.roomDef.trimColor, 0.8);
        g.fillRect(p.x - 7, p.y - 18, 14, 7);
      } else if (p.kind === 'chair') {
        g.fillStyle(0x000000, 0.28);
        g.fillRoundedRect(p.x - 20, p.y - 10, 44, 28, 6);
        g.fillStyle(0x5c1f40, 1);
        g.fillRoundedRect(p.x - 18, p.y - 12, 36, 26, 6);
        g.lineStyle(2, this.roomDef.trimColor, 0.65);
        g.strokeRoundedRect(p.x - 18, p.y - 12, 36, 26, 6);
      } else if (p.kind === 'crate') {
        g.fillStyle(0x000000, 0.35);
        g.fillRect(p.x - 20, p.y - 14, 48, 38);
        g.fillStyle(0x4b2f21, 1);
        g.fillRect(p.x - 22, p.y - 18, 44, 36);
        g.lineStyle(2, 0x26150d, 1);
        g.strokeRect(p.x - 22, p.y - 18, 44, 36);
        g.lineBetween(p.x - 22, p.y - 18, p.x + 22, p.y + 18);
      }
    });
  }

  private drawSconces() {
    this.roomDef.sconces.forEach((sc, i) => {
      const r = sc.radius ?? 120;
      const halo = this.add.ellipse(sc.x, sc.y, r * 2, r * 1.6, 0xf5b841, 0.14);
      halo.setDepth(11);
      halo.setBlendMode(Phaser.BlendModes.ADD);

      const holder = this.add.graphics().setDepth(12);
      holder.fillStyle(0x8a6423, 1);
      holder.fillRect(sc.x - 3, sc.y, 6, 16);
      holder.fillRect(sc.x - 9, sc.y - 2, 18, 4);
      holder.fillStyle(0xfef3c7, 1);
      holder.fillRect(sc.x - 2.5, sc.y - 11, 5, 10);

      const flame = this.add.ellipse(sc.x, sc.y - 16, 8, 13, 0xfde047, 0.96);
      flame.setDepth(13);

      this.flames.push({
        flame,
        halo,
        phase: i * 1.7,
        baseScale: 1,
      });
    });
  }

  private createInteractables() {
    this.roomDef.interactables.forEach((obj) => {
      const container = this.add.container(obj.x, obj.y).setDepth(obj.isDoor ? 14 : 18);

      // Soft pulsing interaction aura
      const isTeal =
        obj.kind === 'potions' ||
        obj.kind === 'rune_pedestal' ||
        obj.kind === 'telescope' ||
        obj.kind === 'pedestal_3';
      const auraColor = isTeal ? 0x2dd4bf : 0xf5c85b;

      const halo = this.add.ellipse(0, 8, obj.w + 26, obj.h + 18, auraColor, 0.16);
      halo.setStrokeStyle(1.8, auraColor, 0.55);
      container.add(halo);

      let leftDoor: Phaser.GameObjects.Rectangle | undefined;
      let rightDoor: Phaser.GameObjects.Rectangle | undefined;
      let lightShaft: Phaser.GameObjects.Polygon | undefined;

      this.drawInteractableArt(container, obj, (parts) => {
        leftDoor = parts.leftDoor;
        rightDoor = parts.rightDoor;
        lightShaft = parts.lightShaft;
      });

      // Tiny gleaming clue sparkle dot when not yet inspected
      const sparkleDot = this.add.circle(obj.w / 2 - 6, -obj.h / 2 + 6, 5.5, auraColor);
      sparkleDot.setStrokeStyle(1.5, 0xffffff);
      this.tweens.add({
        targets: sparkleDot,
        scaleX: 1.45,
        scaleY: 1.45,
        alpha: 0.45,
        duration: 950,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      container.add(sparkleDot);

      // Checkmark shown after inspecting non-door item
      const checkmark = this.add
        .text(obj.w / 2 - 6, -obj.h / 2 + 6, '✓', {
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#34d399',
          stroke: '#0b0714',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setVisible(false);
      container.add(checkmark);

      // Clean floating label shown beneath
      const tag = this.add
        .text(0, obj.h / 2 + 12, obj.label, {
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#f8eed2',
          backgroundColor: 'rgba(11, 7, 20, 0.85)',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setAlpha(0.75);
      container.add(tag);

      // Click hit zone
      const zone = this.add.zone(0, 0, obj.w + 22, obj.h + 22);
      zone.setInteractive({ useHandCursor: true });

      zone.on('pointerover', () => {
        if (this.modalPaused) return;
        this.tweens.add({ targets: halo, alpha: 0.36, scaleX: 1.07, scaleY: 1.07, duration: 150 });
        tag.setAlpha(1);
      });

      zone.on('pointerout', () => {
        this.tweens.add({ targets: halo, alpha: 0.16, scaleX: 1, scaleY: 1, duration: 150 });
        tag.setAlpha(0.75);
      });

      zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        pointer.event.stopPropagation();
        if (this.modalPaused) return;
        mansionAudio.unlock();
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, obj.x, obj.y);
        if (dist <= 135) {
          this.callbacks.onInteract(obj);
        } else {
          // Walk over and automatically interact on arrival!
          const standY = Math.min(this.bounds.maxY, obj.isDoor ? obj.y + 68 : obj.y + 42);
          this.walkTarget = {
            x: Phaser.Math.Clamp(obj.x, this.bounds.minX, this.bounds.maxX),
            y: Phaser.Math.Clamp(standY, this.bounds.minY, this.bounds.maxY),
            pendingObj: obj,
          };
        }
      });

      container.add(zone);

      this.interactables.set(obj.id, {
        def: obj,
        container,
        halo,
        tag,
        leftDoor,
        rightDoor,
        lightShaft,
        sparkleDot,
        checkmark,
        doorOpened: this.unlockedDoors.has(obj.id),
      });
    });
  }

  private drawInteractableArt(
    c: Phaser.GameObjects.Container,
    obj: InteractableDef,
    onDoorParts: (parts: {
      leftDoor?: Phaser.GameObjects.Rectangle;
      rightDoor?: Phaser.GameObjects.Rectangle;
      lightShaft?: Phaser.GameObjects.Polygon;
    }) => void
  ) {
    const g = this.add.graphics();

    if (obj.isDoor) {
      const w = obj.w;
      const h = obj.h;
      // Glowing light shaft revealed when door unlocks
      const shaft = this.add.polygon(0, 62, [-w * 0.42, -55, w * 0.42, -55, w * 0.85, 86, -w * 0.85, 86], 0xfde047, 0);
      shaft.setBlendMode(Phaser.BlendModes.ADD);
      c.add(shaft);

      // Ornate carved frame
      g.fillStyle(0x2a1a10, 1);
      g.fillRoundedRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 12, { tl: 44, tr: 44, bl: 4, br: 4 });
      g.lineStyle(3.5, 0xe8b84b, 0.92);
      g.strokeRoundedRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 12, { tl: 44, tr: 44, bl: 4, br: 4 });

      // Interior glow behind doors
      g.fillStyle(0xfef08a, 0.25);
      g.fillRoundedRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, { tl: 36, tr: 36, bl: 2, br: 2 });
      c.add(g);

      const leftDoor = this.add.rectangle(-w / 4, 4, w / 2 - 4, h - 10, 0x3b1f2c);
      leftDoor.setStrokeStyle(2, 0xd4a43c, 0.85);
      const rightDoor = this.add.rectangle(w / 4, 4, w / 2 - 4, h - 10, 0x3b1f2c);
      rightDoor.setStrokeStyle(2, 0xd4a43c, 0.85);

      const handleL = this.add.circle(-10, 8, 4.5, 0xf5c85b);
      const handleR = this.add.circle(10, 8, 4.5, 0xf5c85b);
      const crest = this.add.circle(0, -h / 2 + 12, 10, 0x1b1230);
      crest.setStrokeStyle(2, 0xf5c85b);

      c.add([leftDoor, rightDoor, handleL, handleR, crest]);
      onDoorParts({ leftDoor, rightDoor, lightShaft: shaft });
      return;
    }

    if (obj.kind === 'painting') {
      g.fillStyle(0x000000, 0.45);
      g.fillRect(-38, -28, 82, 62);
      g.fillStyle(0xe8b84b, 1);
      g.fillRoundedRect(-42, -32, 84, 64, 4);
      g.fillStyle(0x2d1d45, 1);
      g.fillRect(-34, -24, 68, 48);
      // Silhouette portrait
      g.fillStyle(0xd8b4fe, 0.72);
      g.fillCircle(0, -8, 9);
      g.fillEllipse(0, 12, 26, 20);
      c.setAngle(-3.5);
    } else if (obj.kind === 'drawer') {
      g.fillStyle(0x000000, 0.35);
      g.fillRoundedRect(-46, -18, 96, 46, 5);
      g.fillStyle(0x4a2518, 1);
      g.fillRoundedRect(-48, -22, 96, 44, 5);
      g.lineStyle(2, 0xe8b84b, 0.82);
      g.strokeRoundedRect(-48, -22, 96, 44, 5);
      g.strokeRect(-40, -14, 36, 28);
      g.strokeRect(4, -14, 36, 28);
      g.fillStyle(0xf5c85b, 1);
      g.fillCircle(-22, 0, 3);
      g.fillCircle(22, 0, 3);
      // Wax sealed letter corner peeking out
      g.fillStyle(0xfef3c7, 0.95);
      g.fillRect(-10, -27, 22, 14);
      g.fillStyle(0x9333ea, 1);
      g.fillCircle(1, -20, 3.5);
    } else if (obj.kind === 'candelabra') {
      g.fillStyle(0x000000, 0.3);
      g.fillEllipse(0, 16, 42, 16);
      g.fillStyle(0xd4a43c, 1);
      g.fillRect(-3, -12, 6, 28);
      g.fillRect(-18, -10, 36, 4);
      g.fillCircle(0, 14, 10);
      [-15, 0, 15].forEach((cx) => {
        g.fillStyle(0xfef3c7, 1);
        g.fillRect(cx - 2.5, -24, 5, 14);
        g.fillStyle(0xfde047, 1);
        g.fillEllipse(cx, -28, 7, 10);
      });
    } else if (obj.kind === 'bookshelf') {
      g.fillStyle(0x000000, 0.42);
      g.fillRoundedRect(-40, -52, 86, 110, 4);
      g.fillStyle(0x3a1f16, 1);
      g.fillRoundedRect(-42, -54, 84, 108, 4);
      g.lineStyle(2.5, 0xd4a43c, 0.78);
      g.strokeRoundedRect(-42, -54, 84, 108, 4);
      const bookCols = [0x9f1239, 0x581c87, 0x1d4ed8, 0xb45309, 0x0f766e, 0xe8b84b];
      for (let shelf = 0; shelf < 3; shelf++) {
        const sy = -42 + shelf * 32;
        g.fillStyle(0x1f0f0a, 1);
        g.fillRect(-36, sy, 72, 24);
        for (let i = 0; i < 8; i++) {
          g.fillStyle(bookCols[(i + shelf * 2) % bookCols.length], 1);
          g.fillRect(-34 + i * 8.5, sy + (i % 2 === 0 ? 2 : 5), 7, 22 - (i % 2 === 0 ? 2 : 5));
        }
      }
    } else if (obj.kind === 'globe') {
      g.fillStyle(0x000000, 0.35);
      g.fillEllipse(0, 26, 48, 18);
      g.fillStyle(0xb4842b, 1);
      g.fillRect(-4, 6, 8, 22);
      g.fillEllipse(0, 26, 30, 10);
      g.fillStyle(0x1d2b64, 1);
      g.fillCircle(0, -10, 26);
      g.lineStyle(2.5, 0xf5c85b, 0.9);
      g.strokeCircle(0, -10, 26);
      g.strokeEllipse(0, -10, 56, 16);
      g.fillStyle(0xfef08a, 0.85);
      g.fillCircle(-8, -16, 2.5);
      g.fillCircle(10, -6, 2);
      g.fillCircle(4, -18, 2);
    } else if (obj.kind === 'desk') {
      g.fillStyle(0x000000, 0.4);
      g.fillRoundedRect(-60, -28, 126, 62, 6);
      g.fillStyle(0x4f2a1d, 1);
      g.fillRoundedRect(-62, -30, 124, 60, 6);
      g.lineStyle(2.5, 0xd4a43c, 0.82);
      g.strokeRoundedRect(-62, -30, 124, 60, 6);
      // Open leather book
      g.fillStyle(0x521d46, 1);
      g.fillRoundedRect(-24, -14, 48, 28, 3);
      g.fillStyle(0xfef3c7, 0.96);
      g.fillRect(-20, -10, 18, 20);
      g.fillRect(2, -10, 18, 20);
      // Quill + candle
      g.fillStyle(0xfde047, 1);
      g.fillCircle(42, -8, 6);
    } else if (obj.kind === 'safe') {
      g.fillStyle(0x000000, 0.45);
      g.fillRoundedRect(-36, -28, 76, 62, 6);
      g.fillStyle(0x272033, 1);
      g.fillRoundedRect(-38, -32, 76, 64, 6);
      g.lineStyle(3, 0xe8b84b, 0.92);
      g.strokeRoundedRect(-38, -32, 76, 64, 6);
      g.strokeCircle(0, 0, 18);
      g.fillStyle(0xf5c85b, 1);
      g.fillCircle(0, 0, 6);
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i;
        g.lineBetween(Math.cos(a) * 6, Math.sin(a) * 6, Math.cos(a) * 18, Math.sin(a) * 18);
      }
    } else if (obj.kind === 'pocketwatch') {
      g.fillStyle(0x4c1d4b, 1);
      g.fillRoundedRect(-28, -22, 56, 44, 10);
      g.lineStyle(2, 0xe8b84b, 0.7);
      g.strokeRoundedRect(-28, -22, 56, 44, 10);
      g.fillStyle(0xe2e8f0, 1);
      g.fillCircle(0, 0, 16);
      g.lineStyle(2.5, 0x94a3b8, 1);
      g.strokeCircle(0, 0, 16);
      g.lineStyle(2, 0x0f172a, 1);
      g.lineBetween(0, 0, -9, 0);
      g.lineBetween(0, 0, 0, 9);
    } else if (obj.kind === 'ledger') {
      g.fillStyle(0x000000, 0.35);
      g.fillRoundedRect(-34, -22, 72, 48, 4);
      g.fillStyle(0x3a241b, 1);
      g.fillRoundedRect(-36, -24, 72, 48, 4);
      g.fillStyle(0xfef3c7, 0.94);
      g.fillRect(-28, -16, 26, 32);
      g.fillRect(2, -16, 26, 32);
      g.lineStyle(1.5, 0x78350f, 0.65);
      g.lineBetween(-22, -8, -8, -8);
      g.lineBetween(-22, 0, -8, 0);
      g.lineBetween(8, -8, 22, -8);
    } else if (obj.kind === 'grandfather_clock') {
      g.fillStyle(0x000000, 0.45);
      g.fillRoundedRect(-34, -48, 72, 100, 6);
      g.fillStyle(0x3a1f16, 1);
      g.fillRoundedRect(-36, -50, 72, 98, 6);
      g.lineStyle(3, 0xf5c85b, 0.92);
      g.strokeRoundedRect(-36, -50, 72, 98, 6);
      // Glowing crystal dial face
      g.fillStyle(0xfef9e7, 1);
      g.fillCircle(0, -18, 24);
      g.lineStyle(3, 0xd4a43c, 1);
      g.strokeCircle(0, -18, 24);
      g.lineStyle(2.5, 0x1e1b4b, 1);
      g.lineBetween(0, -18, -12, -18);
      g.lineBetween(0, -18, 0, -3);
      // Lower pendulum case
      g.fillStyle(0x160d1c, 1);
      g.fillRect(-18, 12, 36, 30);
      c.add(g);

      const pend = this.add.rectangle(0, 14, 4, 24, 0xf5c85b);
      pend.setOrigin(0.5, 0);
      this.pendulum = pend;
      c.add(pend);
      return;
    } else if (obj.kind === 'potions') {
      g.fillStyle(0x28191e, 1);
      g.fillRoundedRect(-42, -38, 84, 76, 6);
      g.lineStyle(2.5, 0x2dd4bf, 0.78);
      g.strokeRoundedRect(-42, -38, 84, 76, 6);
      const colors = [0x2dd4bf, 0xc084fc, 0xf59e0b, 0x38bdf8];
      colors.forEach((col, i) => {
        const vx = -28 + i * 18;
        g.fillStyle(col, 0.92);
        g.fillCircle(vx, -12, 8);
        g.fillRect(vx - 3, -24, 6, 10);
        g.fillCircle(vx, 18, 8);
        g.fillRect(vx - 3, 6, 6, 10);
      });
    } else if (obj.kind === 'telescope') {
      g.fillStyle(0x000000, 0.3);
      g.fillEllipse(0, 22, 46, 16);
      g.lineStyle(4, 0x8a6423, 1);
      g.lineBetween(0, 0, -18, 26);
      g.lineBetween(0, 0, 18, 26);
      g.lineBetween(0, 0, 0, 28);
      g.lineStyle(12, 0xe8b84b, 1);
      g.lineBetween(-22, 4, 24, -22);
      g.fillStyle(0x2dd4bf, 0.95);
      g.fillCircle(24, -22, 7);
    } else if (obj.kind === 'rune_pedestal') {
      g.fillStyle(0x000000, 0.4);
      g.fillEllipse(0, 18, 88, 44);
      g.fillStyle(0x1f2937, 1);
      g.fillCircle(0, 0, 36);
      g.lineStyle(3, 0x2dd4bf, 0.9);
      g.strokeCircle(0, 0, 36);
      g.lineStyle(2, 0xe8b84b, 0.9);
      g.strokeCircle(0, 0, 22);
      g.fillStyle(0x2dd4bf, 0.35);
      g.fillCircle(0, 0, 14);
    } else if (obj.kind === 'pedestal_1' || obj.kind === 'pedestal_2' || obj.kind === 'pedestal_3') {
      const col = obj.kind === 'pedestal_3' ? 0x2dd4bf : 0xf5c85b;
      g.fillStyle(0x000000, 0.38);
      g.fillEllipse(0, 20, 56, 24);
      g.fillStyle(0x2a1f42, 1);
      g.fillRoundedRect(-22, -20, 44, 42, 6);
      g.lineStyle(2.5, col, 0.9);
      g.strokeRoundedRect(-22, -20, 44, 42, 6);
      g.fillStyle(col, 0.85);
      g.fillCircle(0, -10, 9);
    }

    c.add(g);
  }

  private createPlayer() {
    const { x, y } = this.roomDef.playerStart;
    this.player = this.add.container(x, y).setDepth(30);

    // Warm handheld lantern radial light pool following the explorer
    this.playerLanternGlow = this.add.ellipse(0, -4, 240, 190, 0xf5b841, 0.17);
    this.playerLanternGlow.setBlendMode(Phaser.BlendModes.ADD);
    this.playerShadow = this.add.ellipse(0, 18, 30, 12, 0x000000, 0.42);
    this.playerBody = this.add.container(0, 0);

    // Victorian detective/explorer character
    const coat = this.add.ellipse(0, 4, 24, 26, 0x3b2654);
    coat.setStrokeStyle(2, 0xd4a43c, 0.9);
    const scarf = this.add.rectangle(0, -5, 18, 6, 0x9f1239);
    const head = this.add.circle(0, -14, 9.5, 0xf2cfa8);
    const hatBrim = this.add.ellipse(0, -21, 28, 9, 0x160f24);
    hatBrim.setStrokeStyle(1.5, 0xd4a43c, 0.85);
    const hatTop = this.add.ellipse(0, -26, 18, 12, 0x1e1430);
    // Glowing brass lantern in right hand
    const lanternFrame = this.add.rectangle(16, 4, 9, 13, 0xd4a43c);
    lanternFrame.setStrokeStyle(1, 0x0f0818);
    const lanternCore = this.add.rectangle(16, 4, 5, 8, 0xfef08a);

    this.playerBody.add([coat, scarf, head, hatBrim, hatTop, lanternFrame, lanternCore]);
    this.player.add([this.playerLanternGlow, this.playerShadow, this.playerBody]);
  }

  private createDustMotes() {
    for (let i = 0; i < 34; i++) {
      const mx = 70 + Math.random() * (ROOM_WIDTH - 140);
      const my = 70 + Math.random() * (ROOM_HEIGHT - 120);
      const isTeal = this.roomDef.id === 4 && i % 3 === 0;
      const mote = this.add.circle(mx, my, 1.3 + Math.random() * 1.8, isTeal ? 0x5eead4 : 0xfef08a);
      mote.setDepth(35);
      const baseAlpha = 0.2 + Math.random() * 0.45;
      mote.setAlpha(baseAlpha);
      this.dustMotes.push({
        obj: mote,
        vx: (Math.random() - 0.5) * 14,
        vy: -5 - Math.random() * 11,
        baseAlpha,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private createPrompt() {
    this.promptBox = this.add.container(0, 0).setDepth(60).setVisible(false);
    const bg = this.add.rectangle(0, 0, 178, 32, 0x120b21, 0.94);
    bg.setStrokeStyle(1.8, 0xe8b84b, 0.95);
    this.promptText = this.add
      .text(0, 0, '[E] Inspect', {
        fontFamily: 'Plus Jakarta Sans, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fef3c7',
      })
      .setOrigin(0.5);
    this.promptBox.add([bg, this.promptText]);
  }

  private drawVignette() {
    const v = this.add.graphics().setDepth(45);
    v.lineStyle(46, 0x06030d, 0.42);
    v.strokeRect(0, 0, ROOM_WIDTH, ROOM_HEIGHT);
  }

  private setupInputs() {
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keys = {
        w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        e: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      };
    }

    // Click floor to walk smoothly
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.modalPaused) return;
      mansionAudio.unlock();
      const tx = Phaser.Math.Clamp(pointer.worldX, this.bounds.minX, this.bounds.maxX);
      const ty = Phaser.Math.Clamp(pointer.worldY, this.bounds.minY, this.bounds.maxY);
      this.walkTarget = { x: tx, y: ty };

      // Soft golden ripple
      const r = this.add.ellipse(tx, ty, 12, 7);
      r.setStrokeStyle(1.8, 0xf5c85b, 0.72);
      r.setDepth(10);
      this.tweens.add({
        targets: r,
        scaleX: 2.8,
        scaleY: 2.8,
        alpha: 0,
        duration: 420,
        onComplete: () => r.destroy(),
      });
    });
  }

  private refreshInteractableStates() {
    this.interactables.forEach((vis) => {
      const done = this.interactedIds.has(vis.def.id);
      const opened = this.unlockedDoors.has(vis.def.id);
      if (vis.def.isDoor) {
        if (opened) {
          vis.sparkleDot?.setVisible(false);
          vis.checkmark?.setVisible(true);
          if (vis.lightShaft) vis.lightShaft.setAlpha(0.65);
          if (vis.leftDoor && vis.rightDoor && !vis.doorOpened) {
            vis.leftDoor.setScale(0.14, 1);
            vis.leftDoor.x -= 16;
            vis.rightDoor.setScale(0.14, 1);
            vis.rightDoor.x += 16;
            vis.doorOpened = true;
          }
        }
      } else if (done && !vis.def.triggersPuzzle) {
        vis.sparkleDot?.setVisible(false);
        vis.checkmark?.setVisible(true);
      } else if (done && vis.def.triggersPuzzle) {
        vis.sparkleDot?.setVisible(false);
        vis.checkmark?.setVisible(true);
      }
    });
  }

  private spawnGoldenBurst(x: number, y: number, color: number, count: number) {
    const palette = [color, 0xfef08a, 0xc084fc, 0xffffff];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.25;
      const dist = 34 + Math.random() * 58;
      const p = this.add.circle(x, y, 2.5 + Math.random() * 3.5, palette[i % palette.length]);
      p.setDepth(70);
      p.setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        alpha: 0,
        scale: 0.1,
        duration: 560 + Math.random() * 280,
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  update(time: number, delta: number) {
    const dt = Math.min(0.05, delta / 1000);

    // 1. Animate candle flames & halos
    this.flames.forEach((f) => {
      const flicker = 1 + Math.sin(time * 0.011 + f.phase) * 0.12 + Math.cos(time * 0.023 + f.phase) * 0.06;
      f.flame.setScale(0.95 + Math.sin(time * 0.019 + f.phase) * 0.1, flicker);
      f.halo.setScale(0.96 + Math.sin(time * 0.009 + f.phase) * 0.06);
      f.halo.setAlpha(0.12 + Math.sin(time * 0.014 + f.phase) * 0.03);
    });

    // 2. Clock room swinging pendulum
    if (this.pendulum) {
      this.pendulum.setAngle(Math.sin(time * 0.0032) * 18);
    }

    // 3. Drifting dust motes
    this.dustMotes.forEach((m) => {
      m.obj.x += m.vx * dt;
      m.obj.y += m.vy * dt;
      m.obj.setAlpha(m.baseAlpha * (0.65 + Math.sin(time * 0.002 + m.phase) * 0.35));
      if (m.obj.y < 48) {
        m.obj.y = ROOM_HEIGHT - 44;
        m.obj.x = 70 + Math.random() * (ROOM_WIDTH - 140);
      }
      if (m.obj.x < 60) m.obj.x = ROOM_WIDTH - 64;
      if (m.obj.x > ROOM_WIDTH - 60) m.obj.x = 64;
    });

    // Subtle lantern breathing
    const lanternBreath = 1 + Math.sin(time * 0.0045) * 0.045;
    this.playerLanternGlow.setScale(lanternBreath);

    if (this.modalPaused) {
      this.promptBox.setVisible(false);
      return;
    }

    // 4. Player movement
    let vx = 0;
    let vy = 0;
    const speed = 225;

    if (this.cursors && this.keys) {
      if (this.cursors.left?.isDown || this.keys.a.isDown) vx -= 1;
      if (this.cursors.right?.isDown || this.keys.d.isDown) vx += 1;
      if (this.cursors.up?.isDown || this.keys.w.isDown) vy -= 1;
      if (this.cursors.down?.isDown || this.keys.s.isDown) vy += 1;
    }

    if (vx !== 0 || vy !== 0) {
      this.walkTarget = null;
      const mag = Math.hypot(vx, vy);
      vx = (vx / mag) * speed;
      vy = (vy / mag) * speed;
      this.playerFacing = { x: vx / speed, y: vy / speed };
    } else if (this.walkTarget) {
      const dx = this.walkTarget.x - this.player.x;
      const dy = this.walkTarget.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        vx = (dx / dist) * speed;
        vy = (dy / dist) * speed;
        this.playerFacing = { x: dx / dist, y: dy / dist };
      } else {
        const pending = this.walkTarget.pendingObj;
        this.walkTarget = null;
        if (pending) {
          this.callbacks.onInteract(pending);
        }
      }
    }

    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      this.player.x = Phaser.Math.Clamp(this.player.x + vx * dt, this.bounds.minX, this.bounds.maxX);
      this.player.y = Phaser.Math.Clamp(this.player.y + vy * dt, this.bounds.minY, this.bounds.maxY);

      this.walkPhase += dt * 12;
      this.playerBody.y = -Math.abs(Math.sin(this.walkPhase)) * 3.5;
      this.playerBody.setAngle(Math.sin(this.walkPhase) * 3.5);
      this.playerLanternGlow.setPosition(this.playerFacing.x * 20, this.playerFacing.y * 12 - 4);

      this.stepCooldown -= dt;
      if (this.stepCooldown <= 0) {
        mansionAudio.playFootstep();
        this.stepCooldown = 0.32;
      }
    } else {
      this.playerBody.y = Phaser.Math.Linear(this.playerBody.y, 0, dt * 10);
      this.playerBody.setAngle(Phaser.Math.Linear(this.playerBody.angle, 0, dt * 10));
    }

    // 5. Find nearest interactable object
    let best: InteractableDef | null = null;
    let bestDist = 112;
    this.interactables.forEach((vis) => {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, vis.def.x, vis.def.y);
      if (d < bestDist) {
        bestDist = d;
        best = vis.def;
      }
    });

    this.nearestObj = best;
    if (best) {
      const target = best as InteractableDef;
      this.promptBox.setVisible(true);
      this.promptBox.setPosition(
        Phaser.Math.Clamp(target.x, 110, ROOM_WIDTH - 110),
        Math.max(56, target.y - target.h / 2 - 28)
      );
      this.promptText.setText(`[E] ${target.actionLabel}`);

      if (
        this.keys &&
        (Phaser.Input.Keyboard.JustDown(this.keys.e) ||
          Phaser.Input.Keyboard.JustDown(this.keys.space))
      ) {
        mansionAudio.unlock();
        this.callbacks.onInteract(target);
      }
    } else {
      this.promptBox.setVisible(false);
    }
  }
}
