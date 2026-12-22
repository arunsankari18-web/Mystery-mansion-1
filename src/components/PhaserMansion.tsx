import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import Phaser from 'phaser';
import { MansionScene } from '../game/mansionScene';
import { ROOM_HEIGHT, ROOM_WIDTH } from '../game/rooms';
import { InteractableDef } from '../game/types';

export interface PhaserMansionHandle {
  switchRoom: (roomId: number, interactedIds: string[], unlockedDoors: string[]) => void;
  setModalPaused: (paused: boolean) => void;
  syncState: (interactedIds: string[], unlockedDoors: string[]) => void;
  openDoor: (doorId: string) => void;
  celebrate: (color?: number) => void;
}

interface PhaserMansionProps {
  initialRoomId: number;
  interactedIds: string[];
  unlockedDoors: string[];
  modalPaused: boolean;
  onInteract: (obj: InteractableDef) => void;
}

export const PhaserMansion = forwardRef<PhaserMansionHandle, PhaserMansionProps>(
  ({ initialRoomId, interactedIds, unlockedDoors, modalPaused, onInteract }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const gameRef = useRef<Phaser.Game | null>(null);
    const sceneRef = useRef<MansionScene | null>(null);
    const cbRef = useRef(onInteract);
    cbRef.current = onInteract;

    useEffect(() => {
      if (!containerRef.current) return;

      const scene = new MansionScene({
        onInteract: (obj) => cbRef.current(obj),
      });
      scene.configure(initialRoomId, interactedIds, unlockedDoors, modalPaused);
      sceneRef.current = scene;

      const game = new Phaser.Game({
        type: Phaser.AUTO,
        width: ROOM_WIDTH,
        height: ROOM_HEIGHT,
        parent: containerRef.current,
        backgroundColor: '#0b0714',
        scene: [scene],
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
          width: ROOM_WIDTH,
          height: ROOM_HEIGHT,
        },
        render: {
          antialias: true,
        },
        audio: {
          noAudio: true,
        },
      });
      gameRef.current = game;

      return () => {
        sceneRef.current = null;
        if (gameRef.current) {
          gameRef.current.destroy(true);
          gameRef.current = null;
        }
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      sceneRef.current?.setModalPaused(modalPaused);
    }, [modalPaused]);

    useImperativeHandle(ref, () => ({
      switchRoom: (roomId, ids, doors) => {
        sceneRef.current?.switchRoom(roomId, ids, doors);
      },
      setModalPaused: (paused) => {
        sceneRef.current?.setModalPaused(paused);
      },
      syncState: (ids, doors) => {
        sceneRef.current?.syncState(ids, doors);
      },
      openDoor: (doorId) => {
        sceneRef.current?.playDoorOpenAnimation(doorId);
      },
      celebrate: (color) => {
        sceneRef.current?.spawnCelebrationBurst(undefined, undefined, color);
      },
    }));

    return (
      <div
        ref={containerRef}
        className="phaser-mansion relative w-full h-full flex items-center justify-center bg-radial from-[#1c1233] via-[#0e0819] to-[#06030b] p-2 sm:p-3 overflow-hidden select-none"
      />
    );
  }
);

PhaserMansion.displayName = 'PhaserMansion';
