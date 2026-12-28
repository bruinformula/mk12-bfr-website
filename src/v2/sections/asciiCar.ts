import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sharedShade, theCar, type CarPart, type PartKind } from '../car';
import { reducedMotion } from '../contract';
import { inPieces, quiet } from '../quiet';

/**
 * The 3D car, drawn live in white text characters.
 * Each frame renders the model very small, then picks the character whose shape best matches each 2x3 block of pixels.
 */
const GLYPHS = ' .,:;\'`-_~=+*/\\|()<>^"!?iltrvxzoscnuJLYTVXZCO0U#%&@$8MWB';
const FPS = 20;
const TURN_SECONDS = 24; // one full turn
const WHEEL_SPEED = 5; // radians per second
const START = 40; // degrees; also the still picture under reduced motion
const TILT = 15; // degrees above the ground
const CENTRE = new THREE.Vector3(0.08, 0.46, 0);
const WIDEST = 3.15; // metres that must fit across at any angle
const TALLEST = 1.75;
const FOV = 24;

/** How bright each kind of part is when fully lit. */
const TONE: Record<PartKind, number> = { body: 0.8, wing: 0.6, frame: 1, arm: 0.8, tyre: 0.16, mech: 1 };

const vertexShader = `
  attribute float tone;
  attribute float part;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vTone;
  varying float vPart;
  void main() {
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * normal;
    vView = -p.xyz;
    vTone = tone;
    vPart = part;
    gl_Position = projectionMatrix * p;
  }`;
// Red: brightness. Green: which part. Blue: distance.
const fragmentShader = `
  uniform float near;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vTone;
  varying float vPart;
  void main() {
    vec3 v = normalize(vView);
    vec3 n = normalize(vNormal);
    if (dot(n, v) < 0.0) n = -n;
    float key = max(0.0, dot(n, normalize(vec3(-0.55, 0.75, 0.5))));
    float fill = max(0.0, dot(n, normalize(vec3(0.7, 0.1, 0.7))));
    float rim = pow(1.0 - dot(n, v), 3.0);
    float light = vTone * (0.05 + 1.1 * key * key + 0.35 * fill) + 0.35 * rim;
    gl_FragColor = vec4(min(light, 1.0), vPart, clamp((vView.z - near) / 4.0, 0.0, 1.0), 1.0);
  }`;

const isWheel = (p: CarPart) => p.group.startsWith('wheel');

function mesh(parts: CarPart[], all: CarPart[], material: THREE.Material): THREE.Mesh {
  const geometries = parts.map((p) => {
    const shape = sharedShade(p);
    const g = new THREE.BufferGeometry();
    const n = shape.getAttribute('position').count;
    g.setAttribute('position', shape.getAttribute('position'));
    g.setAttribute('normal', shape.getAttribute('normal'));
    // Spread the ids out so neighbouring parts never share one.
    const id = (((all.indexOf(p) * 37) % 254) + 1) / 255;
    g.setAttribute('tone', new THREE.BufferAttribute(new Float32Array(n).fill(TONE[p.kind]), 1));
    g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n).fill(id), 1));
    return g;
  });
  return new THREE.Mesh(mergeGeometries(geometries), material);
}

/** Ink coverage of each character in a 2x3 grid, scaled so the heaviest is 1. */
async function measureGlyphs(font: string, charW: number, lineH: number): Promise<Float32Array> {
  const scale = 40 / lineH;
  const w = Math.round(charW * scale);
  const h = 40;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${h}px ${font}`;
  const out = new Float32Array(GLYPHS.length * 6);
  await inPieces([...GLYPHS].entries(), ([g, ch]) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillText(ch, 0, h / 2);
    const px = ctx.getImageData(0, 0, w, h).data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const cell = Math.min(2, Math.floor((y * 3) / h)) * 2 + Math.min(1, Math.floor((x * 2) / w));
        out[g * 6 + cell] += px[(y * w + x) * 4 + 3];
      }
    }
  });
  const max = Math.max(...out);
  return out.map((v) => v / max);
}

/** It takes a while to make and starts out of sight, so it's made in pieces that never hold up a scroll. */
export async function mountAsciiCar(box: HTMLElement) {
  await quiet();
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
  } catch {
    box.hidden = true;
    return;
  }
  // Asking after errors makes the page stop and wait for the graphics card.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  const pre = document.createElement('pre');
  box.append(pre);

  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, side: THREE.DoubleSide, uniforms: { near: { value: 0 } } });
  await quiet();
  const parts = theCar();
  await inPieces(parts, sharedShade);
  await quiet();
  const scene = new THREE.Scene();
  scene.add(mesh(parts.filter((p) => !isWheel(p)), parts, material));
  const wheels = ['wheelFL', 'wheelFR', 'wheelRL', 'wheelRR'].map((group) => {
    const own = parts.filter((p) => p.group === group);
    const m = mesh(own, parts, material);
    // Move the pivot to the axle so the wheel can turn.
    m.geometry.computeBoundingBox();
    const axle = m.geometry.boundingBox!.getCenter(new THREE.Vector3());
    m.geometry.translate(-axle.x, -axle.y, -axle.z);
    m.position.copy(axle);
    scene.add(m);
    return m;
  });
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  const target = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });

  let cols = 0;
  let rows = 0;
  let pixels: Uint8Array = new Uint8Array(4);
  let light: Float32Array = new Float32Array(1);
  let glyphs: Float32Array = new Float32Array(0);
  let glyphSize = '';
  let turn = 0;
  const known = new Map<number, string>();
  let time = 0;
  let timer = 0;
  let ready = false;

  /** The character closest in shape to six brightness values (0..15 each, packed into one number). */
  const match = (key: number) => {
    let best = 0;
    let bestError = Infinity;
    for (let g = 0; g < GLYPHS.length; g++) {
      let error = 0;
      for (let i = 0; i < 6; i++) {
        const d = ((key >> (i * 4)) & 15) / 15 - glyphs[g * 6 + i];
        error += d * d;
      }
      if (error < bestError) {
        bestError = error;
        best = g;
      }
    }
    return GLYPHS[best];
  };

  const draw = () => {
    if (!cols || !ready) return;
    const az = ((START + (time / TURN_SECONDS) * 360) * Math.PI) / 180;
    const el = (TILT * Math.PI) / 180;
    const tan = Math.tan((FOV * Math.PI) / 360);
    const distance = Math.max(TALLEST, WIDEST / camera.aspect) / (2 * tan) + 0.5;
    camera.position.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).multiplyScalar(distance).add(CENTRE);
    camera.lookAt(CENTRE);
    material.uniforms.near.value = distance - 2;
    wheels.forEach((w) => (w.rotation.z = -time * WHEEL_SPEED));
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    const w = cols * 2;
    const h = rows * 3;
    renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);

    // Where one part passes in front of another, brighten its edge and darken what is just behind.
    for (let k = 0; k < w * h; k++) {
      const p = k * 4;
      const part = pixels[p + 1];
      if (!part) {
        light[k] = 0;
        continue;
      }
      let value = pixels[p] / 255;
      const x = k % w;
      for (const j of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) {
        if (j < 0 || j >= w * h) continue;
        const other = pixels[j * 4 + 1];
        if (!other) value = Math.max(value, 0.85);
        else if (other !== part) {
          const step = pixels[j * 4 + 2] - pixels[p + 2];
          if (step > 2) value = Math.max(value, 0.85);
          else if (step < -2) value = 0;
        }
      }
      light[k] = value;
    }

    let text = '';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let key = 0;
        for (let i = 0; i < 6; i++) {
          // WebGL counts rows from the bottom.
          const y = h - 1 - (r * 3 + (i >> 1));
          key |= Math.round(light[y * w + c * 2 + (i & 1)] * 15) << (i * 4);
        }
        let ch = known.get(key);
        if (ch === undefined) known.set(key, (ch = match(key)));
        text += ch;
      }
      text += '\n';
    }
    pre.textContent = text;
  };

  const fit = async () => {
    const mine = ++turn;
    if (!ready) await quiet();
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || !h) return;
    const style = getComputedStyle(pre);
    const probe = document.createElement('canvas').getContext('2d')!;
    probe.font = `700 100px ${style.fontFamily}`;
    const advance = probe.measureText('0').width / 100;
    const size = parseFloat(style.fontSize);
    const wanted = `${advance} ${size}`;
    const next = wanted === glyphSize ? glyphs : await measureGlyphs(style.fontFamily, advance * size, size);
    // Another resize has come along since.
    if (mine !== turn) return;
    if (next !== glyphs) known.clear();
    glyphs = next;
    glyphSize = wanted;
    cols = Math.floor(w / (advance * size));
    rows = Math.floor(h / size);
    target.setSize(cols * 2, rows * 3);
    pixels = new Uint8Array(cols * rows * 24);
    light = new Float32Array(cols * rows * 6);
    camera.aspect = (cols * advance) / rows;
    camera.updateProjectionMatrix();
    draw();
  };

  // Made ready in the background, so the page never stops for it. Set up for the small picture, as `draw` is.
  renderer.setRenderTarget(target);
  void renderer.compileAsync(scene, camera).then(() => {
    ready = true;
    draw();
  });

  new IntersectionObserver(([entry]) => {
    window.clearInterval(timer);
    if (!entry.isIntersecting) return;
    draw();
    if (reducedMotion()) return;
    timer = window.setInterval(() => {
      time += 1 / FPS;
      draw();
    }, 1000 / FPS);
  }).observe(box);
  new ResizeObserver(() => void fit()).observe(box);
}
