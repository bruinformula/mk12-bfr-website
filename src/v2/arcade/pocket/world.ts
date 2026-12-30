import { play } from './audio';
import { BED, BENCH, BOARD, CONCRETE, DESK, FLOOR, MAT, POSTER, RUG, SHELF, SOFA, STANDS, TOOLS, WALL, WINDOW } from './inside';
import { MAPS, type Door, type Map, type MapId, type Someone, type Thing } from './maps';
import { PEOPLE, SMALL, type Dir, type Person, type Who } from './people';
import type { State } from './save';
import { H, Pic, W } from './screen';
import { BUBBLES, BUSH, CONE, FENCE, FLOWERS, grass, house, PALM, road, shore, SHOP, SIGN, STAND, TARP, TIRES, WATER } from './tiles';

// Walking around a place, with whoever is in it. What anyone says is in story.ts.

const SIZE = 16;
/** Seconds to walk one square. */
const STEP = 0.24;
/** A shorter press only turns you around. */
const TURN = 0.09;
export const WAYS: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const BACK: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const SOLID = 'BFctsP~W';
/** `up` is how far a picture sticks out above its squares. */
const THINGS: Record<Thing, { pic: Pic; up?: number; left?: number; flat?: boolean }> = {
  shop: { pic: SHOP }, home: { pic: house(true) }, rival: { pic: house(false) }, stand: { pic: STAND },
  bed: { pic: BED, up: 4 }, desk: { pic: DESK, up: 10 }, shelf: { pic: SHELF, up: 12 }, window: { pic: WINDOW, up: -6, left: -2, flat: true }, poster: { pic: POSTER, up: -6, left: -12, flat: true }, rug: { pic: RUG, flat: true },
  tools: { pic: TOOLS, up: -1, flat: true }, board: { pic: BOARD, up: -3, flat: true }, stands: { pic: STANDS, up: 8 }, sheet: { pic: TARP, up: 8 }, sofa: { pic: SOFA, up: 12 }, bench: { pic: BENCH, up: 12 },
};
const STANDING: Record<string, { pic: Pic; x: number; y: number }> = { P: { pic: PALM, x: -8, y: -32 }, c: { pic: CONE, x: 0, y: 0 }, t: { pic: TIRES, x: 0, y: -8 }, s: { pic: SIGN, x: 0, y: 0 } };

export type Mood = keyof typeof BUBBLES;
/** Someone on the map. `x`, `y` is the square they stand on, or are on their way to. */
export interface Body {
  x: number; y: number; dir: Dir; look: Person; who?: Who;
  /** How far into a step, 0 to 1. 1 is standing still. */
  walked: number;
  from: [number, number];
  foot: number;
  /** Steps still to take in a scene. */
  path: Dir[];
  arrived?: () => void;
  /** A car that drives where this one just was. */
  tail?: Body;
  bubble?: { mood: Mood; left: number };
  restless?: boolean; wait: number;
}
const body = (x: number, y: number, dir: Dir, look: Person): Body => ({ x, y, dir, look, walked: 1, from: [x, y], foot: 0, path: [], wait: 1 + (x % 3) });

export interface Answers {
  /** You pressed A at someone, at your car or at a square. */
  person(who: Who): Promise<void>;
  car(): Promise<void>;
  /** True if it had something to say. */
  square(x: number, y: number): Promise<void> | null;
  door(d: Door): Promise<void>;
  edge(): Promise<void>;
}

export class World {
  map!: Map;
  id!: MapId;
  you = body(0, 0, 'down', PEOPLE.you);
  folk: Body[] = [];
  /** A scene is running, so you can't walk. */
  busy = false;
  private pressed = 0;
  private bumped = 0;
  private clock = 0;
  private floor!: [Pic, Pic];

  constructor(private state: State, private still: boolean, private answers: Answers) {}

  enter(id: MapId, at: { x: number; y: number; dir: Dir }) {
    this.id = id;
    this.map = MAPS[id];
    const { tail } = this.you;
    this.you = body(at.x, at.y, at.dir, PEOPLE.you);
    // The car catches up with you once you walk.
    if (tail || this.state.car) this.you.tail = body(at.x, at.y, at.dir, SMALL.mk11);
    this.folk = this.map.people.filter((p) => p.when?.(this.state) ?? true).map((p: Someone) => ({ ...body(p.x, p.y, p.dir, PEOPLE[p.who]), who: p.who, restless: p.restless }));
    this.floor = [this.ground(0), this.ground(1)];
  }
  find(who: Who) { return this.folk.find((f) => f.who === who); }
  remove(b: Body) { this.folk = this.folk.filter((f) => f !== b); }
  /** Gives someone a car that follows them, starting on a square of its own. */
  follow(b: Body, look: Person, x: number, y: number, dir: Dir) { b.tail = body(x, y, dir, look); }
  /** Walks someone along a path, through anything in the way. */
  walk(b: Body, path: Dir[]) { return new Promise<void>((r) => { b.path = path; b.arrived = r; }); }
  show(b: Body, mood: Mood, left = 1.2) { b.bubble = { mood, left }; }

  private at(x: number, y: number) { return this.map.rows[y]?.[x] ?? 'B'; }
  private get things() { return this.map.things.filter((t) => t.when?.(this.state) ?? true); }
  /** Everything that never moves, painted once. The second picture has the water and flowers in their other pose. */
  private ground(pose: number) {
    const { rows } = this.map;
    const p = new Pic(rows[0].length * SIZE, rows.length * SIZE, 0);
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      const [i, j] = [x * SIZE, y * SIZE];
      if (this.id !== 'town') {
        p.draw(ch === 'W' ? WALL[Math.min(1, y)] : ch === 'm' ? MAT : ch === '-' ? FLOOR : CONCRETE[(x * 7 + y * 5) % 11 === 0 ? 1 : 0], i, j);
        return;
      }
      const same = (dx: number, dy: number) => { const c = rows[y + dy]?.[x + dx]; return c === undefined || c === ch || (ch === '=' && c === 'c'); };
      p.draw(grass(x, y), i, j);
      if (ch === '=' || (ch === 'c' && this.at(x - 1, y) === '=')) p.draw(road(same(0, -1), same(1, 0), same(0, 1), same(-1, 0), ch === '=' && y === 6), i, j);
      else if (ch === '*') p.draw(FLOWERS[pose], i, j);
      else if (ch === '~') p.draw(shore(WATER[pose], same(0, -1), same(1, 0), same(0, 1), same(-1, 0)), i, j);
      else if (ch === 'B') p.draw(BUSH, i, j);
      else if (ch === 'F') p.draw(FENCE, i, j);
    }));
    for (const t of this.map.things) { const k = THINGS[t.kind]; if (k.flat) p.draw(k.pic, t.x * SIZE - (k.left ?? 0), t.y * SIZE - (k.up ?? 0)); }
    return p;
  }
  private blocked(x: number, y: number) {
    if (this.map.doors.some((d) => d.x === x && d.y === y)) return false;
    return SOLID.includes(this.at(x, y)) || this.things.some((t) => t.w && x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + (t.h ?? 1))
      || this.folk.some((o) => (o.x === x && o.y === y) || (o.tail && o.tail.x === x && o.tail.y === y));
  }
  private run(scene: Promise<void>) {
    this.busy = true;
    void scene.then(() => { this.busy = false; });
  }

  /** The A button. */
  press() {
    const { you } = this;
    if (this.busy || you.walked < 1) return;
    const [dx, dy] = WAYS[you.dir];
    const [x, y] = [you.x + dx, you.y + dy];
    const someone = this.folk.find((o) => o.x === x && o.y === y);
    if (someone?.who) { someone.dir = BACK[you.dir]; someone.wait = 3; return this.run(this.answers.person(someone.who)); }
    if (you.tail && you.tail.x === x && you.tail.y === y) { you.tail.dir = BACK[you.dir]; return this.run(this.answers.car()); }
    const said = this.answers.square(x, y);
    if (said) this.run(said);
  }

  private step(b: Body, dir: Dir, already = 0) {
    const [dx, dy] = WAYS[dir];
    const { tail } = b;
    if (tail && (tail.x !== b.x || tail.y !== b.y)) {
      const [ax, ay] = [b.x - tail.x, b.y - tail.y];
      this.move(tail, Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 'right' : 'left') : ay > 0 ? 'down' : 'up', b.x, b.y, already);
    }
    this.move(b, dir, b.x + dx, b.y + dy, already);
  }
  private move(b: Body, dir: Dir, x: number, y: number, already: number) {
    b.dir = dir;
    b.from = [b.x, b.y];
    [b.x, b.y] = [x, y];
    b.walked = already;
    b.foot ^= 1;
  }
  /** Moves a step along. Answers how much time was left over when it ended, or null. */
  private carry(b: Body, dt: number) {
    if (b.bubble && (b.bubble.left -= dt) <= 0) b.bubble = undefined;
    if (b.walked >= 1) return null;
    b.walked += dt / STEP;
    if (b.walked < 1) return null;
    const extra = b.walked - 1;
    b.walked = 1;
    return extra;
  }

  update(dt: number, dir: Dir | null) {
    const { you } = this;
    this.clock += dt;
    this.bumped = Math.max(0, this.bumped - dt);
    for (const o of this.folk) {
      this.carry(o, dt);
      if (o.tail) this.carry(o.tail, dt);
      this.scene(o);
      if (o.restless && !this.busy && (o.wait -= dt) < 0) {
        o.wait = 1.5 + Math.random() * 3;
        o.dir = (['up', 'down', 'left', 'right'] as const)[Math.floor(Math.random() * 4)];
      }
    }
    const extra = this.carry(you, dt);
    if (you.tail) this.carry(you.tail, dt);
    if (you.path.length || you.arrived) return this.scene(you);
    if (extra !== null && !this.busy) {
      const door = this.map.doors.find((d) => d.x === you.x && d.y === you.y);
      if (door) return this.run(this.answers.door(door));
      // Whatever is left over goes into the next step, so holding a key keeps a steady pace.
      if (dir) this.set(dir, extra);
      return;
    }
    if (this.busy || you.walked < 1) return;
    if (!dir) { this.pressed = 0; return; }
    if (dir !== you.dir) { you.dir = dir; this.pressed = 0; return; }
    this.pressed += dt;
    if (this.pressed > TURN) this.set(dir, 0);
  }
  private scene(b: Body) {
    if (b.walked < 1) return;
    const next = b.path.shift();
    if (next) return this.step(b, next);
    const { arrived } = b;
    b.arrived = undefined;
    arrived?.();
  }
  private set(dir: Dir, already: number) {
    const { you } = this;
    you.dir = dir;
    const [dx, dy] = WAYS[dir];
    const [x, y] = [you.x + dx, you.y + dy];
    const { rows } = this.map;
    if (this.id === 'town' && x >= rows[0].length) return this.run(this.answers.edge());
    if (x < 0 || y < 0 || y >= rows.length || x >= rows[0].length || this.blocked(x, y)) {
      if (!this.bumped) play.bump();
      this.bumped = 0.35;
      return;
    }
    this.step(you, dir, already);
  }

  draw(pic: Pic) {
    const { you, map, still } = this;
    const [wide, tall] = [map.rows[0].length * SIZE, map.rows.length * SIZE];
    const where = (b: Body) => {
      const t = still ? 1 : Math.min(1, b.walked);
      return [Math.round((b.from[0] + (b.x - b.from[0]) * t) * SIZE), Math.round((b.from[1] + (b.y - b.from[1]) * t) * SIZE)];
    };
    const [px, py] = where(you);
    const edge = (v: number, most: number) => Math.max(0, Math.min(most, v));
    let [cx, cy] = [edge(px - 72, wide - W), edge(py - 64, tall - H)];
    // With reduced motion the view moves half a screen at a time.
    if (still) [cx, cy] = [edge(Math.floor(px / (W / 2)) * (W / 2) - W / 4, wide - W), edge(Math.floor(py / (H / 2)) * (H / 2) - H / 4, tall - H)];
    pic.draw(this.floor[still ? 0 : Math.floor(this.clock * 1.6) % 2], -cx, -cy);

    // Whoever stands lower on the screen is in front.
    const all: { pic: Pic; x: number; y: number; foot: number }[] = [];
    for (const t of this.things) { const k = THINGS[t.kind]; if (!k.flat) all.push({ pic: k.pic, x: t.x * SIZE, y: t.y * SIZE - (k.up ?? 0), foot: (t.y + (t.h ?? 1)) * SIZE - 1 }); }
    map.rows.forEach((row, y) => [...row].forEach((ch, x) => { const s = STANDING[ch]; if (s) all.push({ pic: s.pic, x: x * SIZE + s.x, y: y * SIZE + s.y, foot: (y + 1) * SIZE }); }));
    const add = (b: Body, over: number) => {
      const [x, y] = where(b);
      const stride = !still && b.walked > 0.25 && b.walked < 0.75 ? 1 + b.foot : 0;
      all.push({ pic: b.look[b.dir][stride], x, y: y - 4, foot: y + SIZE + over });
      if (b.bubble) all.push({ pic: BUBBLES[b.bubble.mood], x: x + 1, y: y - 19, foot: 9999 });
      // Right after a door the car is still behind you, out of sight.
      if (b.tail && !(b.tail.x === b.x && b.tail.y === b.y)) add(b.tail, over - 0.2);
    };
    for (const o of this.folk) add(o, 0);
    add(you, 0.5);
    all.sort((a, b) => a.foot - b.foot);
    for (const a of all) if (a.x - cx < W && a.y - cy < H && a.x - cx + a.pic.w > 0 && a.y - cy + a.pic.h > 0) pic.draw(a.pic, a.x - cx, a.y - cy);
  }
}
