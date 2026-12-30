/**
 * Threads of smoke in a wind tunnel, seen from the side. The air blows left to right, parts around a shape, and curls
 * behind it. The air itself is worked out on a coarse grid. The threads are strings of points it carries along.
 * It's a look, not a measurement: never present it as aero data.
 */

/** The outline of the shape is kept as squares this many pixels wide. */
const FINE = 3;
/** Room around the shape, so the smoke never touches it. */
const MARGIN = 9;

/** Rounds of correction that keep the air from piling up anywhere, each frame. A multiple of four. */
const ROUNDS = 36;
/** Each correction goes this much too far on purpose, which gets there in fewer rounds. */
const OVER = 1.9;
/** Threads get fainter as they stretch. Everything equally faint is drawn in one go, so there are only this many shades. */
const SHADES = 14;
/** A thread fades in and out over this many points wherever it's torn. Anything shorter than two of those is a crumb, and is left out. */
const TAPER = 14;

/** Evens out one cell, so what flows in flows out. */
function even(u: Float32Array, v: Float32Array, sides: Uint8Array, nx: number, c: number) {
  const s = sides[c];
  if (s === 15) {
    // Open all round, as nearly every cell is.
    const p = (u[c + 1] - u[c] + v[c + nx] - v[c]) * 0.25 * OVER;
    u[c] += p;
    u[c + 1] -= p;
    v[c] += p;
    v[c + nx] -= p;
  } else if (s) evenBeside(u, v, s, nx, c);
}
/** The same, next to something solid. Apart, so the common case stays small and quick. */
function evenBeside(u: Float32Array, v: Float32Array, s: number, nx: number, c: number) {
  const l = s & 1;
  const r = (s >> 1) & 1;
  const t = (s >> 2) & 1;
  const b = s >> 3;
  const p = ((u[c + 1] - u[c] + v[c + nx] - v[c]) / (l + r + t + b)) * OVER;
  u[c] += l * p;
  u[c + 1] -= r * p;
  v[c] += t * p;
  v[c + nx] -= b * p;
}

export class Smoke {
  private w = 0;
  private h = 0;
  private cell = 1;
  private nx = 0;
  private ny = 0;
  private wind = 0;
  /** Air speed through the left and top side of each cell, in pixels a second. */
  private u = new Float32Array(0);
  private v = new Float32Array(0);
  private u2 = new Float32Array(0);
  private v2 = new Float32Array(0);
  private curl = new Float32Array(0);
  /** 1 is air, 0 is solid. The outermost cells sit just outside the picture. */
  private open = new Uint8Array(0);
  /** Which sides of each cell are open, added up: 1 left, 2 right, 4 top, 8 bottom. 0 is a cell to skip. */
  private sides = new Uint8Array(0);

  /** The threads. Each is a ring of points, and `head` is the newest in every one. */
  private threads = 0;
  private points = 0;
  private head = 0;
  private gap = 1;
  private owed = 0;
  private px = new Float32Array(0);
  private py = new Float32Array(0);
  private from = new Float32Array(0);
  private clock = 0;

  /** The shape: which of its squares are solid, where its corner is, and how fast it's going. */
  private solid = new Uint8Array(0);
  private sw = 0;
  private sh = 0;
  private body = { x: 0, y: 0, vx: 0, vy: 0 };

  constructor(private canvas: HTMLCanvasElement) {}

  /** `paint` draws the shape at `w` by `h` pixels. Anything opaque is solid, and so is anything it closes off. */
  setShape(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
    const sheet = document.createElement('canvas');
    this.sw = sheet.width = Math.ceil((w + MARGIN * 4) / FINE);
    this.sh = sheet.height = Math.ceil((h + MARGIN * 4) / FINE);
    const ctx = sheet.getContext('2d', { willReadFrequently: true })!;
    ctx.setTransform(1 / FINE, 0, 0, 1 / FINE, (MARGIN * 2) / FINE, (MARGIN * 2) / FINE);
    paint(ctx);
    const ink = ctx.getImageData(0, 0, this.sw, this.sh).data;
    // Whatever can't be reached from the corner is inside.
    this.solid = new Uint8Array(this.sw * this.sh).fill(1);
    const queue = [0];
    this.solid[0] = 0;
    while (queue.length) {
      const c = queue.pop()!;
      const i = c % this.sw;
      for (const d of [i > 0 ? c - 1 : -1, i < this.sw - 1 ? c + 1 : -1, c - this.sw, c + this.sw]) {
        if (d < 0 || d >= this.solid.length || !this.solid[d] || ink[d * 4 + 3] > 100) continue;
        this.solid[d] = 0;
        queue.push(d);
      }
    }
  }

  /** Where the shape is, by its top left corner, and its speed in pixels a second. */
  place(x: number, y: number, vx: number, vy: number) {
    const k = Math.min(1, 700 / (Math.hypot(vx, vy) || 1));
    this.body = { x, y, vx: vx * k, vy: vy * k };
  }

  private covers(x: number, y: number) {
    const i = Math.floor((x - this.body.x + MARGIN * 2) / FINE);
    const j = Math.floor((y - this.body.y + MARGIN * 2) / FINE);
    return i >= 0 && j >= 0 && i < this.sw && j < this.sh && this.solid[j * this.sw + i] === 1;
  }

  /** Marks the cells the shape is in now. The air at its edge moves as fast as it does. */
  private block() {
    const { nx, ny, cell, open, u, v, body } = this;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      // The tunnel's walls: left, top and bottom. The right is where the air leaves.
      open[j * nx + i] = i && j && j < ny - 1 ? 1 : 0;
    }
    const [i0, j0] = [Math.max(1, Math.floor((body.x - MARGIN * 2) / cell)), Math.max(1, Math.floor((body.y - MARGIN * 2) / cell))];
    const [i1, j1] = [Math.min(nx - 2, i0 + Math.ceil((this.sw * FINE) / cell) + 3), Math.min(ny - 2, j0 + Math.ceil((this.sh * FINE) / cell) + 3)];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (!this.covers((i - 0.5) * cell, (j - 0.5) * cell)) continue;
      const c = j * nx + i;
      open[c] = 0;
      u[c] = u[c + 1] = body.vx;
      if (j > 1) v[c] = body.vy;
      if (j < ny - 2) v[c + nx] = body.vy;
    }
  }


  /** Sizes everything to the canvas and fills it with straight threads. */
  build() {
    const { canvas } = this;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    Object.assign(this, { w, h });
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    canvas.getContext('2d')!.setTransform(ratio, 0, 0, ratio, 0, 0);

    this.ny = Math.min(74, Math.max(44, Math.round(h / 8))) + 2;
    this.cell = h / (this.ny - 2);
    this.nx = Math.ceil(w / this.cell) + 3;
    const n = this.nx * this.ny;
    this.wind = Math.min(300, 120 + w * 0.13);
    this.u = new Float32Array(n).fill(this.wind);
    this.v = new Float32Array(n);
    this.u2 = new Float32Array(n);
    this.v2 = new Float32Array(n);
    this.curl = new Float32Array(n);
    this.open = new Uint8Array(n);
    this.sides = new Uint8Array(n);
    const between = w < 700 ? 9 : 11;
    this.threads = Math.floor(h / between);
    this.gap = 5;
    this.points = Math.ceil((w / this.gap) * 1.5);
    this.px = new Float32Array(this.threads * this.points);
    this.py = new Float32Array(this.threads * this.points);
    this.from = Float32Array.from({ length: this.threads }, (_, k) => ((k + 0.5) / this.threads) * h);
    this.head = 0;
    this.owed = 0;
    this.clock = 0;
    for (let k = 0; k < this.threads; k++) for (let i = 0; i < this.points; i++) {
      const at = k * this.points + ((this.points - i) % this.points);
      this.px[at] = i * this.gap;
      this.py[at] = this.from[k];
    }
  }

  /** The value of `f` at a point, in cells. `dx` and `dy` say where in each cell the values sit. */
  private sample(f: Float32Array, x: number, y: number, dx: number, dy: number) {
    const { nx, ny } = this;
    x = Math.min(nx - 1.001, Math.max(0, x - dx));
    y = Math.min(ny - 1.001, Math.max(0, y - dy));
    const i = x | 0;
    const j = y | 0;
    const a = x - i;
    const b = y - j;
    const c = j * nx + i;
    return (f[c] * (1 - a) + f[c + 1] * a) * (1 - b) + (f[c + nx] * (1 - a) + f[c + nx + 1] * a) * b;
  }

  /** Something moving through the air drags it along. Pixels, and pixels a second. */
  stir(x: number, y: number, vx: number, vy: number, reach: number) {
    const { nx, ny, cell, open } = this;
    const fast = Math.hypot(vx, vy);
    const k = Math.min(1, (this.wind * 4) / (fast || 1));
    const [cx, cy, r] = [x / cell + 1, y / cell + 1, reach / cell];
    for (let j = Math.max(1, Math.floor(cy - r * 2)); j < Math.min(ny - 1, cy + r * 2); j++) {
      for (let i = Math.max(2, Math.floor(cx - r * 2)); i < Math.min(nx - 1, cx + r * 2); i++) {
        const c = j * nx + i;
        if (!open[c]) continue;
        const near = Math.exp(-((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2) / (r * r)) * 0.6;
        if (open[c - 1]) this.u[c] += (vx * k - this.u[c]) * near;
        if (open[c - nx]) this.v[c] += (vy * k - this.v[c]) * near;
      }
    }
  }

  step(dt: number) {
    if (!this.nx) return;
    this.clock += dt;
    this.block();
    this.carry(dt);
    this.spin(dt);
    // Last, so the smoke only ever rides on air that adds up.
    this.settle();
    this.move(dt);
  }

  /** Puts back the small swirls that a coarse grid smooths away. */
  private spin(dt: number) {
    const { nx, ny, u, v, open, curl } = this;
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const c = j * nx + i;
      curl[c] = open[c] ? (v[c + 1] - v[c - 1] - u[c + nx] + u[c - nx]) / 2 : 0;
    }
    const amount = 0.5 * dt;
    for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) {
      const c = j * nx + i;
      if (!open[c] || !open[c - 1] || !open[c - nx]) continue;
      const gx = Math.abs(curl[c + 1]) - Math.abs(curl[c - 1]);
      const gy = Math.abs(curl[c + nx]) - Math.abs(curl[c - nx]);
      const g = Math.sqrt(gx * gx + gy * gy) + 1;
      u[c] += (gy / g) * curl[c] * amount;
      v[c] -= (gx / g) * curl[c] * amount;
    }
  }

  /** What flows into a cell has to flow out of it. This is nearly all of the work, so it looks up as little as it can. */
  private settle() {
    const { nx, ny, u, v, open, sides } = this;
    for (let j = 1; j < ny - 1; j++) if (open[j * nx + 1]) u[j * nx + 1] = this.wind;
    for (let j = 1; j < ny - 1; j++) for (let c = j * nx + 1; c < j * nx + nx - 1; c++) {
      sides[c] = open[c] && open[c - 1] + open[c + 1] * 2 + open[c - nx] * 4 + open[c + nx] * 8;
    }
    // In one round, each cell waits for the one before it. So four rounds go down the picture together, two rows apart,
    // where they can't touch: the processor works on all four at once, and the answer is exactly the same.
    // Row 0 is solid wall, so a round that hasn't started or has finished waits there.
    const row = (j: number) => (j > 0 && j < ny - 1 ? j * nx : 0);
    for (let round = 0; round < ROUNDS; round += 4) {
      for (let j = 1; j < ny + 5; j++) {
        const [r0, r1, r2, r3] = [row(j), row(j - 2), row(j - 4), row(j - 6)];
        for (let i = 1; i < nx - 1; i++) {
          even(u, v, sides, nx, r0 + i);
          even(u, v, sides, nx, r1 + i);
          even(u, v, sides, nx, r2 + i);
          even(u, v, sides, nx, r3 + i);
        }
      }
    }
  }

  /** The air carries its own speed along with it. */
  private carry(dt: number) {
    const { nx, ny, u, v, u2, v2, open } = this;
    const k = dt / this.cell;
    u2.set(u);
    v2.set(v);
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx; i++) {
      const c = j * nx + i;
      if (!open[c]) continue;
      if (open[c - 1]) {
        const down = i < nx - 1 ? (v[c - 1] + v[c] + v[c - 1 + nx] + v[c + nx]) / 4 : 0;
        u2[c] = this.sample(u, i - u[c] * k, j + 0.5 - down * k, 0, 0.5);
      }
      if (open[c - nx] && i < nx - 1) {
        const along = (u[c - nx] + u[c] + u[c - nx + 1] + u[c + 1]) / 4;
        v2[c] = this.sample(v, i + 0.5 - along * k, j - v[c] * k, 0.5, 0);
      }
    }
    // Leaving the picture, it just keeps going.
    for (let j = 0; j < ny; j++) {
      u2[j * nx + nx - 1] = u2[j * nx + nx - 2];
      v2[j * nx + nx - 1] = v2[j * nx + nx - 2];
    }
    [this.u, this.u2, this.v, this.v2] = [u2, u, v2, v];
  }

  private move(dt: number) {
    const { px, py, cell, w } = this;
    for (let c = 0; c < px.length; c++) {
      if (px[c] > w + 40) continue;
      const x = px[c] / cell + 1;
      const y = py[c] / cell + 1;
      px[c] += this.sample(this.u, x, y, 0, 0.5) * dt;
      py[c] += this.sample(this.v, x, y, 0.5, 0) * dt;
    }
    // New smoke comes in at an even rate, whatever the frame rate is.
    this.owed += (this.wind * dt) / this.gap;
    while (this.owed >= 1) {
      this.owed -= 1;
      this.head = (this.head + 1) % this.points;
      for (let k = 0; k < this.threads; k++) {
        // It starts just outside the picture, so the edge never shows a gap.
        px[k * this.points + this.head] = (this.owed - 1) * this.gap;
        // A slight waver, or the far side would curl the same way forever.
        py[k * this.points + this.head] = this.from[k] + Math.sin(this.clock * 1.3 + k * 0.21) * 1.5;
      }
    }
  }

  draw() {
    const { px, py, points, head, gap, w, h } = this;
    const ctx = this.canvas.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = '#fff';
    const paths = Array.from({ length: SHADES + 1 }, () => new Path2D());
    const at = (base: number, n: number) => base + ((head - n + points) % points);

    /** Draws one unbroken piece of a thread, from its `a`th point to its `b`th, as a smooth curve. */
    const piece = (base: number, a: number, b: number) => {
      const whole = a === 0;
      if (b - a < TAPER * (whole ? 1 : 2)) return;
      let stretch = 1;
      let shade = -1;
      let [x0, y0] = [px[at(base, a)], py[at(base, a)]];
      let [mx, my] = [x0, y0];
      for (let n = a + 1; n <= b; n++) {
        const c = at(base, n);
        const [x, y] = [px[c], py[c]];
        // Averaged along the thread, so it dims gradually.
        stretch += (Math.sqrt((x - x0) ** 2 + (y - y0) ** 2) / gap - stretch) * 0.12;
        const ends = Math.min(1, (b - n) / TAPER, whole ? 1 : (n - a) / TAPER);
        const next = Math.round(SHADES * 0.9 * Math.min(1, 1.6 / stretch) * ends);
        const [hx, hy] = [(x0 + x) / 2, (y0 + y) / 2];
        if (next > 0) {
          if (next !== shade) paths[next].moveTo(mx, my);
          paths[next].quadraticCurveTo(x0, y0, hx, hy);
        }
        shade = next;
        [x0, y0, mx, my] = [x, y, hx, hy];
      }
    };

    for (let k = 0; k < this.threads; k++) {
      const base = k * points;
      let from = 0;
      let [x0, y0] = [0, py[at(base, 0)]];
      for (let n = 0; n < points; n++) {
        const c = at(base, n);
        const [x, y] = [px[c], py[c]];
        const torn = (x - x0) ** 2 + (y - y0) ** 2 > (gap * 9) ** 2;
        const hidden = x > w + 30 || this.covers(x, y);
        if (torn || hidden) {
          piece(base, from, n - 1);
          from = hidden ? n + 1 : n;
        }
        [x0, y0] = [x, y];
      }
      piece(base, from, points - 1);
    }
    paths.forEach((path, i) => {
      ctx.globalAlpha = i / SHADES;
      ctx.stroke(path);
    });
    ctx.globalAlpha = 1;
  }
}
