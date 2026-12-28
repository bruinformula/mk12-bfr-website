import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bodySections, extractEdges, sharedShade, theCar, type CarPart, type PartGroup, type PartKind } from './car';
import { clearLines, decal, settle, type Patch } from './logo';
import { bendAt, TYRE_RADIUS, WHEELBASE } from './course';
import { NightLayer } from './nightLayer';
import { quiet } from './quiet';
import { CourseLayer } from './courseLayer';
import { PulseLayer } from './pulseLayer';
import { WindLayer } from './windLayer';
import { BASE_POSE, range, smooth, type AnchorName, type CarPose, type ScreenPoint, type Stage, type Viewport, type Zone } from './contract';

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
  shaftL: { by: [-0.03, 0, 0.2], start: 0.18 },
  shaftR: { by: [-0.03, 0, -0.2], start: 0.18 },
};
const GROUPS = Object.keys(EXPLODE) as PartGroup[];

/** What goes on the car together, in order. Same order as COSTS in data-costs.ts. */
const BUILD_ORDER: PartGroup[][] = [
  ['core'],
  ['suspFL', 'suspFR', 'suspRL', 'suspRR', 'shaftL', 'shaftR'],
  ['wheelFL', 'wheelFR', 'wheelRL', 'wheelRR'],
  ['accumulator', 'motor'],
  ['floor', 'frontWing', 'rearWing'],
  ['body', 'podL', 'podR'],
];
const BODYWORK = BUILD_ORDER.length - 1;
const stepOf = (group: PartGroup) => BUILD_ORDER.findIndex((g) => g.includes(group));
/** Which zone a part belongs to, for lighting up one subteam's work and for saying what is under the mouse. */
export function zoneOf(group: PartGroup, kind: LineKind): Zone {
  if (group === 'core') return kind === 'frame' ? 'frame' : 'cockpit';
  if (group === 'body' || group === 'podL' || group === 'podR') return 'body';
  if (group.startsWith('wheel')) return 'wheels';
  if (group.startsWith('susp')) return 'suspension';
  if (group.startsWith('shaft')) return 'shafts';
  if (group === 'accumulator') return 'battery';
  return group === 'motor' ? 'motor' : 'aero';
}
/** Lines of parts out of focus. */
const FADED = new THREE.Color(0x4c4c4c);
const WHITE = new THREE.Color(0xffffff);
/** Where the bodywork comes from, in metres. */
const SLIDE: Partial<Record<PartGroup, P3>> = { body: [0.25, 0.6, 0], podL: [0, 0.1, 0.5], podR: [0, 0.1, -0.5] };
/** Lines of parts that aren't built yet. */
const DRAWN = new THREE.Color(0xc4c4c4);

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
const FILL_LIGHT = 2.6;
export const HALF_FOV_TAN = Math.tan((10 * Math.PI) / 180);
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

  constructor(readonly kind: LineKind, readonly step: number, readonly zone: Zone, private batches: Batch[]) {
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

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}

/** Contour lines over the nose and cockpit. */
function sectionLayer(lines: number[]): LineLayer {
  const packed = new Float32Array((lines.length / 6) * CREASE_STRIDE);
  for (let i = 0, o = 0; i < lines.length; i += 6) {
    for (let j = 0; j < 6; j++) packed[o++] = lines[i + j];
    packed[o++] = plotOrder('section', lines[i]);
  }
  return new LineLayer('section', BODYWORK, 'body', [{ group: 'body', crease: packed, soft: new Float32Array(0) }]);
}

const samePose = (a: CarPose, b: CarPose) =>
  a.az === b.az && a.el === b.el && a.width === b.width && a.paper === b.paper && a.explode === b.explode &&
  a.opacity === b.opacity && a.flat === b.flat && a.draw === b.draw && a.lap === b.lap && a.cones === b.cones && a.clear === b.clear && a.fill === b.fill && a.pass === b.pass && a.roll === b.roll && a.build === b.build && a.wind === b.wind && a.pulse === b.pulse && a.patch === b.patch && a.focus === b.focus &&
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
  private meshes: { group: PartGroup; kind: PartKind; step: number; solid: { value: number }; mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> }[] = [];
  private offsets = Object.fromEntries(GROUPS.map((g) => [g, new THREE.Vector3()])) as Record<PartGroup, THREE.Vector3>;
  private dirty = true;
  private built = false;
  private course: CourseLayer | null = null;
  private night: NightLayer | null = null;
  private wind: WindLayer | null = null;
  private pulse: PulseLayer | null = null;
  private spins = Object.fromEntries(
    Object.entries(AXLES).map(([g, at]) => [g, { axle: new THREE.Vector3(...at), turn: new THREE.Quaternion(), back: new THREE.Quaternion(), m: new THREE.Matrix4() }])
  ) as Partial<Record<PartGroup, Spin>>;
  private angles = new THREE.Euler(0, 0, 0, 'YXZ');
  // One low light from behind and to the side, so shapes emerge from the dark instead of being filled in.
  private key = new THREE.DirectionalLight(0xffffff, KEY_LIGHT);

  private front = new THREE.DirectionalLight(0xffffff, 0);
  private logos: { patch: Patch; mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; dark: boolean; back: { value: number } }[] = [];
  private prints = new Map<HTMLCanvasElement, THREE.CanvasTexture>();
  private press = { value: 1 };
  private ray = new THREE.Raycaster();

  private black = new THREE.Color(0x000000);
  private white = new THREE.Color(0xffffff);
  private ground = new THREE.Color();
  private ink = new THREE.Color();
  private aim = new THREE.Vector3();
  private point = new THREE.Vector3();

  /** `later`: the car is out of sight at first, so the page is shown before the car is made. */
  constructor(private canvas: HTMLCanvasElement, later = false) {
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      // Asking after errors makes the page stop and wait for the graphics card.
      this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
      canvas.addEventListener('webglcontextrestored', () => {
        this.dirty = true;
        this.render(this.pose);
      });
      if (!later) this.build();
    } catch (error) {
      this.giveUp(error);
    }
    this.resize();
    if (later) requestAnimationFrame(() => setTimeout(() => {
      if (!this.renderer) return;
      try {
        this.build();
      } catch (error) {
        return this.giveUp(error);
      }
      this.dirty = true;
      this.render(this.pose);
    }));
  }

  private giveUp(error: unknown) {
    console.warn('3D car unavailable, showing the page without it.', error);
    this.renderer = null;
    this.canvas.style.visibility = 'hidden';
  }

  private build() {
    const parts = theCar();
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
      GROUPS.forEach((group) => {
        const own = parts.filter((p) => p.kind === kind && p.group === group);
        if (!own.length) return;
        const mesh = new THREE.Mesh(mergeGeometries(own.map(sharedShade)), mat.clone());
        // Always see-through-able, because switching later rebuilds the shader and drops frames. Drawn after everything
        // else, then its own lines (2), then the logos (3).
        if (stepOf(group) === BODYWORK) {
          mesh.material.transparent = true;
          mesh.renderOrder = 1;
        }
        // At 0 the part is pure black: no shading, no glints, but it still hides the lines behind it.
        const solid = { value: 1 };
        mesh.material.onBeforeCompile = (shader) => {
          shader.uniforms.solid = solid;
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform float solid;')
            .replace('#include <opaque_fragment>', 'outgoingLight *= solid;\n#include <opaque_fragment>');
        };
        mesh.frustumCulled = false;
        this.meshes.push({ group, kind, step: stepOf(group), solid, mesh });
        this.scene.add(mesh);
        batches[kind].push(packEdges(group, kind, own));
      });
    });

    PART_KINDS.forEach((kind) =>
      BUILD_ORDER.forEach((_, step) => {
        const own = batches[kind].filter((b) => stepOf(b.group) === step);
        new Set(own.map((b) => zoneOf(b.group, kind))).forEach((zone) =>
          this.addLayer(new LineLayer(kind, step, zone, own.filter((b) => zoneOf(b.group, kind) === zone)))
        );
      })
    );
    this.addLayer(sectionLayer(bodySections()));

    this.key.position.set(-1.5, 3, -4);
    this.scene.add(this.key, this.front);
    this.built = true;
  }

  private addLayer(layer: LineLayer) {
    layer.material.resolution.set(this.viewport.w, this.viewport.h);
    if (layer.step === BODYWORK) {
      layer.material.transparent = true;
      layer.object.renderOrder = 2;
    }
    this.layers.push(layer);
    this.scene.add(layer.object);
  }

  /** False when the browser can't draw the car. */
  get available() {
    return !!this.renderer;
  }

  /**
   * Prints pictures on the bodywork, replacing any that were there. Returns where each one ended up on the surface.
   * Call `render` afterwards. `dark`: can't be read on black, so it needs some bodywork behind it even when there is none.
   */
  setLogos(wanted: { patch: Patch; picture: HTMLCanvasElement; dark: boolean }[]): Patch[] {
    if (!this.renderer) return wanted.map((w) => w.patch);
    this.logos.forEach(({ mesh }) => {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    });
    this.prints.forEach((map, picture) => {
      if (wanted.some((w) => w.picture === picture)) return;
      map.dispose();
      this.prints.delete(picture);
    });
    this.logos = wanted.map(({ patch: loose, picture, dark }) => {
      const panel = this.meshes.find((m) => m.group === loose.group && m.kind === loose.kind)!.mesh.geometry;
      const patch = settle(panel, loose);
      const back = { value: 0 };
      const mesh = new THREE.Mesh(decal(panel, patch), this.vinyl(picture, back));
      mesh.frustumCulled = false;
      mesh.renderOrder = 3;
      this.scene.add(mesh);
      return { patch, mesh, dark, back };
    });
    // The contour lines stop at a logo instead of running through it.
    const old = this.layers.findIndex((l) => l.kind === 'section');
    this.scene.remove(this.layers[old].object);
    this.layers[old].dispose();
    this.layers.splice(old, 1);
    const patches = this.logos.map((l) => l.patch);
    this.addLayer(sectionLayer(clearLines(bodySections(), patches.filter((p) => p.group === 'body'))));
    this.dirty = true;
    return patches;
  }

  private vinyl(picture: HTMLCanvasElement, back: { value: number }) {
    let map = this.prints.get(picture);
    if (!map) {
      map = new THREE.CanvasTexture(picture);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = this.renderer!.capabilities.getMaxAnisotropy();
      this.prints.set(picture, map);
    }
    // Same finish as the bodywork, so light falls across both alike.
    const material = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.85, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    // Pressed down from the middle outward, with a bright edge where the vinyl is just meeting the panel.
    material.onBeforeCompile = (shader) => {
      shader.uniforms.press = this.press;
      shader.uniforms.back = back;
      shader.uniforms.panel = { value: new THREE.Color(LIT.body) };
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float press;\nuniform float back;\nuniform vec3 panel;').replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(panel, diffuseColor.rgb, diffuseColor.a), back);
        diffuseColor.a = mix(diffuseColor.a, 1.0, back);
        float down = press * 1.2 - abs(vMapUv.x - 0.5) * 2.0;
        diffuseColor.a *= smoothstep(0.0, 0.1, down);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.7 * (1.0 - smoothstep(0.05, 0.3, down)) * step(press, 0.999));`
      );
    };
    return material;
  }

  /** 0 = the logos are just touching down, 1 = smoothed flat. */
  setPress(amount: number) {
    this.press.value = amount;
    this.dirty = true;
  }

  private aimRay(x: number, y: number) {
    this.camera.updateMatrixWorld();
    this.ray.setFromCamera(new THREE.Vector2((x / this.viewport.w) * 2 - 1, 1 - (y / this.viewport.h) * 2), this.camera);
  }

  /** What is under a point on screen: a piece of the car, and which logo is on it there (its place in `setLogos`). */
  pick(x: number, y: number): { group: PartGroup; kind: PartKind; point: P3; logo: number } | null {
    this.aimRay(x, y);
    // Bodywork faded back this far is there to be looked through.
    const ghost = (this.pose.build?.cover ?? 1) < 0.6;
    const solid = this.ray.intersectObjects(this.meshes.filter((m) => !ghost || m.step !== BODYWORK).map((m) => m.mesh), false)[0];
    if (!solid) return null;
    const on = this.meshes.find((m) => m.mesh === solid.object)!;
    const print = this.ray.intersectObjects(this.logos.map((l) => l.mesh), false)[0];
    // A wheel in front of a logo wins.
    const logo = print && print.distance < solid.distance + 0.004 ? this.logos.findIndex((l) => l.mesh === print.object) : -1;
    return { group: on.group, kind: on.kind, point: solid.point.toArray(), logo };
  }

  /** Where a point on screen meets the flat plane a patch lies in. */
  onPlane(x: number, y: number, patch: Patch): P3 | null {
    this.aimRay(x, y);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(...patch.out), new THREE.Vector3(...patch.at));
    return this.ray.ray.intersectPlane(plane, new THREE.Vector3())?.toArray() ?? null;
  }

  /** Whether the camera is on the side a patch faces. */
  faces(patch: Patch): boolean {
    return this.point.copy(this.camera.position).sub(new THREE.Vector3(...patch.at)).normalize().dot(new THREE.Vector3(...patch.out)) > 0.12;
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    if (w === this.viewport.w && h === this.viewport.h) return;
    this.viewport = { w, h, aspect: w / h, phone: w < 700 };
    this.renderer?.setSize(w, h, false);
    this.layers.forEach((l) => l.material.resolution.set(w, h));
    this.course?.material.resolution.set(w, h);
    this.night?.material.resolution.set(w, h);
    this.wind?.material.resolution.set(w, h);
    this.pulse?.material.resolution.set(w, h);
    this.dirty = true;
  }

  /** Draws one picture at any size, without disturbing the page. */
  snapshot(pose: CarPose, w: number, h: number): HTMLCanvasElement | null {
    if (!this.renderer) return null;
    const { viewport, pose: before } = this;
    const ratio = this.renderer.getPixelRatio();
    // Laid out as if on a screen this wide, then drawn denser, so lines keep the weight they have on the page.
    const size = { w: 1200, h: (1200 * h) / w };
    const fit = (v: { w: number; h: number }, r: number) => {
      this.viewport = { ...v, aspect: v.w / v.h, phone: false };
      this.renderer!.setPixelRatio(r);
      this.renderer!.setSize(v.w, v.h, false);
      [...this.layers, this.course, this.night, this.wind, this.pulse].forEach((l) => l?.material.resolution.set(v.w, v.h));
      this.dirty = true;
    };
    fit(size, w / size.w);
    this.render(pose);
    const copy = document.createElement('canvas');
    copy.width = w;
    copy.height = h;
    // Copied before the browser gets a chance to show it or throw it away.
    copy.getContext('2d')!.drawImage(this.canvas, 0, 0, w, h);
    fit(viewport, ratio);
    this.viewport = viewport;
    this.render(before);
    return copy;
  }

  render(pose: CarPose) {
    if (!this.dirty && samePose(pose, this.pose)) return;
    this.dirty = false;
    this.pose = pose;
    this.placeCamera(pose);
    GROUPS.forEach((g) => {
      const { by, start } = EXPLODE[g];
      this.offsets[g].set(by[0], by[1], by[2]).multiplyScalar(smooth(range(pose.explode, start, start + 0.75)));
      const from = SLIDE[g];
      if (from && pose.build) this.offsets[g].addScaledVector(this.point.set(...from), pose.build.away);
    });
    if (!this.renderer || !this.built) return;

    this.paint(pose);
    const shown = pose.opacity > 0.002;
    const spins = pose.lap !== undefined ? this.turnWheels(pose.lap, Math.atan(WHEELBASE * bendAt(pose.lap + 0.8))) : pose.pass !== undefined ? this.turnWheels(-pose.pass, 0) : pose.roll !== undefined ? this.turnWheels(pose.roll, 0) : null;
    const { build } = pose;
    const bare = !!build && (build.cover < 1 || build.away > 0);
    this.meshes.forEach(({ group, step, mesh }) => {
      mesh.visible = shown && !(step === BODYWORK && build?.cover === 0);
      mesh.position.copy(this.offsets[group]);
      const spin = spins?.[group];
      if (spin) {
        mesh.quaternion.copy(spin.turn);
        mesh.position.add(spin.axle).sub(this.point.copy(spin.axle).applyQuaternion(spin.turn));
      } else mesh.quaternion.identity();
    });
    const lift = 0.05 * (1 - smooth(range(this.press.value, 0, 0.5)));
    this.logos.forEach(({ patch, mesh, dark, back }) => {
      const from = SLIDE[patch.group];
      // With nothing behind it, a logo on the far side would show through the car, back to front.
      mesh.visible = shown && !(bare && from && !this.faces(patch));
      mesh.position.copy(this.offsets[patch.group]).addScaledVector(this.point.set(...patch.out), lift);
      if (from && build) mesh.position.addScaledVector(this.point.set(...from), -build.away);
      mesh.material.opacity = pose.opacity;
      // Nothing around it to be lit alongside, so a logo waiting for its panel shows at full strength.
      const alone = build && from ? 1 - build.solid[BODYWORK] : 0;
      mesh.material.emissiveIntensity = alone * 0.45;
      back.value = dark ? alone : 0;
    });
    this.layers.forEach((l) => {
      if (shown && !(l.step === BODYWORK && build?.cover === 0)) l.update(this.camera.position, this.offsets, pose.draw, spins);
      else l.object.visible = false;
    });
    this.addEffects(pose);
    this.course?.update(pose.lap, (pose.cones ?? 1) * pose.opacity, this.camera.position, pose.clear ?? 0, pose.patch);
    this.night?.update(pose.pass, pose.opacity, this.camera.position);
    this.wind?.update(pose.wind, pose.opacity, this.canvas.height, this.renderer.getPixelRatio());
    this.pulse?.update(pose.pulse);
    this.renderer.render(this.scene, this.camera);
  }

  /** Makes whatever this pose needs besides the car, the first time it's needed. */
  private addEffects(pose: CarPose) {
    const add = <T extends { material: LineMaterial; object: THREE.Object3D }>(layer: T) => {
      layer.material.resolution.set(this.viewport.w, this.viewport.h);
      layer.object.visible = false;
      this.scene.add(layer.object);
      return layer;
    };
    if (pose.lap !== undefined) this.course ??= add(new CourseLayer());
    if (pose.pass !== undefined) this.night ??= add(new NightLayer());
    if (pose.wind) this.wind ??= add(new WindLayer(this.viewport.phone));
    if (pose.pulse) this.pulse ??= add(new PulseLayer());
  }

  /**
   * Gets later scenes ready while the visitor is looking at this one, because the first draw of anything new is slow and
   * would otherwise land mid-scroll. Each pose is drawn once and painted over before the browser can show it.
   */
  async warm(poses: () => CarPose[]) {
    do await quiet(); while (this.renderer && !this.built);
    for (const pose of this.renderer ? poses() : []) {
      this.addEffects(pose);
      await quiet();
    }
    if (!this.renderer) return;
    await this.renderer.compileAsync(this.scene, this.camera);
    for (const pose of poses()) {
      await quiet();
      const now = this.pose;
      this.dirty = true;
      this.render(pose);
      this.dirty = true;
      this.render(now);
    }
  }

  private turnWheels(lap: number, steer: number) {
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
    const outside = (pose.lap !== undefined && !pose.patch) || pose.pass !== undefined;
    cam.near = outside ? Math.max(0.5, Math.min(1.5, dist - 5)) : Math.max(0.05, dist - 5);
    cam.far = dist + (pose.pass !== undefined ? 150 : outside ? 60 : 6);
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
    this.front.intensity = FILL_LIGHT * (pose.fill ?? 0) * (1 - pose.paper) * pose.opacity;
    // Higher than the camera, so curved panels still shade.
    this.front.position.copy(this.camera.position).sub(this.aim).normalize().add(this.point.set(0, 0.7, 0));
    const { build, focus } = pose;
    const cover = build ? build.cover : 1;
    // While the bodywork is off or arriving, it must not hide the logos it is about to slide under.
    const loose = !!build && (build.cover < 1 || build.away > 0);
    // Gray parts lit on their own would still look like the faded ones, so they get brighter as the rest fades.
    const alone = focus ? 1 - Math.min(...Object.values(focus)) : 0;
    const lift = (kind: LineKind, lit: number) => (kind === 'frame' || kind === 'body' || kind === 'section' ? 0 : alone * lit);
    this.meshes.forEach(({ group, kind, step, solid, mesh }) => {
      const mat = mesh.material;
      const lit = focus ? focus[zoneOf(group, kind)] ?? 0 : 1;
      solid.value = (build ? build.solid[step] : 1) * lit * (1 + 1.6 * lift(kind, lit));
      mat.emissive.copy(this.ground);
      if (step === BODYWORK) {
        mat.opacity = cover;
        mat.depthWrite = !loose;
      }
    });
    // Ink and ground must cross somewhere; make that moment short.
    const inked = smooth(range(pose.paper, 0.3, 0.6));
    this.layers.forEach((l) => {
      const { line, ink } = STYLE[l.kind];
      l.material.color.setHex(line);
      if (build) l.material.color.lerp(DRAWN, 1 - build.solid[l.step]);
      if (focus) {
        const lit = focus[l.zone] ?? 0;
        l.material.color.lerp(FADED, 1 - lit).lerp(WHITE, lift(l.kind, lit));
      }
      l.material.color.lerp(this.ink.setHex(ink), inked).lerp(this.ground, 1 - pose.opacity);
      if (l.step === BODYWORK) {
        l.material.opacity = cover;
        l.material.depthWrite = !loose;
      }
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
