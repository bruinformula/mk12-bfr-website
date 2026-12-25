import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import type { PartGroup, PartKind } from './car';

export type P3 = [number, number, number];

/** A panel that can carry a logo. Metres, same axes as car.ts. Side panels describe the left; the right mirrors it. */
interface Spot {
  label: string;
  group: PartGroup;
  /** The same panel on the other side of the car. */
  mirror?: PartGroup;
  kind: PartKind;
  /** Middle of the logo to begin with. On the surface, or close to it. */
  at: P3;
  /** The way the panel faces. */
  out: P3;
  /** The way the logo reads, left to right. */
  right: P3;
  /** At size 1 the logo is scaled to fit inside this. */
  w: number;
  h: number;
  /** How far the logo may reach from `at`: left, right, down, up. Keep to the smooth part: a flat print stretches round corners. */
  area: [number, number, number, number];
  /** The panel's color once lit, to judge whether a logo will show up on it. */
  color: P3;
}

const BLUE: P3 = [66, 116, 172];

/** STAND-INS on the placeholder car. All of these must be set again for team CAD. */
export const SPOTS = {
  nose: { label: 'Nose', group: 'body', kind: 'body', at: [1.0, 0.39, 0], out: [0.28, 1, 0], right: [0, 0, -1], w: 0.21, h: 0.24, area: [-0.13, 0.13, -0.24, 0.58], color: BLUE },
  pods: { label: 'Sidepods', group: 'podL', mirror: 'podR', kind: 'body', at: [-0.13, 0.225, 0.48], out: [0, 0, 1], right: [1, 0, 0], w: 0.42, h: 0.15, area: [-0.25, 0.23, -0.1, 0.1], color: BLUE },
  sides: { label: 'Cockpit sides', group: 'body', mirror: 'body', kind: 'body', at: [0.36, 0.345, 0.245], out: [0.1, 0, 1], right: [1, 0, 0], w: 0.38, h: 0.17, area: [-0.76, 0.22, -0.13, 0.15], color: BLUE },
  wing: { label: 'Rear wing', group: 'rearWing', mirror: 'rearWing', kind: 'wing', at: [-0.99, 0.9, 0.448], out: [0, 0, 1], right: [1, 0, 0], w: 0.42, h: 0.26, area: [-0.26, 0.27, -0.22, 0.22], color: [60, 60, 62] },
} satisfies Record<string, Spot>;
export type SpotName = keyof typeof SPOTS;
export const SPOT_NAMES = Object.keys(SPOTS) as SpotName[];
const spotOf = (name: SpotName): Spot => SPOTS[name];

/** Where on its panel a logo sits. x and y are metres from the starting point, `turn` is degrees. */
export interface Placement {
  x: number;
  y: number;
  size: number;
  turn: number;
}
export const START: Placement = { x: 0, y: 0, size: 1, turn: 0 };

/** One flat rectangle in space, facing `out`. */
export interface Patch {
  group: PartGroup;
  kind: PartKind;
  at: P3;
  right: P3;
  up: P3;
  out: P3;
  w: number;
  h: number;
  /** Its corners on the actual surface: top left, top right, bottom right, bottom left. Set by `settle`. */
  corners?: P3[];
}

const V = (p: P3) => new THREE.Vector3(...p);

function axes(name: SpotName, far: boolean) {
  const spot = spotOf(name);
  const z = far ? -1 : 1;
  const out = V(spot.out).setZ(spot.out[2] * z).normalize();
  const right = V(spot.right).multiplyScalar(z);
  right.addScaledVector(out, -right.dot(out)).normalize();
  return { spot, at: V(spot.at).setZ(spot.at[2] * z), out, right, up: new THREE.Vector3().crossVectors(out, right) };
}

/** The sides of the car a spot covers: just one for the nose, left and right for the rest. */
export const sidesOf = (name: SpotName) => (spotOf(name).mirror ? [false, true] : [false]);

export function patchFor(name: SpotName, far: boolean, p: Placement, aspect: number): Patch {
  const { spot, at, out, right, up } = axes(name, far);
  // Mirrored, so a logo near the front, or tipped up, looks the same from both sides of the car.
  const m = far ? -1 : 1;
  at.addScaledVector(right, p.x * m).addScaledVector(up, p.y);
  const turn = (p.turn * m * Math.PI) / 180;
  right.applyAxisAngle(out, turn);
  up.applyAxisAngle(out, turn);
  const w = Math.min(spot.w, spot.h * aspect) * p.size;
  return { group: far ? spot.mirror! : spot.group, kind: spot.kind, at: at.toArray(), right: right.toArray(), up: up.toArray(), out: out.toArray(), w, h: w / aspect };
}

/** The whole area a logo may sit in. */
export function areaPatch(name: SpotName, far: boolean): Patch {
  const { spot, at, out, right, up } = axes(name, far);
  const [l, r, d, u] = spot.area;
  at.addScaledVector(right, ((l + r) / 2) * (far ? -1 : 1)).addScaledVector(up, (d + u) / 2);
  return { group: far ? spot.mirror! : spot.group, kind: spot.kind, at: at.toArray(), right: right.toArray(), up: up.toArray(), out: out.toArray(), w: r - l, h: u - d };
}

/** Turns a point in space into x and y on a spot. */
export function onSpot(name: SpotName, far: boolean, point: P3): { x: number; y: number } {
  const { at, right, up } = axes(name, far);
  const d = V(point).sub(at);
  return { x: d.dot(right) * (far ? -1 : 1), y: d.dot(up) };
}

/** Which spot a point on the bodywork belongs to, if any. */
export function spotAt(group: PartGroup, kind: PartKind, point: P3): { name: SpotName; far: boolean } | null {
  const far = point[2] < 0;
  // The top of the nose and the sides are one piece, so the nearer plane decides.
  let best: { name: SpotName; far: boolean; off: number } | null = null;
  for (const name of SPOT_NAMES) {
    const spot = spotOf(name);
    const side = !!spot.mirror && far;
    if (spot.kind !== kind || (side ? spot.mirror : spot.group) !== group) continue;
    const { x, y } = onSpot(name, side, point);
    const [l, r, d, u] = spot.area;
    if (x < l || x > r || y < d || y > u) continue;
    const { at, out } = axes(name, side);
    const off = Math.abs(V(point).sub(at).dot(out));
    if (!best || off < best.off) best = { name, far: side, off };
  }
  return best && { name: best.name, far: best.far };
}

/** The smallest and largest a logo can be on a spot at this angle. */
export function sizeRange(name: SpotName, turn: number, aspect: number): [number, number] {
  const { area: [l, r, d, u] } = spotOf(name);
  const { bw, bh } = bounds(name, { ...START, turn }, aspect);
  const max = Math.min((r - l) / bw, (u - d) / bh);
  return [Math.min(0.4, max), max];
}

function bounds(name: SpotName, p: Placement, aspect: number) {
  const { w, h } = patchFor(name, false, p, aspect);
  const a = (p.turn * Math.PI) / 180;
  const [c, s] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
  return { bw: w * c + h * s, bh: w * s + h * c };
}

/** Keeps the whole logo on its panel. */
export function contain(name: SpotName, p: Placement, aspect: number): Placement {
  const [min, max] = sizeRange(name, p.turn, aspect);
  const sized = { ...p, size: Math.min(max, Math.max(min, p.size)) };
  const { bw, bh } = bounds(name, sized, aspect);
  const [l, r, d, u] = spotOf(name).area;
  const within = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
  return { ...sized, x: within(p.x, l + bw / 2, r - bw / 2), y: within(p.y, d + bh / 2, u - bh / 2) };
}

/** How far above and below the surface the print reaches. Enough for a curved panel, too little to reach the far side. */
const DEPTH = 0.16;
const basis = (p: Patch) => new THREE.Matrix4().makeBasis(V(p.right), V(p.up), V(p.out));
const ray = new THREE.Raycaster();
const twoSided = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

/** Moves a patch along the way it faces until its middle touches the panel, and finds where its corners land. */
export function settle(panel: THREE.BufferGeometry, patch: Patch): Patch {
  const out = V(patch.out);
  const solid = new THREE.Mesh(panel, twoSided);
  const drop = (from: THREE.Vector3, reach: number): P3 => {
    ray.set(from.clone().addScaledVector(out, reach), out.clone().negate());
    const hit = ray.intersectObject(solid)[0];
    return (hit && hit.distance < reach * 2 ? hit.point : from).toArray();
  };
  const at = drop(V(patch.at), 0.2);
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) =>
    drop(V(at).addScaledVector(V(patch.right), (a * patch.w) / 2).addScaledVector(V(patch.up), (b * patch.h) / 2), DEPTH / 2));
  return { ...patch, at, corners };
}

/** The logo's own piece of skin, cut from the panel so it follows every curve. */
export function decal(panel: THREE.BufferGeometry, patch: Patch): THREE.BufferGeometry {
  const g = new DecalGeometry(new THREE.Mesh(panel), V(patch.at), new THREE.Euler().setFromRotationMatrix(basis(patch)), new THREE.Vector3(patch.w, patch.h, DEPTH));
  // Drop anything facing away, such as the inside of the cockpit wall. The model's surfaces may face in or out,
  // so the outermost point decides which way counts as outward.
  const out = V(patch.out);
  const position = g.getAttribute('position');
  const normal = g.getAttribute('normal');
  const v = new THREE.Vector3();
  const facingAt = (i: number) => v.fromBufferAttribute(normal, i).dot(out);
  let top = 0;
  let reach = -Infinity;
  for (let i = 0; i < position.count; i++) {
    const d = v.fromBufferAttribute(position, i).dot(out);
    if (d > reach) [reach, top] = [d, i];
  }
  const outward = position.count ? Math.sign(facingAt(top)) : 1;
  const keep: number[] = [];
  for (let i = 0; i < position.count; i += 3) {
    if (facingAt(i) * outward > 0.25) keep.push(i, i + 1, i + 2);
  }
  g.setIndex(keep);
  return g;
}

/** Cuts line segments (ax ay az bx by bz) away wherever a logo sits, with a small margin. */
export function clearLines(lines: number[], patches: Patch[]): number[] {
  const MARGIN = 0.012;
  const STEP = 0.008;
  const areas = patches.map((q) => ({ into: basis(q).setPosition(...q.at).invert(), x: q.w / 2 + MARGIN, y: q.h / 2 + MARGIN }));
  const p = new THREE.Vector3();
  const covered = (x: number, y: number, z: number) =>
    areas.some((a) => {
      p.set(x, y, z).applyMatrix4(a.into);
      return Math.abs(p.x) < a.x && Math.abs(p.y) < a.y && Math.abs(p.z) < DEPTH / 2;
    });
  const out: number[] = [];
  for (let i = 0; i < lines.length; i += 6) {
    const a = lines.slice(i, i + 3);
    const b = lines.slice(i + 3, i + 6);
    const on = (t: number) => a.map((v, k) => v + (b[k] - v) * t) as P3;
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / STEP));
    let from = -1;
    for (let s = 0; s <= n; s++) {
      const open = s < n && !covered(...on((s + 0.5) / n));
      if (open && from < 0) from = s;
      if (!open && from >= 0) {
        out.push(...on(from / n), ...on(s / n));
        from = -1;
      }
    }
  }
  return out;
}

/* ---------- The picture that gets printed ---------- */

const LONG_SIDE = 1024;
const FONT = '"Mona Sans", Helvetica, Arial, sans-serif';

function sheet(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return { canvas, ctx: canvas.getContext('2d', { willReadFrequently: true })! };
}

/** Sets a name in white, broken into the lines that make it largest in a box of this shape. `long` is its longer side in pixels. */
export function printName(name: string, boxAspect: number, long = LONG_SIDE): HTMLCanvasElement {
  const words = name.trim().split(/\s+/);
  const { ctx } = sheet(1, 1);
  const type = (c: CanvasRenderingContext2D) => {
    c.font = `700 100px ${FONT}`;
    c.fontStretch = 'expanded';
    c.letterSpacing = '-2px';
  };
  type(ctx);
  const LINE = 90;
  let best = { size: 0, lines: [name], w: 1, h: 1 };
  // Every way to break the words, up to six words. Longer names stay on one line.
  const breaks = words.length > 6 ? 0 : words.length - 1;
  for (let mask = 0; mask < 1 << breaks; mask++) {
    const lines = [words[0]];
    words.slice(1).forEach((word, i) => {
      if (mask & (1 << i)) lines.push(word);
      else lines[lines.length - 1] += ` ${word}`;
    });
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 12;
    const h = lines.length * LINE + 20;
    const size = Math.min(boxAspect / w, 1 / h);
    if (size > best.size) best = { size, lines, w, h };
  }
  const scale = long / Math.max(best.w, best.h);
  const out = sheet(best.w * scale, best.h * scale);
  out.ctx.scale(scale, scale);
  type(out.ctx);
  out.ctx.fillStyle = '#fff';
  out.ctx.textAlign = 'center';
  best.lines.forEach((l, i) => out.ctx.fillText(l, best.w / 2, 10 + LINE * i + 81));
  return out.canvas;
}

/** Problems worth telling the visitor about, in their words. */
export class LogoError extends Error {}

/** Turns a file into a picture, in the browser. SVGs are drawn as images, so nothing inside them can run. */
export async function readLogo(file: Blob): Promise<{ picture: HTMLCanvasElement; small: boolean }> {
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(file.type)) {
    throw new LogoError('That file type won’t work here. Use a PNG, JPG, SVG or WebP.');
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new LogoError('We couldn’t open that picture. Try saving it again as a PNG.');
    });
    if (!img.naturalWidth || !img.naturalHeight) throw new LogoError('That SVG doesn’t say how big it is. Try a PNG instead.');
    const scale = LONG_SIDE / Math.max(img.naturalWidth, img.naturalHeight);
    const { canvas, ctx } = sheet(img.naturalWidth * scale, img.naturalHeight * scale);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const small = file.type !== 'image/svg+xml' && Math.max(img.naturalWidth, img.naturalHeight) < 240;
    return { picture: trim(canvas, ctx), small };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Cuts away empty edges, so a logo saved with lots of space around it isn't tiny on the car. */
function trim(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): HTMLCanvasElement {
  const { width: w, height: h } = canvas;
  const px = ctx.getImageData(0, 0, w, h).data;
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] < 8) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  if (x1 < 0) throw new LogoError('That picture looks empty. Try another file.');
  const out = sheet(x1 - x0 + 1, y1 - y0 + 1);
  out.ctx.drawImage(canvas, -x0, -y0);
  return out.canvas;
}

/** Puts a white panel behind the logo. The logo itself is never recolored. */
export function onWhite(logo: HTMLCanvasElement): HTMLCanvasElement {
  const pad = Math.min(logo.width, logo.height) * 0.22;
  const { canvas, ctx } = sheet(logo.width + pad * 2, logo.height + pad * 2);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(logo, pad, pad);
  return canvas;
}

/** Relative luminance, as WCAG defines it. */
const light = (rgb: P3) => {
  const [r, g, b] = rgb.map((v) => (v <= 10 ? v / 3295 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** True when more than half of the logo is about as light as what's behind it, and not a clearly different color. */
export function hardToSee(logo: HTMLCanvasElement, behind: P3): boolean {
  const [r, g, b] = behind;
  const ground = light(behind) + 0.05;
  const { canvas, ctx } = sheet(96, 96);
  ctx.drawImage(logo, 0, 0, canvas.width, canvas.height);
  const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let seen = 0;
  let lost = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    seen++;
    const own = light([px[i], px[i + 1], px[i + 2]]) + 0.05;
    if (Math.max(own, ground) / Math.min(own, ground) < 2 && Math.hypot(px[i] - r, px[i + 1] - g, px[i + 2] - b) < 190) lost++;
  }
  return lost > seen / 2;
}
