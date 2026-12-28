import { sheet } from '../look';

// The toy's screen: 48 by 32 square pixels that are only on or off, with three printed icons above and three below.
// It has no light of its own. Like a real one, a pixel takes a moment to change and drops a shadow on the backing.

export const W = 48;
export const H = 32;
/** Rows of the grid each strip of icons takes, and the empty border. */
const STRIP = 8;
const EDGE = 2;
const CELL = 12;
const SIZE = (W + EDGE * 2) * CELL;

export type Sprite = readonly string[];
export const ICONS = ['charge', 'tires', 'wash', 'sleep', 'fix', 'mood'] as const;
export type Icon = (typeof ICONS)[number];
/** On a 24 by 24 square. */
const SHAPES: Record<Icon, string> = {
  charge: 'M14 1 4 14h6l-2 9L20 9h-7z',
  tires: 'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 5a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  wash: 'M12 1C8 8 4 11 4 15.5a8 7.5 0 0 0 16 0C20 11 16 8 12 1zM8 14c0 3 1.5 4.5 4 5-4 1-6-2-4-5z',
  sleep: 'M14 1a11 11 0 1 0 9 15A9.5 9.5 0 0 1 14 1z',
  fix: 'M22.5 6.5a6.5 6.5 0 0 1-9 7.5l-7.5 8a3 3 0 0 1-4.3-4.3l8-7.5a6.5 6.5 0 0 1 7.8-8.7l-4 4 1 3.5 3.5 1z',
  mood: 'M12 22C4 15 1 12 1 7.5a5.7 5.7 0 0 1 11-2 5.7 5.7 0 0 1 11 2C23 12 20 15 12 22z',
};

export class Lcd {
  readonly canvas: HTMLCanvasElement;
  private c: CanvasRenderingContext2D;
  private back: HTMLCanvasElement;
  private on = new Uint8Array(W * H);
  /** How dark each pixel is right now, on its way to on or off. The last six are the icons. */
  private dark = new Float32Array(W * H + ICONS.length);
  private paths = ICONS.map((i) => new Path2D(SHAPES[i]));
  private fresh = true;
  icon: Icon | null = null;
  /** Every pixel and icon at once, as when the battery goes in. */
  all = false;

  constructor() {
    this.back = sheet(SIZE, SIZE, (c) => {
      const g = c.createLinearGradient(0, 0, SIZE * 0.3, SIZE);
      g.addColorStop(0, '#a3ae90');
      g.addColorStop(1, '#94a083');
      c.fillStyle = g;
      c.fillRect(0, 0, SIZE, SIZE);
      // Pixels that are off can still just be seen.
      c.fillStyle = 'rgb(30 40 25 / 0.035)';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) c.fillRect(...this.cell(x, y));
      // The case shades the top and left edges.
      for (const [w, h] of [[0, 26], [18, 0]]) {
        const s = c.createLinearGradient(0, 0, w, h);
        s.addColorStop(0, 'rgb(20 26 16 / 0.5)');
        s.addColorStop(1, 'rgb(20 26 16 / 0)');
        c.fillStyle = s;
        c.fillRect(0, 0, SIZE, SIZE);
      }
    });
    this.canvas = sheet(SIZE, SIZE, (c) => c.drawImage(this.back, 0, 0));
    this.c = this.canvas.getContext('2d')!;
  }
  private cell = (x: number, y: number): [number, number, number, number] => [(x + EDGE) * CELL, (y + EDGE + STRIP) * CELL, CELL - 1, CELL - 1];

  clear() { this.on.fill(0); }
  dot(x: number, y: number, ink = 1) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < W && y < H) this.on[y * W + x] = ink;
  }
  rect(x: number, y: number, w: number, h: number, ink = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, ink); }
  /** "#" is on, "o" is off, anything else leaves what is there. */
  draw(s: Sprite, x: number, y: number, flip = false) {
    s.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[flip ? row.length - 1 - i : i]; if (ch === '#' || ch === 'o') this.dot(x + i, y + j, ch === '#' ? 1 : 0); } });
  }
  invert() { for (let i = 0; i < this.on.length; i++) this.on[i] ^= 1; }

  /** Moves the picture toward what was drawn. True if anything changed. */
  show(dt: number) {
    const { c, dark, on } = this;
    const ease = 1 - Math.exp(-dt / 0.035);
    let changed = this.fresh;
    this.fresh = false;
    for (let i = 0; i < dark.length; i++) {
      const icon = i - W * H;
      const to = this.all ? 1 : icon >= 0 ? (ICONS[icon] === this.icon ? 1 : 0.13) : on[i];
      if (dark[i] === to) continue;
      dark[i] += (to - dark[i]) * ease;
      if (Math.abs(to - dark[i]) < 0.02) dark[i] = to;
      changed = true;
    }
    if (!changed) return false;
    c.drawImage(this.back, 0, 0);
    // All the shadows first, so none falls on another pixel.
    for (const [ink, strong, dx, dy] of [['58 68 48', 0.32, 4, 5], ['22 27 20', 0.92, 0, 0]] as const) {
      for (let i = 0; i < W * H; i++) {
        if (dark[i] < 0.03) continue;
        const [x, y, w, h] = this.cell(i % W, Math.floor(i / W));
        c.fillStyle = `rgb(${ink} / ${dark[i] * strong})`;
        c.fillRect(x + dx, y + dy, w, h);
      }
      this.paths.forEach((p, i) => {
        const wide = STRIP * CELL * 0.74;
        c.save();
        c.translate((EDGE + W * (0.18 + (i % 3) * 0.32)) * CELL - wide / 2 + dx, (EDGE + (i < 3 ? 0 : STRIP + H)) * CELL + STRIP * CELL * 0.13 + dy);
        c.scale(wide / 24, wide / 24);
        c.fillStyle = `rgb(${ink} / ${dark[W * H + i] * strong})`;
        c.fill(p, 'evenodd');
        c.restore();
      });
    }
    return true;
  }
}
