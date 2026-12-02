// All sound is synthesised with the Web Audio API — no audio files, no
// network. A few short blips: a pluck for planting, a splash for watering, a
// chime for harvest, a low thud for a failed action, and a little rising
// arpeggio when a season turns.
export function createAudio() {
  let context = null;

  function ensure() {
    if (!context) {
      try {
        const Ctor = window.AudioContext ?? window.webkitAudioContext;
        context = new Ctor();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, at, dur, type, gain) {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, ctx.currentTime + at);
    amp.gain.linearRampToValueAtTime(gain, ctx.currentTime + at + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.05);
  }

  return {
    plant() {
      tone(520, 0, 0.12, 'triangle', 0.12);
      tone(780, 0.07, 0.14, 'triangle', 0.1);
    },
    water() {
      tone(900, 0, 0.1, 'sine', 0.08);
      tone(640, 0.08, 0.12, 'sine', 0.08);
      tone(480, 0.16, 0.16, 'sine', 0.07);
    },
    harvest() {
      tone(660, 0, 0.1, 'triangle', 0.12);
      tone(880, 0.08, 0.12, 'triangle', 0.12);
      tone(1320, 0.16, 0.18, 'triangle', 0.1);
    },
    weed() {
      tone(300, 0, 0.08, 'square', 0.05);
      tone(220, 0.06, 0.1, 'square', 0.05);
    },
    fail() {
      tone(160, 0, 0.16, 'sawtooth', 0.05);
    },
    sell() {
      tone(880, 0, 0.1, 'triangle', 0.1);
      tone(1174, 0.09, 0.16, 'triangle', 0.1);
    },
    season() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.22, 'triangle', 0.1));
    },
  };
}
