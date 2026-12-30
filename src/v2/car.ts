import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Placeholder Mk. XII. Proportions follow a typical Formula SAE car; it is NOT team CAD.
 * Units are metres. +x is forward, +y is up, z is across the car.
 */
export type PartKind = 'body' | 'wing' | 'frame' | 'arm' | 'tyre' | 'mech';

/** Parts that travel together when the car comes apart. L is +z, R is -z. */
export type PartGroup =
  | 'core' | 'body' | 'floor' | 'frontWing' | 'rearWing' | 'podL' | 'podR' | 'accumulator' | 'motor'
  | 'wheelFL' | 'wheelFR' | 'wheelRL' | 'wheelRR' | 'suspFL' | 'suspFR' | 'suspRL' | 'suspRR' | 'shaftL' | 'shaftR';

export interface CarPart {
  name: string;
  kind: PartKind;
  group: PartGroup;
  geometry: THREE.BufferGeometry;
}

const FRONT_AXLE = 0.8;
const REAR_AXLE = -0.75;
const TYRE_R = 0.205;
const TRACK = 0.57;

type V3 = [number, number, number];
const v = (p: V3) => new THREE.Vector3(...p);

/** Skin a list of equal-length rings. */
function loft(rings: V3[][], closedRing: boolean, capEnds: boolean): THREE.BufferGeometry {
  const n = rings[0].length;
  const pos: number[] = [];
  const idx: number[] = [];
  rings.forEach((ring) => ring.forEach((p) => pos.push(...p)));
  const span = closedRing ? n : n - 1;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < span; j++) {
      const a = i * n + j;
      const b = i * n + ((j + 1) % n);
      idx.push(a, a + n, b, b, a + n, b + n);
    }
  }
  if (capEnds) {
    [0, rings.length - 1].forEach((r) => {
      const c = pos.length / 3;
      const mid = rings[r].reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n] as V3, [0, 0, 0] as V3);
      pos.push(...mid);
      for (let j = 0; j < span; j++) {
        const a = r * n + j;
        const b = r * n + ((j + 1) % n);
        if (r === 0) idx.push(c, a, b);
        else idx.push(c, b, a);
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/* ---------- Nose and cockpit ---------- */
interface Station {
  x: number;
  y: number;
  h: number;
  w: number;
  open?: number;
}

function smoothStations(keys: Station[], step: number): Station[] {
  const out: Station[] = [];
  const curve = (get: (s: Station) => number) =>
    new THREE.SplineCurve(keys.map((k) => new THREE.Vector2(k.x, get(k))));
  const cy = curve((s) => s.y);
  const ch = curve((s) => s.h);
  const cw = curve((s) => s.w);
  const count = Math.round(Math.abs(keys[0].x - keys[keys.length - 1].x) / step);
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    out.push({ x: cy.getPoint(t).x, y: cy.getPoint(t).y, h: ch.getPoint(t).y, w: cw.getPoint(t).y });
  }
  return out;
}

function bodyRing(s: Station): V3[] {
  const N = 14;
  const K = 6;
  const e = 2 / 2.7;
  const at = (deg: number): [number, number] => {
    const a = (deg * Math.PI) / 180;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    return [s.w * Math.pow(Math.abs(c), e), s.y + s.h * Math.sign(sn) * Math.pow(Math.abs(sn), e)];
  };
  const lip = 58;
  const half: [number, number][] = [];
  for (let i = 0; i <= N; i++) half.push(at(-90 + ((lip + 90) * i) / N));
  const [lz, ly] = half[N];
  for (let k = 1; k <= K; k++) {
    if (s.open === undefined) {
      half.push(at(lip + ((90 - lip) * k) / K));
    } else if (k === 1) half.push([lz - 0.018, ly]);
    else if (k === 2) half.push([lz - 0.024, ly - 0.02]);
    else if (k === 3) half.push([lz - 0.03, s.open + 0.03]);
    else half.push([((lz - 0.06) * (K - k)) / 3, s.open]);
  }
  const right = half.map(([z, y]) => [s.x, y, z] as V3);
  const left = half
    .slice(1, -1)
    .reverse()
    .map(([z, y]) => [s.x, y, -z] as V3);
  return [...right, ...left];
}

function monocoqueRings(): V3[][] {
  const st = smoothStations(
    [
      { x: 1.415, y: 0.205, h: 0.012, w: 0.02 },
      { x: 1.395, y: 0.206, h: 0.042, w: 0.062 },
      { x: 1.32, y: 0.215, h: 0.075, w: 0.105 },
      { x: 1.1, y: 0.24, h: 0.115, w: 0.15 },
      { x: 0.8, y: 0.28, h: 0.16, w: 0.185 },
      { x: 0.5, y: 0.32, h: 0.2, w: 0.225 },
      { x: 0.2, y: 0.345, h: 0.235, w: 0.262 },
      { x: -0.15, y: 0.34, h: 0.23, w: 0.285 },
      { x: -0.5, y: 0.34, h: 0.235, w: 0.27 },
    ],
    0.05
  );
  const rings: V3[][] = [];
  const cockpitFrom = 0.2;
  let opened = false;
  st.forEach((s) => {
    if (s.x <= cockpitFrom) {
      if (!opened) {
        rings.push(bodyRing(s));
        opened = true;
      }
      rings.push(bodyRing({ ...s, open: 0.17 }));
    } else rings.push(bodyRing(s));
  });
  return rings;
}

/** Cross-sections over the nose, the way a lofted surface is shown on a drawing. */
export function bodySections(): number[] {
  const out: number[] = [];
  monocoqueRings().forEach((ring, i) => {
    if (i % 3 !== 0 || i === 0) return;
    const cy = ring.reduce((t, p) => t + p[1], 0) / ring.length;
    const grow = (p: V3): V3 => [p[0], cy + (p[1] - cy) * 1.006, p[2] * 1.006];
    const open = ring[0][0] <= 0.2;
    ring.forEach((p, j) => {
      const inner = j > 14 && j < ring.length - 14;
      if (open && inner) return;
      const q = ring[(j + 1) % ring.length];
      out.push(...grow(p), ...grow(q));
    });
  });
  return out;
}

/* ---------- Generic parts ---------- */
function tube(points: V3[], r = 0.0127, bend = 0): THREE.BufferGeometry {
  if (points.length === 2) {
    return new THREE.TubeGeometry(new THREE.LineCurve3(v(points[0]), v(points[1])), 1, r, 18, false);
  }
  const path = new THREE.CurvePath<THREE.Vector3>();
  let prev = v(points[0]);
  for (let i = 1; i < points.length - 1; i++) {
    const p = v(points[i]);
    const inDir = p.clone().sub(prev).normalize();
    const outDir = v(points[i + 1]).sub(p).normalize();
    const a = p.clone().addScaledVector(inDir, -bend);
    const b = p.clone().addScaledVector(outDir, bend);
    path.add(new THREE.LineCurve3(prev, a));
    path.add(new THREE.QuadraticBezierCurve3(a, p, b));
    prev = b;
  }
  path.add(new THREE.LineCurve3(prev, v(points[points.length - 1])));
  return new THREE.TubeGeometry(path, 60, r, 18, false);
}

/** Inverted aerofoil element, extruded across the car. x0 is the leading edge (front). */
function wing(x0: number, y0: number, chord: number, angleDeg: number, zA: number, zB: number): THREE.BufferGeometry {
  const M = 16;
  const pts: [number, number][] = [];
  const thick = (t: number) => 0.6 * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4);
  const camber = (t: number) => -0.32 * t * (1 - t);
  for (let i = 0; i <= M; i++) {
    const t = 0.5 * (1 - Math.cos((Math.PI * i) / M));
    pts.push([t, camber(t) + thick(t)]);
  }
  for (let i = M - 1; i > 0; i--) {
    const t = 0.5 * (1 - Math.cos((Math.PI * i) / M));
    pts.push([t, camber(t) - thick(t)]);
  }
  const a = (angleDeg * Math.PI) / 180;
  const ring = (z: number): V3[] =>
    pts.map(([t, y]) => {
      const px = t * chord;
      const py = y * chord;
      return [x0 - (px * Math.cos(a) - py * Math.sin(a)), y0 + px * Math.sin(a) + py * Math.cos(a), z];
    });
  return loft([ring(zA), ring(zB)], true, true);
}

/** Flat plate from an x/y outline at a given z. */
function plate(outline: [number, number][], z: number, t = 0.006, r = 0.02): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const n = outline.length;
  for (let i = 0; i < n; i++) {
    const p = new THREE.Vector2(...outline[i]);
    const a = new THREE.Vector2(...outline[(i + n - 1) % n]).sub(p).setLength(r).add(p);
    const b = new THREE.Vector2(...outline[(i + 1) % n]).sub(p).setLength(r).add(p);
    if (i === 0) shape.moveTo(a.x, a.y);
    else shape.lineTo(a.x, a.y);
    shape.quadraticCurveTo(p.x, p.y, b.x, b.y);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, z - t / 2);
  return g;
}

function box(x: number, y: number, z: number, sx: number, sy: number, sz: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  g.translate(x, y, z);
  return g;
}

function sidepod(side: 1 | -1): THREE.BufferGeometry {
  const ring = (x: number, y0: number, y1: number, z1: number, inset = 0): V3[] => {
    const z0 = 0.2;
    const r = 0.05;
    const out: V3[] = [];
    const corner = (cy: number, cz: number, from: number) => {
      for (let i = 0; i <= 5; i++) {
        const a = from + (Math.PI / 2) * (i / 5);
        out.push([x, cy + (r - inset) * Math.sin(a), side * (cz + (r - inset) * Math.cos(a))]);
      }
    };
    out.push([x, y0 + inset, side * z0]);
    corner(y0 + r, z1 - r, -Math.PI / 2);
    corner(y1 - r, z1 - r, 0);
    out.push([x, y1 - inset, side * z0]);
    return out;
  };
  return loft(
    [
      ring(-0.2, 0.11, 0.35, 0.455, 0.014),
      ring(0.12, 0.1, 0.38, 0.475, 0.014),
      ring(0.12, 0.1, 0.38, 0.475),
      ring(-0.05, 0.085, 0.385, 0.485),
      ring(-0.25, 0.085, 0.36, 0.47),
      ring(-0.42, 0.09, 0.3, 0.42),
      ring(-0.52, 0.1, 0.25, 0.36),
    ],
    true,
    true
  );
}

/* ---------- Wheels ---------- */
function wheel(x: number, z: number, group: PartGroup): CarPart[] {
  const s = Math.sign(z);
  const place = (g: THREE.BufferGeometry) => {
    g.rotateX((Math.PI / 2) * s);
    g.translate(x, TYRE_R, z);
    return g;
  };
  const lathe = (pts: [number, number][]) =>
    place(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 72));
  const parts: CarPart[] = [
    {
      name: 'tyre',
      kind: 'tyre',
      group,
      geometry: lathe([
        [0.128, -0.09],
        [0.165, -0.097],
        [0.192, -0.09],
        [0.202, -0.076],
        [TYRE_R, -0.05],
        [TYRE_R, 0.05],
        [0.202, 0.076],
        [0.192, 0.09],
        [0.165, 0.097],
        [0.128, 0.09],
      ]),
    },
    {
      name: 'rim',
      kind: 'mech',
      group,
      geometry: lathe([
        [0.128, -0.09],
        [0.128, 0.09],
        [0.12, 0.09],
        [0.113, 0.03],
        [0.113, -0.02],
        [0.0, -0.02],
      ]),
    },
    {
      name: 'hub',
      kind: 'mech',
      group,
      geometry: lathe([
        [0.034, -0.02],
        [0.034, 0.045],
        [0.018, 0.045],
        [0.018, 0.058],
        [0, 0.058],
      ]),
    },
  ];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.BoxGeometry(0.09, 0.016, 0.018);
    g.translate(0.074, 0.03, 0);
    g.rotateY((i / 5) * Math.PI * 2 + 0.3);
    parts.push({ name: 'spoke', kind: 'mech', group, geometry: place(g) });
  }
  return parts;
}

export function buildCar(): CarPart[] {
  const parts: CarPart[] = [];
  const add = (group: PartGroup, name: string, kind: PartKind, geometry: THREE.BufferGeometry) => parts.push({ group, name, kind, geometry });
  const both = (fn: (s: 1 | -1) => void) => ([1, -1] as const).forEach(fn);

  add('body', 'monocoque', 'body', loft(monocoqueRings(), true, true));
  both((s) => add(s > 0 ? 'podL' : 'podR', 'sidepod', 'body', sidepod(s)));

  // Undertray with diffuser kick-up
  add(
    'floor',
    'undertray',
    'wing',
    loft(
      [
        [0.5, 0.055, 0.3],
        [0.35, 0.045, 0.47],
        [-0.45, 0.045, 0.47],
        [-0.95, 0.15, 0.4],
      ].map(([x, y, w]) => [
        [x, y, -w],
        [x, y, w],
        [x, y - 0.008, w],
        [x, y - 0.008, -w],
      ]) as V3[][],
      true,
      true
    )
  );

  // Front wing
  add('frontWing', 'front main', 'wing', wing(1.5, 0.075, 0.27, 3, -0.63, 0.63));
  both((s) => {
    const [a, b] = s > 0 ? [0.17, 0.63] : [-0.63, -0.17];
    add('frontWing', 'front flap 1', 'wing', wing(1.245, 0.115, 0.13, 22, a, b));
    add('frontWing', 'front flap 2', 'wing', wing(1.135, 0.175, 0.11, 40, a, b));
    add('frontWing', 'front endplate', 'wing', plate([[1.52, 0.04], [1.52, 0.13], [1.36, 0.25], [1.03, 0.29], [1.03, 0.04]], s * 0.635));
    add('frontWing', 'nose mount', 'wing', plate([[1.38, 0.07], [1.36, 0.19], [1.26, 0.19], [1.26, 0.07]], s * 0.07, 0.006, 0.008));
  });

  // Rear wing
  const rw = 0.44;
  add('rearWing', 'rear main', 'wing', wing(-0.72, 0.82, 0.33, 10, -rw, rw));
  add('rearWing', 'rear flap 1', 'wing', wing(-1.03, 0.905, 0.16, 34, -rw, rw));
  add('rearWing', 'rear flap 2', 'wing', wing(-1.155, 1.0, 0.13, 55, -rw, rw));
  both((s) => {
    add('rearWing', 'rear endplate', 'wing', plate([[-0.68, 0.74], [-0.68, 0.98], [-0.86, 1.15], [-1.27, 1.15], [-1.27, 0.66], [-0.95, 0.66]], s * (rw + 0.005), 0.006, 0.035));
    add('rearWing', 'wing strut', 'arm', tube([[-0.86, 0.815, s * 0.17], [-0.82, 0.41, s * 0.19]], 0.01));
    add('rearWing', 'wing stay', 'arm', tube([[-0.98, 0.84, s * 0.14], [-0.51, 0.98, s * 0.15]], 0.007));
  });

  // Roll hoops
  add('core', 'main hoop', 'frame', tube([[-0.5, 0.1, -0.25], [-0.5, 0.62, -0.275], [-0.5, 1.06, -0.12], [-0.5, 1.06, 0.12], [-0.5, 0.62, 0.275], [-0.5, 0.1, 0.25]], 0.0135, 0.075));
  add('core', 'front hoop', 'frame', tube([[0.2, 0.17, -0.185], [0.2, 0.55, -0.2], [0.18, 0.675, -0.1], [0.18, 0.675, 0.1], [0.2, 0.55, 0.2], [0.2, 0.17, 0.185]], 0.0127, 0.05));

  // Space frame. The front half sits inside the bodywork and only shows once that lifts off.
  const onLine = (a: V3, b: V3, x: number): V3 => {
    const t = (x - a[0]) / (b[0] - a[0]);
    return [x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  const rear = (s: number) => ({
    A: [-0.5, 0.13, s * 0.25] as V3,
    B: [-0.5, 0.44, s * 0.265] as V3,
    C: [-0.96, 0.15, s * 0.17] as V3,
    D: [-0.93, 0.4, s * 0.17] as V3,
  });
  const node = {
    F: [1.08, 0.17, 0.31, 0.095],
    M: [0.62, 0.18, 0.42, 0.135],
    H: [0.2, 0.17, 0.5, 0.185],
    R: [-0.5, 0.165, 0.47, 0.2],
  } as const;
  type Node = keyof typeof node;
  const lo = (n: Node, s: number): V3 => [node[n][0], node[n][1], s * node[n][3]];
  const hi = (n: Node, s: number): V3 => [node[n][0], node[n][2], s * node[n][3]];
  const strut = (a: V3, b: V3, r = 0.0105) => add('core', 'frame', 'frame', tube([a, b], r));
  both((s) => {
    const { A, B, C, D } = rear(s);
    strut(A, C);
    strut(B, D);
    strut(C, D);
    strut(B, C);
    strut([-0.5, 0.9, s * 0.18], D);
    (['F', 'M', 'H'] as const).forEach((n, i) => {
      const next = (['M', 'H', 'R'] as const)[i];
      strut(lo(n, s), lo(next, s));
      strut(hi(n, s), hi(next, s));
      strut(n === 'H' ? lo(n, s) : hi(n, s), n === 'H' ? hi(next, s) : lo(next, s), 0.008);
    });
    strut(lo('F', s), hi('F', s));
    strut(lo('M', s), hi('M', s));
    strut(lo('R', s), hi('R', s));
  });
  (['F', 'M'] as const).forEach((n) => {
    strut(lo(n, -1), lo(n, 1));
    strut(hi(n, -1), hi(n, 1));
  });
  strut([0.2, 0.145, -0.17], [0.2, 0.145, 0.17]);
  strut([-0.5, 0.145, -0.25], [-0.5, 0.145, 0.25]);
  strut([-0.96, 0.15, -0.17], [-0.96, 0.15, 0.17]);
  strut([-0.93, 0.4, -0.17], [-0.93, 0.4, 0.17]);
  strut([-0.5, 0.74, -0.24], [-0.5, 0.74, 0.24]);

  // Driver's end: seat, headrest, steering, pedals
  const seatRing = (x: number, y: number, w: number, lift: number): V3[] => {
    const outer: V3[] = [];
    const inner: V3[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = -1 + (2 * i) / 10;
      const side = Math.pow(Math.abs(u), 3) * lift;
      outer.push([x + side * 0.45, y + side, u * w]);
      inner.push([x + side * 0.45 + 0.008, y + side + 0.012, u * (w - 0.01)]);
    }
    return [...outer, ...inner.reverse()];
  };
  add('core', 'seat', 'mech', loft([
    seatRing(0.12, 0.235, 0.115, 0.03),
    seatRing(0, 0.21, 0.125, 0.05),
    seatRing(-0.14, 0.195, 0.13, 0.07),
    seatRing(-0.25, 0.225, 0.13, 0.09),
    seatRing(-0.33, 0.33, 0.13, 0.08),
    seatRing(-0.4, 0.47, 0.13, 0.05),
    seatRing(-0.45, 0.62, 0.12, 0.02),
  ], true, true));
  add('core', 'headrest', 'mech', box(-0.468, 0.74, 0, 0.04, 0.16, 0.17));
  const sw = new THREE.TorusGeometry(0.1, 0.011, 12, 40);
  sw.scale(1.15, 0.8, 1);
  sw.rotateY(Math.PI / 2);
  sw.rotateZ(-0.3);
  sw.translate(0.08, 0.575, 0);
  add('core', 'steering wheel', 'mech', sw);
  add('core', 'steering column', 'mech', tube([[0.08, 0.575, 0], [0.62, 0.3, 0]], 0.009));
  add('core', 'steering rack', 'mech', tube([[0.7, 0.2, -0.12], [0.7, 0.2, 0.12]], 0.014));
  add('core', 'pedal tray', 'mech', box(0.93, 0.188, 0, 0.2, 0.008, 0.15));
  both((s) => {
    const g = new THREE.BoxGeometry(0.01, 0.11, 0.045);
    g.rotateZ(-0.25);
    g.translate(0.93, 0.248, s * 0.04);
    add('core', 'pedal', 'mech', g);
  });

  // Battery and drive
  add('accumulator', 'accumulator', 'mech', box(-0.62, 0.26, 0, 0.2, 0.22, 0.34));
  add('accumulator', 'accumulator lid', 'mech', box(-0.62, 0.378, 0, 0.215, 0.016, 0.355));
  const motor = new THREE.CylinderGeometry(0.105, 0.105, 0.086, 48);
  motor.rotateX(Math.PI / 2);
  motor.translate(-0.835, 0.28, 0.05);
  add('motor', 'motor', 'mech', motor);
  const boss = new THREE.CylinderGeometry(0.045, 0.045, 0.02, 32);
  boss.rotateX(Math.PI / 2);
  boss.translate(-0.835, 0.28, 0.1);
  add('motor', 'motor boss', 'mech', boss);

  // Suspension
  both((s) => {
    const { A, B, C, D } = rear(s);
    const corners: { ax: number; wheelGroup: PartGroup; arms: PartGroup; top: [V3, V3]; low: [V3, V3]; rod: V3 }[] = [
      {
        ax: FRONT_AXLE,
        wheelGroup: s > 0 ? 'wheelFL' : 'wheelFR',
        arms: s > 0 ? 'suspFL' : 'suspFR',
        top: [[0.95, 0.33, s * 0.12], [0.65, 0.36, s * 0.14]],
        low: [[0.95, 0.165, s * 0.1], [0.65, 0.17, s * 0.13]],
        rod: [0.82, 0.38, s * 0.12],
      },
      {
        ax: REAR_AXLE,
        wheelGroup: s > 0 ? 'wheelRL' : 'wheelRR',
        arms: s > 0 ? 'suspRL' : 'suspRR',
        top: [onLine(B, D, -0.58), onLine(B, D, -0.9)],
        low: [onLine(A, C, -0.58), onLine(A, C, -0.9)],
        rod: onLine(B, D, -0.74),
      },
    ];
    corners.forEach(({ ax, wheelGroup, arms, top, low, rod }) => {
      const zo = s * (TRACK - 0.09);
      top.forEach((p) => add(arms, 'wishbone', 'arm', tube([p, [ax, 0.29, zo]], 0.008)));
      low.forEach((p) => add(arms, 'wishbone', 'arm', tube([p, [ax, 0.115, zo]], 0.008)));
      add(arms, 'pushrod', 'arm', tube([rod, [ax, 0.125, zo]], 0.008));
      add(arms, 'upright', 'mech', box(ax, 0.2, s * (TRACK - 0.08), 0.06, 0.2, 0.03));
      wheel(ax, s * TRACK, wheelGroup).forEach((p) => parts.push(p));
    });
    add(s > 0 ? 'suspFL' : 'suspFR', 'track rod', 'arm', tube([[0.7, 0.2, s * 0.12], [0.73, 0.2, s * (TRACK - 0.08)]], 0.006));
    add(s > 0 ? 'shaftL' : 'shaftR', 'driveshaft', 'mech', tube([[-0.82, 0.27, s * 0.12], [REAR_AXLE, TYRE_R, s * 0.5]], 0.014));
  });

  return parts;
}

let made: CarPart[] | undefined;
/** The same car every time, for anything that only looks at it. */
export const theCar = () => (made ??= buildCar());

/** Only the shape of a part. three.js would work out every tube again to copy it, so the pieces are taken over directly. */
function bare({ geometry }: CarPart): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const position = geometry.getAttribute('position');
  g.setIndex(geometry.index);
  g.setAttribute('position', geometry.index ? position : position.clone());
  return g;
}

/* ---------- Line extraction ---------- */
interface Edge {
  a: THREE.Vector3;
  b: THREE.Vector3;
  n1: THREE.Vector3;
  p1: THREE.Vector3;
  n2?: THREE.Vector3;
}

export interface LineSource {
  kind: PartKind;
  edges: Edge[];
}

export function extractEdges(part: CarPart): LineSource {
  const m = mergeVertices(bare(part), 1e-4);
  const pos = m.getAttribute('position');
  const index = m.getIndex()!;
  const map = new Map<number, Edge>();
  const P = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, i);
  for (let i = 0; i < index.count; i += 3) {
    const t = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
    const [A, B, C] = t.map(P);
    const n = B.clone().sub(A).cross(C.clone().sub(A));
    if (n.lengthSq() < 1e-16) continue;
    n.normalize();
    for (let e = 0; e < 3; e++) {
      const i1 = t[e];
      const i2 = t[(e + 1) % 3];
      const key = i1 < i2 ? i1 * pos.count + i2 : i2 * pos.count + i1;
      const hit = map.get(key);
      if (hit) hit.n2 = n;
      else map.set(key, { a: P(i1), b: P(i2), n1: n, p1: A });
    }
  }
  return { kind: part.kind, edges: [...map.values()] };
}

/** Creases plus the silhouette as seen from `eye`: the lines a draughtsman would actually draw. */
export function visibleLines(src: LineSource, eye: THREE.Vector3, creaseDeg = 32): number[] {
  const cos = Math.cos((creaseDeg * Math.PI) / 180);
  const out: number[] = [];
  const view = new THREE.Vector3();
  src.edges.forEach((e) => {
    let draw = !e.n2 || e.n1.dot(e.n2) < cos;
    if (!draw && e.n2) {
      view.copy(eye).sub(e.a);
      draw = e.n1.dot(view) > 0 !== e.n2.dot(view) > 0;
    }
    if (draw) out.push(e.a.x, e.a.y, e.a.z, e.b.x, e.b.y, e.b.z);
  });
  return out;
}

export function shadedGeometry(part: CarPart): THREE.BufferGeometry {
  return toCreasedNormals(bare(part), 0.6);
}

const shades = new WeakMap<CarPart, THREE.BufferGeometry>();
/** The same, worked out once per part. Only for looking at, never for changing. */
export function sharedShade(part: CarPart): THREE.BufferGeometry {
  let g = shades.get(part);
  if (!g) shades.set(part, (g = shadedGeometry(part)));
  return g;
}
