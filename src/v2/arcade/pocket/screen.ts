// The handheld's screen: 160 by 144 pixels, four shades at a time. Pictures hold shades 0 (light) to 3 (dark), never colors.

export const W = 160;
export const H = 144;
const NONE = 255;

/** Four colors per place, light to dark. Changing place changes all four. */
export const PALETTES = {
  town: ['#eef6f4', '#93bfe0', '#2f6fae', '#0c1f42'],
  shop: ['#f5f0dc', '#c9b98c', '#6d6a6a', '#1d1c28'],
  route: ['#f0f5d4', '#a5c76a', '#46804a', '#13302b'],
  gym: ['#fff3d0', '#f0b440', '#a8552a', '#2e1420'],
  battle: ['#f8f8f0', '#b9c2cc', '#66718a', '#161a2c'],
} as const;
export type Place = keyof typeof PALETTES;

/** A picture made of shades. */
export class Pic {
  readonly d: Uint8Array;
  constructor(readonly w: number, readonly h: number, shade = NONE) { this.d = new Uint8Array(w * h).fill(shade); }
  /** One character per pixel. `ink` says which shade each character is. Anything else is see-through. */
  static from(rows: readonly string[], ink: Record<string, number> = { 0: 0, 1: 1, 2: 2, 3: 3 }) {
    const p = new Pic(rows[0].length, rows.length);
    rows.forEach((row, y) => { for (let x = 0; x < p.w; x++) p.d[y * p.w + x] = ink[row[x]] ?? NONE; });
    return p;
  }
  get(x: number, y: number) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? NONE : this.d[y * this.w + x]; }
  dot(x: number, y: number, shade: number) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = shade; return this; }
  rect(x: number, y: number, w: number, h: number, shade: number) {
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) this.d[j * this.w + i] = shade;
    return this;
  }
  /** A filled box with a dark edge. */
  box(x: number, y: number, w: number, h: number, shade: number, edge = 3) { return this.rect(x, y, w, h, edge).rect(x + 1, y + 1, w - 2, h - 2, shade); }
  draw(p: Pic, x: number, y: number) {
    for (let j = Math.max(0, -y); j < Math.min(p.h, this.h - y); j++) for (let i = Math.max(0, -x); i < Math.min(p.w, this.w - x); i++) {
      const s = p.d[j * p.w + i];
      if (s !== NONE) this.d[(y + j) * this.w + x + i] = s;
    }
    return this;
  }
  flip() {
    const p = new Pic(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) p.d[y * this.w + x] = this.d[y * this.w + this.w - 1 - x];
    return p;
  }
  /** Every pixel `n` times as big. */
  grow(n: number) {
    const p = new Pic(this.w * n, this.h * n);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) p.d[y * p.w + x] = this.get(Math.floor(x / n), Math.floor(y / n));
    return p;
  }
  /** Draws a dark line around whatever is there. Leave a pixel of room. */
  outline(shade = 3) {
    const old = this.d.slice();
    const has = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && old[y * this.w + x] !== NONE;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!has(x, y) && (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1))) this.dot(x, y, shade);
    return this;
  }
}

/* ---------- Letters ---------- */
/** 8 rows of 5 pixels, drawn twice one pixel apart to make them bold. The last row is for tails. */
const THIN: Record<string, string> = {
  A: '0e11111f11111100', B: '1e11111e11111e00', C: '0e11101010110e00', D: '1e11111111111e00', E: '1f10101e10101f00', F: '1f10101e10101000', G: '0e11101711110f00',
  H: '1111111f11111100', I: '0e04040404040e00', J: '0702020202120c00', K: '1112141814121100', L: '1010101010101f00', N: '1119151311111100', O: '0e11111111110e00',
  P: '1e11111e10101000', Q: '0e11111115120d00', R: '1e11111e14121100', S: '0f10100e01011e00', T: '1f04040404040400', U: '1111111111110e00', V: '11111111110a0400',
  X: '11110a040a111100', Y: '11110a0404040400', Z: '1f01020408101f00',
  a: '00000e010f110f00', b: '10101e1111111e00', c: '00000e1110110e00', d: '01010f1111110f00', e: '00000e111f100e00', f: '06081c0808080800', g: '00000f11110f010e', h: '10101e1111111100',
  i: '04000c0404040e00', j: '020006020202120c', k: '1010121418141200', l: '0c04040404040e00', n: '00001e1111111100', o: '00000e1111110e00', p: '00001e11111e1010', q: '00000f11110f0101',
  r: '0000161910101000', s: '00000f100e011e00', t: '08081c0808080600', u: '0000111111110f00', v: '00001111110a0400', x: '0000110a040a1100', y: '00001111110f010e', z: '00001f0204081f00',
  0: '0e11131519110e00', 1: '040c040404040e00', 2: '0e11010608101f00', 3: '0e11010601110e00', 4: '02060a121f020200', 5: '1f101e0101110e00', 6: '0608101e11110e00', 7: '1f01020408080800', 8: '0e11110e11110e00', 9: '0e11110f01020c00',
  '.': '00000000000c0c00', ',': '000000000c0c0408', ':': '000c0c000c0c0000', '!': '0404040404000400', '?': '0e11010204000400', '-': '0000001f00000000', "'": '0c0c040800000000', '"': '1212120000000000', '/': '0101020408101000', '&': '0c12140815120d00',
};
/** Too busy to draw twice, so these are 7 pixels wide as they are. */
const WIDE: Record<string, string> = { M: '63777f6b63636300', W: '6363636b7f776300', m: '0000767f6b6b6b00', w: '00006b6b6b7f3600' };
/** Every letter takes 8 by 8 pixels, as the tiles of the time did. `size` makes them bigger. */
export function write(p: Pic, words: string, x: number, y: number, shade = 3, size = 1) {
  [...words].forEach((ch, n) => {
    const wide = WIDE[ch];
    const rows = wide ?? THIN[ch];
    if (!rows) return;
    for (let j = 0; j < 8; j++) {
      const bits = parseInt(rows.slice(j * 2, j * 2 + 2), 16);
      const row = wide ? bits : (bits << 1) | bits;
      for (let i = 0; i < 7; i++) if (row >> ((wide ? 6 : 5) - i) & 1) p.rect(x + (n * 8 + i) * size, y + j * size, size, size, shade);
    }
  });
}

/** Splits words into lines of at most `most` letters. A car's name stays in one piece. */
export function wrap(words: string, most = 18) {
  const lines: string[] = [''];
  for (const word of words.replace(/(mk) (?=\d)/gi, '$1\u00a0').split(' ')) {
    const last = lines[lines.length - 1];
    if (last && last.length + 1 + word.length > most) lines.push(word);
    else lines[lines.length - 1] = last ? `${last} ${word}` : word;
  }
  return lines;
}

/** A panel with a double line and a bolt in each corner. */
export function panel(p: Pic, x: number, y: number, w: number, h: number) {
  p.box(x, y, w, h, 0).box(x + 2, y + 2, w - 4, h - 4, 0, 2);
  for (const [i, j] of [[x, y], [x + w - 6, y], [x, y + h - 6], [x + w - 6, y + h - 6]]) p.box(i, j, 6, 6, 1).rect(i + 2, j + 2, 2, 2, 3);
}

/* ---------- Putting it on a real screen ---------- */
export class Display {
  readonly pic = new Pic(W, H, 0);
  private g: CanvasRenderingContext2D;
  private image: ImageData;
  private out: Uint32Array;
  /** 0 shows the picture. Each step up moves every shade one lighter, so 3 is blank. Below 0, every shade gets darker. */
  fade = 0;
  place: Place = 'town';
  constructor(canvas: HTMLCanvasElement) {
    canvas.width = W;
    canvas.height = H;
    this.g = canvas.getContext('2d', { alpha: false })!;
    this.image = this.g.createImageData(W, H);
    this.out = new Uint32Array(this.image.data.buffer);
  }
  show() {
    const words = PALETTES[this.place].map((hex) => { const n = parseInt(hex.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; });
    for (let i = 0; i < this.out.length; i++) this.out[i] = words[Math.min(3, Math.max(0, this.pic.d[i] - this.fade))];
    this.g.putImageData(this.image, 0, 0);
  }
}
