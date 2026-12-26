import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';

type P3 = [number, number, number];

/** The air comes in ahead of the nose and leaves behind the wing, in metres. */
const INLET = 3;
const OUTLET = -4.6;
const STEP = 0.07;
const STEPS = 130;

/*
 * Air moving at 1 m/s toward -x, bent by a few textbook flows added together. It's a look, not a simulation, so never
 * present it as aero data.
 */

/** The body: air pushed out at the nose and let back in at the tail leaves a car-sized hole in between. */
const BODY: { at: P3; push: number }[] = [
  { at: [1.28, 0.24, 0], push: 0.1 },
  { at: [0.35, 0.36, 0], push: 0.24 },
  { at: [-0.75, 0.42, 0], push: -0.34 },
];
const WHEELS: P3[] = [[0.8, 0.2, 0.57], [0.8, 0.2, -0.57], [-0.75, 0.2, 0.57], [-0.75, 0.2, -0.57]];
const WHEEL_R = 0.21;
/** Each wing throws air upward, which is what presses the car down, and sheds a spinning trail off each tip. */
const WINGS = [
  { x: 1.3, y: 0.13, half: 0.63, lift: 0.28, rise: 0.12 },
  { x: -0.95, y: 0.9, half: 0.45, lift: 1.05, rise: 0.36 },
];
const CORE = 0.012;

const v = new THREE.Vector3();
const r1 = new THREE.Vector3();
const r2 = new THREE.Vector3();
const along = new THREE.Vector3();
const cross = new THREE.Vector3();

/** The swirl round a straight piece of vortex from `a` to `b`. */
function swirl(p: THREE.Vector3, a: P3, b: P3, strength: number) {
  r1.set(p.x - a[0], p.y - a[1], p.z - a[2]);
  r2.set(p.x - b[0], p.y - b[1], p.z - b[2]);
  along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  cross.crossVectors(r1, r2);
  const k = along.dot(r1) / (r1.length() + 1e-6) - along.dot(r2) / (r2.length() + 1e-6);
  v.addScaledVector(cross, (strength * k) / (4 * Math.PI * (cross.lengthSq() + CORE * along.lengthSq())));
}

function airAt(p: THREE.Vector3) {
  v.set(-1, 0, 0);
  BODY.forEach(({ at, push }) => {
    r1.set(p.x - at[0], p.y - at[1], p.z - at[2]);
    const d = Math.max(0.08, r1.length());
    v.addScaledVector(r1, push / (4 * Math.PI * d ** 3));
  });
  WHEELS.forEach((at) => {
    r1.set(p.x - at[0], p.y - at[1], p.z - at[2]);
    const d = Math.max(WHEEL_R, r1.length());
    const k = WHEEL_R ** 3 / (2 * d ** 3);
    r1.divideScalar(d);
    // Flow round a ball: slower in front and behind, faster past the sides.
    v.addScaledVector(r1, 3 * k * r1.x);
    v.x -= k;
  });
  WINGS.forEach(({ x, y, half, lift, rise }) => {
    const far = 8;
    const left: P3 = [x, y, half];
    const right: P3 = [x, y, -half];
    swirl(p, left, right, lift);
    swirl(p, right, [x - far, y + far * rise, -half], lift);
    swirl(p, [x - far, y + far * rise, half], left, lift);
  });
  // Nothing goes through the floor.
  if (p.y < 0.12 && v.y < 0) v.y *= Math.max(0, p.y - 0.02) / 0.1;
  return v;
}

/** Where the smoke is let in: an even rake across the car, and extra where the wing tips spin it. */
function rake(): P3[] {
  const seeds: P3[] = [];
  const rows = [0.1, 0.24, 0.4, 0.56, 0.72, 0.88, 1.06, 1.28];
  rows.forEach((y, i) => {
    for (let n = -4; n <= 4; n++) seeds.push([INLET, y, (n + (i % 2 ? 0.25 : -0.25)) * 0.2]);
  });
  [1, -1].forEach((s) => [0.36, 0.43, 0.5].forEach((z) => [0.66, 0.8, 0.95].forEach((y) => seeds.push([INLET, y, s * z]))));
  return seeds;
}

/** Smoke lines streaming past the car, as in a wind tunnel. */
export class WindLayer {
  readonly object: LineSegments2;
  readonly material = new LineMaterial({ linewidth: 1.5, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  private uniforms = { time: { value: 0 }, reach: { value: 0 }, shown: { value: 0 }, roof: { value: new THREE.Vector2() } };

  /** `sparse`: about half the lines, for phones, where the full set runs together. */
  constructor(sparse: boolean) {
    const positions: number[] = [];
    // Not colors: seconds since the inlet, this line's head start, and how bright it is.
    const smoke: number[] = [];
    const p = new THREE.Vector3();
    rake().forEach((seed, i) => {
      if (sparse && i % 2) return;
      p.set(...seed);
      const start = (i * 0.618) % 1;
      let time = 0;
      let last: number[] | null = null;
      for (let s = 0; s < STEPS && p.x > OUTLET; s++) {
        // Look half a step ahead, so tight spirals stay round.
        const speed = airAt(p).length();
        const ahead = p.clone().addScaledVector(v, STEP / 2 / speed);
        const middle = airAt(ahead).length();
        const bright = Math.min(1, (INLET - p.x) / 1.2, (p.x - OUTLET) / 2) * Math.min(1.3, 0.55 + 0.45 * middle ** 2);
        const now = [time, start, Math.max(0, bright)];
        const from = p.toArray();
        p.addScaledVector(v, STEP / middle);
        p.y = Math.max(0.02, p.y);
        time += STEP / Math.max(0.35, middle);
        if (last) smoke.push(...now);
        smoke.push(...now);
        positions.push(...from, ...p.toArray());
        last = now;
      }
      smoke.push(time, start, 0);
    });
    const geometry = new LineSegmentsGeometry();
    geometry.setPositions(positions);
    geometry.setColors(smoke);
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'uniform float time;\nuniform float reach;\nuniform float shown;\nuniform vec2 roof;\nvoid main() {')
        .replace(
          '#include <color_fragment>',
          `// No round ends: where two pieces of a line meet they would add up to a bright dot.
          if (abs(vUv.y) > 1.0) discard;
          // Puffs of smoke run along each line, bright at the front with a fading tail.
          float puff = fract(time * 0.55 - vColor.r * 0.42 + vColor.g);
          float glow = pow(1.0 - puff, 5.0) * smoothstep(0.0, 0.03, puff);
          float arrived = 1.0 - smoothstep(reach - 0.6, reach, vColor.r);
          diffuseColor.rgb = mix(vec3(0.08, 0.35, 0.7), vec3(1.0), glow) * (0.2 + 0.8 * glow) * vColor.b * arrived * shown;
          // Clear of the links along the top.
          diffuseColor.rgb *= 1.0 - smoothstep(roof.x, roof.y, gl_FragCoord.y);`
        );
    };
    this.object = new LineSegments2(geometry, this.material);
    this.object.frustumCulled = false;
    this.object.visible = false;
  }

  /** `height` is the picture's, in real pixels, and `ratio` how many of those make one CSS pixel. */
  update(wind: { time: number; reach: number; shown: number } | undefined, opacity: number, height: number, ratio: number) {
    this.object.visible = !!wind && wind.shown * opacity > 0.004;
    if (!wind) return;
    this.uniforms.time.value = wind.time;
    // The slowest line takes about ten seconds end to end.
    this.uniforms.reach.value = wind.reach * 10;
    this.uniforms.shown.value = wind.shown * opacity;
    this.uniforms.roof.value.set(height - 140 * ratio, height - 75 * ratio);
  }
}
