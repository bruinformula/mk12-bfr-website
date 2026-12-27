import * as THREE from 'three';
import { bear, car, cone, palm, tires, type Car } from './models';
import { block, paint, type Screen } from './psx';
import { motor, sound } from './sound';

// Photo Finish. The car comes past six times, and you get three shots each time. Only the best of the three counts.
// A nod to Pokémon Snap and Duck Hunt.

const FILM = 3;
/** The camera's height, in metres. It stands at the origin and looks towards -z, at a track running left to right. */
const EYE = 1.6;

interface Runner { path: THREE.Vector3[]; delay?: number; second?: boolean; slip?: (t: number) => number }
interface Pass { name: string; time: number; runners: Runner[]; stacks?: boolean; cones?: [number, number][]; spin?: boolean }
const V = (x: number, z: number) => new THREE.Vector3(x, 0, z);
const smooth = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

const PASSES: Pass[] = [
  { name: 'Warm-up lap', time: 4.6, runners: [{ path: [V(-34, -10), V(0, -9.5), V(34, -10)] }] },
  { name: 'Mind the tires', time: 3.4, stacks: true, runners: [{ path: [V(34, -8.5), V(0, -9), V(-34, -8.5)] }] },
  {
    name: 'Sideways', time: 4.4, cones: [[-1.6, -13.5], [-0.4, -12.2], [0.9, -11.2], [2.6, -10.4]],
    runners: [{ path: [V(-9, -62), V(-8, -36), V(-5.5, -20), V(1.5, -11), V(14, -8.5), V(34, -8.5)], slip: (t) => 0.75 * smooth(0.4, 0.55, t) * (1 - smooth(0.7, 0.86, t)) }],
  },
  { name: 'Wheel to wheel', time: 3.5, runners: [{ path: [V(-34, -11.4), V(0, -11.4), V(34, -11.4)] }, { path: [V(-42, -8.6), V(0, -8.6), V(42, -8.6)], second: true }] },
  { name: 'Uh oh', time: 3.8, spin: true, cones: [[3, -10], [1.6, -9.2], [0.2, -10.4], [-1.4, -9.3], [-2.8, -10.2]], runners: [{ path: [V(34, -11), V(6, -10), V(-4, -9.4), V(-34, -10.5)], slip: (t) => Math.PI * 2 * smooth(0.3, 0.72, t) }] },
  { name: 'Don’t blink', time: 1.8, stacks: true, runners: [{ path: [V(-34, -8), V(0, -8), V(34, -8)] }] },
];

export interface Shot { photo: HTMLCanvasElement; score: number; lines: [string, number][] }
type State = 'ready' | 'run' | 'judge' | 'bear' | 'over';

/** Points on the car used to tell how much of it is in the picture. */
const MARKS = [[1.8, 0.2, 0.6], [1.8, 0.2, -0.6], [1.4, 0.4, 0], [0.9, 0.5, 0.3], [0.9, 0.5, -0.3], [0, 0.9, 0], [0, 0.4, 0.5], [0, 0.4, -0.5], [-0.9, 0.3, 0.7], [-0.9, 0.3, -0.7], [-1.6, 1.2, 0.5], [-1.6, 1.2, -0.5]]
  .map((p) => new THREE.Vector3(...(p as [number, number, number])));

export interface PhotoEvents {
  pass(n: number, of: number, name: string): void;
  film(left: number): void;
  /** `best` is the shot that counts, or null if the car isn't in any of them. */
  judged(best: Shot | null, total: number): void;
  over(best: Shot | null, total: number): void;
}

export class PhotoGame {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(42, 4 / 3, 0.1, 90);
  /** The middle of the viewfinder, as shares of the view. */
  readonly aim = { x: 0.5, y: 0.55 };
  state: State = 'over';
  private pass = -1;
  private clock = 0;
  private film = FILM;
  private shots: Shot[] = [];
  private total = 0;
  private best: Shot | null = null;
  private cars: { car: Car; curve: THREE.CatmullRomCurve3; at: number; slide: number; runner: Runner }[] = [];
  private pair: Car[];
  private stacks = new THREE.Group();
  private cones: { body: THREE.Group; speed: THREE.Vector3; spin: THREE.Vector3; loose: boolean }[] = [];
  private bear = bear();
  private engine: ReturnType<typeof motor> | null = null;
  private ray = new THREE.Raycaster();

  constructor(private screen: Screen, private on: PhotoEvents) {
    this.camera.position.set(0, EYE, 0);
    this.camera.lookAt(0, 1.05, -9);
    this.pair = [car('66'), car('32', 0xe9e4d4)];
    this.pair.forEach((c) => { c.group.visible = false; this.scene.add(c.group); });
    this.build();
  }

  private build() {
    const { scene } = this;
    const sky = 0xf2a45c;
    scene.background = new THREE.Color(sky);
    scene.fog = new THREE.Fog(sky, 30, 80);
    scene.add(new THREE.HemisphereLight(0xfff0dc, 0x6a6080, 2.1));
    const sun = new THREE.DirectionalLight(0xffe0b8, 2.8);
    sun.position.set(-6, 7, 8);
    scene.add(sun);
    const flat = (w: number, d: number, x: number, y: number, z: number, color: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), paint(color));
      m.position.set(x, y, z);
      scene.add(m);
    };
    flat(200, 160, 0, -0.03, -60, 0xb98d4c);
    for (let i = 0; i < 20; i++) flat(10, 7.6, -95 + i * 10, 0, -10, i % 2 ? 0x4b4852 : 0x504d58);
    flat(6.5, 52, -8, 0.005, -38, 0x4b4852);
    for (let i = 0; i < 40; i++) {
      flat(1.6, 0.4, -32 + i * 1.6, 0.02, -6.1, i % 2 ? 0xf3efe6 : 0x2774ae);
      if (Math.abs(-32 + i * 1.6 + 8) > 3.6) flat(1.6, 0.4, -32 + i * 1.6, 0.02, -13.9, i % 2 ? 0xf3efe6 : 0x2774ae);
    }
    // The far side: hills, palms, a garage and a small crowd.
    for (const [x, z, w, h] of [[-38, -66, 40, 9], [2, -72, 46, 13], [42, -66, 44, 10]]) {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(w / 2, h, 5), paint(0x8a5a56));
      hill.position.set(x, h / 2 - 1, z);
      scene.add(hill);
    }
    [[-16, -22, 6], [-21, -30, 7], [9, -24, 6.5], [16, -20, 5.5], [24, -27, 7], [-27, -21, 6]].forEach(([x, z, h], i) => {
      const p = palm(h);
      p.position.set(x, 0, z);
      p.rotation.y = i;
      scene.add(p);
    });
    scene.add(block([9, 3, 4], [13, 1.5, -29], 0xe6dccb), block([9.6, 0.4, 4.6], [13, 3.1, -29], 0x2774ae), block([2.6, 2.2, 0.1], [11, 1.1, -26.95], 0x3a3540), block([2.6, 2.2, 0.1], [15, 1.1, -26.95], 0x3a3540));
    const shirts = [0x2774ae, 0xffd100, 0xe9e4d4, 0xc8483c];
    for (let i = 0; i < 12; i++) {
      const x = 0.5 + i * 0.8 + Math.sin(i * 9) * 0.2;
      scene.add(block([0.4, 0.9, 0.3], [x, 0.75, -17], shirts[i % 4]), block([0.26, 0.28, 0.26], [x, 1.36, -17], [0xc68d62, 0x7d5236, 0xe3b48c][i % 3]));
    }
    scene.add(block([10.4, 0.5, 0.2], [5, 0.25, -16.4], 0xf3efe6));
    // The near side: a low wall of tires, and tall stacks for some passes.
    for (let i = 0; i < 26; i++) {
      const t = tires(2);
      t.position.set(-9.6 + i * 0.77, 0, -5.3);
      scene.add(t);
    }
    for (const x of [-3.4, -0.2, 2.9]) {
      const t = tires(8);
      t.position.set(x, 0, -5.1);
      this.stacks.add(t);
    }
    scene.add(this.stacks);
    // In a gap between the tall stacks.
    this.bear.group.position.set(1.35, -2, -5.9);
    this.bear.group.rotation.y = -0.2;
    scene.add(this.bear.group);
  }

  resize() { this.screen.fit(this.camera, 62); }

  /** The viewfinder, as shares of the view: left, top, width, height. Always 4 by 3. */
  frame() {
    const { w, h } = this.screen;
    const wide = Math.min(w * 0.5, h * 0.62);
    const [fw, fh] = [wide / w, (wide * 0.75) / h];
    const inside = (v: number, size: number) => Math.min(1 - size, Math.max(0, v - size / 2));
    return [inside(this.aim.x, fw), inside(this.aim.y, fh), fw, fh];
  }

  start() {
    this.pass = -1;
    this.total = 0;
    this.best = null;
    this.next();
  }
  stop() {
    this.engine?.stop();
    this.engine = null;
    this.state = 'over';
  }

  private next() {
    this.pass++;
    this.bear.group.position.y = -2;
    if (this.pass >= PASSES.length) {
      this.state = 'over';
      sound.win();
      this.on.over(this.best, this.total);
      return;
    }
    const pass = PASSES[this.pass];
    this.film = FILM;
    this.shots = [];
    this.stacks.visible = !!pass.stacks;
    this.cones.forEach((c) => this.scene.remove(c.body));
    this.cones = (pass.cones ?? []).map(([x, z]) => {
      const body = cone();
      body.position.set(x, 0, z);
      this.scene.add(body);
      return { body, speed: new THREE.Vector3(), spin: new THREE.Vector3(), loose: false };
    });
    this.pair.forEach((c) => { c.group.visible = false; });
    this.cars = pass.runners.map((runner) => ({ car: this.pair[runner.second ? 1 : 0], curve: new THREE.CatmullRomCurve3(runner.path), at: 0, slide: 0, runner }));
    this.go('ready');
    this.on.pass(this.pass + 1, PASSES.length, pass.name);
    this.on.film(this.film);
  }
  private go(state: State) { this.state = state; this.clock = 0; }

  /** Moves on early, once there's been time to see the score. */
  skip() { if ((this.state === 'judge' || this.state === 'bear') && this.clock > 0.7) this.next(); }

  shoot(): boolean {
    if (this.state !== 'run') return false;
    if (!this.film) { sound.empty(); return false; }
    this.film--;
    const frame = this.frame();
    const { score, lines } = this.rate(frame);
    this.shots.push({ score, lines, photo: this.screen.snap(this.scene, this.camera, frame) });
    sound.shutter();
    this.on.film(this.film);
    return true;
  }

  private rate([fx, fy, fw, fh]: number[]) {
    const v = new THREE.Vector3();
    const blocks = this.stacks.visible ? this.stacks.children : [];
    this.camera.updateMatrixWorld();
    const seen = this.cars.map((c) => {
      if (!c.car.group.visible) return { share: 0, size: 0, off: 1 };
      c.car.group.updateMatrixWorld();
      let count = 0;
      let [x0, x1, y0, y1] = [9, -9, 9, -9];
      for (const mark of MARKS) {
        const world = v.copy(mark).applyMatrix4(c.car.group.matrixWorld).clone();
        v.project(this.camera);
        const [x, y] = [((v.x + 1) / 2 - fx) / fw, ((1 - v.y) / 2 - fy) / fh];
        [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
        if (v.z > 1 || x < 0 || x > 1 || y < 0 || y > 1) continue;
        const from = this.camera.position;
        const away = world.distanceTo(from);
        this.ray.set(from, world.sub(from).normalize());
        this.ray.far = away;
        if (!this.ray.intersectObjects(blocks, true).length) count++;
      }
      return { share: count / MARKS.length, size: Math.max(x1 - x0, y1 - y0), off: Math.hypot((x0 + x1) / 2 - 0.5, (y0 + y1) / 2 - 0.5) };
    });
    const best = seen.reduce((n, s, i) => (s.share * s.size > seen[n].share * seen[n].size ? i : n), 0);
    const it = seen[best];
    const round = (n: number) => Math.round(n / 10) * 10;
    if (it.share < 0.2) return { score: 0, lines: [] as [string, number][] };
    const lines: [string, number][] = [
      ['In the frame', round(it.share * 1000)],
      ['Close up', round(Math.min(1, Math.max(0, (it.size - 0.1) / 0.65)) * it.share * 1000)],
      ['Centered', round(Math.max(0, 1 - it.off * 2.2) * 500)],
    ];
    if (seen.length > 1 && seen.every((s) => s.share > 0.45)) lines.push(['Both cars', 1000]);
    if (this.cars[best].slide > 0.35) lines.push(PASSES[this.pass].spin ? ['Mid-spin', 1200] : ['Sideways', 800]);
    const flying = this.cones.some((c) => {
      if (!c.loose || c.body.position.y < 0.25) return false;
      v.copy(c.body.position).project(this.camera);
      const [x, y] = [((v.x + 1) / 2 - fx) / fw, ((1 - v.y) / 2 - fy) / fh];
      return x > 0 && x < 1 && y > 0 && y < 1;
    });
    if (flying) lines.push(['Flying cone', 600]);
    return { score: lines.reduce((n, [, p]) => n + p, 0), lines };
  }

  private judge() {
    this.engine?.stop();
    this.engine = null;
    const best = this.shots.reduce<Shot | null>((b, s) => (s.score > (b?.score ?? 0) ? s : b), null);
    this.total += best?.score ?? 0;
    if (best && best.score > (this.best?.score ?? 0)) this.best = best;
    this.go(best ? 'judge' : 'bear');
    this.on.judged(best, this.total);
    if (best) best.lines.forEach((_, i) => window.setTimeout(() => sound.point(i), 200 + i * 160));
    else window.setTimeout(sound.laugh, 350);
  }

  update(dt: number) {
    this.clock += dt;
    const t = this.clock;
    if (this.state === 'ready' && t > 1.5) {
      this.go('run');
      this.engine = motor();
    } else if (this.state === 'run') this.drive(dt);
    else if (this.state === 'judge' && t > 3.6) this.next();
    else if (this.state === 'bear') {
      const { group, head, jaw, paw } = this.bear;
      group.position.y = -2 + 1.95 * smooth(0, 0.3, t) - 1.95 * smooth(2.3, 2.7, t);
      const ha = Math.abs(Math.sin(t * 18));
      head.rotation.set(-0.15 - ha * 0.12, 0, Math.sin(t * 9) * 0.08);
      jaw.position.y = -0.36 - ha * 0.12;
      paw.position.set(0.55, 0.75 + ha * 0.1, 0.35);
      if (t > 2.9) this.next();
    }
    for (const c of this.cones) if (c.loose) {
      c.speed.y -= 9.8 * dt;
      c.body.position.addScaledVector(c.speed, dt);
      c.body.rotation.x += c.spin.x * dt;
      c.body.rotation.z += c.spin.z * dt;
      if (c.body.position.y < 0) {
        c.body.position.y = 0;
        c.speed.multiplyScalar(0.45).setY(Math.abs(c.speed.y) * 0.4);
        c.spin.multiplyScalar(0.5);
      }
    }
  }

  private drive(dt: number) {
    const pass = PASSES[this.pass];
    const k = this.clock / pass.time;
    let nearest = 99;
    let closing = 0;
    for (const c of this.cars) {
      const at = Math.min(1, k);
      const group = c.car.group;
      const before = group.position.length();
      c.curve.getPointAt(at, group.position);
      const way = c.curve.getTangentAt(at);
      const slip = c.runner.slip?.(at) ?? 0;
      c.slide = Math.abs(Math.sin(slip / (pass.spin ? 2 : 1)));
      group.rotation.y = Math.atan2(-way.z, way.x) + slip;
      group.position.y = Math.abs(Math.sin(this.clock * 40)) * 0.015;
      group.visible = true;
      c.car.wheels.forEach((w) => { w.rotation.z -= dt * 38; });
      const away = group.position.length();
      if (away < nearest) { nearest = away; closing = (before - away) / dt; }
      for (const cone of this.cones) {
        if (cone.loose || cone.body.position.distanceTo(group.position) > 1.5) continue;
        cone.loose = true;
        const kick = (Math.random() - 0.5) * 3;
        cone.speed.copy(way).multiplyScalar(4 + Math.random() * 3).add(new THREE.Vector3(kick, 4.5 + Math.random() * 2.5, Math.random() * 2));
        cone.spin.set(8 + kick, 0, 9);
        sound.cone();
      }
    }
    // Higher as it comes, lower as it goes.
    this.engine?.set(Math.min(1, 7 / nearest) ** 1.5, 420 * (1 + Math.max(-0.4, Math.min(0.4, closing / 60))));
    if (k >= 1) this.judge();
  }
}
