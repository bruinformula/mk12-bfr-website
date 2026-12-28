// Every sound is made here, from plain tones and noise. Nothing starts until the visitor presses something.

let ctx: AudioContext | null = null;
let out: GainNode;
let quiet = false;
try { quiet = localStorage.getItem('arcade-sound') === 'off'; } catch { /* Storage is blocked. */ }

export const muted = () => quiet;
export function mute(off: boolean) {
  quiet = off;
  try { localStorage.setItem('arcade-sound', off ? 'off' : 'on'); } catch { /* Storage is blocked. */ }
  if (ctx) out.gain.value = off ? 0 : 0.25;
}
/** Call from a click or key press. */
export function wake() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = quiet ? 0 : 0.25;
      out.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { ctx = null; }
}

/** The shared audio, for sounds made in other files. Null until `wake` has run. Connect to `out` so `mute` still works. */
export const audio = () => (ctx ? { ctx, out } : null);

export function beep(freq: number, length = 0.08, wait = 0, type: OscillatorType = 'square', to = freq, loud = 0.5) {
  if (!ctx) return;
  const t = ctx.currentTime + wait;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
  g.gain.setValueAtTime(loud, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + length);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + length);
}
function hiss(length: number, pitch: number, wait = 0, loud = 0.6) {
  if (!ctx) return;
  const n = Math.floor(ctx.sampleRate * length);
  const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = buffer;
  f.type = 'bandpass';
  f.frequency.value = pitch;
  g.gain.value = loud;
  s.connect(f).connect(g).connect(out);
  s.start(ctx.currentTime + wait);
}

export const sound = {
  move: () => beep(330, 0.05),
  pick: () => { beep(440, 0.08); beep(660, 0.08, 0.08); beep(990, 0.18, 0.16); },
  shutter: () => { hiss(0.05, 3200); hiss(0.07, 1800, 0.07); },
  empty: () => beep(110, 0.09),
  cone: () => beep(520, 0.12, 0, 'triangle', 140),
  point: (n: number) => beep(500 + n * 90, 0.06),
  laugh: () => { for (let i = 0; i < 6; i++) beep(330 - i * 22, 0.13, i * 0.17, 'sawtooth', 190 - i * 12); },
  squeal: () => { hiss(0.5, 2400, 0, 0.35); beep(1500, 0.4, 0, 'sawtooth', 1150, 0.05); },
  thud: () => { beep(120, 0.18, 0, 'sine', 45, 0.9); hiss(0.12, 500, 0, 0.8); },
  fail: () => { beep(240, 0.16, 0, 'sawtooth', 200); beep(170, 0.3, 0.16, 'sawtooth', 110); },
  crank: () => { hiss(0.04, 900); beep(180, 0.05, 0, 'square', 120, 0.3); },
  drop: () => { hiss(0.08, 700); beep(260, 0.07, 0.02, 'triangle', 150); beep(220, 0.06, 0.16, 'triangle', 140, 0.35); },
  pop: () => { beep(300, 0.09, 0, 'sine', 900, 0.8); hiss(0.06, 2200, 0.03); },
  life: () => { beep(660, 0.08); beep(880, 0.08, 0.08); beep(1320, 0.2, 0.16); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => beep(f, 0.14, i * 0.12)),
};

/** The whine of an electric motor. `set` takes how loud (0..1), how high, and from which side (-1 left, 1 right). */
export function motor() {
  if (!ctx) return { set: () => undefined, stop: () => undefined };
  const c = ctx;
  const g = c.createGain();
  const side = c.createStereoPanner?.();
  g.gain.value = 0;
  const all = [1, 2.02].map((k) => {
    const o = c.createOscillator();
    o.type = k === 1 ? 'sawtooth' : 'triangle';
    o.connect(g);
    o.start();
    return { o, k };
  });
  if (side) g.connect(side).connect(out);
  else g.connect(out);
  return {
    set(loud: number, pitch: number, pan = 0) {
      side?.pan.setTargetAtTime(pan, c.currentTime, 0.03);
      g.gain.setTargetAtTime(loud * 0.45, c.currentTime, 0.03);
      all.forEach(({ o, k }) => o.frequency.setTargetAtTime(pitch * k, c.currentTime, 0.03));
    },
    stop() {
      g.gain.setTargetAtTime(0, c.currentTime, 0.05);
      all.forEach(({ o }) => o.stop(c.currentTime + 0.4));
    },
  };
}
