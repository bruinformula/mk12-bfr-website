import { CAR_FOOT, CAR_H, CAR_W, drawCar, OURS, RIVALS } from './car';
import { H, W, word, type Ctx } from './pixels';
import { AHEAD, TOP, type Race } from './race';
import { Backdrop, between, HORIZON, PLACES, SCALE, Scenery, type Place } from './scenery';

// Draws the road, one row of pixels at a time, and everything on it.

const SLICE = 200;
const ROAD = 1500;
const EYE = 1000;
const LENS = 0.84;
const FAR = 230;
/** How big things are at the car's distance. Sprites are drawn for this size. */
const NEAR = LENS / (AHEAD * SLICE + 25);
const FADE = 10;

interface Edge { x: number; y: number; w: number; s: number }
const TURNS = 48;
/** Smaller steps near straight ahead, where the car is almost all the time. */
const LEANS = [-0.42, -0.34, -0.26, -0.18, -0.09, 0, 0.09, 0.18, 0.26, 0.34, 0.42];
const nearest = (a: number) => LEANS.reduce((best, v, i) => (Math.abs(v - a) < Math.abs(LEANS[best] - a) ? i : best), 0);

export class View {
  private backdrop = new Backdrop();
  private scenery = new Scenery();
  private ground: ImageData;
  private px: Uint32Array;
  private car = LEANS.map((a) => drawCar(OURS, a));
  private rivals = RIVALS.map((l) => LEANS.map((a) => drawCar(l, a)));
  private spins: HTMLCanvasElement[] = [];
  private place: Place = PLACES[0];
  private from = 0;
  private to = 0;
  private step = FADE;
  private wait = 0;
  private turn = 0;
  private lean = 0;
  private bob = 0;

  constructor(private g: Ctx, private still: boolean) {
    this.ground = g.createImageData(W, H);
    this.px = new Uint32Array(this.ground.data.buffer);
    this.light(PLACES[0]);
  }
  private light(p: Place) { this.place = p; this.backdrop.set(p); this.scenery.set(p.light); }
  reset() { this.from = this.to = 0; this.step = FADE; this.turn = this.lean = 0; this.light(PLACES[0]); }

  private frame(sprites: HTMLCanvasElement[], x: number, y: number, k: number, clip: number, yaw: number) {
    this.stamp(sprites[nearest(yaw)], x - (CAR_W / 2) * k, y - CAR_FOOT * k, CAR_W * k, CAR_H * k, clip);
  }
  /** Draws a sprite, cut off where a hill hides it. */
  private stamp(c: HTMLCanvasElement, x: number, y: number, w: number, h: number, clip: number) {
    const [l, t, r, b] = [Math.round(x), Math.round(y), Math.round(x + w), Math.round(y + h)];
    const show = Math.min(b, clip) - t;
    if (show <= 0 || r <= l || r < 0 || l > W || b <= t) return;
    this.g.drawImage(c, 0, 0, c.width, (c.height * show) / (b - t), l, t, r - l, show);
  }

  draw(race: Race, dt: number) {
    const { g, px } = this;
    const { track } = race;
    // The colors change in steps when a new place starts.
    if (race.place !== this.to) { this.from = this.to; this.to = race.place; this.step = 0; this.wait = 0; }
    if (this.step < FADE && (this.wait += dt) > 0.14) {
      this.wait = 0;
      this.light(between(PLACES[this.from % PLACES.length], PLACES[this.to % PLACES.length], ++this.step / FADE));
    }
    const p = this.place;

    const base = Math.floor(race.z);
    const part = race.z - base;
    const height = (i: number) => (i > 0 ? track.at(i - 1).y : 0);
    const eye = EYE + height(base) + (height(base + 1) - height(base)) * part;
    const pct = race.speed / TOP;
    const here = track.at(base + AHEAD);
    this.turn += here.curve * race.speed * dt * 0.34;
    const rise = Math.max(-14, Math.min(30, (height(base + 30) - height(base)) / -300));

    const shake = this.still ? 0 : Math.round(Math.sin(race.shake * 40) * race.shake * 4);
    g.setTransform(1, 0, 0, 1, 0, 0);
    this.backdrop.draw(g, this.turn, rise);

    /* The road, from near to far. A row is only ever drawn once. */
    const colors = { grass: p.grass.map(word), road: p.road.map(word), rumble: p.rumble.map(word), line: word(p.line) };
    const edges: Edge[] = [];
    const clips: number[] = [];
    let x = 0;
    let dx = -track.at(base).curve * part;
    let top = H;
    const edge = (i: number, off: number): Edge => {
      const z = Math.max(20, (i - race.z) * SLICE);
      const s = LENS / z;
      return { x: W / 2 + s * (off - race.x * ROAD) * (W / 2), y: HORIZON - s * (height(i) - eye) * (H / 2), w: s * ROAD * (W / 2), s };
    };
    let near = edge(base, 0);
    for (let n = 0; n < FAR; n++) {
      const i = base + n;
      const slice = track.at(i);
      edges.push(near);
      clips.push(top);
      x += dx;
      dx += slice.curve;
      const far = edge(i + 1, x);
      const last = Math.min(top, Math.ceil(near.y));
      const first = Math.max(0, Math.ceil(far.y));
      if (first < last) {
        const band = (i >> 2) & 1;
        const [grass, road, rumble] = [colors.grass[band], colors.road[band], colors.rumble[(i >> 1) & 1]];
        const dash = (i >> 2) % 3 === 0;
        // Black and white squares under the arches.
        const check = slice.gate || i === 14;
        for (let y = first; y < last; y++) {
          const t = (y - far.y) / (near.y - far.y);
          const cx = far.x + (near.x - far.x) * t;
          const w = far.w + (near.w - far.w) * t;
          const row = y * W;
          const span = (a: number, b: number, c: number) => { const [l, r] = [Math.max(0, Math.round(a)), Math.min(W, Math.round(b))]; if (l < r) px.fill(c, row + l, row + r); };
          px.fill(grass, row, row + W);
          span(cx - w * 1.12, cx + w * 1.12, rumble);
          span(cx - w, cx + w, road);
          if (check) for (let k = 0; k < 16; k += 1) { if ((k + (t > 0.5 ? 1 : 0)) & 1) span(cx - w + (k * w) / 8, cx - w + ((k + 1) * w) / 8, 0xffffffff); }
          else {
            const thin = Math.max(0.5, w * 0.012);
            span(cx - w * 0.95 - thin, cx - w * 0.95 + thin, colors.line);
            span(cx + w * 0.95 - thin, cx + w * 0.95 + thin, colors.line);
            if (dash) for (const lane of [-1 / 3, 1 / 3]) span(cx + w * lane - thin, cx + w * lane + thin, colors.line);
          }
        }
        top = first;
      }
      near = far;
    }
    g.putImageData(this.ground, 0, 0, 0, top, W, H - top);

    /* Everything standing on it, from far to near. */
    for (let n = FAR - 2; n >= 1; n--) {
      const e = edges[n];
      const clip = clips[n];
      const k = e.s / NEAR;
      if (k > 7) continue;
      const slice = track.at(base + n);
      for (const t of slice.things) {
        if (t.gone) continue;
        const c = this.scenery.now[t.kind];
        const size = k * SCALE[t.kind];
        // Lamps lean over the road, so the left ones are mirrored by where their post stands.
        this.stamp(c, e.x + e.w * t.x - (t.kind === 'lamp' ? 0.15 : 0.5) * c.width * size, e.y - c.height * size, c.width * size, c.height * size, clip);
      }
      for (const r of race.rivals) {
        if (Math.floor(r.z) !== base + n) continue;
        const f = r.z % 1;
        const m = edges[n + 1];
        const [rx, ry, rw, rk] = [e.x + (m.x - e.x) * f, e.y + (m.y - e.y) * f, e.w + (m.w - e.w) * f, (e.s + (m.s - e.s) * f) / NEAR];
        // Cars off to one side show that side. Curves turn them too.
        const yaw = slice.curve * 0.035 - ((rx + rw * r.x - W / 2) / W) * 0.55;
        this.frame(this.rivals[r.look], rx + rw * r.x, ry, rk, clip, yaw);
      }
      if (n === AHEAD) this.mine(race, dt, pct, here.curve, shake);
    }
    if (shake) g.drawImage(g.canvas, 0, shake);
  }

  private mine(race: Race, dt: number, pct: number, curve: number, shake: number) {
    const { g } = this;
    this.bob += dt * race.speed;
    const want = race.steer * 0.27 * Math.min(1, pct * 2) + curve * 0.012 * pct;
    this.lean += (want - this.lean) * Math.min(1, dt * 12);
    const bump = this.still ? 0 : race.off && race.speed > 4 ? Math.floor(this.bob * 0.5) % 2 : race.boosting ? Math.floor(this.bob * 0.3) % 2 : 0;
    const y = 213 - bump + (shake ? 1 : 0);
    // Shadow.
    g.fillStyle = '#1a1a24';
    for (let r = 0; r < 5; r++) for (let sx = -44 + r * 3; sx < 44 - r * 3; sx++) if ((sx + r) & 1 || r < 2) g.fillRect(W / 2 + sx, y - 2 + r, 1, 1);

    if (race.spin) {
      // The rest of the angles are only drawn when someone first spins.
      const i = Math.round((race.spin / (Math.PI * 2)) * TURNS);
      const k = ((i % TURNS) + TURNS) % TURNS;
      this.stamp(this.spins[k] ??= drawCar(OURS, (k / TURNS) * Math.PI * 2), W / 2 - CAR_W / 2, y - CAR_FOOT, CAR_W, CAR_H, H);
    } else this.frame(this.car, W / 2, y, 1, H, this.lean);

    // Dust, tire smoke, and sparks of a boost. Chunky puffs that grow behind the wheels.
    const puff = (color: string, much: number, rate: number) => {
      g.fillStyle = color;
      for (const s of [-1, 1]) for (let n = 0; n < 4; n++) {
        const age = (this.bob * rate + n / 4 + (s > 0 ? 0.13 : 0)) % 1;
        const r = Math.round(1 + age * 5 * much);
        g.fillRect(Math.round(W / 2 + s * (36 + age * 12 + ((n * 7) % 5))) - r, Math.round(y - 2 - age * 12) - r, r * 2 - 1, r * 2 - 1);
      }
    };
    if (race.off && race.speed > 6) puff(`rgb(${this.place.grass[1].join(' ')})`, 1.1, 0.09);
    else if (race.slide > 0.15 || race.stunned) puff('#cecece', 0.7 + race.slide * 0.5, 0.05);
    if (race.boosting) {
      g.fillStyle = '#74ffff';
      for (let n = 0; n < 6; n++) {
        const age = (this.bob * 0.06 + n / 6) % 1;
        const side = n % 2 ? 1 : -1;
        g.fillRect(Math.round(W / 2 + side * (12 + ((n * 13) % 20) + age * 26)), Math.round(y - 6 + age * 14), 1, 2 + Math.round(age * 4));
      }
    }
    const cone = this.scenery.now.cone;
    for (const f of race.flying) g.drawImage(cone, Math.round(W / 2 + f.x) - 8, Math.round(y + f.y) - 20);
  }
}
