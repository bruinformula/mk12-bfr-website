import * as THREE from 'three';
import type { Hour } from './place';

// Every round of Photo Finish is made up on the spot. The later the round, the faster the car and the odder the things it does.

export type Trick = 'none' | 'slide' | 'spin' | 'jump' | 'wheelie' | 'backwards' | 'stop';
export interface Runner {
  path: THREE.CatmullRomCurve3;
  /** Seconds from one end to the other. */
  time: number;
  /** Seconds after the first car. Negative starts it part way along. */
  late: number;
  trick: Trick;
  /** The stretch of the path where the trick happens, 0 to 1. */
  from: number;
  to: number;
  /** Turns in a spin or flips in a jump. */
  turns: number;
  /** How high a jump goes, in metres. */
  high: number;
  size: number;
  /** Which other team's car this is. Ours if left out. */
  rival?: number;
}
export interface Round {
  number: number;
  runners: Runner[];
  /** Where cones stand. */
  cones: [number, number][];
  /** Where tall stacks of tires stand, along the near wall. */
  stacks: number[];
  fog: number;
  hour: Hour;
  /** Seconds of nothing before the car comes. */
  wait: number;
  film: number;
  /** The score the best photo has to reach. */
  need: number;
}

const V = (x: number, z: number) => new THREE.Vector3(x, 0, z);
const between = (a: number, b: number) => a + Math.random() * (b - a);
const chance = (p: number) => Math.random() < p;
const pick = <T>(all: T[]) => all[Math.floor(Math.random() * all.length)];

interface Route { path: THREE.Vector3[]; from: number; to: number; cones?: [number, number][] }
/** Where a car goes. `from` and `to` are the stretch in front of the camera. All are written left to right, then maybe mirrored. */
const ROUTES: Record<string, () => Route> = {
  across: () => { const z = between(-10.5, -7.3); return { path: [V(-34, z - 1), V(0, z), V(34, z - 1)], from: 0.4, to: 0.6 }; },
  corner: () => { const z = between(-9.5, -7.5); return { path: [V(-3, -62), V(-4, -38), V(-4.5, -21), V(1, z - 2.2), V(13, z), V(34, z)], from: 0.5, to: 0.74 }; },
  away: () => ({ path: [V(-34, -8.5), V(-13, -8.5), V(-3, -10.5), V(1.5, -17), V(1, -38), V(2, -62)], from: 0.27, to: 0.48 }),
  weave: () => {
    const cones: [number, number][] = [-8, -4, 0, 4, 8].map((x) => [x, -10]);
    return { path: [V(-34, -10), V(-14, -10), ...[-8, -4, 0, 4, 8].map((x, i) => V(x, i % 2 ? -11.7 : -8.3)), V(14, -10), V(34, -10)], from: 0.4, to: 0.6, cones };
  },
  straight: () => ({ path: [V(-1, -64), V(0.5, -30), V(-1, -14), V(3.5, -8.6), V(14, -8), V(34, -9)], from: 0.55, to: 0.72 }),
};

/** How far along its path a car is, 0 to 1, `t` seconds in. Under 0 it hasn't come yet, and over 1 it's gone. */
export function along(run: Runner, t: number) {
  const k = (t - run.late) / run.time;
  if (run.trick !== 'stop' || k <= 0) return k;
  // Brakes to a stop right in front of you, waits, and leaves in a hurry.
  const mid = (run.from + run.to) / 2;
  const [there, halt] = [mid * 1.25, 0.55 / run.time];
  return k < there ? mid * (1 - (1 - k / there) ** 1.8) : k < there + halt ? mid : mid + ((k - there - halt) * 1.1) ** 1.35;
}

/** Whether two cars ever touch. */
function touch(a: Runner, b: Runner) {
  for (let t = -1; t < a.time * 2 + 1; t += 0.03) {
    const [i, j] = [along(a, t), along(b, t)];
    if (i <= 0 || i >= 1 || j <= 0 || j >= 1) continue;
    const [p, q] = [a.path.getPointAt(i), b.path.getPointAt(j)];
    if (p.distanceTo(q) < 1.9 * Math.max(1, a.size)) return true;
  }
  return false;
}
/** Whether a car goes through the near wall of tires. */
const throughWall = (r: Runner) => r.path.getPoints(60).some((p) => Math.abs(p.x) < 14 && p.z > -6.6);

/** 0 in the first round, closing in on 1. */
export const heat = (n: number) => 1 - Math.exp(-(n - 1) / 9);

let hour: Hour = 'day';
let before = '';
export function reset() { hour = 'day'; before = ''; }

export function makeRound(n: number): Round {
  const h = heat(n);
  if (n > 1 && (n - 1) % 3 === 0) hour = pick((['day', 'sunset', 'night'] as Hour[]).filter((o) => o !== hour));

  // The first two rounds teach the game. After that anything goes, but never the same twice in a row.
  let kind = 'across';
  let trick: Trick = 'none';
  if (n === 2) kind = pick(['corner', 'straight']);
  else if (n > 2) do {
    kind = pick(Object.keys(ROUTES));
    trick = chance(0.35 + h * 0.5) ? pick<Trick>(['slide', 'spin', 'jump', 'wheelie', 'backwards', 'stop']) : 'none';
    // A slalom is a trick already, and there's no room to land on a turn.
    if (kind === 'weave' && trick !== 'backwards') trick = 'none';
    if (trick === 'jump') kind = 'across';
  } while (`${kind}${trick}` === before);
  before = `${kind}${trick}`;

  const route = ROUTES[kind]();
  const flip = chance(0.5) ? -1 : 1;
  const mirror = (p: THREE.Vector3) => new THREE.Vector3(p.x * flip, 0, p.z);
  const size = n > 5 && chance(0.05 + h * 0.13) ? (chance(0.6) ? 0.45 : 1.7) : 1;
  // Room to swing the tail out without hitting the near wall. The curve can bulge past its points, so measure it.
  const line = new THREE.CatmullRomCurve3(route.path.map(mirror), false, 'centripetal');
  const nearest = Math.max(...line.getPoints(80).map((p) => p.z));
  const back = Math.max(0, nearest + 5.4 + 1.6 * Math.max(1, size));
  const path = new THREE.CatmullRomCurve3(line.points.map((p) => p.setZ(p.z - back)), false, 'centripetal');
  // However late it gets, the car is on screen for at least about 0.4 seconds.
  const limit = ((back - nearest) * 1.155) / (0.7 - 0.3 * h);
  const speed = Math.min(limit, (14 + 19 * h) * between(0.88, 1.15)) * (trick === 'jump' || trick === 'spin' ? 0.8 : 1);
  const ours: Runner = {
    path, time: path.getLength() / speed, late: 0, trick, from: route.from, to: route.to, size,
    turns: trick === 'spin' ? 1 + Math.floor(between(0, 1 + h * 2)) : trick === 'jump' && chance(h) ? 1 : 0,
    high: between(1.1, 1.7) + h * 0.5,
  };
  if (trick === 'spin') ours.to += 0.08;
  if (trick === 'jump') Object.assign(ours, { from: 0.44, to: 0.6 });
  const runners = [ours];

  // Other teams get in the way.
  const crowd = n > 3 && trick !== 'jump' && chance(0.15 + h * 0.45) ? 1 + Math.floor(between(0, 1 + h * 2.2)) : 0;
  // They keep to the far side of our car, so they never hide it completely or drive through it.
  const spot = path.getPointAt((route.from + route.to) / 2);
  const ahead = path.getTangentAt((route.from + route.to) / 2);
  const out = Math.sign(ahead.x * spot.z - ahead.z * spot.x) || 1;
  for (let i = 0; i < Math.min(3, crowd); i++) for (let go = 0; go < 6; go++) {
    const lane = 2.4 * (i + 1) + go * 0.5;
    const beside = Array.from({ length: 13 }, (_, k) => {
      const p = path.getPointAt(k / 12);
      const way = path.getTangentAt(k / 12);
      return new THREE.Vector3(p.x - way.z * out * lane, 0, p.z + way.x * out * lane);
    });
    const rival: Runner = { ...ours, path: new THREE.CatmullRomCurve3(beside, false, 'centripetal'), time: ours.time * between(0.92, 1.1), late: between(-0.22, 0.4), trick: 'none', size: 1, rival: i };
    if (throughWall(rival) || runners.some((r) => touch(r, rival))) continue;
    runners.push(rival);
    break;
  }

  const cones: [number, number][] = [...(route.cones ?? [])];
  if (trick === 'slide' || trick === 'spin' || (n > 2 && !cones.length && trick !== 'jump' && chance(0.35))) {
    for (let i = 0; i < 6; i++) {
      const p = path.getPointAt(route.from + ((route.to - route.from) * (i + 0.5)) / 6);
      cones.push([p.x * flip + between(-0.5, 0.5), p.z + back + between(-0.7, 0.7)]);
    }
  }
  return {
    number: n, runners, hour,
    cones: cones.map(([x, z]) => [x * flip, z - back]),
    stacks: n > 2 && chance(0.2 + h * 0.4) ? Array.from({ length: 2 + Math.floor(h * 3) }, (_, i, all = 2 + Math.floor(h * 3)) => -4.4 + (8.8 * (i + 0.5)) / all + between(-0.5, 0.5)) : [],
    fog: n > 4 && hour !== 'night' && chance(0.1 + h * 0.15) ? between(0.45, 0.85) : 0,
    wait: between(0.2, 0.7 + h * 1.8),
    film: n < 8 ? 3 : n < 16 ? 2 : 1,
    need: Math.min(1600, 450 + n * 50),
  };
}
