import { audio, beep } from '../sound';

// Every sound in the game so far. Music comes later.

const pip = (freq: number, length = 0.06, wait = 0, to = freq, loud = 0.16) => beep(freq, length, wait, 'square', to, loud);
/** A burst of noise, like the handheld's fourth channel. */
function crackle(length: number, loud: number, wait = 0) {
  const a = audio();
  if (!a) return;
  const n = Math.floor(a.ctx.sampleRate * length);
  const buffer = a.ctx.createBuffer(1, n, a.ctx.sampleRate);
  const d = buffer.getChannelData(0);
  let v = 0;
  // Holding each value for a while makes it coarse, as the real chip did.
  for (let i = 0; i < n; i++) { if (i % 9 === 0) v = Math.random() < 0.5 ? -1 : 1; d[i] = v * (1 - i / n) ** 1.5 * loud; }
  const s = a.ctx.createBufferSource();
  s.buffer = buffer;
  s.connect(a.out);
  s.start(a.ctx.currentTime + wait);
}
export const play = {
  letter: () => pip(880, 0.02, 0, 880, 0.05),
  bump: () => pip(130, 0.09, 0, 82, 0.22),
  next: () => { pip(988, 0.05); pip(1319, 0.08, 0.05); },
  move: () => pip(1175, 0.03, 0, 1175, 0.1),
  door: () => { pip(392, 0.06, 0, 330); pip(262, 0.1, 0.07, 196); },
  /** The big switch in the shop. */
  lights: () => { crackle(0.05, 0.4); pip(110, 0.3, 0.02, 108, 0.12); },
  zap: () => { crackle(0.25, 0.35); pip(2400, 0.22, 0, 300, 0.2); },
  alarm: () => { for (let i = 0; i < 6; i++) pip(1760, 0.07, i * 0.12 + Math.floor(i / 3) * 0.25); },
  hit: () => { crackle(0.16, 0.45); pip(300, 0.12, 0, 90, 0.2); },
  miss: () => pip(700, 0.16, 0, 350, 0.1),
  heal: () => [523, 659, 784, 1047].forEach((f, i) => pip(f, 0.08, i * 0.07)),
  out: () => pip(600, 0.7, 0, 60, 0.22),
  win: () => [523, 523, 523, 698, 880, 784, 880, 1047].forEach((f, i) => pip(f, i === 7 ? 0.4 : 0.09, [0, 0.1, 0.2, 0.32, 0.46, 0.6, 0.7, 0.82][i])),
  gift: () => [784, 988, 1175, 1568].forEach((f, i) => pip(f, i === 3 ? 0.3 : 0.1, i * 0.12)),
  battle: () => { for (let i = 0; i < 8; i++) pip(i % 2 ? 330 : 660, 0.07, i * 0.08, i % 2 ? 660 : 330, 0.2); },
  start: () => [784, 1175, 1568].forEach((f, i) => pip(f, i === 2 ? 0.3 : 0.08, i * 0.09)),
  /** What each car sounds like: an electric whine, or an engine blipping its throttle. */
  mk11: () => { pip(420, 0.35, 0, 1700, 0.13); pip(1700, 0.2, 0.35, 900, 0.1); },
  mk8: () => [0, 0.18].forEach((t) => { beep(90, 0.16, t, 'sawtooth', 210, 0.3); crackle(0.12, 0.15, t); }),
};
