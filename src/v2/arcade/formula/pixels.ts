// Drawing with hard pixels and the few colors a 16-bit console could show.

export const W = 320;
export const H = 224;

export type RGB = readonly [number, number, number];
export type Point = readonly [number, number];
export type Ctx = CanvasRenderingContext2D;

/** The consoles of the time had 8 levels each of red, green and blue. */
const LEVELS = [0, 52, 87, 116, 144, 172, 206, 255];
const NEAREST = Array.from({ length: 256 }, (_, v) => LEVELS.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)));
const level = (v: number) => NEAREST[Math.max(0, Math.min(255, Math.round(v)))];
export const snap = (c: RGB): RGB => [level(c[0]), level(c[1]), level(c[2])];
export const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as RGB;
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const css = (c: RGB) => { const [r, g, b] = snap(c); return `rgb(${r} ${g} ${b})`; };
/** One pixel, the way ImageData stores it. */
export const word = (c: RGB) => { const [r, g, b] = snap(c); return (255 << 24 | b << 16 | g << 8 | r) >>> 0; };

/** A checkered pattern that fakes the colors in between. 0..1, compare with a fraction. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const dither = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

export function sheet(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  return [c, x];
}

/** Fills shapes without soft edges. A shape inside another one cuts a hole. */
export function fill(g: Ctx, color: string, ...shapes: Point[][]) {
  g.fillStyle = color;
  const ys = shapes.flat().map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const hits: number[] = [];
    for (const s of shapes) {
      s.forEach((a, i) => {
        const b = s[(i + 1) % s.length];
        const at = y + 0.5;
        if ((a[1] <= at) !== (b[1] <= at)) hits.push(a[0] + ((at - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      });
    }
    hits.sort((a, b) => a - b);
    for (let i = 0; i + 1 < hits.length; i += 2) {
      const x = Math.round(hits[i]);
      g.fillRect(x, y, Math.round(hits[i + 1]) - x, 1);
    }
  }
}

/* ---------- Small text ---------- */
/** Each letter is 7 rows of 5 pixels. They are drawn twice, one pixel apart, to make them bold. */
const THIN: Record<string, string> = {
  A: '0e11111f111111', B: '1e11111e11111e', C: '0e11101010110e', D: '1e11111111111e', E: '1f10101e10101f', F: '1f10101e101010', G: '0e11101711110f',
  H: '1111111f111111', I: '0e04040404040e', J: '0702020202120c', K: '11121418141211', L: '1010101010101f', N: '11191513111111', O: '0e11111111110e',
  P: '1e11111e101010', Q: '0e11111115120d', R: '1e11111e141211', S: '0f10100e01011e', T: '1f040404040404', U: '1111111111110e', V: '11111111110a04',
  X: '11110a040a1111', Y: '11110a04040404', Z: '1f01020408101f',
  0: '0e11111111110e', 1: '040c040404040e', 2: '0e11010608101f', 3: '0e11010601110e', 4: '02060a121f0202', 5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c',
  '.': '00000000000c0c', ',': '00000000060408', ':': '000c0c000c0c00', '!': '04040404040004', '?': '0e110102040004', '-': '0000001f000000', '+': '0004041f040400', '/': '01010204081010', "'": '04040800000000', '%': '18190204081303',
};
/** Too busy to draw twice, so these are 7 pixels wide as they are. */
const WIDE: Record<string, string> = { M: '63777f6b636363', W: '6363636b7f7763' };
const glyphs = new Map<string, HTMLCanvasElement>();
function glyph(ch: string, color: string, size: number) {
  const key = ch + color + size;
  let c = glyphs.get(key);
  if (!c) {
    const wide = WIDE[ch];
    const rows = wide ?? THIN[ch];
    const [made, g] = sheet((wide ? 7 : 6) * size, 7 * size);
    g.fillStyle = color;
    for (let y = 0; y < 7 && rows; y++) {
      const bits = parseInt(rows.slice(y * 2, y * 2 + 2), 16);
      const row = wide ? bits : (bits << 1) | bits;
      const n = wide ? 7 : 6;
      for (let x = 0; x < n; x++) if (row >> (n - 1 - x) & 1) g.fillRect(x * size, y * size, size, size);
    }
    glyphs.set(key, c = made);
  }
  return c;
}
const advance = (ch: string, size: number) => (ch === ' ' ? 5 : ch in WIDE ? 8 : 7) * size;
/** Writes a line. `at` is 0 for text that starts at x, 0.5 for centered and 1 for text that ends there. */
export function text(g: Ctx, words: string, x: number, y: number, color = '#ffffff', at = 0, size = 1, shadow: string | null = '#000000') {
  const s = words.toUpperCase();
  let w = -size;
  for (const ch of s) w += advance(ch, size);
  let left = Math.round(x - w * at);
  for (const ch of s) {
    if (ch !== ' ') {
      if (shadow) g.drawImage(glyph(ch, shadow, size), left + size, y + size);
      g.drawImage(glyph(ch, color, size), left, y);
    }
    left += advance(ch, size);
  }
}

/* ---------- Big lettering ---------- */
/** Our own block letters, cut at the corners like the 66 on the car. 12 units tall. */
const BLOCK: Record<string, { w: number; shapes: Point[][] }> = {
  F: { w: 10, shapes: [[[2, 0], [10, 0], [10, 3], [3.4, 3], [3.4, 5], [9, 5], [9, 8], [3.4, 8], [3.4, 12], [0, 12], [0, 2]]] },
  O: { w: 10, shapes: [[[2, 0], [8, 0], [10, 2], [10, 10], [8, 12], [2, 12], [0, 10], [0, 2]], [[3.4, 3], [6.6, 3], [6.6, 9], [3.4, 9]]] },
  R: { w: 10, shapes: [[[2, 0], [8, 0], [10, 2], [10, 6], [8.7, 7.3], [10, 8.6], [10, 12], [6.6, 12], [6.6, 8.6], [3.4, 8.6], [3.4, 12], [0, 12], [0, 2]], [[3.4, 3], [6.6, 3], [6.6, 5.6], [3.4, 5.6]]] },
  M: { w: 13, shapes: [[[2, 0], [11, 0], [13, 2], [13, 12], [9.8, 12], [9.8, 3], [8.1, 3], [8.1, 10], [4.9, 10], [4.9, 3], [3.2, 3], [3.2, 12], [0, 12], [0, 2]]] },
  U: { w: 10, shapes: [[[0, 0], [3.4, 0], [3.4, 9], [6.6, 9], [6.6, 0], [10, 0], [10, 10], [8, 12], [2, 12], [0, 10]]] },
  L: { w: 10, shapes: [[[0, 0], [3.4, 0], [3.4, 9], [10, 9], [10, 12], [2, 12], [0, 10]]] },
  A: { w: 10, shapes: [[[2, 0], [8, 0], [10, 2], [10, 12], [6.6, 12], [6.6, 8.6], [3.4, 8.6], [3.4, 12], [0, 12], [0, 2]], [[3.4, 3], [6.6, 3], [6.6, 5.6], [3.4, 5.6]]] },
};
const SLANT = 0.22;
/** The word FORMULA, one drawing per syllable, all the same size so they stack. `color` gets the height, 0 at the top and 1 at the bottom. */
export function wordmark(unit: number, color: (at: number) => RGB): HTMLCanvasElement[] {
  const h = Math.round(12 * unit);
  const lean = h * SLANT;
  const w = Math.ceil(79 * unit + lean);
  let x = 0;
  return ['FOR', 'MU', 'LA'].map((part) => {
    const [c, g] = sheet(w, h);
    for (const ch of part) {
      const { w: wide, shapes } = BLOCK[ch];
      fill(g, '#fff', ...shapes.map((s) => s.map(([px, py]): Point => [(x + px) * unit + lean * (1 - py / 12), py * unit])));
      x += wide + 1;
    }
    paint(g, w, h, (_, y) => color(y / h));
    return c;
  });
}
/** Gives every pixel that is already drawn a new color. */
export function paint(g: Ctx, w: number, h: number, color: (x: number, y: number, old: RGB) => RGB) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const p = i / 4;
    const c = snap(color(p % w, Math.floor(p / w), [d[i], d[i + 1], d[i + 2]]));
    [d[i], d[i + 1], d[i + 2]] = c;
  }
  g.putImageData(img, 0, 0);
}
