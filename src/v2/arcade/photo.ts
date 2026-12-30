import * as THREE from 'three';
import type { Screen } from './look';
import { bear, cone, Place, Puffs, ramp, tires } from './place';
import { racer, roll, type Racer } from './racer';
import { along, heat, makeRound, reset, type Round, type Runner } from './rounds';
import { motor, sound } from './sound';

// Photo Finish. The car comes past, and you take its picture. It never ends, it's never the same, and it keeps getting harder.
// A nod to Pokémon Snap and Duck Hunt.

const LIVES = 3;
/** Pass this many rounds in a row to win back a life. */
const STREAK = 5;
/** The camera's height, in metres. It stands at the origin and looks towards -z. */
const EYE = 1.5;
/** A car's middle, which it turns around in the air. */
const MIDDLE = 0.42;
const smooth = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

export interface Shot { photo: HTMLCanvasElement; score: number; lines: [string, number][]; wrong: boolean }
type State = 'ready' | 'run' | 'judge' | 'bear' | 'over';

/** Points on the car used to tell how much of it is in the picture. */
const MARKS = [[1.5, 0.12, 0.6], [1.5, 0.12, -0.6], [1.38, 0.2, 0], [0.8, 0.2, 0.62], [0.8, 0.2, -0.62], [0.5, 0.45, 0], [-0.25, 0.85, 0], [-0.1, 0.3, 0.45], [-0.1, 0.3, -0.45], [-0.75, 0.2, 0.62], [-0.75, 0.2, -0.62], [-1.2, 1.1, 0.44], [-1.2, 1.1, -0.44]]
  .map((p) => new THREE.Vector3(...(p as [number, number, number])));

export interface PhotoEvents {
  round(round: Round, lives: number): void;
  film(left: number, of: number): void;
  /** `best` is the shot that counts, or null if our car isn't in any of them. */
  judged(result: { best: Shot | null; passed: boolean; wrong: boolean; need: number; total: number; lives: number; won: boolean }): void;
  over(best: Shot | null, total: number, rounds: number): void;
}
interface Live { car: Racer; run: Runner; slide: number; air: number; nose: number; over: boolean; squealed: boolean; flew: boolean }

export class PhotoGame {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(42, 4 / 3, 0.1, 400);
  /** The middle of the viewfinder, as shares of the view. */
  readonly aim = { x: 0.5, y: 0.55 };
  state: State = 'over';
  private place: Place;
  private puffs = new Puffs();
  private round!: Round;
  private clock = 0;
  private late = 0;
  /** Seconds since there was anything left to photograph, or film to do it with. */
  private idle = 0;
  private film = 0;
  private lives = LIVES;
  private streak = 0;
  private shots: Shot[] = [];
  private total = 0;
  private best: Shot | null = null;
  private ours = racer();
  private others: Racer[] = [];
  private live: Live[] = [];
  private stacks: THREE.Object3D[] = [];
  private cones: { body: THREE.Group; speed: THREE.Vector3; spin: THREE.Vector3; loose: boolean }[] = [];
  private ramp = ramp();
  private bear = bear();
  private engine: ReturnType<typeof motor> | null = null;
  private ray = new THREE.Raycaster();

  constructor(private screen: Screen, private on: PhotoEvents) {
    this.camera.position.set(0, EYE, 0);
    this.camera.lookAt(0, 1.0, -9);
    this.place = new Place(this.scene);
    this.place.set('day', 0);
    this.bear.group.position.set(0, -2, -5.7);
    this.ours.group.visible = this.ramp.visible = false;
    this.scene.add(this.puffs.group, this.bear.group, this.ramp, this.ours.group);
  }

  resize() {
    const tall = this.screen.canvas.clientHeight > this.screen.canvas.clientWidth;
    // On an upright phone, look up a little: more sky and palms, less gravel.
    this.camera.lookAt(0, tall ? 3.2 : 1, -9);
    this.screen.fit(this.camera, tall ? 54 : 60);
  }

  /** A still of the car sliding past, for the cabinet's screen. */
  poster() {
    const car = this.ours.group;
    this.resize();
    car.visible = true;
    car.position.set(0.2, 0, -5.9);
    car.rotation.set(0, -0.5, 0);
    this.bear.group.position.y = -3;
    this.screen.glow = this.place.glow;
    const still = this.screen.snap(this.scene, this.camera, [0.5 - 0.2 / this.camera.aspect * 1.33, 0.36, (0.4 / this.camera.aspect) * 1.333, 0.4]);
    car.visible = false;
    return still;
  }

  /** The viewfinder, as shares of the view: left, top, width, height. Always 4 by 3. */
  frame() {
    const { w, h } = this.screen;
    const wide = Math.min(w * 0.5, h * 0.6);
    const [fw, fh] = [wide / w, (wide * 0.75) / h];
    const inside = (v: number, size: number) => Math.min(1 - size, Math.max(0, v - size / 2));
    return [inside(this.aim.x, fw), inside(this.aim.y, fh), fw, fh];
  }

  start() {
    this.total = this.streak = 0;
    this.lives = LIVES;
    this.best = null;
    reset();
    this.next(1);
  }
  stop() {
    this.engine?.stop();
    this.engine = null;
    this.state = 'over';
  }

  private next(n = this.round.number + 1) {
    this.bear.group.position.y = -2;
    if (!this.lives) {
      this.state = 'over';
      this.on.over(this.best, this.total, this.round.number);
      return;
    }
    const round = (this.round = makeRound(n));
    this.film = round.film;
    this.shots = [];
    this.place.set(round.hour, round.fog);

    [...this.stacks, ...this.cones.map((c) => c.body)].forEach((o) => {
      this.scene.remove(o);
      o.traverse((m) => { if (m instanceof THREE.Mesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
    });
    this.stacks = round.stacks.map((x, i) => {
      const t = tires(7, i + n);
      t.position.set(x, 0, -4.75);
      this.scene.add(t);
      return t;
    });
    this.cones = round.cones.map(([x, z]) => {
      const body = cone();
      body.position.set(x, 0, z);
      this.scene.add(body);
      return { body, speed: new THREE.Vector3(), spin: new THREE.Vector3(), loose: false };
    });

    this.ours.group.visible = false;
    this.others.forEach((c) => { c.group.visible = false; });
    this.live = round.runners.map((run) => {
      let car = this.ours;
      if (run.rival !== undefined) {
        car = this.others[run.rival] ??= racer(run.rival);
        this.scene.add(car.group);
      }
      car.group.scale.setScalar(run.size);
      return { car, run, slide: 0, air: 0, nose: 0, over: false, squealed: false, flew: false };
    });
    const jump = round.runners.find((r) => r.trick === 'jump');
    this.ramp.visible = !!jump;
    if (jump) {
      const way = jump.path.getTangentAt(jump.from);
      this.ramp.position.copy(jump.path.getPointAt(jump.from));
      this.ramp.rotation.y = Math.atan2(-way.z, way.x);
    }
    this.idle = 0;
    this.go('ready');
    this.on.round(round, this.lives);
    this.on.film(this.film, round.film);
  }
  private go(state: State) { this.state = state; this.clock = 0; }

  /** Moves on early, once there's been time to see the score. */
  skip() { if ((this.state === 'judge' || this.state === 'bear') && this.clock > 0.6) this.next(); }

  shoot(): boolean {
    if (this.state !== 'run') return false;
    if (!this.film) { sound.empty(); return false; }
    this.film--;
    const frame = this.frame();
    const rating = this.rate(frame);
    this.shots.push({ ...rating, photo: this.screen.snap(this.scene, this.camera, frame) });
    sound.shutter();
    this.on.film(this.film, this.round.film);
    return true;
  }

  private rate([fx, fy, fw, fh]: number[]): Omit<Shot, 'photo'> {
    const v = new THREE.Vector3();
    const inFrame = () => { v.project(this.camera); return [((v.x + 1) / 2 - fx) / fw, ((1 - v.y) / 2 - fy) / fh]; };
    this.scene.updateMatrixWorld();
    const seen = this.live.map(({ car }) => {
      if (!car.group.visible) return { share: 0, size: 0, off: 1 };
      let count = 0;
      let [x0, x1, y0, y1] = [9, -9, 9, -9];
      for (const mark of MARKS) {
        const world = v.copy(mark).applyMatrix4(car.body.matrixWorld).clone();
        const [x, y] = inFrame();
        [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
        if (v.z > 1 || x < 0 || x > 1 || y < 0 || y > 1) continue;
        const from = this.camera.position;
        this.ray.far = world.distanceTo(from);
        this.ray.set(from, world.sub(from).normalize());
        if (!this.ray.intersectObjects(this.stacks, true).length) count++;
      }
      return { share: count / MARKS.length, size: Math.max(x1 - x0, y1 - y0), off: Math.hypot((x0 + x1) / 2 - 0.5, (y0 + y1) / 2 - 0.5) };
    });
    const [it, ...rest] = seen;
    const others = rest.filter((s) => s.share > 0.4).length;
    if (it.share < 0.2) return { score: 0, lines: [], wrong: others > 0 };
    const round = (n: number) => Math.round(n / 10) * 10;
    const lines: [string, number][] = [
      ['In the frame', round(it.share * 1000)],
      ['Close up', round(Math.min(1, Math.max(0, (it.size - 0.08) / 0.6)) * it.share * 1000)],
      ['Centered', round(Math.max(0, 1 - it.off * 2.2) * 500)],
    ];
    const me = this.live[0];
    const { trick, size } = me.run;
    if (me.air > 0.3) lines.push(me.over ? ['Upside down', 2000] : ['Airborne', 1400]);
    if (me.slide > 0.35) lines.push(trick === 'spin' ? ['Mid-spin', 1200] : ['Sideways', 800]);
    if (me.nose > 0.12) lines.push(['Wheelie', 900]);
    if (trick === 'backwards') lines.push(['Backwards', 600]);
    if (size < 1) lines.push(['Tiny car', 900]);
    if (size > 1) lines.push(['Giant car', 500]);
    if (this.round.fog) lines.push(['Through the fog', 400]);
    if (others) lines.push(['In a crowd', 500 * others]);
    if (this.cones.some((c) => {
      if (!c.loose || c.body.position.y < 0.2) return false;
      v.copy(c.body.position);
      const [x, y] = inFrame();
      return x > 0 && x < 1 && y > 0 && y < 1;
    })) lines.push(['Flying cone', 600]);
    return { score: lines.reduce((n, [, p]) => n + p, 0), lines, wrong: false };
  }

  private judge() {
    this.engine?.stop();
    this.engine = null;
    const best = this.shots.reduce<Shot | null>((b, s) => (s.score > (b?.score ?? 0) ? s : b), null);
    const { need, number } = this.round;
    const passed = !!best && best.score >= need;
    let won = false;
    this.total += best?.score ?? 0;
    if (best && best.score > (this.best?.score ?? 0)) this.best = best;
    if (passed) {
      if (++this.streak % STREAK === 0 && this.lives < LIVES) { this.lives++; won = true; }
    } else {
      this.lives--;
      this.streak = 0;
      // It pops up wherever nothing is in the way.
      const spots = [0, 1.5, -1.5, 2.6, -2.6].filter((x) => this.round.stacks.every((s) => Math.abs(s - x) > 0.85));
      this.bear.group.position.x = spots[number % Math.min(2, spots.length)] ?? 0;
      this.bear.group.rotation.y = -this.bear.group.position.x * 0.15;
    }
    this.go(passed ? 'judge' : 'bear');
    this.on.judged({ best, passed, wrong: this.shots.some((s) => s.wrong), need, total: this.total, lives: this.lives, won });
    if (passed) best!.lines.forEach((_, i) => window.setTimeout(() => sound.point(i), 200 + i * 140));
    else window.setTimeout(sound.laugh, 350);
    if (won) window.setTimeout(sound.life, 1200);
  }

  update(dt: number) {
    this.clock += dt;
    const t = this.clock;
    let near = 0;
    if (this.state === 'ready' && t > 1.3 + this.round.wait) {
      this.go('run');
      this.late = Math.min(0, ...this.round.runners.map((r) => r.late));
      this.engine = motor();
    } else if (this.state === 'run') near = this.drive(dt);
    else if (this.state === 'judge' && t > 3.4) this.next();
    else if (this.state === 'bear') {
      const { group, head, jaw, paw } = this.bear;
      group.position.y = -2 + 1.95 * smooth(0, 0.28, t) - 1.95 * smooth(2.8, 3.1, t);
      const ha = Math.abs(Math.sin(t * 15));
      head.rotation.set(-0.12 - ha * 0.14, 0, Math.sin(t * 7.5) * 0.09);
      jaw.position.y = -0.22 - ha * 0.09;
      jaw.rotation.x = ha * 0.35;
      paw.position.set(0.5, 0.82 + ha * 0.06, 0.34);
      paw.rotation.z = 0.25 + ha * 0.1;
      if (t > 3.2) this.next();
    }
    this.place.update(dt, near);
    this.puffs.update(dt);
    this.screen.glow = this.place.glow;
    for (const c of this.cones) if (c.loose) {
      c.speed.y -= 9.8 * dt;
      c.body.position.addScaledVector(c.speed, dt);
      c.body.rotation.x += c.spin.x * dt;
      c.body.rotation.z += c.spin.z * dt;
      if (c.body.position.y < 0) {
        c.body.position.y = 0;
        c.speed.multiplyScalar(0.5).setY(Math.abs(c.speed.y) * 0.45);
        c.spin.multiplyScalar(0.55);
      }
    }
  }

  /** Moves every car. Returns how near the closest one is, 0 to 1. */
  private drive(dt: number) {
    let nearest = 99;
    let closing = 0;
    let pan = 0;
    let going = false;
    const at = new THREE.Vector3();
    for (const c of this.live) {
      const { run, car } = c;
      const { group, body } = car;
      const k = along(run, this.clock + this.late);
      group.visible = k > 0 && k < 1;
      if (k < 1) going = true;
      if (!group.visible) continue;
      const before = group.position.distanceTo(this.camera.position);
      run.path.getPointAt(k, at);
      const moved = Math.min(3, at.distanceTo(group.position));
      const way = run.path.getTangentAt(k);
      group.position.copy(at);
      const inTrick = (k - run.from) / (run.to - run.from);
      const on = inTrick > 0 && inTrick < 1;
      let yaw = Math.atan2(-way.z, way.x);
      let slip = 0;
      if (run.trick === 'slide') slip = 0.8 * smooth(-0.35, 0.15, inTrick) * (1 - smooth(0.85, 1.4, inTrick));
      if (run.trick === 'spin') slip = Math.PI * 2 * run.turns * smooth(-0.1, 1.05, inTrick);
      if (run.trick === 'backwards') yaw += Math.PI;
      c.slide = Math.abs(Math.sin(run.trick === 'spin' ? slip / 2 : slip));
      group.rotation.y = yaw + slip;

      c.nose = run.trick === 'wheelie' ? 0.42 * smooth(-0.6, 0, inTrick) * (1 - smooth(1, 1.4, inTrick)) : 0;
      c.air = 0;
      let flip = 0;
      if (run.trick === 'jump') {
        const climb = smooth(run.from - 0.036, run.from, k);
        if (k < run.from) { c.air = climb * 0.25; group.position.y = climb * 0.6; flip = climb * 0.24; }
        else if (on) {
          group.position.y = 0.6 * (1 - inTrick) + 4 * run.high * inTrick * (1 - inTrick);
          c.air = group.position.y;
          flip = run.turns ? 0.24 + (Math.PI * 2 - 0.24) * smooth(0.05, 0.95, inTrick) : 0.24 - 0.44 * inTrick;
          c.flew = true;
        } else if (c.flew) {
          c.flew = false;
          sound.thud();
          for (let i = 0; i < 10; i++) this.puffs.puff(at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 0.1, (Math.random() - 0.5) * 1.5)), 1.1, 0xb9aa90);
        }
      }
      // Turns around its back axle in a wheelie, and around its middle in the air.
      const [px, py] = c.nose ? [-0.75, 0.2] : [0, MIDDLE];
      const lean = c.nose + flip;
      c.over = Math.cos(lean) < 0.2;
      const tilt = new THREE.Vector3(px, py, 0).sub(new THREE.Vector3(px, py, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), lean));
      const roller = Math.sin(this.clock * 31 + run.late * 9) * 0.004;
      group.rotation.order = 'YXZ';
      group.rotation.z = lean;
      group.position.add(tilt.multiplyScalar(run.size).applyAxisAngle(new THREE.Vector3(0, 1, 0), group.rotation.y));
      body.position.y = c.air ? 0 : roller;
      body.rotation.x = c.slide * 0.05 * (run.trick === 'spin' ? 0 : 1);
      roll(car, (moved / run.size) * (run.trick === 'backwards' ? -1 : 1) * (run.trick === 'wheelie' && on ? 1.3 : 1));

      if (c.slide > 0.25 && on && !c.air) {
        if (!c.squealed) { c.squealed = true; sound.squeal(); }
        for (const z of [0.57, -0.57]) if (Math.random() < 0.75) this.puffs.puff(new THREE.Vector3(-0.8, 0.12, z).applyMatrix4(group.matrixWorld), 0.95 * run.size, 0xe4e4e8);
      }
      const away = group.position.distanceTo(this.camera.position);
      if (away < nearest) { nearest = away; closing = (before - away) / dt; pan = Math.max(-1, Math.min(1, group.position.x / 14)); }
      for (const cone of this.cones) {
        if (cone.loose || c.air > 0.3 || cone.body.position.distanceTo(group.position) > (run.size < 1 ? 0.7 : 1.05 * run.size)) continue;
        // A slalom is about missing them. Only other cars hit those.
        if (this.round.cones.length === 5 && !run.rival) continue;
        cone.loose = true;
        const kick = (Math.random() - 0.5) * 3;
        cone.speed.copy(way).multiplyScalar(4 + Math.random() * 3 + heat(this.round.number) * 3).add(new THREE.Vector3(kick, 4 + Math.random() * 3, Math.random() * 2));
        cone.spin.set(8 + kick, 0, 9);
        sound.cone();
      }
    }
    // Higher as it comes, lower as it goes.
    this.engine?.set(Math.min(1, 7 / nearest) ** 1.5, 420 * (1 + Math.max(-0.4, Math.min(0.4, closing / 60))), pan);
    // No need to watch an empty track, or to wait around with no film.
    const it = this.live[0];
    const gone = along(it.run, this.clock + this.late) > it.run.to && Math.abs(at.copy(it.car.group.position).project(this.camera).x) > 1.25;
    this.idle = gone || !this.film ? this.idle + dt : 0;
    if (!going || this.idle > 0.7) {
      this.live.forEach((c) => { c.car.group.visible &&= !gone; });
      this.judge();
    }
    return Math.min(1, (9 / nearest) ** 3);
  }
}
