import { useSettings } from './settings';
/** Sound is off until the person turns it on. Digit v plays at 196 × 2^(v/9) Hz: nine equal steps per octave. */
let ctx: AudioContext | null = null;
export function audio(): AudioContext | null {
  if (!useSettings.getState().sound) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}
export const digitHz = (v: number) => 196 * 2 ** (v / 9);
export function tone(hz: number, dur = 0.18, gain = 0.05) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = 'sine'; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
export const digit = (v: number) => tone(digitHz(v));
/** A held sine for the plate, glided. */
export class Drone {
  private o: OscillatorNode | null = null; private g: GainNode | null = null;
  set(f: number, gain: number) {
    const a = audio();
    if (!a) { this.stop(); return; }
    if (!this.o) {
      this.o = a.createOscillator(); this.g = a.createGain(); const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000;
      this.o.type = 'sine'; this.g.gain.value = 0; this.o.connect(lp); lp.connect(this.g); this.g.connect(a.destination); this.o.start();
    }
    const t = a.currentTime; this.o.frequency.setTargetAtTime(Math.max(20, f), t, 0.03); this.g!.gain.setTargetAtTime(gain, t, 0.06);
  }
  stop() { if (this.g && ctx) this.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); }
}
