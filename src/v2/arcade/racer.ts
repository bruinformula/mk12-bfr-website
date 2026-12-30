import * as THREE from 'three';
import logo from '../bfr-logo.svg?raw';
import { buildCar, shadedGeometry, type CarPart } from '../car';
import { ball, bar, box, fuse, put, sheet, shiny, speckle, texture, type Draw } from './look';

// The race car: the same model as the rest of the site, painted like the photo at the top of the main page.

/** Our logo, in the color `ink`, `w` wide with its top left corner at x, y. */
export function drawLogo(c: CanvasRenderingContext2D, x: number, y: number, w: number, ink: string) {
  const paths = [...logo.matchAll(/<path([^>]*)\sd="([^"]+)"\/>/g)].filter((m) => !m[2].startsWith('M-12'));
  c.save();
  c.translate(x, y);
  c.scale(w / 151, w / 151);
  c.fillStyle = c.strokeStyle = ink;
  c.lineWidth = 5.1;
  for (const [, how, d] of paths) {
    const p = new Path2D(d);
    if (how.includes('fill="none"')) c.stroke(p);
    else c.fill(p, 'evenodd');
  }
  c.restore();
}

/** The part of the car the paint covers: from the tail to the nose, and from the ground up. In metres. */
const PAINT = { x0: -0.6, x1: 1.45, y0: 0.04, y1: 0.64 };
const px = (x: number, w: number) => ((x - PAINT.x0) / (PAINT.x1 - PAINT.x0)) * w;
const py = (y: number, h: number) => (1 - (y - PAINT.y0) / (PAINT.y1 - PAINT.y0)) * h;

interface Livery { main: string; low: string; stripe: string; number: string }
const OURS: Livery = { main: '#4db4e4', low: '#0d1f3d', stripe: '#ffd100', number: '66' };
/** Other teams' cars. Made up, and in the way. */
const RIVALS: Livery[] = [
  { main: '#d8392c', low: '#2b0b0b', stripe: '#f4f1e8', number: '13' },
  { main: '#2f9e57', low: '#0c2a18', stripe: '#f4f1e8', number: '7' },
  { main: '#f0ede4', low: '#3a3a42', stripe: '#d8392c', number: '40' },
];

/** One side of the body, nose to the right. `flip` draws it for the other side, so the words still read. */
const side = (l: Livery, flip: boolean): Draw => (c, w, h) => {
  c.save();
  if (flip) { c.translate(w, 0); c.scale(-1, 1); }
  c.fillStyle = l.main;
  c.fillRect(0, 0, w, h);
  // The dark belly, with the stripe sweeping along its edge.
  const edge = (lift: number) => {
    c.beginPath();
    c.moveTo(-10, py(0.2 + lift, h));
    c.bezierCurveTo(px(0.2, w), py(0.16 + lift, h), px(0.45, w), py(0.36 + lift, h), px(0.8, w), py(0.29 + lift, h));
    c.bezierCurveTo(px(1.05, w), py(0.23 + lift, h), px(1.2, w), py(0.18 + lift, h), px(1.36, w), py(0.1 + lift, h));
    c.lineTo(w + 10, h + 10);
    c.lineTo(-10, h + 10);
    c.closePath();
    c.fill();
  };
  c.fillStyle = l.stripe;
  edge(0);
  c.fillStyle = l.low;
  edge(-0.03);
  c.fillStyle = l.stripe;
  for (let i = 0; i < 3; i++) c.fillRect(px(-0.5, w), py(0.13 - i * 0.02, h), px(0.05, w) - px(-0.5, w), h * 0.012);
  // Sparkle in the dark paint.
  for (let i = 0; i < 500; i++) {
    c.fillStyle = `rgb(150 200 255 / ${Math.random() * 0.3})`;
    c.fillRect(Math.random() * w, py(0.2 * Math.random(), h), 2, 2);
  }
  // Panel lines.
  c.strokeStyle = 'rgb(0 0 0 / 0.35)';
  c.lineWidth = 2;
  for (const x of [0.2, 0.62]) { c.beginPath(); c.moveTo(px(x, w), 0); c.lineTo(px(x - 0.02, w), h); c.stroke(); }
  c.restore();

  // Words, the right way round on both sides.
  const at = (x: number) => (flip ? w - px(x, w) : px(x, w));
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.font = `italic 900 ${h * 0.29}px "Arial Black", Arial, sans-serif`;
  c.lineWidth = h * 0.035;
  c.strokeStyle = '#ff9a2e';
  c.strokeText(l.number, at(0.36), py(0.455, h));
  c.fillStyle = '#12161f';
  c.fillText(l.number, at(0.36), py(0.455, h));
  if (l !== OURS) return;
  c.fillStyle = '#12161f';
  c.font = `italic 700 ${h * 0.17}px "Snell Roundhand", "Brush Script MT", cursive`;
  c.fillText('Ucla', at(0.82), py(0.37, h));
  drawLogo(c, at(-0.2) - w * 0.06, py(0.36, h), w * 0.12, '#fff');
};

/** The rear wing's end plates: gold palms on slate, nose to the right. */
const palms = (l: Livery): Draw => (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#16243a');
  g.addColorStop(1, l === OURS ? '#4c6f8f' : l.low);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  speckle(c, w, h, 500, 2, 0.12, 0.2);
  if (l !== OURS) {
    c.fillStyle = l.stripe;
    c.font = `italic 900 ${h * 0.5}px "Arial Black", Arial, sans-serif`;
    c.textAlign = 'center';
    c.fillText(l.number, w / 2, h * 0.68);
    return;
  }
  c.lineCap = 'round';
  for (const [x, y, r, foot] of [[0.45, 0.3, 0.15, 0.8], [0.72, 0.38, 0.11, 0.98], [0.5, 0.66, 0.1, 0.66]]) {
    const [cx, cy] = [x * w, y * h];
    c.strokeStyle = '#d59a2b';
    c.lineWidth = w * 0.022;
    c.beginPath();
    c.moveTo(cx, cy);
    c.quadraticCurveTo(cx + w * 0.05, h * 0.75, foot * w, h);
    c.stroke();
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI * 1.12 + (i / 10) * Math.PI * 1.24;
      const [ex, ey] = [cx + Math.cos(a) * r * w, cy + Math.sin(a) * r * w * 0.75 + r * w * 0.42];
      c.strokeStyle = i % 2 ? '#f0b83c' : '#b57d1c';
      c.lineWidth = w * 0.02;
      c.beginPath();
      c.moveTo(cx, cy);
      c.quadraticCurveTo(cx + Math.cos(a) * r * w * 0.6, cy + Math.sin(a) * r * w - r * w * 0.2, ex, ey);
      c.stroke();
    }
  }
  drawLogo(c, w * 0.06, h * 0.14, w * 0.24, '#e9f2fa');
};

const atlas = (l: Livery) => {
  const map = texture(1024, 1024, (c) => {
    c.drawImage(sheet(1024, 300, side(l, false)), 0, 0);
    c.drawImage(sheet(1024, 300, side(l, true)), 0, 300);
    c.drawImage(sheet(420, 420, palms(l)), 0, 602);
    c.drawImage(sheet(420, 420, palms(l)), 512, 602);
  });
  return map;
};

const clamp = (v: number) => Math.min(0.998, Math.max(0.002, v));
/** Lays the picture over the body from each side, like a sticker. */
function wrap(g: THREE.BufferGeometry, plate: boolean) {
  const p = g.getAttribute('position');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const near = p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2) >= 0;
    for (let j = i; j < i + 3; j++) {
      const [x, y] = [p.getX(j), p.getY(j)];
      let [u, v] = plate ? [clamp((x + 1.27) / 0.6), clamp((y - 0.64) / 0.53)] : [clamp((x - PAINT.x0) / (PAINT.x1 - PAINT.x0)), clamp((y - PAINT.y0) / (PAINT.y1 - PAINT.y0))];
      if (!near) u = 1 - u;
      if (plate) { u = ((near ? 0 : 512) + u * 420) / 1024; v = (2 + v * 420) / 1024; }
      else { u = clamp(u); v = ((near ? 724 : 424) + v * 300) / 1024; }
      uv.set([u, v], j * 2);
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Everything but the paint is the same on every car, so it's only built once. */
interface Shapes { paint: THREE.BufferGeometry[]; carbon: THREE.BufferGeometry[]; steel: THREE.BufferGeometry[]; frame: THREE.BufferGeometry[]; dark: THREE.BufferGeometry[]; tire: THREE.BufferGeometry[]; rim: THREE.BufferGeometry[] }
let shapes: Shapes | null = null;
const HUB = 0.205;
function carShapes(): Shapes {
  if (shapes) return shapes;
  const s: Shapes = { paint: [], carbon: [], steel: [], frame: [], dark: [], tire: [], rim: [] };
  const inside = (p: CarPart) => ['pedal', 'pedal tray', 'steering rack', 'steering column'].includes(p.name);
  for (const p of buildCar()) {
    if (inside(p)) continue;
    const g = shadedGeometry(p);
    if (p.group.startsWith('wheel') && ['tyre', 'rim', 'hub', 'spoke'].includes(p.name)) {
      // One wheel is enough. It gets used four times.
      if (p.group !== 'wheelFL') continue;
      g.translate(-0.8, -HUB, -0.57);
      (p.name === 'tyre' ? s.tire : s.rim).push(g);
    } else if (p.kind === 'body') s.paint.push(wrap(g, false));
    else if (p.name === 'rear endplate') s.paint.push(wrap(g, true));
    else if (p.kind === 'wing') s.carbon.push(g);
    else if (p.kind === 'frame') s.frame.push(g);
    else if (['seat', 'headrest', 'steering wheel', 'accumulator', 'accumulator lid'].includes(p.name)) s.dark.push(g);
    else s.steel.push(g);
  }
  return (shapes = s);
}

const carbon = () => texture(64, 64, (c) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    c.fillStyle = (x + y) % 2 ? '#1a1b20' : '#26282f';
    c.fillRect(x * 8, y * 8, 8, 8);
  }
}, [6, 6]);
/** A flat pattern over any shape, from above and the side. */
function drape(g: THREE.BufferGeometry, k: number) {
  const p = g.getAttribute('position');
  g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) * k + p.getY(i) * k, p.getZ(i) * k]).flat(), 2));
  return g;
}

export interface Racer { group: THREE.Group; body: THREE.Group; wheels: THREE.Object3D[]; ours: boolean }
let kit: Record<'carbon' | 'steel' | 'frame' | 'dark' | 'tire' | 'rim' | 'suit' | 'belt' | 'helmet' | 'visor', THREE.Material> | null = null;
let base: { [k in 'carbon' | 'steel' | 'frame' | 'dark' | 'tire' | 'rim' | 'driver' | 'belt' | 'helmet' | 'visor']: THREE.Mesh } | null = null;

function parts() {
  if (base) return base;
  const s = carShapes();
  kit = {
    carbon: shiny({ map: carbon(), reflectivity: 0.12 }),
    steel: shiny({ color: 0xa9aeb8, reflectivity: 0.35 }),
    frame: shiny({ color: 0x1b2b4d, reflectivity: 0.15 }),
    dark: shiny({ color: 0x1d1e24, reflectivity: 0.06 }),
    tire: new THREE.MeshPhongMaterial({ color: 0x24252a, shininess: 12, specular: 0x333333 }),
    rim: shiny({ color: 0x8d929c, reflectivity: 0.3, side: THREE.DoubleSide }),
    suit: new THREE.MeshPhongMaterial({ color: 0x223f8f, shininess: 8 }),
    belt: new THREE.MeshPhongMaterial({ color: 0xe6b93a, shininess: 8 }),
    helmet: shiny({ color: 0x17181c, reflectivity: 0.14 }),
    visor: shiny({ color: 0x4a5cff, reflectivity: 0.6, specular: 0xffffff }),
  };
  // The driver: helmet, shoulders, and both arms on the wheel.
  const driver = [ball([-0.3, 0.52, 0], [0.13, 0.17, 0.2]), ball([-0.24, 0.38, 0], [0.16, 0.18, 0.17])];
  const belts: THREE.BufferGeometry[] = [];
  for (const z of [1, -1]) {
    driver.push(ball([-0.28, 0.6, z * 0.15], 0.07, 12), bar([-0.28, 0.6, z * 0.16], [-0.1, 0.5, z * 0.2], 0.052, 0.045), ball([-0.1, 0.5, z * 0.2], 0.046, 10), bar([-0.1, 0.5, z * 0.2], [0.06, 0.575, z * 0.11], 0.044, 0.035));
    belts.push(box([0.016, 0.22, 0.035], [-0.165, 0.54, z * 0.06], [0, 0, 0.42]));
  }
  const gloves = [1, -1].map((z) => ball([0.075, 0.585, z * 0.11], 0.038, 10));
  const helmet = [ball([-0.27, 0.8, 0], [0.145, 0.14, 0.12], 24), ball([-0.2, 0.735, 0], [0.105, 0.07, 0.095], 18), box([0.1, 0.02, 0.08], [-0.34, 0.915, 0], [0, 0, 0.35])];
  const visor = put(new THREE.SphereGeometry(1, 24, 10, -0.95, 1.9, 1.2, 0.6), [-0.265, 0.8, 0], [0, 0, 0], [0.15, 0.145, 0.127]);
  // `SphereGeometry` starts at -x, so turn it to look ahead.
  visor.translate(0.265, 0, 0).rotateY(Math.PI).translate(-0.265, 0, 0);
  base = {
    carbon: fuse(s.carbon.map((g) => drape(g, 3)), kit.carbon),
    steel: fuse(s.steel, kit.steel),
    frame: fuse(s.frame, kit.frame),
    dark: fuse([...s.dark, ...gloves], kit.dark),
    tire: fuse(s.tire, kit.tire),
    rim: fuse(s.rim, kit.rim),
    driver: fuse(driver, kit.suit),
    belt: fuse(belts, kit.belt),
    helmet: fuse(helmet, kit.helmet),
    visor: fuse([visor], kit.visor),
  };
  return base;
}

/** The car, about 2.8 metres long, nose towards +x, standing on y = 0. Leave out `rival` for ours. */
export function racer(rival?: number): Racer {
  const b = parts();
  const livery = rival === undefined ? OURS : RIVALS[rival % RIVALS.length];
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const paint = fuse(carShapes().paint.map((g) => g.clone()), shiny({ map: atlas(livery), reflectivity: 0.17, shininess: 90, specular: 0x999999, side: THREE.DoubleSide }));
  body.add(paint, ...(['carbon', 'steel', 'frame', 'dark', 'driver', 'belt', 'helmet', 'visor'] as const).map((k) => b[k].clone()));
  const wheels = [[0.8, 1], [0.8, -1], [-0.75, 1], [-0.75, -1]].map(([x, s]) => {
    const wheel = new THREE.Group();
    const spin = new THREE.Group().add(b.tire.clone(), b.rim.clone());
    wheel.add(spin);
    wheel.position.set(x, HUB, s * 0.57);
    if (s < 0) wheel.rotation.y = Math.PI;
    group.add(wheel);
    return spin;
  });
  return { group, body, wheels, ours: rival === undefined };
}

/** Turns the wheels as the car rolls forward by `d` metres. */
export function roll(car: Racer, d: number) {
  car.wheels.forEach((w, i) => { w.rotation.z += ((i % 2 ? 1 : -1) * d) / HUB; });
}
