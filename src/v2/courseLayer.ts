import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { clamp01 } from './contract';
import { CONES, headingAt, xAt, zAt } from './course';

const HEIGHT = 0.42;
const BASE_R = 0.125;
const TOP_R = 0.028;
const PLATE = 0.17;
const PLATE_H = 0.03;
/** Reflective collar: two rings round the cone at these heights. */
const BAND = [0.19, 0.29];
const ARC = 6;
const SEGMENTS_PER_CONE = 4 + 4 + 2 + 1 + ARC * 6;
/** Rubber laid down behind the rear wheels. */
const TRACK = 0.57;
const MARK_LENGTH = 16;
const MARK_STEP = 0.4;
const MARKS = Math.ceil(MARK_LENGTH / MARK_STEP);
/** Joints between the concrete slabs of the lot, in metres. They show the car moving and turning when seen from above. */
const SLAB = 1.5;
const JOINT_STEP = 0.3;
const JOINTS = 1600;
/** How softly a patch of ground ends. */
const PATCH_EDGE = 0.7;
/** Cones fade into the dark between these distances past the car. */
const FADE_FROM = 5;
const FADE_TO = 34;

const radiusAt = (y: number) => BASE_R + ((TOP_R - BASE_R) * (y - PLATE_H)) / (HEIGHT - PLATE_H);

/** Cones and tyre marks. The car never leaves the origin; the course moves under it. */
export class CourseLayer {
  readonly object = new THREE.Group();
  readonly material = new LineMaterial({ linewidth: 1.2, vertexColors: true });
  private positions: THREE.InstancedInterleavedBuffer;
  private colors: THREE.InstancedInterleavedBuffer;
  private geometry = new LineSegmentsGeometry();
  private used = 0;

  constructor() {
    const capacity = CONES.length * SEGMENTS_PER_CONE + MARKS * 2 + JOINTS;
    this.geometry.setPositions(new Float32Array(capacity * 6));
    this.geometry.setColors(new Float32Array(capacity * 6));
    this.positions = (this.geometry.getAttribute('instanceStart') as THREE.InterleavedBufferAttribute).data as THREE.InstancedInterleavedBuffer;
    this.colors = (this.geometry.getAttribute('instanceColorStart') as THREE.InterleavedBufferAttribute).data as THREE.InstancedInterleavedBuffer;
    this.positions.setUsage(THREE.DynamicDrawUsage);
    this.colors.setUsage(THREE.DynamicDrawUsage);
    const lines = new LineSegments2(this.geometry, this.material);
    lines.frustumCulled = false;
    this.object.add(lines);

    // Black bodies, so cones hide what is behind them.
    const black = new THREE.MeshBasicMaterial({ color: 0x000000, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
    const body = new THREE.CylinderGeometry(TOP_R, BASE_R, HEIGHT - PLATE_H, 20);
    body.translate(0, (HEIGHT + PLATE_H) / 2, 0);
    const plate = new THREE.BoxGeometry(PLATE * 2, PLATE_H, PLATE * 2);
    plate.translate(0, PLATE_H / 2, 0);
    const at = new THREE.Matrix4();
    [body, plate].forEach((g) => {
      const mesh = new THREE.InstancedMesh(g, black, CONES.length);
      CONES.forEach((c, i) => mesh.setMatrixAt(i, at.makeRotationY(-c.turn).setPosition(c.x, 0, c.z)));
      mesh.frustumCulled = false;
      this.object.add(mesh);
    });
    this.object.visible = false;
  }

  private line(ax: number, ay: number, az: number, bx: number, by: number, bz: number, a: number, b = a) {
    const o = this.used++ * 6;
    const p = this.positions.array;
    const c = this.colors.array;
    p[o] = ax;
    p[o + 1] = ay;
    p[o + 2] = az;
    p[o + 3] = bx;
    p[o + 4] = by;
    p[o + 5] = bz;
    c[o] = c[o + 1] = c[o + 2] = a;
    c[o + 3] = c[o + 4] = c[o + 5] = b;
  }

  /** `lap`: metres driven. `shown`: 0..1. `eye`: the camera, in the car's space. Nothing is drawn within `clear` metres of it. */
  update(lap: number | undefined, shown: number, eye: THREE.Vector3, clear: number, patch?: [number, number]) {
    this.object.visible = lap !== undefined && shown > 0.004;
    if (!this.object.visible || lap === undefined) return;
    const h = headingAt(lap);
    const cos = Math.cos(h);
    const sin = Math.sin(h);
    const x0 = xAt(lap);
    const z0 = zAt(lap);
    // Undo the car's place on the course.
    this.object.rotation.y = h;
    this.object.position.set(-(cos * x0 + sin * z0), 0, sin * x0 - cos * z0);
    // The camera, in course space.
    const ex = x0 + cos * eye.x - sin * eye.z;
    const ez = z0 + sin * eye.x + cos * eye.z;

    const reach = Math.hypot(eye.x, eye.z);

    /** How much of a point on the course the patch lets through. */
    const seen = (x: number, z: number) => {
      if (!patch) return 1;
      const ahead = Math.abs(cos * (x - x0) + sin * (z - z0));
      const aside = Math.abs(cos * (z - z0) - sin * (x - x0));
      return clamp01((patch[0] - ahead) / PATCH_EDGE) * clamp01((patch[1] - aside) / PATCH_EDGE);
    };

    this.used = 0;
    if (patch) this.joints(x0, z0, Math.hypot(...patch), (x, z) => 0.3 * shown * seen(x, z));
    for (const c of CONES) {
      const dx = ex - c.x;
      const dz = ez - c.z;
      const d = Math.hypot(dx, dz);
      if (d > reach + FADE_TO) continue;
      const near = (clear ? clamp01((d - clear) / 2.5) : 1) * seen(c.x, c.z);
      if (!near) continue;
      const k = near * shown * Math.min(1, (reach + FADE_TO - d) / (FADE_TO - FADE_FROM)) ** 1.6;
      this.cone(c.x, c.z, c.turn, dx / d, dz / d, k, !!patch);
    }
    for (let i = 0; i < MARKS; i++) {
      const s = lap - 0.75 - i * MARK_STEP;
      const near = clear ? clamp01((Math.hypot(ex - xAt(s), ez - zAt(s)) - clear) / 2.5) : 1;
      const fade = seen(xAt(s), zAt(s));
      const a = 0.42 * shown * near * fade * (1 - i / MARKS);
      const b = 0.42 * shown * near * fade * (1 - (i + 1) / MARKS);
      const h1 = headingAt(s);
      const h2 = headingAt(s - MARK_STEP);
      for (let side = -1; side <= 1; side += 2) {
        const w = side * TRACK;
        this.line(xAt(s) - Math.sin(h1) * w, 0.002, zAt(s) + Math.cos(h1) * w, xAt(s - MARK_STEP) - Math.sin(h2) * w, 0.002, zAt(s - MARK_STEP) + Math.cos(h2) * w, a, b);
      }
    }
    this.geometry.instanceCount = this.used;
    for (const b of [this.positions, this.colors]) {
      b.clearUpdateRanges();
      b.addUpdateRange(0, this.used * 6);
      b.needsUpdate = true;
    }
  }

  private joints(x0: number, z0: number, reach: number, light: (x: number, z: number) => number) {
    let left = JOINTS;
    const from = (v: number) => Math.ceil((v - reach) / SLAB) * SLAB;
    const run = (ax: number, az: number, bx: number, bz: number) => {
      const a = light(ax, az);
      const b = light(bx, bz);
      if ((a || b) && left-- > 0) this.line(ax, 0.001, az, bx, 0.001, bz, a, b);
    };
    for (let x = from(x0); x < x0 + reach; x += SLAB) for (let z = z0 - reach; z < z0 + reach; z += JOINT_STEP) run(x, z, x, z + JOINT_STEP);
    for (let z = from(z0); z < z0 + reach; z += SLAB) for (let x = x0 - reach; x < x0 + reach; x += JOINT_STEP) run(x, z, x + JOINT_STEP, z);
  }

  /** (vx, vz) points from the cone to the camera. Only the edges facing it are drawn. */
  private cone(x: number, z: number, turn: number, vx: number, vz: number, k: number, above: boolean) {
    const c = Math.cos(turn) * PLATE;
    const s = Math.sin(turn) * PLATE;
    for (let i = 0; i < 4; i++) {
      // Corners of the plate, a quarter turn apart.
      const ax = i === 0 ? c - s : i === 1 ? -c - s : i === 2 ? s - c : c + s;
      const az = i === 0 ? s + c : i === 1 ? c - s : i === 2 ? -s - c : s - c;
      const bx = -az;
      const bz = ax;
      this.line(x + ax, PLATE_H, z + az, x + bx, PLATE_H, z + bz, k);
      this.line(x + ax, 0, z + az, x + bx, 0, z + bz, k * 0.8);
    }
    if (above) {
      // From overhead: whole rings, one inside the other.
      for (const y of [PLATE_H, BAND[1], HEIGHT]) for (const d of [1, -1]) this.arc(x, z, y, radiusAt(y), vx * d, vz * d, k);
      return;
    }
    // The two sides, seen edge on.
    for (let d = -1; d <= 1; d += 2) this.line(x - vz * BASE_R * d, PLATE_H, z + vx * BASE_R * d, x - vz * TOP_R * d, HEIGHT, z + vx * TOP_R * d, k);
    this.line(x - vz * TOP_R, HEIGHT, z + vx * TOP_R, x + vz * TOP_R, HEIGHT, z - vx * TOP_R, k);
    // Front halves of the base and the collar.
    this.arc(x, z, PLATE_H, BASE_R, vx, vz, k);
    for (const y of BAND) this.arc(x, z, y, radiusAt(y), vx, vz, k);
  }

  private arc(x: number, z: number, y: number, r: number, vx: number, vz: number, k: number) {
    let ax = -vz * r;
    let az = vx * r;
    for (let i = 1; i <= ARC; i++) {
      const t = (Math.PI * i) / ARC;
      const c = Math.cos(t);
      const s = Math.sin(t);
      const bx = (-vz * c + vx * s) * r;
      const bz = (vx * c + vz * s) * r;
      this.line(x + ax, y, z + az, x + bx, y, z + bz, k);
      ax = bx;
      az = bz;
    }
  }
}
