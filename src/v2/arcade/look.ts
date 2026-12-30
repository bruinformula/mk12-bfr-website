import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// The look of an early-2000s console: smooth textured models, reflections painted on, a glow around bright things,
// and a picture about 448 lines high, stretched softly over the screen.

/** The short side of the picture, in pixels. */
const LINES = 448;

/* ---------- Pictures and materials ---------- */
export type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
export function sheet(w: number, h: number, draw: Draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!, w, h);
  return canvas;
}
export function texture(w: number, h: number, draw: Draw, repeat?: [number, number]) {
  const map = new THREE.CanvasTexture(sheet(w, h, draw));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  if (repeat) {
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(...repeat);
  }
  return map;
}
/** Specks, so a surface isn't one flat color. `light` and `dark` are how strong they are. */
export function speckle(c: CanvasRenderingContext2D, w: number, h: number, count: number, size: number, light: number, dark: number) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = Math.random() < 0.5 ? `rgb(255 255 255 / ${Math.random() * light})` : `rgb(0 0 0 / ${Math.random() * dark})`;
    const s = size * (0.4 + Math.random());
    c.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
}

const flats = new Map<number, THREE.Material>();
/** A plain matte color. */
export function matte(color: number) {
  let m = flats.get(color);
  if (!m) flats.set(color, (m = new THREE.MeshLambertMaterial({ color })));
  return m;
}
const shinies: THREE.MeshPhongMaterial[] = [];
let around: THREE.Texture | null = null;
/** Paint or metal that reflects the sky. */
export function shiny(o: THREE.MeshPhongMaterialParameters) {
  const m = new THREE.MeshPhongMaterial({ combine: THREE.MixOperation, reflectivity: 0.25, shininess: 70, specular: 0x666666, envMap: around, ...o });
  shinies.push(m);
  return m;
}
/** Throws away a material, shiny or not. */
export function scrap(m: THREE.Material) {
  const i = shinies.indexOf(m as THREE.MeshPhongMaterial);
  if (i >= 0) shinies.splice(i, 1);
  m.dispose();
}
/** What shiny things reflect. */
export function reflect(map: THREE.Texture) {
  around = map;
  shinies.forEach((m) => { m.envMap = map; m.needsUpdate = true; });
}

/* ---------- Shapes ---------- */
export type At = [number, number, number];
export const put = (g: THREE.BufferGeometry, at: At, turn: At = [0, 0, 0], size: At | number = 1) => {
  const s = typeof size === 'number' ? [size, size, size] : size;
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...s)));
};
/** One mesh from many shapes. */
export function fuse(shapes: THREE.BufferGeometry[], material: THREE.Material, shadow = true) {
  const loose = shapes.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
    if (!n.getAttribute('uv')) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.getAttribute('position').count * 2), 2));
    return n;
  });
  const mesh = new THREE.Mesh(mergeGeometries(loose), material);
  mesh.castShadow = mesh.receiveShadow = shadow;
  return mesh;
}
export const ball = (at: At, size: At | number, detail = 16) => put(new THREE.SphereGeometry(1, detail, Math.round(detail * 0.7)), at, [0, 0, 0], size);
export const box = (size: At, at: At, turn?: At) => put(new THREE.BoxGeometry(...size), at, turn);
/** A round bar between two points. `r1` is its radius at the far end. */
export function bar(a: At, b: At, r: number, r1 = r, sides = 10) {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const g = new THREE.CylinderGeometry(r1, r, p.distanceTo(q), sides);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize());
  return g.applyMatrix4(new THREE.Matrix4().compose(p.add(q).multiplyScalar(0.5), turn, new THREE.Vector3(1, 1, 1)));
}

/* ---------- The screen ---------- */
const FLAT = 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string) =>
  new THREE.ShaderMaterial({ uniforms, vertexShader: FLAT, fragmentShader, depthTest: false, depthWrite: false });

export class Screen {
  readonly renderer: THREE.WebGLRenderer;
  w = 597;
  h = LINES;
  /** How strong the glow is. */
  glow = 0.55;
  private main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  private soft = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private flat = new THREE.Scene().add(this.quad);
  private eye = new THREE.Camera();
  private bright = pass({ map: { value: null } }, `varying vec2 at; uniform sampler2D map;
    void main() { vec3 c = min(texture2D(map, at).rgb, 3.0); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.55, 1.1, l), 1.0); }`);
  private blur = pass({ map: { value: null }, step: { value: new THREE.Vector2() } }, `varying vec2 at; uniform sampler2D map; uniform vec2 step;
    void main() { vec3 c = texture2D(map, at).rgb * 0.227;
      c += (texture2D(map, at + step * 1.385).rgb + texture2D(map, at - step * 1.385).rgb) * 0.316;
      c += (texture2D(map, at + step * 3.231).rgb + texture2D(map, at - step * 3.231).rgb) * 0.0703;
      gl_FragColor = vec4(c, 1.0); }`);
  private last = pass({ map: { value: null }, haze: { value: null }, glow: { value: 0 } }, `varying vec2 at; uniform sampler2D map; uniform sampler2D haze; uniform float glow;
    void main() { vec3 c = texture2D(map, at).rgb + texture2D(haze, at).rgb * glow;
      float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.08);
      vec2 d = at - 0.5; c *= 1.0 - dot(d, d) * 0.35;
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`);

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.quad.frustumCulled = false;
  }

  /** `most` allows a finer picture than usual, never finer than the screen itself. */
  fit(camera: THREE.PerspectiveCamera, across: number, most = LINES) {
    const [w, h] = [this.canvas.clientWidth || 4, this.canvas.clientHeight || 3];
    const lines = Math.max(LINES, Math.min(most, Math.min(w, h) * devicePixelRatio));
    const k = lines / Math.min(w, h);
    this.w = Math.round(w * k);
    this.h = Math.round(h * k);
    this.renderer.setSize(this.w, this.h, false);
    this.main.setSize(this.w, this.h);
    this.soft.forEach((t) => t.setSize(this.w >> 2, this.h >> 2));
    camera.aspect = this.w / this.h;
    // At least this much of the scene fits sideways, even on an upright phone.
    camera.fov = Math.max(42, (Math.atan(Math.tan((across * Math.PI) / 360) / camera.aspect) * 360) / Math.PI);
    camera.updateProjectionMatrix();
  }

  private run(material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = material;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.flat, this.eye);
  }

  draw(scene: THREE.Scene, camera: THREE.Camera) {
    const [a, b] = this.soft;
    this.renderer.setRenderTarget(this.main);
    this.renderer.render(scene, camera);
    this.bright.uniforms.map.value = this.main.texture;
    this.run(this.bright, a);
    for (const wide of [1, 2.2]) {
      this.blur.uniforms.map.value = a.texture;
      this.blur.uniforms.step.value.set(wide / a.width, 0);
      this.run(this.blur, b);
      this.blur.uniforms.map.value = b.texture;
      this.blur.uniforms.step.value.set(0, wide / a.height);
      this.run(this.blur, a);
    }
    this.last.uniforms.map.value = this.main.texture;
    this.last.uniforms.haze.value = a.texture;
    this.last.uniforms.glow.value = this.glow;
    this.run(this.last, null);
  }

  /** Takes a sharper picture of one part of the view, given as shares of it: left, top, width, height. */
  snap(scene: THREE.Scene, camera: THREE.PerspectiveCamera, [x, y, w, h]: number[]) {
    // It has the whole screen's shape, with the 4 by 3 photo filling its height or width.
    const shape = this.w / this.h;
    const [wide, tall] = shape > 4 / 3 ? [4 / 3 / shape, 1] : [1, shape / (4 / 3)];
    const [vw, vh] = [w / wide, h / tall];
    camera.setViewOffset(this.w / vw, this.h / vh, ((x + w / 2 - vw / 2) * this.w) / vw, ((y + h / 2 - vh / 2) * this.h) / vh, this.w, this.h);
    this.draw(scene, camera);
    const photo = sheet(512, 384, (c) => c.drawImage(this.canvas, ((1 - wide) / 2) * this.w, ((1 - tall) / 2) * this.h, wide * this.w, tall * this.h, 0, 0, 512, 384));
    camera.clearViewOffset();
    this.draw(scene, camera);
    return photo;
  }
}
