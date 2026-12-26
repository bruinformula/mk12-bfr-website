import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';

type P3 = [number, number, number];

/*
 * The placeholder car's wiring, in metres. A sketch of what connects to what, not the team's harness: set it again for
 * team CAD.
 */

/** The box every sensor reports to, beside the seat. */
const BOX: P3 = [-0.3, 0.19, 0.165];
const BOX_SIZE: P3 = [0.13, 0.035, 0.045];

/** One loop: back and forth through the cells, out to the motor, and home again. */
function powerLoop(): P3[] {
  const lid = 0.392;
  const rows = 8;
  const cells: P3[] = [];
  for (let i = 0; i < rows; i++) {
    const z = -0.15 + (0.3 * i) / (rows - 1);
    const ends: P3[] = [[-0.55, lid, z], [-0.69, lid, z]];
    cells.push(...(i % 2 ? ends : ends.reverse()));
  }
  return [...cells, [-0.74, 0.44, 0.13], [-0.835, 0.44, 0.075], [-0.835, 0.388, 0.075], [-0.835, 0.388, 0.025], [-0.835, 0.44, 0.025], [-0.74, 0.44, -0.15], cells[0]];
}

/** Each runs from a sensor to the box, along the frame. */
const SENSORS: P3[][] = [
  // Wheels, front then rear
  [[0.8, 0.2, 0.47], [0.65, 0.185, 0.15], [0.2, 0.185, 0.17], BOX],
  [[0.8, 0.2, -0.47], [0.65, 0.185, -0.15], [0.2, 0.16, -0.17], [0.2, 0.16, 0.17], BOX],
  [[-0.75, 0.2, 0.47], [-0.58, 0.16, 0.24], [-0.47, 0.18, 0.18], BOX],
  [[-0.75, 0.2, -0.47], [-0.58, 0.16, -0.24], [-0.47, 0.18, -0.18], [-0.47, 0.18, 0.18], BOX],
  // Pedals, steering wheel, and the antenna on the main hoop
  [[0.93, 0.2, 0.02], [0.93, 0.19, 0.1], [0.62, 0.2, 0.12], [0.2, 0.19, 0.165], BOX],
  [[0.08, 0.575, 0], [0.19, 0.64, 0.12], [0.185, 0.53, 0.185], [0.185, 0.19, 0.17], BOX],
  [[-0.5, 1.08, 0], [-0.5, 1.07, 0.13], [-0.485, 0.62, 0.262], [-0.485, 0.2, 0.235], BOX],
  // The battery reports too
  [[-0.55, 0.392, 0.16], [-0.5, 0.36, 0.19], [-0.48, 0.2, 0.19], BOX],
];

/** Drawn through the car, like an X-ray, because the frame and wheels would hide most of it. Pulses running along the car's wiring: power round the battery loop, and signals from the sensors. */
export class PulseLayer {
  readonly object: LineSegments2;
  readonly material = new LineMaterial({ linewidth: 2.6, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false });
  private uniforms = { time: { value: 0 }, power: { value: 0 }, signal: { value: 0 } };

  constructor() {
    const positions: number[] = [];
    // Not colors: metres along the wire, its head start, and its kind (0 signal, 1 power, 2 an outline that doesn't pulse).
    const about: number[] = [];
    const wire = (points: P3[], start: number, kind: number) => {
      let along = 0;
      points.slice(1).forEach((to, i) => {
        const a = new THREE.Vector3(...points[i]);
        const b = new THREE.Vector3(...to);
        const length = a.distanceTo(b);
        const pieces = Math.max(1, Math.ceil(length / 0.025));
        for (let n = 0; n < pieces; n++) {
          positions.push(...a.clone().lerp(b, n / pieces).toArray(), ...a.clone().lerp(b, (n + 1) / pieces).toArray());
          about.push(along + (length * n) / pieces, start, kind, along + (length * (n + 1)) / pieces, start, kind);
        }
        along += length;
      });
    };
    wire(powerLoop(), 0, 1);
    SENSORS.forEach((points, i) => {
      // Side by side, like a real bundle.
      const lift = (i - SENSORS.length / 2) * 0.007;
      wire(points.map(([x, y, z], n) => (n ? [x, y + lift, z + lift] : [x, y, z])), (i * 0.618) % 1, 0);
    });
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(...BOX_SIZE)).getAttribute('position');
    for (let i = 0; i < edges.count; i += 2) {
      const at = (n: number): P3 => [edges.getX(n) + BOX[0], edges.getY(n) + BOX[1], edges.getZ(n) + BOX[2]];
      wire([at(i), at(i + 1)], 0, 2);
    }
    const geometry = new LineSegmentsGeometry();
    geometry.setPositions(positions);
    geometry.setColors(about);
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'uniform float time;\nuniform float power;\nuniform float signal;\nvoid main() {')
        .replace(
          '#include <color_fragment>',
          `// No round ends: where two pieces of a wire meet they would add up to a bright dot.
          if (abs(vUv.y) > 1.0) discard;
          bool isPower = vColor.b > 0.5 && vColor.b < 1.5;
          float shown = isPower ? power : signal;
          // The wire draws itself in from its start.
          float drawn = 1.0 - smoothstep(shown * 3.6 - 0.4, shown * 3.6, vColor.r);
          float f = isPower ? fract(vColor.r * 1.9 - time * 1.5) : fract(vColor.r * 1.5 - time * 1.1 + vColor.g);
          float glow = pow(f, 9.0) * (1.0 - smoothstep(0.96, 1.0, f));
          if (vColor.b > 1.5) glow = 0.5;
          diffuseColor.rgb = mix(vec3(0.08, 0.35, 0.7) * 0.75, vec3(1.0), glow) * drawn * min(1.0, shown * 4.0);`
        );
    };
    this.object = new LineSegments2(geometry, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = 5;
    this.object.visible = false;
  }

  update(pulse: { time: number; power: number; signal: number } | undefined) {
    this.object.visible = !!pulse;
    if (!pulse) return;
    // Wrapped where both patterns repeat, so the numbers never grow too big for the graphics card.
    this.uniforms.time.value = pulse.time % 20;
    this.uniforms.power.value = pulse.power;
    this.uniforms.signal.value = pulse.signal;
  }
}
