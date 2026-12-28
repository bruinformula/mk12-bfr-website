import { audio } from '../sound';

// The game's sounds: FM tones like a 16-bit sound chip, noise, and a small singing voice. No recordings.

type Node = { ctx: AudioContext; to: GainNode };
let bus: GainNode | null = null;
/** Everything goes through one gate, so `hush` can cut it all at once. */
function open(): Node | null {
  const a = audio();
  if (!a) return null;
  if (!bus || bus.context !== a.ctx) {
    bus = a.ctx.createGain();
    bus.connect(a.out);
  }
  return { ctx: a.ctx, to: bus };
}
export function hush() {
  bus?.disconnect();
  bus = null;
}

let noise: AudioBuffer | null = null;
function hiss(ctx: AudioContext) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource();
  s.buffer = noise;
  s.loop = true;
  return s;
}

interface Voice { ratio: number; bite: number; fade: number; loud: number; hold?: boolean }
/** One FM note: a tone whose pitch is shaken so fast that it changes color. */
function fm(n: Node, at: number, freq: number, length: number, v: Voice, slideTo = freq) {
  const { ctx, to } = n;
  const [carrier, shaker] = [ctx.createOscillator(), ctx.createOscillator()];
  const [depth, level] = [ctx.createGain(), ctx.createGain()];
  carrier.frequency.setValueAtTime(freq, at);
  shaker.frequency.setValueAtTime(freq * v.ratio, at);
  if (slideTo !== freq) {
    carrier.frequency.exponentialRampToValueAtTime(slideTo, at + length);
    shaker.frequency.exponentialRampToValueAtTime(slideTo * v.ratio, at + length);
  }
  depth.gain.setValueAtTime(freq * v.bite, at);
  depth.gain.exponentialRampToValueAtTime(freq * v.bite * 0.15 + 1, at + v.fade);
  level.gain.setValueAtTime(0, at);
  level.gain.linearRampToValueAtTime(v.loud, at + 0.006);
  level.gain.exponentialRampToValueAtTime(v.loud * (v.hold ? 0.6 : 0.12), at + length);
  level.gain.linearRampToValueAtTime(0, at + length + 0.04);
  shaker.connect(depth).connect(carrier.frequency);
  carrier.connect(level).connect(to);
  for (const o of [carrier, shaker]) { o.start(at); o.stop(at + length + 0.06); }
}
function burst(n: Node, at: number, length: number, pitch: number, loud: number, kind: BiquadFilterType = 'bandpass') {
  const { ctx, to } = n;
  const s = hiss(ctx);
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  f.type = kind;
  f.frequency.value = pitch;
  g.gain.setValueAtTime(loud, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + length);
  s.connect(f).connect(g).connect(to);
  s.start(at, Math.random() * 0.5);
  s.stop(at + length);
}
const LEAD: Voice = { ratio: 1, bite: 2.2, fade: 0.25, loud: 0.2, hold: true };
const BASS: Voice = { ratio: 0.5, bite: 3, fade: 0.09, loud: 0.42 };
const BELL: Voice = { ratio: 3.5, bite: 1.6, fade: 0.2, loud: 0.3 };
const now = (f: (n: Node, t: number) => void) => () => { const n = open(); if (n) f(n, n.ctx.currentTime + 0.01); };

export const play = {
  start: now((n, t) => [440, 554, 659, 880].forEach((f, i) => fm(n, t + i * 0.07, f, 0.12, BELL))),
  light: now((n, t) => fm(n, t, 440, 0.18, LEAD)),
  go: now((n, t) => fm(n, t, 880, 0.5, { ...LEAD, loud: 0.3 })),
  pass: now((n, t) => fm(n, t, 700, 0.06, BELL, 900)),
  close: now((n, t) => { fm(n, t, 700, 0.07, BELL, 1000); fm(n, t + 0.08, 1050, 0.12, BELL, 1400); }),
  bump: now((n, t) => { fm(n, t, 130, 0.16, { ratio: 1.4, bite: 5, fade: 0.1, loud: 0.6 }, 50); burst(n, t, 0.12, 700, 0.6); }),
  cone: now((n, t) => fm(n, t, 520, 0.14, { ratio: 1.4, bite: 2, fade: 0.05, loud: 0.5 }, 130)),
  crash: now((n, t) => { burst(n, t, 0.7, 500, 1, 'lowpass'); burst(n, t, 0.25, 2600, 0.5); fm(n, t, 200, 0.4, { ratio: 1.41, bite: 7, fade: 0.3, loud: 0.5 }, 35); }),
  checkpoint: now((n, t) => [784, 988, 1175, 988, 1175, 1568].forEach((f, i) => fm(n, t + i * 0.075, f, 0.13, BELL))),
  hurry: now((n, t) => fm(n, t, 988, 0.09, { ...BELL, loud: 0.35 })),
  timeup: now((n, t) => [392, 349, 311, 262].forEach((f, i) => fm(n, t + i * 0.18, f, 0.24, LEAD))),
  best: now((n, t) => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => fm(n, t + i * 0.1, f, 0.16, BELL))),
};

/* ---------- The voice that sings the name ---------- */
/** When each syllable starts, in seconds. The lettering lights up at the same moments. */
export const SYLLABLES = [0.12, 0.62, 1.1];
export const SUNG = 2.7;
/** Three detuned buzzes through three filters. Moving the filters makes the vowels, like moving a mouth. */
export function sing() {
  const n = open();
  if (!n) return;
  const { ctx, to } = n;
  const t = ctx.currentTime + 0.03;
  const [a, b, c] = SYLLABLES;
  const mouth = ctx.createGain();
  mouth.gain.setValueAtTime(0, t);
  // F, OR, a closed M, YOO, L, AAA.
  for (const [at, loud] of [[a, 0], [a + 0.07, 1], [b - 0.1, 0.9], [b - 0.04, 0.34], [b + 0.05, 0.34], [b + 0.11, 1], [c - 0.08, 0.9], [c, 0.45], [c + 0.09, 1.15], [SUNG - 0.65, 1], [SUNG, 0]]) mouth.gain.linearRampToValueAtTime(loud, t + at);
  mouth.connect(to);
  // When, then the three resonances of the mouth in Hz.
  const shapes = [[0, 480, 820, 2400], [a + 0.2, 500, 850, 2400], [b - 0.12, 420, 1150, 1650], [b - 0.03, 250, 1000, 2100], [b + 0.06, 260, 1500, 2300], [b + 0.13, 300, 2000, 2500], [b + 0.27, 320, 880, 2250], [c - 0.05, 350, 1050, 2600], [c + 0.03, 370, 1150, 2700], [c + 0.13, 740, 1150, 2500], [SUNG, 700, 1100, 2450]];
  const filters = [0, 1, 2].map((i) => {
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    f.type = 'bandpass';
    f.Q.value = [6, 9, 12][i];
    g.gain.value = [2.5, 1.8, 0.9][i];
    f.frequency.setValueAtTime(shapes[0][i + 1], t);
    for (const s of shapes.slice(1)) f.frequency.linearRampToValueAtTime(s[i + 1], t + s[0]);
    f.connect(g).connect(mouth);
    return f;
  });
  const shiver = ctx.createOscillator();
  const width = ctx.createGain();
  shiver.frequency.value = 5.4;
  width.gain.setValueAtTime(0, t + c);
  width.gain.linearRampToValueAtTime(14, t + c + 0.7);
  shiver.connect(width);
  // Three notes, D, A, F sharp, with a low D and a high A joining for the last one.
  const line = (notes: number[], loud: number, from: number, cents: number) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.detune.value = cents;
    width.connect(o.detune);
    o.frequency.setValueAtTime(notes[0], t);
    SYLLABLES.forEach((s, i) => { o.frequency.setValueAtTime(notes[Math.max(0, i - 1)], t + s - 0.04); o.frequency.exponentialRampToValueAtTime(notes[i], t + s + 0.03); });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + from + 0.05);
    o.connect(g);
    filters.forEach((f) => g.connect(f));
    o.start(t);
    o.stop(t + SUNG + 0.05);
  };
  for (const cents of [-9, 0, 8]) line([146.8, 220, 185], 0.3, 0, cents);
  for (const cents of [-6, 6]) line([146.8, 220, 293.7], 0.22, c, cents);
  line([73.4, 110, 73.4], 0.25, c, 0);
  shiver.start(t);
  shiver.stop(t + SUNG + 0.05);
  // The breath of the F.
  burst(n, t + a - 0.09, 0.2, 5200, 0.35, 'highpass');
  // A soft bell under the last note.
  fm(n, t + c, 587.3, 1.3, { ratio: 2, bite: 1.2, fade: 0.8, loud: 0.14 });
}

/* ---------- The tune ---------- */
const NOTE: Record<string, number> = { c: 0, 'c#': 1, d: 2, 'd#': 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, a: 9, 'a#': 10, b: 11 };
const hz = (s: string) => 440 * 2 ** ((NOTE[s.slice(0, -1)] + (Number(s.slice(-1)) + 1) * 12 - 69) / 12);
// Eight eighth notes to a bar. "-" holds the note before, "." rests.
const MELODY = `f#5 - . d5 e5 - f#5 a5 | g5 - - e5 c5 - d5 e5 | d5 - . b4 d5 - g5 b5 | a5 - - - f#5 - . . | b5 - . a5 f#5 - d5 f#5 | g5 - e5 - c5 - e5 g5 | b5 - a5 g5 d5 - b4 d5 | c#5 - e5 - a5 - - . |
d5 a4 f#5 a4 d5 a4 f#5 a4 | e5 g4 c5 g4 e5 g4 g5 g4 | d5 g4 b4 g4 d5 g4 g5 g4 | f#5 - - - a5 - - . | d5 b4 f#5 b4 d5 b4 b5 - | c5 g4 e5 g4 c5 g4 g5 - | b4 - d5 - g5 - b5 - | a5 - - - c#6 - - .`.replace(/\|/g, ' ').trim().split(/\s+/);
const ROOTS = ['d2', 'c2', 'g2', 'd2', 'b1', 'c2', 'g2', 'a2'];
const CHORDS = [['f#4', 'a4'], ['e4', 'g4'], ['d4', 'b4'], ['f#4', 'a4'], ['d4', 'f#4'], ['e4', 'g4'], ['d4', 'g4'], ['e4', 'c#5']];
const EIGHTH = 60 / 150 / 2;

export class Music {
  private step = 0;
  private next = 0;
  /** Call every frame. Notes are booked a little ahead, so a slow frame can't make the tune stumble. */
  update() {
    const n = open();
    if (!n || n.ctx.state !== 'running') return;
    const t = n.ctx.currentTime;
    if (this.next < t) this.next = t + 0.05;
    while (this.next < t + 0.25) this.book(n, this.next);
  }
  private book(n: Node, t: number) {
    const s = this.step;
    const bar = Math.floor(s / 8) % 8;
    const beat = s % 8;
    const word = MELODY[s];
    if (word !== '-' && word !== '.') {
      let long = 1;
      while (MELODY[s + long] === '-') long++;
      fm(n, t, hz(word), EIGHTH * long * 0.9, LEAD);
      fm(n, t + 0.012, hz(word) * 1.005, EIGHTH * long * 0.9, { ...LEAD, loud: 0.09 });
    }
    const root = hz(ROOTS[bar]);
    fm(n, t, root * ([0, 0, 1, 0, 0, 1, 0, 1][beat] ? 2 : 1), EIGHTH * 0.8, BASS);
    if (beat === 3 || beat === 6) for (const c of CHORDS[bar]) fm(n, t, hz(c), EIGHTH * 0.6, { ratio: 2, bite: 1.2, fade: 0.08, loud: 0.09 });
    if (beat % 4 === 0) fm(n, t, 150, 0.12, { ratio: 1, bite: 0.6, fade: 0.05, loud: 0.65 }, 42);
    if (beat % 4 === 2) { burst(n, t, 0.13, 1900, 0.5); fm(n, t, 210, 0.08, { ratio: 1.5, bite: 2, fade: 0.04, loud: 0.2 }, 140); }
    burst(n, t, beat % 2 ? 0.06 : 0.03, 8000, 0.13, 'highpass');
    if (bar === 7 && beat > 4) burst(n, t + EIGHTH / 2, 0.1, 1500, 0.35);
    this.step = (s + 1) % MELODY.length;
    this.next = t + EIGHTH;
  }
  rewind() { this.step = 0; this.next = 0; }
}

/** The car itself: the whine of an electric motor and its gears, wind, and tires that squeal. */
export class Engine {
  private parts: { whine: OscillatorNode; gears: OscillatorNode; shaker: OscillatorNode; depth: GainNode; loud: GainNode; wind: GainNode; squeal: GainNode; squeak: OscillatorNode; all: AudioScheduledSourceNode[]; ctx: AudioContext } | null = null;
  start() {
    this.stop();
    const n = open();
    if (!n) return;
    const { ctx, to } = n;
    const [whine, gears, shaker, squeak, warble] = Array.from({ length: 5 }, () => ctx.createOscillator());
    const [depth, loud, soft, wind, squeal, wobble] = Array.from({ length: 6 }, () => ctx.createGain());
    for (const g of [loud, wind, squeal]) g.gain.value = 0;
    whine.type = 'triangle';
    soft.gain.value = 0.35;
    shaker.connect(depth).connect(whine.frequency);
    whine.connect(loud);
    gears.connect(soft).connect(loud);
    loud.connect(to);
    const air = hiss(ctx);
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 700;
    air.connect(low).connect(wind).connect(to);
    const rub = hiss(ctx);
    const tight = ctx.createBiquadFilter();
    tight.type = 'bandpass';
    tight.frequency.value = 1500;
    tight.Q.value = 7;
    squeak.type = 'triangle';
    squeak.frequency.value = 980;
    warble.frequency.value = 23;
    wobble.gain.value = 45;
    warble.connect(wobble).connect(squeak.frequency);
    rub.connect(tight).connect(squeal);
    squeak.connect(squeal);
    squeal.connect(to);
    const all = [whine, gears, shaker, squeak, warble, air, rub];
    all.forEach((o) => o.start());
    this.parts = { whine, gears, shaker, depth, loud, wind, squeal, squeak, all, ctx };
  }
  /** Speed 0..1.3, how hard the motor pulls 0..1, how much the tires slide 0..1. */
  set(speed: number, pull: number, slide: number) {
    const p = this.parts;
    if (!p) return;
    const t = p.ctx.currentTime;
    const f = 110 + speed * 640;
    p.whine.frequency.setTargetAtTime(f, t, 0.04);
    p.shaker.frequency.setTargetAtTime(f * 2.01, t, 0.04);
    p.depth.gain.setTargetAtTime(f * (0.25 + pull * 0.7), t, 0.06);
    p.gears.frequency.setTargetAtTime(f * 3.02, t, 0.04);
    p.loud.gain.setTargetAtTime(speed > 0.01 ? 0.05 + pull * 0.07 : 0.02, t, 0.06);
    p.wind.gain.setTargetAtTime(speed * speed * 0.16, t, 0.1);
    p.squeal.gain.setTargetAtTime(slide * 0.14, t, 0.05);
  }
  stop() {
    this.parts?.all.forEach((o) => { try { o.stop(); } catch { /* Already stopped. */ } });
    this.parts = null;
  }
}
