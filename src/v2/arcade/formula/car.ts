import { dither, mix, rgb, sheet, snap, type RGB } from './pixels';

// The cars. Each is a small solid model, drawn into sprites once from many angles, the way games of the time prepared theirs.
// Metres. x points forward, y up, z to the car's left.

type V = readonly [number, number, number];
interface Face { p: V[]; c: RGB; /** Drawn a little in front of what it lies on. */ on?: boolean }

export interface Livery { top: string; belly: string; stripe: string; wing: string; mark: string; edge: string; suit: string; number: string; palms: boolean }

export const OURS: Livery = { top: '#4ab4ee', belly: '#1a2448', stripe: '#ffd100', wing: '#345774', mark: '#141830', edge: '#ff8a2a', suit: '#2a3f9a', number: '66', palms: true };
const rival = (top: string, belly: string, stripe: string, wing: string, number: string): Livery => ({ top, belly, stripe, wing, mark: '#ffffff', edge: belly, suit: '#404050', number, palms: false });
export const RIVALS = [
  rival('#e02828', '#501018', '#ffffff', '#a01820', '7'),
  rival('#30b040', '#104020', '#ffff90', '#187030', '21'),
  rival('#f0f0f0', '#505060', '#e04040', '#8a8a9a', '4'),
  rival('#ff9020', '#602810', '#ffffff', '#c05818', '38'),
  rival('#a050d0', '#301050', '#f0c0ff', '#603090', '12'),
];

const DIGITS: Record<string, string[]> = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'],
  6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '001', '010', '010'], 8: ['111', '101', '111', '101', '111'],
};

function build(l: Livery): Face[] {
  const faces: Face[] = [];
  const add = (c: string, ...p: V[]) => faces.push({ p, c: rgb(c) });
  const decal = (c: string, ...p: V[]) => faces.push({ p, c: rgb(c), on: true });
  const box = (c: string, [x0, y0, z0]: V, [x1, y1, z1]: V) => {
    add(c, [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]);
    add(c, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
    add(c, [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]);
    add(c, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    add(c, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]);
  };
  /** A straight tube, drawn as two crossed strips. */
  const tube = (c: string, a: V, b: V, r = 0.022) => {
    add(c, [a[0], a[1] - r, a[2]], [a[0], a[1] + r, a[2]], [b[0], b[1] + r, b[2]], [b[0], b[1] - r, b[2]]);
    add(c, [a[0], a[1], a[2] - r], [a[0], a[1], a[2] + r], [b[0], b[1], b[2] + r], [b[0], b[1], b[2] - r]);
  };

  // Bodywork, from the nose to the back: x, half width, bottom, top.
  const body = [[1.5, 0.07, 0.17, 0.27], [1.3, 0.15, 0.13, 0.36], [0.7, 0.25, 0.09, 0.56], [0.15, 0.32, 0.08, 0.64], [-0.35, 0.38, 0.08, 0.62], [-0.62, 0.36, 0.1, 0.54]];
  const ring = ([x, w, y0, y1]: number[]): V[] => {
    const h = y1 - y0;
    return [[x, y0, w * 0.6], [x, y0 + h * 0.36, w], [x, y0 + h * 0.48, w], [x, y0 + h * 0.86, w * 0.86], [x, y1, w * 0.5]];
  };
  const bands = [l.belly, l.stripe, l.top, l.top];
  const flip = (v: V): V => [v[0], v[1], -v[2]];
  for (let i = 0; i + 1 < body.length; i++) {
    const [a, b] = [ring(body[i]), ring(body[i + 1])];
    bands.forEach((c, k) => {
      add(c, a[k], b[k], b[k + 1], a[k + 1]);
      add(c, flip(a[k]), flip(b[k]), flip(b[k + 1]), flip(a[k + 1]));
    });
    // The top is open where the driver sits.
    add(i === 3 ? '#181820' : l.top, a[4], b[4], flip(b[4]), flip(a[4]));
  }
  const back = ring(body[5]);
  add(l.belly, ...back, ...back.map(flip).reverse());
  const tip = ring(body[0]);
  add(l.top, ...tip, ...tip.map(flip).reverse());

  // The back of the car: motor, frame and diffuser.
  box('#343457', [-0.95, 0.14, -0.19], [-0.62, 0.34, 0.19]);
  box('#a0a4b0', [-0.97, 0.17, -0.1], [-0.9, 0.31, 0.1]);
  add('#1c2030', [-0.62, 0.08, -0.42], [-1.08, 0.2, -0.42], [-1.08, 0.2, 0.42], [-0.62, 0.08, 0.42]);
  add('#ff3030', [-1.1, 0.35, -0.05], [-1.1, 0.42, -0.05], [-1.1, 0.42, 0.05], [-1.1, 0.35, 0.05]);

  for (const s of [-1, 1]) {
    for (const x of [-0.78, 0.86]) for (const y of [0.16, 0.34]) {
      tube('#707888', [x - 0.2, y, s * 0.2], [x, y, s * 0.56], 0.016);
      tube('#707888', [x + 0.2, y, s * 0.2], [x, y, s * 0.56], 0.016);
    }
    // The roll hoop.
    tube('#202a48', [-0.4, 0.5, s * 0.26], [-0.4, 1.02, s * 0.17], 0.03);
    tube('#202a48', [-0.4, 1.02, s * 0.17], [-0.4, 1.17, 0], 0.03);
    tube('#202a48', [-0.4, 0.95, s * 0.17], [-0.85, 0.42, s * 0.17], 0.024);
    // Front wing ends.
    add('#20222c', [1.15, 0.05, s * 0.66], [1.62, 0.05, s * 0.66], [1.62, 0.24, s * 0.66], [1.15, 0.28, s * 0.66]);
  }
  box('#20222c', [1.3, 0.07, -0.66], [1.6, 0.1, 0.66]);
  box('#40d060', [-0.43, 1.17, -0.03], [-0.37, 1.23, 0.03]);

  // Rear wing: two blades that face backwards, and an end plate each side.
  add(l.wing, [-0.72, 0.61, -0.52], [-1.02, 0.73, -0.52], [-1.02, 0.73, 0.52], [-0.72, 0.61, 0.52]);
  decal(l.wing, [-0.98, 0.7, -0.52], [-1.16, 0.96, -0.52], [-1.16, 0.96, 0.52], [-0.98, 0.7, 0.52]);
  const onWing = (z: number, up: number): V => [-0.98 - 0.18 * up - 0.014, 0.7 + 0.26 * up, z];
  const flap = (c: string, z0: number, u0: number, z1: number, u1: number) => decal(c, onWing(z0, u0), onWing(z1, u0), onWing(z1, u1), onWing(z0, u1));
  flap(l.edge, -0.52, 0.94, 0.52, 1.02);
  const cell = 0.046;
  const wide = (l.number.length * 4 - 1) * cell;
  if (l.palms) flap(l.edge, -wide / 2 - 0.035, 0.0, wide / 2 + 0.035, 0.94);
  if (l.palms) flap('#e8f4ff', -wide / 2 - 0.012, 0.06, wide / 2 + 0.012, 0.88);
  [...l.number].forEach((d, i) => DIGITS[d].forEach((row, y) => [...row].forEach((on, x) => {
    // Seen from behind, left on the screen is the car's left, which is +z.
    const z = wide / 2 - (i * 4 + x) * cell;
    if (on === '1') flap(l.mark, z, 0.83 - y * 0.148, z - cell, 0.83 - (y + 1) * 0.148);
  })));
  for (const s of [-1, 1]) {
    const z = s * 0.53;
    const plate: V[] = [[-1.24, 1.0, z], [-0.95, 1.06, z], [-0.5, 0.96, z], [-0.5, 0.42, z], [-0.92, 0.42, z], [-1.24, 0.66, z]];
    add(l.wing, ...plate);
    if (!l.palms) continue;
    const gold = '#e8b030';
    const out = z + s * 0.012;
    const palm = (x: number, y: number, h: number) => {
      decal(gold, [x - 0.02, y, out], [x + 0.02, y, out], [x - 0.03 + 0.02, y + h, out], [x - 0.03 - 0.02, y + h, out]);
      for (const [dx, dy] of [[-0.13, -0.03], [0.13, -0.03], [-0.08, 0.07], [0.08, 0.07]]) decal(gold, [x - 0.03, y + h - 0.025, out], [x - 0.03, y + h + 0.035, out], [x - 0.03 + dx, y + h + dy, out]);
    };
    palm(-0.82, 0.5, 0.36);
    palm(-0.63, 0.48, 0.24);
    // Two gold trunks on the wing itself, so the palms also show from straight behind.
    const tree = s * 0.36;
    flap(gold, tree - 0.014, 0.05, tree + 0.014, 0.6);
    for (const [dz, du] of [[-0.11, 0.42], [0.11, 0.42], [-0.08, 0.86], [0.08, 0.86]]) decal(gold, onWing(tree, 0.5), onWing(tree, 0.74), onWing(tree + dz, du));
  }

  // Driver.
  box(l.suit, [-0.3, 0.5, -0.22], [0.02, 0.7, 0.22]);
  const [hx, hy, r] = [-0.12, 0.9, 0.165];
  const at = (a: number, b: number): V => [hx + r * 1.1 * Math.cos(a) * Math.cos(b), hy + r * 1.1 * Math.sin(a), r * Math.cos(a) * Math.sin(b)];
  for (let i = -3; i < 4; i++) for (let j = 0; j < 14; j++) {
    const [a0, a1] = [i * 0.44, (i + 1) * 0.44].map((v) => Math.max(-1.57, Math.min(1.57, v)));
    const [b0, b1] = [(j / 14) * Math.PI * 2, ((j + 1) / 14) * Math.PI * 2];
    const ahead = Math.cos((b0 + b1) / 2) > -0.05;
    const visor = ahead && i === 0;
    add(visor ? '#3a78ff' : l.palms ? '#22222c' : l.stripe, at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1));
  }

  // Wheels.
  for (const [x, wide2] of [[-0.78, 0.23], [0.86, 0.19]]) for (const s of [-1, 1]) {
    const R = 0.255;
    const [zi, zo] = [s * 0.52, s * (0.52 + wide2)];
    const n = 14;
    const rim = (i: number, z: number, k = 1): V => [x + Math.cos((i / n) * Math.PI * 2) * R * k, R + Math.sin((i / n) * Math.PI * 2) * R * k, z];
    const all = Array.from({ length: n }, (_, i) => i);
    for (const i of all) add('#30303c', rim(i, zi), rim(i + 1, zi), rim(i + 1, zo), rim(i, zo));
    add('#22222c', ...all.map((i) => rim(i, zi)));
    add('#22222c', ...all.map((i) => rim(i, zo)));
    decal('#8c90a0', ...all.map((i) => rim(i, zo + s * 0.004, 0.62)));
    decal('#30303c', ...all.map((i) => rim(i, zo + s * 0.008, 0.42)));
  }
  return faces;
}

export const CAR_W = 156;
export const CAR_H = 108;
/** Where the back wheels touch the ground in the sprite. */
export const CAR_FOOT = 84;
const PX = 53;
const UP = 0.3;

/** Draws the car turned by `yaw` radians. 0 is seen from behind, and positive turns its nose to the right. */
export function drawCar(l: Livery, yaw: number): HTMLCanvasElement {
  const [c, g] = sheet(CAR_W, CAR_H);
  const img = g.createImageData(CAR_W, CAR_H);
  const px = new Uint32Array(img.data.buffer);
  const depth = new Float32Array(CAR_W * CAR_H).fill(1e9);
  const [cy, sy, cu, su] = [Math.cos(yaw), Math.sin(yaw), Math.cos(UP), Math.sin(UP)];
  /** Turned to the camera: right, up, away. */
  const turn = ([x, y, z]: V): V => {
    const right = -z * cy + x * sy;
    const away = x * cy + z * sy;
    return [right, y * cu + away * su, away * cu - y * su];
  };
  const base = turn([-0.78, 0, 0]);
  const place = (v: V): V => {
    const [r, u, a] = turn(v);
    const near = 5 / (5 + a + 0.8);
    return [CAR_W / 2 + r * PX * near, CAR_FOOT - (u - base[1] * Math.abs(cy)) * PX * near, a];
  };
  for (const f of build(l)) {
    const [a, b, d] = [f.p[0], f.p[1], f.p[2]].map(turn);
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    n = n.map((k) => (k / len) * (n[2] > 0 ? -1 : 1));
    // Light from above, a little to the left and behind us.
    const lit = f.on ? 0.62 : Math.max(0, -n[0] * 0.3 + n[1] * 0.85 - n[2] * 0.42);
    const dark = snap(mix(f.c, [0, 0, 24], 0.42));
    const plain = snap(f.c);
    const light = snap(mix(f.c, [255, 255, 255], 0.38));
    const tone = lit * 2.1 - 0.2;
    const word = (k: RGB) => (255 << 24 | k[2] << 16 | k[1] << 8 | k[0]) >>> 0;
    const [wd, wp, wl] = [word(dark), word(plain), word(light)];
    const pts = f.p.map(place);
    for (let i = 1; i + 1 < pts.length; i++) {
      const [p, q, r] = [pts[0], pts[i], pts[i + 1]];
      const area = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      if (Math.abs(area) < 1e-6) continue;
      const xs = [p[0], q[0], r[0]];
      const ys = [p[1], q[1], r[1]];
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(CAR_H - 1, Math.max(...ys)); y++) {
        for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(CAR_W - 1, Math.max(...xs)); x++) {
          const [sx, sY] = [x + 0.5, y + 0.5];
          const w1 = ((sx - p[0]) * (r[1] - p[1]) - (sY - p[1]) * (r[0] - p[0])) / area;
          const w2 = ((q[0] - p[0]) * (sY - p[1]) - (q[1] - p[1]) * (sx - p[0])) / area;
          if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue;
          const z = p[2] + w1 * (q[2] - p[2]) + w2 * (r[2] - p[2]) - (f.on ? 0.02 : 0);
          const k = y * CAR_W + x;
          if (z >= depth[k]) continue;
          depth[k] = z;
          const t = tone + (dither(x, y) - 0.5) * 0.5;
          px[k] = f.on ? wp : t < 0.5 ? wd : t < 1.5 ? wp : wl;
        }
      }
    }
  }
  // A dark line around the car keeps it readable against the road.
  const ink = 0xff200c0c;
  const solid = px.slice();
  for (let y = 0; y < CAR_H; y++) for (let x = 0; x < CAR_W; x++) {
    const k = y * CAR_W + x;
    if (solid[k]) continue;
    if ((x && solid[k - 1]) || (x < CAR_W - 1 && solid[k + 1]) || (y && solid[k - CAR_W]) || (y < CAR_H - 1 && solid[k + CAR_W])) px[k] = ink;
  }
  g.putImageData(img, 0, 0);
  return c;
}
