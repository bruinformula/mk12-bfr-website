import { RIVALS } from './car';
import type { Kind } from './scenery';
import { hardness, Track } from './track';

// The rules. Nothing here draws or makes a sound: `on` reports what happened.

export interface Input { left: boolean; right: boolean; brake: boolean; boost: boolean }
export type Happening = 'light' | 'go' | 'pass' | 'close' | 'bump' | 'cone' | 'crash' | 'checkpoint' | 'hurry' | 'timeup' | 'over';
export interface Rival { z: number; x: number; to: number; speed: number; look: number; wait: number; passed: boolean }
/** A cone that has been hit, in the air. Screen pixels from the car. */
export interface Flying { x: number; y: number; vx: number; vy: number; age: number }

/** Slices per second, flat out. */
export const TOP = 60;
const BOOST = 1.28;
/** The camera sits this many slices behind the car. */
export const AHEAD = 4;
const FIRST = 32;
/** Seconds added at each checkpoint. A clean leg takes about 22, so later ones need the boost. */
const bonus = (leg: number) => Math.max(18, 25 - leg);
/** Half the car's width, where half the road is 1. */
const CAR_HALF = 0.165;
/** What you can hit, and half its width. Everything else is soft. */
const SOLID: Partial<Record<Kind, number>> = { palm: 0.05, pine: 0.06, lamp: 0.03, board: 0.32, poster: 0.36, left: 0.15, right: 0.15, tires: 0.13, cone: 0.03 };
const STEER = 2.2;
const PUSH = 0.34;

export class Race {
  track = new Track();
  phase: 'lights' | 'drive' | 'over' = 'lights';
  /** Where the camera is, in slices. */
  z = 0;
  x = 0;
  speed = 0;
  steer = 0;
  time = FIRST;
  leg = 0;
  charge = 0.5;
  boosting = false;
  braking = false;
  rivals: Rival[] = [];
  flying: Flying[] = [];
  passed = 0;
  /** Seconds left before the car can drive again after a crash. */
  stunned = 0;
  spin = 0;
  shake = 0;
  off = false;
  /** 0..1, how hard the tires are sliding. */
  slide = 0;
  lights = 0;
  message = '';
  private spinTo = 0;
  private messageFor = 0;
  private clock = 0;
  private next = 40;
  private stopped = 0;
  /** Rubbing along another car makes one bump, not one per frame. */
  private rubbed = 0;

  constructor(private on: (what: Happening) => void) {
    // The rest of the grid leaves with you.
    [[7, -0.5], [11, 0.5], [16, -0.5], [21, 0.5]].forEach(([z, x], i) => this.rivals.push({ z: z + AHEAD, x, to: x, speed: 0, look: i % RIVALS.length, wait: 5 + i, passed: false }));
  }

  /** Meters driven. */
  get distance() { return this.z; }
  get place() { return this.track.at(Math.floor(this.z) + AHEAD).leg; }
  private say(words: string, seconds = 1.4) { this.message = words; this.messageFor = seconds; }

  update(dt: number, input: Input) {
    this.clock += dt;
    if ((this.messageFor -= dt) <= 0 && this.phase === 'drive' && this.time > 0) this.message = '';
    for (const f of this.flying) { f.age += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 620 * dt; }
    this.flying = this.flying.filter((f) => f.age < 0.9);
    this.shake = Math.max(0, this.shake - dt * 3);
    if (this.phase === 'lights') {
      const n = Math.min(4, Math.floor(this.clock / 0.65));
      if (n === this.lights) return;
      this.lights = n;
      if (n < 4) return this.on('light');
      this.phase = 'drive';
      this.say('Go!', 0.9);
      return this.on('go');
    }
    if (this.phase === 'over') return;
    this.drive(dt, input);
    this.traffic(dt);
    this.tick(dt);
  }

  private drive(dt: number, input: Input) {
    const out = this.time <= 0;
    this.stunned = Math.max(0, this.stunned - dt);
    this.spin = this.stunned > 0 ? this.spinTo * (this.stunned / 1.1) ** 1.6 : 0;
    const free = !this.stunned;
    const pct = this.speed / TOP;
    const curve = this.track.at(Math.floor(this.z) + AHEAD).curve;

    const want = free ? Number(input.right) - Number(input.left) : 0;
    this.steer += (want - this.steer) * Math.min(1, dt * (want ? 9 : 13));
    this.braking = free && input.brake && this.speed > 1;
    this.boosting = free && !out && input.boost && !input.brake && this.charge > 0 && this.speed > 8;
    if (this.boosting && (this.charge -= dt * 0.3) <= 0) this.charge = -0.12; // A short pause before an empty battery boosts again.
    if (this.charge < 0) this.charge = Math.min(0, this.charge + dt * 0.1);

    const top = TOP * (this.boosting ? BOOST : 1);
    this.off = Math.abs(this.x) > 1.04;
    if (out || !free) this.speed -= (free ? 16 : 40) * dt;
    else if (this.braking) {
      this.speed -= 52 * dt;
      // Braking charges the battery.
      this.charge = Math.min(1, this.charge + dt * 0.32);
    } else if (this.speed > top) this.speed -= 14 * dt;
    else this.speed = Math.min(top, this.speed + (this.boosting ? 34 : 27) * (1.12 - (this.speed / top) ** 2) * dt);
    if (this.off && this.speed > 22) this.speed -= 62 * dt;
    this.speed = Math.max(0, this.speed);

    const grip = Math.min(1, pct * 2.2);
    const push = curve * PUSH * pct * pct;
    this.x += (this.steer * STEER * grip - push) * dt;
    this.x = Math.max(-2.4, Math.min(2.4, this.x));
    this.slide = free && pct > 0.5 ? Math.max(0, Math.min(1, (Math.abs(push) - 1.15) * 1.1 + (this.braking ? 0.5 : 0))) : 0;

    const from = Math.floor(this.z);
    this.z += this.speed * dt;
    for (let i = from + 1; i <= Math.floor(this.z); i++) this.meet(i + AHEAD);
  }

  /** The car reaches slice `i`. */
  private meet(i: number) {
    const slice = this.track.at(i);
    for (const t of slice.things) {
      if (t.gone) continue;
      if (!SOLID[t.kind]) continue;
      const gap = Math.abs(t.x - this.x);
      if (t.kind === 'cone') {
        if (gap > CAR_HALF + SOLID.cone!) continue;
        t.gone = true;
        this.speed *= 0.86;
        this.shake = Math.max(this.shake, 0.3);
        this.flying.push({ x: (t.x - this.x) * 200, y: -10, vx: (t.x - this.x) * 500 + (Math.random() - 0.5) * 90, vy: -230, age: 0 });
        this.on('cone');
      } else if (gap < CAR_HALF * 0.8 + SOLID[t.kind]! && this.speed > 12) this.crash(Math.sign(t.x - this.x) || 1);
    }
    if (slice.gate && this.phase === 'drive') {
      this.leg = slice.leg + 1;
      const add = bonus(this.leg);
      this.time = Math.max(0, this.time) + add;
      this.stopped = 0;
      this.say(`Checkpoint +${add}`, 2);
      this.on('checkpoint');
    }
  }

  private crash(side: number) {
    if (this.stunned) return;
    this.stunned = 1.1;
    this.spinTo = -side * Math.PI * 2;
    this.speed *= 0.45;
    this.shake = 1;
    // Slide back towards the road, so the same tree can't be hit twice.
    this.x = Math.sign(this.x) * Math.min(Math.abs(this.x), 0.9);
    this.on('crash');
  }

  private traffic(dt: number) {
    const hard = hardness(this.place);
    const me = this.z + AHEAD;
    if (this.z > this.next && this.time > 0) {
      this.next = this.z + (88 - hard * 46) * (0.7 + Math.random() * 0.6);
      const lane = [-0.62, 0, 0.62][Math.floor(Math.random() * 3)];
      this.rivals.push({ z: me + 210, x: lane, to: lane, speed: TOP * (0.5 + Math.random() * 0.22), look: Math.floor(Math.random() * RIVALS.length), wait: 1 + Math.random() * 3, passed: false });
    }
    for (const r of this.rivals) {
      const pace = r.speed || Math.min(1, (this.clock - 2.5) / 2.6) * TOP * (0.62 + r.look * 0.045);
      if ((r.wait -= dt) < 0) {
        r.wait = 2.6 - hard * 1.4 + Math.random() * 2;
        // They change lanes more often later on, but never when you are right behind.
        if (r.z - me > 26 || r.z < me) r.to = Math.max(-0.7, Math.min(0.7, r.x + (Math.random() < 0.5 ? -1 : 1) * 0.6));
      }
      r.x += Math.max(-0.5, Math.min(0.5, (r.to - r.x) * 2)) * dt;
      const before = r.z - me;
      r.z += pace * dt;
      const now = before + pace * dt;
      const gap = r.x - this.x;
      const apart = Math.abs(gap);
      if (now < 1.6 && now > -1.6 && apart < CAR_HALF * 2) {
        const side = Math.sign(gap) || 1;
        if (now > 0.5 && this.speed > pace && apart < CAR_HALF * 1.7) {
          // Into the back of it.
          this.speed = pace * 0.72;
          r.z = me + 2.2;
          this.shake = 0.8;
          this.on('bump');
        } else {
          // Side by side.
          const push = CAR_HALF * 2 - apart;
          this.x -= side * push * 0.6;
          r.x += side * push * 0.5;
          r.to = Math.max(-0.75, Math.min(0.75, r.x));
          if (this.clock > this.rubbed) { this.shake = Math.max(this.shake, 0.4); this.speed *= 0.95; this.on('bump'); }
          this.rubbed = this.clock + 0.5;
        }
      }
      if (!r.passed && now < -1.6 && this.speed > pace) {
        r.passed = true;
        this.passed++;
        const close = apart < 0.52;
        this.charge = Math.min(1, Math.max(0, this.charge) + (close ? 0.24 : 0.1));
        if (close && this.messageFor <= 0) this.say('Close pass!', 0.8);
        this.on(close ? 'close' : 'pass');
      }
    }
    this.rivals = this.rivals.filter((r) => r.z > me - 25 && r.z < me + 260);
  }

  private tick(dt: number) {
    if (this.time > 0) {
      const before = Math.ceil(this.time);
      this.time -= dt;
      if (this.time <= 0) {
        this.time = 0;
        this.say('Time up', 9);
        this.on('timeup');
      } else if (Math.ceil(this.time) < before && before <= 6) this.on('hurry');
    } else if (this.speed < 1 && (this.stopped += dt) > 0.6) {
      // Rolling over a checkpoint after time runs out still counts.
      this.phase = 'over';
      this.message = '';
      this.on('over');
    }
  }
}
