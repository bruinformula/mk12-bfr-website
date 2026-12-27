import * as THREE from 'three';
import { block, paint, picture } from './psx';

// Everything is built from a handful of blocks, here in code. No outside art.

const BLUE = 0x4ea3dc;
const NAVY = 0x1c3f73;
const YELLOW = 0xffd100;
const BLACK = 0x1b1b20;
const STEEL = 0x8b8f9a;

const words = (text: string, back: string, ink: string, w = 32, h = 16) => picture(w, h, (c) => {
  c.fillStyle = back;
  c.fillRect(0, 0, w, h);
  c.fillStyle = ink;
  c.font = `italic 900 ${h - 3}px Arial, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, w / 2, h / 2 + 1, w - 2);
});

export interface Car { group: THREE.Group; wheels: THREE.Object3D[] }

/** The race car, about 3 metres long, nose towards +x. */
export function car(number = '66', main = BLUE): Car {
  const group = new THREE.Group();
  const side = words(number, `#${main.toString(16).padStart(6, '0')}`, '#111');
  const team = words('BFR', '#1c3f73', '#fff');
  const sides = (material: THREE.Material, rest: number) => [paint(rest), paint(rest), paint(rest), paint(rest), material, material];
  const add = (...m: THREE.Object3D[]) => group.add(...m);

  add(block([1.0, 0.36, 0.58], [-0.2, 0.42, 0], main));
  add(block([1.25, 0.36, 0.56], [0.92, 0.42, 0], main, [0.45, 0.4]));
  add(block([1.2, 0.05, 0.6], [0.9, 0.235, 0], YELLOW, [1, 0.45]));
  add(block([0.75, 0.3, 0.3], [-0.45, 0.36, 0.44], NAVY), block([0.75, 0.3, 0.3], [-0.45, 0.36, -0.44], NAVY));
  for (const z of [0.3, -0.3]) {
    const plate = block([0.44, 0.24, 0.02], [0.12, 0.45, z], 0);
    plate.material = sides(side, main);
    add(plate);
  }
  add(block([0.6, 0.3, 0.42], [-0.95, 0.4, 0], BLACK));
  // The driver, and the hoop behind.
  add(block([0.3, 0.2, 0.36], [-0.12, 0.66, 0], 0x24489a));
  const helmet = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), paint(0x26262c));
  helmet.position.set(-0.08, 0.86, 0);
  add(helmet, block([0.08, 0.09, 0.24], [0.07, 0.88, 0], 0x5c6cff));
  add(block([0.07, 0.62, 0.07], [-0.42, 0.85, 0.17], STEEL), block([0.07, 0.62, 0.07], [-0.42, 0.85, -0.17], STEEL), block([0.07, 0.07, 0.41], [-0.42, 1.16, 0], STEEL));
  // Wings.
  add(block([0.34, 0.05, 1.3], [1.62, 0.16, 0], BLACK), block([0.42, 0.26, 0.04], [1.6, 0.25, 0.66], main), block([0.42, 0.26, 0.04], [1.6, 0.25, -0.66], main));
  add(block([0.42, 0.05, 1.0], [-1.28, 1.0, 0], NAVY), block([0.26, 0.05, 1.0], [-1.45, 1.17, 0], YELLOW));
  add(block([0.08, 0.55, 0.06], [-1.15, 0.72, 0.18], BLACK), block([0.08, 0.55, 0.06], [-1.15, 0.72, -0.18], BLACK));
  for (const z of [0.52, -0.52]) {
    const plate = block([0.72, 0.52, 0.04], [-1.36, 1.02, z], 0);
    plate.material = sides(team, NAVY);
    add(plate);
  }
  const rubber = new THREE.CylinderGeometry(0.27, 0.27, 0.22, 9).rotateX(Math.PI / 2);
  const hub = new THREE.BoxGeometry(0.3, 0.1, 0.24);
  const wheels = [[0.95, 0.62], [0.95, -0.62], [-0.85, 0.62], [-0.85, -0.62]].map(([x, z]) => {
    const wheel = new THREE.Group();
    wheel.add(new THREE.Mesh(rubber, paint(BLACK)), new THREE.Mesh(hub, paint(STEEL)));
    wheel.position.set(x, 0.27, z);
    add(wheel, block([0.05, 0.05, 0.5], [x, 0.36, z * 0.6], STEEL));
    return wheel;
  });
  return { group, wheels };
}

const ring = new THREE.CylinderGeometry(0.36, 0.36, 0.23, 8);
const hole = new THREE.CylinderGeometry(0.18, 0.18, 0.02, 8);
/** Tires in a pile, `high` of them. */
export function tires(high: number) {
  const g = new THREE.Group();
  for (let i = 0; i < high; i++) {
    const t = new THREE.Mesh(ring, paint(i % 2 ? 0x2a2a30 : 0x1d1d22));
    t.position.set(Math.sin(i * 7) * 0.03, 0.12 + i * 0.23, Math.cos(i * 5) * 0.03);
    t.rotation.y = i;
    g.add(t);
  }
  const top = new THREE.Mesh(hole, paint(0x08080a));
  top.position.y = high * 0.23 + 0.01;
  return g.add(top);
}

const coneBody = new THREE.ConeGeometry(0.17, 0.5, 6);
export function cone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(coneBody, paint(0xff6a1a));
  body.position.y = 0.28;
  return g.add(body, block([0.4, 0.05, 0.4], [0, 0.025, 0], 0xff6a1a), block([0.2, 0.08, 0.2], [0, 0.27, 0], 0xffffff));
}

export function palm(tall: number) {
  const g = new THREE.Group();
  g.add(block([0.3, tall, 0.3], [0, tall / 2, 0], 0x6e5138));
  for (let i = 0; i < 6; i++) {
    const leaf = block([2, 0.08, 0.5], [0.95, 0, 0], 0x2f7a3a, [1, 0.1]);
    const arm = new THREE.Group().add(leaf);
    arm.position.y = tall;
    arm.rotation.set(0, (i / 6) * Math.PI * 2, -0.45, 'YXZ');
    g.add(arm);
  }
  return g;
}

/** The bear. It lives behind the tires, and thinks you're a terrible photographer. */
export function bear() {
  const g = new THREE.Group();
  const [fur, dark, light] = [0x8a5a34, 0x5d3a20, 0xd6a877];
  const head = new THREE.Group();
  head.add(block([0.95, 0.8, 0.75], [0, 0, 0], fur), block([0.5, 0.36, 0.3], [0, -0.14, 0.48], light), block([0.2, 0.13, 0.08], [0, 0.0, 0.64], 0x15100c));
  for (const s of [-1, 1]) {
    head.add(block([0.3, 0.3, 0.2], [s * 0.4, 0.48, 0], fur), block([0.16, 0.16, 0.06], [s * 0.4, 0.47, 0.1], dark));
    // Eyes squeezed shut from laughing.
    const lid = block([0.2, 0.05, 0.04], [s * 0.24, 0.13, 0.39], 0x15100c);
    lid.rotation.z = s * -0.5;
    head.add(lid);
  }
  const jaw = block([0.36, 0.16, 0.24], [0, -0.38, 0.44], 0x7c1f24);
  head.add(jaw);
  head.position.y = 1.15;
  const body = block([1.0, 1.0, 0.6], [0, 0.35, 0], 0x2774ae);
  const paw = block([0.28, 0.5, 0.28], [0.62, 0.65, 0.2], fur);
  g.add(body, head, paw);
  return { group: g, head, jaw, paw };
}
