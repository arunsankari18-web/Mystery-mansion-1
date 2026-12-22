import { GameSettings } from './types';

class MansionAudio {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private settings: GameSettings = {
    musicEnabled: true,
    sfxEnabled: true,
    musicVolume: 0.35,
    sfxVolume: 0.7,
  };

  public updateSettings(settings: GameSettings) {
    this.settings = { ...settings };
    if (!this.settings.musicEnabled) {
      this.stopMusic();
    } else if (this.ctx && this.ctx.state === 'running' && this.musicTimer === null) {
      this.startMusic();
    }
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (ctx && this.settings.musicEnabled && this.musicTimer === null) {
      this.startMusic();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public startMusic() {
    if (!this.settings.musicEnabled) return;
    if (this.musicTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Haunted Victorian music-box celesta melody in D harmonic minor
    const melody = [
      293.66, 0, 440.0, 349.23, 329.63, 0, 277.18, 293.66,
      349.23, 0, 523.25, 440.0, 415.3, 0, 329.63, 0,
      293.66, 440.0, 587.33, 554.37, 440.0, 0, 349.23, 329.63,
      220.0, 0, 261.63, 277.18, 293.66, 0, 0, 0,
    ];
    const bass = [146.83, 146.83, 130.81, 130.81, 116.54, 116.54, 110.0, 110.0];

    this.musicTimer = window.setInterval(() => {
      if (!this.settings.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const vol = this.settings.musicVolume;
      const note = melody[this.stepIdx % melody.length];

      if (note > 0) {
        this.playRaw(note, 0.95, 'sine', vol * 0.09, 0);
        // Delicate bell overtone
        this.playRaw(note * 2, 0.5, 'triangle', vol * 0.025, 0.01);
      }

      if (this.stepIdx % 4 === 0) {
        const bNote = bass[Math.floor(this.stepIdx / 4) % bass.length];
        this.playRaw(bNote, 2.1, 'triangle', vol * 0.055, 0);
      }

      this.stepIdx += 1;
    }, 520);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playRaw(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay: number,
    endFreq?: number
  ) {
    const ctx = this.ctx;
    if (!ctx || volume <= 0.0005) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(35, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private sfx(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    endFreq?: number
  ) {
    if (!this.settings.sfxEnabled) return;
    this.ensureContext();
    this.playRaw(freq, duration, type, volume * this.settings.sfxVolume, delay, endFreq);
  }

  public playFootstep() {
    // Soft hollow wooden floorboard tap
    this.sfx(125 + Math.random() * 25, 0.055, 'triangle', 0.032, 0, 72);
  }

  public playInspect() {
    this.sfx(392, 0.14, 'sine', 0.07, 0);
    this.sfx(523.25, 0.22, 'triangle', 0.06, 0.06);
  }

  public playPickupKey() {
    this.sfx(880, 0.12, 'triangle', 0.09, 0);
    this.sfx(1174.66, 0.18, 'sine', 0.09, 0.07);
    this.sfx(1567.98, 0.35, 'sine', 0.08, 0.14);
  }

  public playClue() {
    this.sfx(440, 0.16, 'sine', 0.075, 0);
    this.sfx(587.33, 0.24, 'sine', 0.07, 0.08);
    this.sfx(659.25, 0.36, 'triangle', 0.055, 0.16);
  }

  public playClockTick() {
    this.sfx(760, 0.035, 'triangle', 0.05, 0, 420);
  }

  public playButton() {
    this.sfx(520, 0.06, 'sine', 0.045, 0, 390);
  }

  public playWrong() {
    this.sfx(196, 0.18, 'sawtooth', 0.055, 0, 146.83);
    this.sfx(146.83, 0.28, 'sawtooth', 0.05, 0.12, 110);
  }

  public playDoorUnlock() {
    this.sfx(220, 0.22, 'triangle', 0.09, 0, 140);
    this.sfx(329.63, 0.28, 'triangle', 0.08, 0.12);
    this.sfx(440, 0.35, 'sine', 0.09, 0.22);
    this.sfx(659.25, 0.55, 'sine', 0.085, 0.34);
  }

  public playPuzzleSolved() {
    const notes = [293.66, 369.99, 440, 587.33, 739.99];
    notes.forEach((n, i) => {
      this.sfx(n, 0.42, 'triangle', 0.085, i * 0.08);
    });
  }

  public playVictory() {
    const notes = [293.66, 440, 587.33, 739.99, 880, 1174.66];
    notes.forEach((n, i) => {
      this.sfx(n, 0.9, 'sine', 0.09, i * 0.12);
      this.sfx(n * 0.5, 1.0, 'triangle', 0.045, i * 0.12);
    });
  }
}

export const mansionAudio = new MansionAudio();
