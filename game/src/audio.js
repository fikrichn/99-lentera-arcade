// Sound for 99 Lentera: every beep is synthesised with WebAudio,
// straight from code. No audio files, no network, and a mute switch.

import { AUDIO } from './config.js';

export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type, gainValue, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const start = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    // Call on the first user gesture so the browser allows sound.
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    // Pickup blip: the pitch climbs with the combo, so a hot chain
    // sounds hot.
    pickup(combo) {
      const f = AUDIO.pickupBaseHz + AUDIO.pickupStepHz * Math.min(combo, 8);
      tone(f, 0.12, 'sine', 0.16);
      tone(f * 1.5, 0.1, 'triangle', 0.08, 0.04);
    },
    wrong() {
      tone(AUDIO.wrongHz, 0.16, 'sawtooth', 0.07);
    },
    hit() {
      tone(AUDIO.hitHz, 0.28, 'square', 0.14);
      tone(AUDIO.hitHz * 0.5, 0.32, 'sawtooth', 0.1, 0.02);
    },
    golden() {
      tone(AUDIO.goldenHz, 0.14, 'sine', 0.16);
      tone(AUDIO.goldenHz * 1.25, 0.14, 'sine', 0.14, 0.09);
      tone(AUDIO.goldenHz * 1.5, 0.22, 'sine', 0.14, 0.18);
    },
    levelUp() {
      tone(AUDIO.levelHz, 0.12, 'triangle', 0.14);
      tone(AUDIO.levelHz * 1.335, 0.12, 'triangle', 0.14, 0.09);
      tone(AUDIO.levelHz * 1.5, 0.2, 'triangle', 0.14, 0.18);
    },
    gameOver() {
      tone(AUDIO.overHz, 0.22, 'triangle', 0.14);
      tone(AUDIO.overHz * 0.89, 0.22, 'triangle', 0.12, 0.2);
      tone(AUDIO.overHz * 0.75, 0.4, 'triangle', 0.12, 0.4);
    },
    click() {
      tone(700, 0.06, 'sine', 0.1);
    },
  };
}
