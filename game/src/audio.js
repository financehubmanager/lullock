// Lullock's sound: nothing is a file. A soft two-note pad hums underneath the
// whole session and quiets as the room dims; each settled ring answers with
// one gentle bell. Everything is made with the Web Audio API at low gain, so
// the session never startles. If audio is unavailable the game plays silent.
import { BREATH_CYCLES, BREATH_IN_SECONDS, BREATH_OUT_SECONDS } from './config.js';

const PAD_FREQUENCIES = [110.0, 164.81, 220.0];
const CHIME_NOTES = [659.25, 523.25, 392.0];

export class LullabyAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.padGain = null;
    this.breathGain = null;
    this.started = false;
    this.ringIndex = 0;
  }

  /** Start the pad. Call from a user gesture; browsers block audio before one. */
  resume() {
    try {
      if (!this.context) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = 0.9;
        this.master.connect(this.context.destination);
        this.startPad();
      }
      if (this.context.state === 'suspended') void this.context.resume();
      this.started = true;
    } catch {
      // No audio: the game continues silent.
    }
  }

  startPad() {
    const ctx = this.context;
    this.padGain = ctx.createGain();
    this.padGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 640;
    this.padGain.connect(filter);
    filter.connect(this.master);
    for (const frequency of PAD_FREQUENCIES) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      osc.detune.value = (frequency === 164.81 ? 4 : -3);
      osc.connect(this.padGain);
      osc.start();
    }
    this.padGain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 3);
    this.breathGain = ctx.createGain();
    this.breathGain.gain.value = 0.0;
    const breathOsc = ctx.createOscillator();
    breathOsc.type = 'sine';
    breathOsc.frequency.value = 174.61;
    breathOsc.connect(this.breathGain);
    this.breathGain.connect(this.master);
    breathOsc.start();
  }

  /** The room quiets as it dims: pad gain follows the dim, smoothly. */
  setDim(dim) {
    if (!this.context || !this.padGain) return;
    const target = 0.035 * (1 - dim * 0.65);
    this.padGain.gain.linearRampToValueAtTime(target, this.context.currentTime + 1.2);
  }

  /** One bell for a settled ring, a little lower each time, never loud. */
  chime() {
    if (!this.context || !this.started) return;
    try {
      const ctx = this.context;
      const frequency = CHIME_NOTES[Math.min(this.ringIndex, CHIME_NOTES.length - 1)];
      this.ringIndex += 1;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.4);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      osc.connect(gain);
      gain.connect(this.master);
      osc.start();
      osc.stop(ctx.currentTime + 2.5);
    } catch {
      // A failed bell is silent, never a crash.
    }
  }

  /** The breath tone swells with the in-breath and fades with the out-breath. */
  setBreath(progressInCycle, phase) {
    if (!this.context || !this.breathGain) return;
    const target = phase === 'in' ? 0.012 + 0.014 * progressInCycle : 0.026 * (1 - progressInCycle);
    this.breathGain.gain.linearRampToValueAtTime(target, this.context.currentTime + 0.4);
  }

  silence() {
    if (!this.context || !this.padGain) return;
    this.padGain.gain.linearRampToValueAtTime(0.0, this.context.currentTime + 2);
    if (this.breathGain) this.breathGain.gain.linearRampToValueAtTime(0.0, this.context.currentTime + 2);
  }
}

/** Total seconds of one slow breath. */
export function breathCycleSeconds() {
  return BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
}

export function breathCycleCount() {
  return BREATH_CYCLES;
}
