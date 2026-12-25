import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';

/** How much of the pan the shutter is open for, in metres at the car's distance. */
const SMEAR = 1.5;
const CONE_HEIGHT = 0.46;
const CONE_ROWS = 14;
/** The track runs along x. The camera stands past the near edge. On tall screens it stands further back and higher, so
 * that edge moves away from the car, or its cones would cover the logo. When the camera is close, for the nose, the
 * edge goes behind it. */
const FAR_EDGE = -3;
const nearEdge = (side: number) => (side > 10 ? 4.5 : side < 4.5 ? side + 1.5 : 3.2);
const REACH = 130;

type RGB = [number, number, number];
interface Light {
  x: number;
  y: number;
  z: number;
  color: RGB;
}

/** The same scatter every time, so scrolling back shows the same night. */
function scatter(): Light[] {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 320 }, () => {
    const depth = random();
    const tint = random();
    const k = 0.35 + 0.65 * random();
    // Mostly plain white. A few in the team's blue and yellow.
    const color: RGB = tint < 0.14 ? [0.31 * k, 0.62 * k, 0.85 * k] : tint < 0.22 ? [k, 0.82 * k, 0] : [k, k, k];
    const z = -14 - depth * 50;
    return { x: (random() * 2 - 1) * REACH, y: 0.4 + random() ** 1.6 * (3 + depth * 8), z, color };
  });
}

/**
 * A straight track at night, for the flyby. The car never leaves the origin; the track moves under it.
 * Everything but the car smears the way it does when a photographer swings the camera to follow: farther things swing
 * past faster, so they smear longer.
 */
export class NightLayer {
  readonly object: LineSegments2;
  readonly material = new LineMaterial({ linewidth: 1.6, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  private geometry = new LineSegmentsGeometry();
  private lights = scatter();
  private cones: number[] = [];
  private positions: THREE.InstancedInterleavedBuffer;
  private colors: THREE.InstancedInterleavedBuffer;
  private used = 0;

  constructor() {
    for (let x = -REACH; x <= REACH; x += 5) this.cones.push(x);
    const capacity = (this.lights.length + this.cones.length * 2 * CONE_ROWS) * 2 + 4;
    this.geometry.setPositions(new Float32Array(capacity * 6));
    this.geometry.setColors(new Float32Array(capacity * 6));
    this.positions = (this.geometry.getAttribute('instanceStart') as THREE.InterleavedBufferAttribute).data as THREE.InstancedInterleavedBuffer;
    this.colors = (this.geometry.getAttribute('instanceColorStart') as THREE.InterleavedBufferAttribute).data as THREE.InstancedInterleavedBuffer;
    this.positions.setUsage(THREE.DynamicDrawUsage);
    this.colors.setUsage(THREE.DynamicDrawUsage);
    this.object = new LineSegments2(this.geometry, this.material);
    this.object.frustumCulled = false;
    this.object.visible = false;
  }

  private line(ax: number, bx: number, y: number, z: number, a: RGB, b: RGB, k: number) {
    const o = this.used++ * 6;
    const p = this.positions.array;
    const c = this.colors.array;
    p[o] = ax;
    p[o + 3] = bx;
    p[o + 1] = p[o + 4] = y;
    p[o + 2] = p[o + 5] = z;
    for (let i = 0; i < 3; i++) {
      c[o + i] = a[i] * k;
      c[o + 3 + i] = b[i] * k;
    }
  }

  /** `togo`: metres until the car is level with the camera. `eye`: the camera, in the car's space. */
  update(togo: number | undefined, shown: number, eye: THREE.Vector3) {
    this.object.visible = togo !== undefined && shown > 0.004;
    if (!this.object.visible || togo === undefined) return;
    this.used = 0;
    const off: RGB = [0, 0, 0];
    const white: RGB = [1, 1, 1];
    const side = Math.abs(eye.z);
    const edges = [nearEdge(side), FAR_EDGE];
    // The camera swings fastest as the car goes by, and hardly at all while it's far away.
    const swing = (side / Math.hypot(eye.x, eye.y, eye.z)) ** 2;
    const smearAt = (z: number) => SMEAR * swing * (Math.abs(eye.z - z) / side);

    for (const { x, y, z, color } of this.lights) {
      const half = 0.06 + smearAt(z) / 2;
      this.line(x + togo - half, x + togo, y, z, off, color, shown);
      this.line(x + togo, x + togo + half, y, z, color, off, shown);
    }
    const blur = Math.min(1, swing * 1.5);
    for (const x of this.cones) for (const z of edges) {
      const at = x + togo;
      const smear = smearAt(z) / 2;
      const k = shown * (1 - 0.6 * blur) * Math.max(0, 1 - Math.abs(at) / 90);
      if (!k) continue;
      for (let i = 0; i < CONE_ROWS; i++) {
        const t = i / (CONE_ROWS - 1);
        const half = 0.14 * (1 - t) + 0.025 + smear;
        const edge: RGB = [1 - blur, 1 - blur, 1 - blur];
        this.line(at - half, at, 0.02 + t * CONE_HEIGHT, z, edge, white, k);
        this.line(at, at + half, 0.02 + t * CONE_HEIGHT, z, white, edge, k);
      }
    }
    // The painted edges run along the track, so they never smear.
    edges.forEach((z) => {
      this.line(-60, 0, 0, z, off, white, 0.45 * shown);
      this.line(0, 60, 0, z, white, off, 0.45 * shown);
    });
    this.geometry.instanceCount = this.used;
    for (const b of [this.positions, this.colors]) {
      b.clearUpdateRanges();
      b.addUpdateRange(0, this.used * 6);
      b.needsUpdate = true;
    }
  }
}
