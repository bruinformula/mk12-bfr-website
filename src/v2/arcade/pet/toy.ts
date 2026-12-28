import * as THREE from 'three';
import { bar, ball, fuse, put, scrap, sheet, shiny, texture, type At } from '../look';
import { drawLogo } from '../racer';
import type { Lcd } from './lcd';

// The toy itself: a blue plastic egg with a yellow ring round the screen, three buttons and a chain.

const BLUE = 0x2774ae;
const YELLOW = 0xffd100;
/** Half the egg's width, height and depth. */
const [A, B, D] = [1, 1.17, 0.4];
/** The edge of the egg, seen from the front. Narrower at the top. */
const edge = (t: number): [number, number] => [A * Math.sin(t) * (1 - 0.13 * Math.cos(t)), B * Math.cos(t)];
/** How far forward the front of the egg is at x, y. */
function front(x: number, y: number) {
  let [lo, hi] = [0.001, 1];
  for (let i = 0; i < 24; i++) {
    const k = (lo + hi) / 2;
    const c = y / (k * B);
    if (Math.abs(c) >= 1 || Math.abs(x) > k * edge(Math.acos(c))[0]) lo = k;
    else hi = k;
  }
  return D * Math.sqrt(Math.max(0, 1 - hi ** 3));
}
function egg() {
  const [rings, sides] = [72, 96];
  const [at, index]: [number[], number[]] = [[], []];
  for (let i = 0; i <= rings; i++) {
    const u = (i / rings) * Math.PI;
    const out = Math.sin(u) ** (2 / 3);
    for (let j = 0; j < sides; j++) {
      const [x, y] = edge((j / sides) * Math.PI * 2);
      at.push(x * out, y * out, D * Math.cos(u));
      if (i === rings) continue;
      const [a, b] = [i * sides + j, i * sides + ((j + 1) % sides)];
      index.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function rounded<T extends THREE.Path>(p: T, half: number, r: number, y: number): T {
  const [l, t] = [half, r];
  p.moveTo(-l + t, y - l);
  p.lineTo(l - t, y - l); p.quadraticCurveTo(l, y - l, l, y - l + t);
  p.lineTo(l, y + l - t); p.quadraticCurveTo(l, y + l, l - t, y + l);
  p.lineTo(-l + t, y + l); p.quadraticCurveTo(-l, y + l, -l, y + l - t);
  p.lineTo(-l, y - l + t); p.quadraticCurveTo(-l, y - l, -l + t, y - l);
  return p;
}

/** Where the screen's middle is, and half its size. */
const SCREEN = { y: 0.09, half: 0.49 };
const BUTTONS: [number, number][] = [[-0.33, -0.7], [0, -0.79], [0.33, -0.7]];
const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** The capsule comes in, shakes, then opens. Seconds from the start. */
const POP = 1.05;
export const READY = POP + 0.55;

export class Toy {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 30);
  private body = new THREE.Group();
  private halves: THREE.Object3D[] = [];
  private buttons: THREE.Object3D[] = [];
  private pressed = [0, 0, 0];
  /** Too long for the capsule, so it only shows once that's open. */
  private chain: THREE.Mesh;
  private map: THREE.CanvasTexture;
  private shine: THREE.Mesh;
  private back: THREE.CanvasTexture;
  private turn = { x: 0, y: 0 };
  /** Where it is being tilted to, -1 to 1 each way. */
  readonly lean = { x: 0, y: 0 };

  constructor(private lcd: Lcd, room: HTMLCanvasElement) {
    const { scene, body } = this;
    // The arcade behind, out of focus.
    const small = sheet(48, Math.max(8, Math.round((48 * room.height) / room.width)), (c, w, h) => c.drawImage(room, 0, 0, w, h));
    this.back = texture(384, Math.round((384 * small.height) / small.width), (c, w, h) => {
      for (let i = 0; i < 24; i++) {
        const [a, r] = [i * 2.4, Math.sqrt(i / 24) * w * 0.045];
        c.globalAlpha = 1 / (i + 1);
        c.drawImage(small, Math.cos(a) * r - w * 0.06, Math.sin(a) * r - h * 0.06, w * 1.12, h * 1.12);
      }
      c.globalAlpha = 0.35;
      c.fillStyle = '#05060d';
      c.fillRect(0, 0, w, h);
    });
    scene.background = this.back;
    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x4a4560, 1.7));
    const key = new THREE.DirectionalLight(0xffffff, 2);
    key.position.set(-5, 3.2, 3.6);
    const rim = new THREE.DirectionalLight(0x6fb8ff, 1.3);
    rim.position.set(4, 1, -1);
    scene.add(key, rim, body);

    const blue = shiny({ color: BLUE, reflectivity: 0.1, shininess: 110, specular: 0x9a9a9a });
    const yellow = shiny({ color: YELLOW, reflectivity: 0.06, shininess: 90, specular: 0x777766 });
    const steel = shiny({ color: 0xb9bec8, reflectivity: 0.5 });
    body.add(fuse([egg()], blue, false));
    // The seam where the two halves of the case meet.
    const seam = Array.from({ length: 96 }, (_, i) => { const [p, q] = [i, i + 1].map((n) => edge((n / 96) * Math.PI * 2)); return bar([p[0], p[1], 0], [q[0], q[1], 0], 0.011, 0.011, 6); });
    body.add(fuse(seam, shiny({ color: 0x174a72, reflectivity: 0 }), false));

    // The ring, the screen and the clear window over it.
    const ring = rounded(new THREE.Shape(), 0.575, 0.2, SCREEN.y);
    ring.holes.push(rounded(new THREE.Path(), SCREEN.half - 0.012, 0.05, SCREEN.y));
    body.add(fuse([put(new THREE.ExtrudeGeometry(ring, { depth: 0.24, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 5, curveSegments: 14 }), [0, 0, 0.2])], yellow, false));
    this.map = new THREE.CanvasTexture(lcd.canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 8;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.half * 2, SCREEN.half * 2), new THREE.MeshBasicMaterial({ map: this.map, color: 0xe6e6e6 }));
    glass.position.set(0, SCREEN.y, D + 0.012);
    this.shine = new THREE.Mesh(glass.geometry, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.045, depthWrite: false, map: texture(256, 256, (c, w, h) => {
      c.fillStyle = '#fff';
      c.beginPath(); c.moveTo(w * 0.42, 0); c.lineTo(w * 0.72, 0); c.lineTo(w * 0.32, h); c.lineTo(w * 0.02, h); c.fill();
      c.beginPath(); c.moveTo(w * 0.78, 0); c.lineTo(w * 0.84, 0); c.lineTo(w * 0.44, h); c.lineTo(w * 0.38, h); c.fill();
    }) }));
    this.shine.position.set(0, SCREEN.y, D + 0.02);
    body.add(glass, this.shine);

    // Our logo, printed on the curve above the screen.
    const print = new THREE.PlaneGeometry(0.34, 0.24, 12, 10).translate(0, 0.88, 0);
    const p = print.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, front(p.getX(i), p.getY(i)) + 0.006);
    print.computeVertexNormals();
    body.add(new THREE.Mesh(print, new THREE.MeshLambertMaterial({ transparent: true, map: texture(512, 362, (c, w) => drawLogo(c, 16, 14, w - 32, '#fff')) })));

    BUTTONS.forEach(([x, y]) => {
      const z = front(x, y);
      const b = fuse([ball([0, 0, 0], [0.1, 0.1, 0.075], 28)], yellow, false);
      b.position.set(x, y, z);
      body.add(b, fuse([put(new THREE.TorusGeometry(0.108, 0.016, 10, 36), [x, y, z], [Math.atan2(front(x, y + 0.05) - front(x, y - 0.05), 0.1), Math.atan2(front(x + 0.05, y) - front(x - 0.05, y), 0.1) * -1, 0])], shiny({ color: 0x174a72, reflectivity: 0 }), false));
      this.buttons.push(b);
    });

    // The loop on top, a ring through it, and the chain going up and over.
    body.add(fuse([put(new THREE.TorusGeometry(0.085, 0.032, 12, 28), [0, B + 0.05, 0])], blue, false));
    const links = Array.from({ length: 15 }, (_, i): At => [Math.sin(i * 0.23) * 0.42, B + 0.23 + i * 0.075, -0.02 - i * 0.012]);
    this.chain = fuse([put(new THREE.TorusGeometry(0.1, 0.014, 8, 28), [0, B + 0.14, 0], [0, 1.2, 0]), ...links.map((at) => ball(at, 0.032, 12)), ...links.slice(1).map((at, i) => bar(links[i], at, 0.009, 0.009, 6))], steel, false);
    body.add(this.chain);

    // The capsule it comes in: a yellow bottom and a clear top.
    const cap = (from: number, m: THREE.Material) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(1.42, 40, 16, 0, Math.PI * 2, from, Math.PI / 2), m), new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.05, 8, 48).rotateX(Math.PI / 2), m)); scene.add(g); this.halves.push(g); };
    cap(0, shiny({ color: 0xcfe6f7, transparent: true, opacity: 0.55, reflectivity: 0.3, side: THREE.DoubleSide }));
    cap(Math.PI / 2, shiny({ color: YELLOW, reflectivity: 0.1, side: THREE.DoubleSide }));
  }

  /** Call after the camera has its new shape. */
  resize() {
    const { width, height } = this.back.image as HTMLCanvasElement;
    const k = this.camera.aspect / (width / height);
    this.back.repeat.set(Math.min(1, k), Math.min(1, 1 / k));
    this.back.offset.set((1 - this.back.repeat.x) / 2, (1 - this.back.repeat.y) / 2);
  }

  press(i: number) { this.pressed[i] = 1; }

  /** Where a button is on screen, as shares of the view, and how wide it is as a share of the height. */
  button(i: number) {
    const v = this.buttons[i].getWorldPosition(new THREE.Vector3()).project(this.camera);
    return [(v.x + 1) / 2, (1 - v.y) / 2];
  }

  update(dt: number, clock: number, still: boolean) {
    this.camera.position.set(0, 0.07, 3.9);
    this.camera.lookAt(0, 0.07, 0);
    const open = still ? 1 : (clock - POP) / 0.55;
    const come = still ? 1 : ease(clock / 0.55);
    const shake = clock > 0.55 && clock < POP && !still ? Math.sin(clock * 60) * 0.07 : 0;
    this.halves.forEach((h, i) => {
      const side = i ? -1 : 1;
      const away = ease(open) * 5;
      h.visible = open < 1;
      h.scale.setScalar(0.3 + come * 0.55);
      h.position.set(shake + (away * side) / 5, (come - 1) * 2 + away * side * 0.8, 0);
      h.rotation.set(0.35, 0, shake + Math.max(0, open) * side * 0.9);
    });
    this.body.visible = come > 0.3;
    this.chain.visible = open > 0;
    const grown = open < 0 ? 0.42 : 0.42 + ease(open) * 0.58;
    this.body.scale.setScalar(grown);
    this.body.position.set(open < 0 ? shake : 0, open < 0 ? (come - 1) * 2 : 0, 0);

    const follow = 1 - Math.exp(-dt * 9);
    const sway = still ? 0 : Math.sin(clock * 0.9) * 0.025;
    const [tx, ty] = still ? [0, 0] : [this.lean.y * 0.24, this.lean.x * 0.38 + sway];
    this.turn.x += (tx - this.turn.x) * follow;
    this.turn.y += (ty - this.turn.y) * follow;
    // It unwinds half a turn as the capsule opens.
    this.body.rotation.set(this.turn.x, this.turn.y - (open < 1 ? (1 - ease(open)) * 2.6 : 0), sway * 0.6);
    (this.shine.material as THREE.MeshBasicMaterial).map!.offset.x = -this.turn.y * 0.35;
    this.pressed.forEach((v, i) => {
      this.pressed[i] = Math.max(0, v - dt * 6);
      this.buttons[i].position.z = front(...BUTTONS[i]) - Math.min(1, v * 1.5) * 0.045;
    });
    if (this.lcd.show(dt)) this.map.needsUpdate = true;
  }

  /** Hands back the graphics memory. */
  stop() {
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      const m = o.material as THREE.MeshBasicMaterial;
      m.map?.dispose();
      scrap(m);
    });
    this.back.dispose();
  }
}
