import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bodySections, buildCar, extractEdges, shadedGeometry, type CarPart, type PartGroup, type PartKind } from './car';
import { bendAt, TYRE_RADIUS, WHEELBASE } from './course';
import { CourseLayer } from './courseLayer';
import { BASE_POSE, range, smooth, type AnchorName, type CarPose, type ScreenPoint, type Stage, type Viewport } from './contract';

type LineKind = PartKind | 'section';

/** `from`/`to`: the stretch of `draw` during which these lines plot in. */
const STYLE: Record<LineKind, { line: number; ink: number; width: number; from: number; to: number }> = {
  section: { line: 0x2774ae, ink: 0x2774ae, width: 0.7, from: 0, to: 0.35 },
  body: { line: 0x4f9fda, ink: 0x2774ae, width: 1.5, from: 0.2, to: 0.55 },
  wing: { line: 0xffffff, ink: 0x000000, width: 1.1, from: 0.45, to: 0.9 },
  tyre: { line: 0xffffff, ink: 0x000000, width: 1.3, from: 0.5, to: 0.9 },
  frame: { line: 0xffd100, ink: 0x000000, width: 1, from: 0.55, to: 0.95 },
  arm: { line: 0xb8b8b8, ink: 0x000000, width: 0.8, from: 0.65, to: 1 },
  mech: { line: 0x9a9a9a, ink: 0x000000, width: 0.8, from: 0.65, to: 1 },
};
const KINDS = Object.keys(STYLE) as LineKind[];
const PART_KINDS = KINDS.filter((k): k is PartKind => k !== 'section');
const LIT: Record<PartKind, number> = { body: 0x2774ae, wing: 0x3a3a3c, frame: 0xffd100, arm: 0x555555, tyre: 0x2a2a2a, mech: 0x444444 };

type P3 = [number, number, number];

/** Metres each group travels when fully exploded, and when in the 0..1 move it sets off. */
const EXPLODE: Record<PartGroup, { by: P3; start: number }> = {
  core: { by: [0, 0, 0], start: 0 },
  body: { by: [0.42, 0.74, 0], start: 0 },
  floor: { by: [0, -0.3, 0], start: 0.15 },
  frontWing: { by: [0.6, -0.04, 0], start: 0.05 },
  rearWing: { by: [-0.55, 0.3, 0], start: 0.05 },
  podL: { by: [0, 0, 0.36], start: 0.12 },
  podR: { by: [0, 0, -0.36], start: 0.12 },
  accumulator: { by: [-0.95, -0.05, 0], start: 0.2 },
  motor: { by: [-1.35, -0.05, 0], start: 0.15 },
  wheelFL: { by: [0.06, 0, 0.5], start: 0.1 },
  wheelFR: { by: [0.06, 0, -0.5], start: 0.1 },
  wheelRL: { by: [-0.06, 0, 0.5], start: 0.1 },
  wheelRR: { by: [-0.06, 0, -0.5], start: 0.1 },
  suspFL: { by: [0.03, 0, 0.2], start: 0.18 },
  suspFR: { by: [0.03, 0, -0.2], start: 0.18 },
  suspRL: { by: [-0.03, 0, 0.2], start: 0.18 },
  suspRR: { by: [-0.03, 0, -0.2], start: 0.18 },
};
const GROUPS = Object.keys(EXPLODE) as PartGroup[];

const ANCHORS: Record<AnchorName, { at: P3; group: PartGroup }> = {
  nose: { at: [1.35, 0.22, 0], group: 'body' },
  frontWing: { at: [1.35, 0.1, 0.45], group: 'frontWing' },
  rearWing: { at: [-1, 0.95, 0.3], group: 'rearWing' },
  body: { at: [0.55, 0.5, 0.1], group: 'body' },
  sidepod: { at: [-0.2, 0.3, 0.47], group: 'podL' },
  accumulator: { at: [-0.62, 0.386, 0.1], group: 'accumulator' },
  motor: { at: [-0.835, 0.28, 0.11], group: 'motor' },
  mainHoop: { at: [-0.5, 1.05, 0], group: 'core' },
  steeringWheel: { at: [0.08, 0.65, 0], group: 'core' },
  frontWheel: { at: [0.8, 0.2, 0.66], group: 'wheelFL' },
  rearWheel: { at: [-0.75, 0.2, 0.66], group: 'wheelRL' },
  suspension: { at: [0.8, 0.31, 0.3], group: 'suspFL' },
  frame: { at: [-0.75, 0.42, 0.21], group: 'core' },
};

/** Axle centres of the groups that steer and roll. */
const AXLES: Partial<Record<PartGroup, P3>> = {
  wheelFL: [0.8, 0.205, 0.57],
  wheelFR: [0.8, 0.205, -0.57],
  wheelRL: [-0.75, 0.205, 0.57],
  wheelRR: [-0.75, 0.205, -0.57],
};
interface Spin {
  axle: THREE.Vector3;
  turn: THREE.Quaternion;
  back: THREE.Quaternion;
  /** Column by column. */
  m: THREE.Matrix4;
}

/** Edges of all parts sharing a group and a kind, packed for a fast scan. */
interface Batch {
  group: PartGroup;
  /** Always drawn: ax ay az bx by bz order */
  crease: Float32Array;
  /** Drawn only where the surface turns away: ax ay az bx by bz order n1(3) n2(3) */
  soft: Float32Array;
}
const CREASE_STRIDE = 7;
const SOFT_STRIDE = 13;
const CREASE_COS = Math.cos((32 * Math.PI) / 180);
const PLOT_SPAN = 0.05;
const WING_ENDS = [0.63, 0.44];
const KEY_LIGHT = 1.9;
const HALF_FOV_TAN = Math.tan((10 * Math.PI) / 180);
/** How many times further away the camera stands when `flat` is 1. */
const FLAT_DOLLY = 24;

/** Where along the plot a line at x falls: the pen works from nose to tail. */
const plotOrder = (kind: LineKind, x: number) => {
  const { from, to } = STYLE[kind];
  return from + Math.min(1, Math.max(0, (1.55 - x) / 2.85)) * (to - from - PLOT_SPAN);
};

function packEdges(group: PartGroup, kind: PartKind, parts: CarPart[]): Batch {
  const crease: number[] = [];
  const soft: number[] = [];
  parts.forEach((part) =>
    extractEdges(part).edges.forEach(({ a, b, n1, n2 }) => {
      const order = plotOrder(kind, (a.x + b.x) / 2);
      const dot = n2 ? n1.dot(n2) : -1;
      // Where a wing butts against its endplate the joint is hidden; drawing it bleeds through the thin plate.
      if (kind === 'wing' && Math.abs(a.z - b.z) < 1e-3 && WING_ENDS.some((z) => Math.abs(Math.abs(a.z) - z) < 1e-3)) return;
      if (dot < CREASE_COS) crease.push(a.x, a.y, a.z, b.x, b.y, b.z, order);
      // Diagonals across flat faces can never be an outline.
      else if (n2 && dot < 0.99999) soft.push(a.x, a.y, a.z, b.x, b.y, b.z, order, n1.x, n1.y, n1.z, n2.x, n2.y, n2.z);
    })
  );
  return { group, crease: new Float32Array(crease), soft: new Float32Array(soft) };
}

const local = new THREE.Vector3();

class LineLayer {
  readonly object: LineSegments2;
  readonly material: LineMaterial;
  private data: Float32Array;
  private buffer: THREE.InstancedInterleavedBuffer;
  private geometry = new LineSegmentsGeometry();

  constructor(readonly kind: LineKind, private batches: Batch[]) {
    const capacity = batches.reduce((n, b) => n + b.crease.length / CREASE_STRIDE + b.soft.length / SOFT_STRIDE, 0);
    this.geometry.setPositions(new Float32Array(Math.max(1, capacity) * 6));
    this.buffer = (this.geometry.getAttribute('instanceStart') as THREE.InterleavedBufferAttribute).data as THREE.InstancedInterleavedBuffer;
    this.buffer.setUsage(THREE.DynamicDrawUsage);
    this.data = this.buffer.array as Float32Array;
    this.material = new LineMaterial({ linewidth: STYLE[kind].width });
    this.object = new LineSegments2(this.geometry, this.material);
    this.object.frustumCulled = false;
  }

  /** Refill with the creases plus the outline as seen from `eye`. */
  update(eye: THREE.Vector3, offsets: Record<PartGroup, THREE.Vector3>, draw: number, spins: Partial<Record<PartGroup, Spin>> | null) {
    const out = this.data;
    let o = 0;
    for (const batch of this.batches) {
      const off = offsets[batch.group];
      const ox = off.x;
      const oy = off.y;
      const oz = off.z;
      const spin = spins?.[batch.group];
      const from = o;
      local.set(eye.x - ox, eye.y - oy, eye.z - oz);
      if (spin) local.sub(spin.axle).applyQuaternion(spin.back).add(spin.axle);
      const ex = local.x;
      const ey = local.y;
      const ez = local.z;
      for (let pass = 0; pass < 2; pass++) {
        const src = pass ? batch.soft : batch.crease;
        const stride = pass ? SOFT_STRIDE : CREASE_STRIDE;
        for (let i = 0; i < src.length; i += stride) {
          const t = (draw - src[i + 6]) / PLOT_SPAN;
          if (t <= 0) continue;
          const ax = src[i];
          const ay = src[i + 1];
          const az = src[i + 2];
          if (pass) {
            const vx = ex - ax;
            const vy = ey - ay;
            const vz = ez - az;
            const s1 = src[i + 7] * vx + src[i + 8] * vy + src[i + 9] * vz;
            const s2 = src[i + 10] * vx + src[i + 11] * vy + src[i + 12] * vz;
            if (s1 > 0 === s2 > 0) continue;
          }
          const k = t < 1 ? t : 1;
          out[o++] = ax + ox;
          out[o++] = ay + oy;
          out[o++] = az + oz;
          out[o++] = ax + (src[i + 3] - ax) * k + ox;
          out[o++] = ay + (src[i + 4] - ay) * k + oy;
          out[o++] = az + (src[i + 5] - az) * k + oz;
        }
      }
      if (spin) {
        const e = spin.m.elements;
        const cx = spin.axle.x + ox;
        const cy = spin.axle.y + oy;
        const cz = spin.axle.z + oz;
        for (let i = from; i < o; i += 3) {
          const x = out[i] - cx;
          const y = out[i + 1] - cy;
          const z = out[i + 2] - cz;
          out[i] = e[0] * x + e[4] * y + e[8] * z + cx;
          out[i + 1] = e[1] * x + e[5] * y + e[9] * z + cy;
          out[i + 2] = e[2] * x + e[6] * y + e[10] * z + cz;
        }
      }
    }
    this.geometry.instanceCount = o / 6;
    this.object.visible = o > 0;
    this.buffer.clearUpdateRanges();
    if (o > 0) {
      this.buffer.addUpdateRange(0, o);
      this.buffer.needsUpdate = true;
    }
  }
}

const samePose = (a: CarPose, b: CarPose) =>
  a.az === b.az && a.el === b.el && a.width === b.width && a.paper === b.paper && a.explode === b.explode &&
  a.opacity === b.opacity && a.flat === b.flat && a.draw === b.draw && a.lap === b.lap && a.cones === b.cones && a.clear === b.clear &&
  a.target[0] === b.target[0] && a.target[1] === b.target[1] && a.target[2] === b.target[2] &&
  a.shift[0] === b.shift[0] && a.shift[1] === b.shift[1];

export class CarStage implements Stage {
  viewport: Viewport = { w: 1, h: 1, aspect: 1, phone: false };
  pose: CarPose = BASE_POSE;
  /** Null when the browser cannot give us WebGL. Everything except the picture still works. */
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(20, 1, 0.1, 200);
  private layers: LineLayer[] = [];
  private fills: THREE.MeshStandardMaterial[] = [];
  private meshes: { group: PartGroup; mesh: THREE.Mesh }[] = [];
  private offsets = Object.fromEntries(GROUPS.map((g) => [g, new THREE.Vector3()])) as Record<PartGroup, THREE.Vector3>;
  private dirty = true;
  private course: CourseLayer | null = null;
  private spins = Object.fromEntries(
    Object.entries(AXLES).map(([g, at]) => [g, { axle: new THREE.Vector3(...at), turn: new THREE.Quaternion(), back: new THREE.Quaternion(), m: new THREE.Matrix4() }])
  ) as Partial<Record<PartGroup, Spin>>;
  private angles = new THREE.Euler(0, 0, 0, 'YXZ');
  // One low light from behind and to the side, so shapes emerge from the dark instead of being filled in.
  private key = new THREE.DirectionalLight(0xffffff, KEY_LIGHT);

  private black = new THREE.Color(0x000000);
  private white = new THREE.Color(0xffffff);
  private ground = new THREE.Color();
  private ink = new THREE.Color();
  private aim = new THREE.Vector3();
  private point = new THREE.Vector3();

  constructor(private canvas: HTMLCanvasElement) {
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      canvas.addEventListener('webglcontextrestored', () => {
        this.dirty = true;
        this.render(this.pose);
      });
      this.build();
    } catch (error) {
      console.warn('3D car unavailable, showing the page without it.', error);
      this.renderer = null;
      canvas.style.visibility = 'hidden';
    }
    this.resize();
  }

  private build() {
    const parts = buildCar();
    const batches: Record<PartKind, Batch[]> = { body: [], wing: [], frame: [], arm: [], tyre: [], mech: [] };
    PART_KINDS.forEach((kind) => {
      const mat = new THREE.MeshStandardMaterial({
        color: LIT[kind],
        roughness: kind === 'body' ? 0.85 : 0.55,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1.5,
        polygonOffsetUnits: 2,
      });
      this.fills.push(mat);
      GROUPS.forEach((group) => {
        const own = parts.filter((p) => p.kind === kind && p.group === group);
        if (!own.length) return;
        const mesh = new THREE.Mesh(mergeGeometries(own.map(shadedGeometry)), mat);
        mesh.frustumCulled = false;
        this.meshes.push({ group, mesh });
        this.scene.add(mesh);
        batches[kind].push(packEdges(group, kind, own));
      });
    });

    const sections = bodySections();
    const packed = new Float32Array((sections.length / 6) * CREASE_STRIDE);
    for (let i = 0, o = 0; i < sections.length; i += 6) {
      for (let j = 0; j < 6; j++) packed[o++] = sections[i + j];
      packed[o++] = plotOrder('section', sections[i]);
    }
    KINDS.forEach((kind) => {
      const own = kind === 'section' ? [{ group: 'body' as const, crease: packed, soft: new Float32Array(0) }] : batches[kind];
      const layer = new LineLayer(kind, own);
      this.layers.push(layer);
      this.scene.add(layer.object);
    });

    this.key.position.set(-1.5, 3, -4);
    this.scene.add(this.key);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    if (w === this.viewport.w && h === this.viewport.h) return;
    this.viewport = { w, h, aspect: w / h, phone: w < 700 };
    this.renderer?.setSize(w, h, false);
    this.layers.forEach((l) => l.material.resolution.set(w, h));
    this.course?.material.resolution.set(w, h);
    this.dirty = true;
  }

  render(pose: CarPose) {
    if (!this.dirty && samePose(pose, this.pose)) return;
    this.dirty = false;
    this.pose = pose;
    this.placeCamera(pose);
    GROUPS.forEach((g) => {
      const { by, start } = EXPLODE[g];
      this.offsets[g].set(by[0], by[1], by[2]).multiplyScalar(smooth(range(pose.explode, start, start + 0.75)));
    });
    if (!this.renderer) return;

    this.paint(pose);
    const shown = pose.opacity > 0.002;
    const spins = pose.lap === undefined ? null : this.turnWheels(pose.lap);
    this.meshes.forEach(({ group, mesh }) => {
      mesh.visible = shown;
      mesh.position.copy(this.offsets[group]);
      const spin = spins?.[group];
      if (spin) {
        mesh.quaternion.copy(spin.turn);
        mesh.position.add(spin.axle).sub(this.point.copy(spin.axle).applyQuaternion(spin.turn));
      } else mesh.quaternion.identity();
    });
    this.layers.forEach((l) => {
      if (shown) l.update(this.camera.position, this.offsets, pose.draw, spins);
      else l.object.visible = false;
    });
    if (pose.lap !== undefined && !this.course) {
      this.course = new CourseLayer();
      this.course.material.resolution.set(this.viewport.w, this.viewport.h);
      this.scene.add(this.course.object);
    }
    this.course?.update(pose.lap, (pose.cones ?? 1) * pose.opacity, this.camera.position, pose.clear ?? 0);
    this.renderer.render(this.scene, this.camera);
  }

  private turnWheels(lap: number) {
    const steer = Math.atan(WHEELBASE * bendAt(lap + 0.8));
    GROUPS.forEach((g) => {
      const spin = this.spins[g];
      if (!spin) return;
      this.angles.set(0, g === 'wheelFL' || g === 'wheelFR' ? -steer : 0, -lap / TYRE_RADIUS);
      spin.turn.setFromEuler(this.angles);
      spin.back.copy(spin.turn).invert();
      spin.m.makeRotationFromQuaternion(spin.turn);
    });
    return this.spins;
  }

  private placeCamera(pose: CarPose) {
    const { w, h, aspect } = this.viewport;
    const az = (pose.az * Math.PI) / 180;
    const el = (Math.min(pose.el, 89.9) * Math.PI) / 180;
    // Dolly zoom: step back and zoom in together, so the size at the target never changes.
    const dolly = Math.pow(FLAT_DOLLY, pose.flat);
    const tan = HALF_FOV_TAN / dolly;
    const dist = pose.width / aspect / (2 * tan);
    const cam = this.camera;
    this.aim.set(pose.target[0], pose.target[1], pose.target[2]);
    cam.fov = (2 * Math.atan(tan) * 180) / Math.PI;
    cam.aspect = aspect;
    // The course reaches far past the car, and cones pass close to the camera.
    cam.near = pose.lap === undefined ? Math.max(0.05, dist - 5) : Math.max(0.5, Math.min(1.5, dist - 5));
    cam.far = dist + (pose.lap === undefined ? 6 : 60);
    cam.position.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).multiplyScalar(dist).add(this.aim);
    cam.lookAt(this.aim);
    cam.setViewOffset(w, h, -pose.shift[0] * w, -pose.shift[1] * h, w, h);
    cam.updateMatrixWorld();
  }

  private paint(pose: CarPose) {
    this.ground.copy(this.black).lerp(this.white, pose.paper);
    this.renderer!.setClearColor(this.ground);
    // Shading arrives late in the plot and leaves on paper, so solid shapes never pop.
    this.key.intensity = KEY_LIGHT * (1 - pose.paper) * pose.opacity * smooth(range(pose.draw, 0.55, 1));
    this.fills.forEach((mat) => mat.emissive.copy(this.ground));
    // Ink and ground must cross somewhere; make that moment short.
    const inked = smooth(range(pose.paper, 0.3, 0.6));
    this.layers.forEach((l) => {
      const { line, ink } = STYLE[l.kind];
      l.material.color.setHex(line).lerp(this.ink.setHex(ink), inked).lerp(this.ground, 1 - pose.opacity);
    });
  }

  private toScreen(x: number, y: number, z: number): ScreenPoint {
    const q = this.point.set(x, y, z).project(this.camera);
    const sx = ((q.x + 1) / 2) * this.viewport.w;
    const sy = ((1 - q.y) / 2) * this.viewport.h;
    return { x: sx, y: sy, visible: q.z < 1 && sx >= 0 && sy >= 0 && sx <= this.viewport.w && sy <= this.viewport.h };
  }

  project(p: P3): ScreenPoint {
    return this.toScreen(p[0], p[1], p[2]);
  }

  anchor(name: AnchorName): ScreenPoint {
    const { at, group } = ANCHORS[name];
    const o = this.offsets[group];
    return this.toScreen(at[0] + o.x, at[1] + o.y, at[2] + o.z);
  }
}
