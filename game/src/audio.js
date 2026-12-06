// Synthesised sound with the WebAudio API — no audio files, nothing to
// load. The context is created lazily on the first user gesture, and every
// effect is a small oscillator phrase, so the game stays fully offline.

export function createAudio() {
  let ctx = null;
  let master = null;
  let padNodes = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, seconds, type = 'sine', volume = 0.5, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    /** Start the quiet ambient pad once; it drifts under the whole game. */
    startPad() {
      if (!ensure() || padNodes) return;
      const gain = ctx.createGain();
      gain.gain.value = 0.05;
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'sine';
      oscB.type = 'triangle';
      oscA.frequency.value = 110;
      oscB.frequency.value = 164.8;
      oscA.connect(gain);
      oscB.connect(gain);
      gain.connect(master);
      oscA.start();
      oscB.start();
      padNodes = { oscA, oscB, gain };
    },
    thrust() {
      tone(70, 0.12, 'sawtooth', 0.08, 55);
    },
    scanPing() {
      tone(880, 0.18, 'sine', 0.25, 1320);
    },
    discovery() {
      tone(523, 0.22, 'sine', 0.3);
      tone(659, 0.22, 'sine', 0.3, null, 0.09);
      tone(784, 0.34, 'sine', 0.3, null, 0.18);
    },
    harvest() {
      tone(392, 0.14, 'triangle', 0.3, 523);
      tone(523, 0.2, 'triangle', 0.3, 659, 0.08);
    },
    relic() {
      tone(659, 0.3, 'sine', 0.32);
      tone(784, 0.3, 'sine', 0.32, null, 0.11);
      tone(988, 0.3, 'sine', 0.32, null, 0.22);
      tone(1319, 0.5, 'sine', 0.32, null, 0.33);
    },
    warp() {
      tone(180, 0.7, 'sawtooth', 0.2, 1400);
      tone(90, 0.7, 'sine', 0.25, 720);
    },
    hurt() {
      tone(140, 0.25, 'square', 0.3, 60);
    },
    upgrade() {
      tone(587, 0.16, 'triangle', 0.3);
      tone(880, 0.26, 'triangle', 0.3, null, 0.1);
    },
    denied() {
      tone(220, 0.16, 'square', 0.18, 180);
    },
    explode() {
      tone(120, 0.9, 'sawtooth', 0.4, 30);
      tone(60, 1.1, 'square', 0.3, 24, 0.05);
    },
  };
}
