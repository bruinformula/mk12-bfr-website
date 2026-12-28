import * as THREE from 'three';
import { ball, bar, box, fuse, matte, put, reflect, speckle, texture, type At } from './look';
import { drawLogo } from './racer';

// Where Photo Finish happens: a parking lot course beside a brick campus, with a crowd, pit tents and palms.

type Piece = [THREE.BufferGeometry, number];
/** One mesh from many shapes, each with its own color. */
function tinted(pieces: Piece[], material: THREE.Material = new THREE.MeshLambertMaterial({ vertexColors: true })) {
  const mesh = fuse(pieces.map(([g]) => g), material);
  const colors = new Float32Array(mesh.geometry.getAttribute('position').count * 3);
  const c = new THREE.Color();
  let at = 0;
  for (const [g, color] of pieces) {
    c.setHex(color);
    const n = g.index ? g.index.count : g.getAttribute('position').count;
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], (at + i) * 3);
    at += n;
  }
  mesh.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return mesh;
}

/* ---------- Times of day ---------- */
export type Hour = 'day' | 'sunset' | 'night';
interface Light { top: string; mid: string; low: string; cloud: string; haze: number; sun: number; power: number; from: At; sky: number; ground: number; fill: number; glow: number; leaf: number }
const HOURS: Record<Hour, Light> = {
  day: { top: '#2c68b4', mid: '#7fb2de', low: '#dbe9ee', cloud: '255 255 255', haze: 0xc9dbe4, sun: 0xfff1d6, power: 2.9, from: [-7, 10, 6], sky: 0xcfe4ff, ground: 0x77705f, fill: 1.5, glow: 0.4, leaf: 0xe6e6dc },
  sunset: { top: '#3c5c9c', mid: '#e79a6a', low: '#ffdca0', cloud: '255 190 140', haze: 0xf0bd8a, sun: 0xffb46a, power: 3.4, from: [-10, 5, 5], sky: 0xc6b4e0, ground: 0x7a5a44, fill: 1.35, glow: 0.65, leaf: 0xd8a27c },
  night: { top: '#040715', mid: '#101b3c', low: '#33406a', cloud: '90 105 160', haze: 0x1c2747, sun: 0xdfe9ff, power: 2.7, from: [4, 11, 4], sky: 0x5a70b8, ground: 0x22263a, fill: 1.15, glow: 0.9, leaf: 0x3e4a70 },
};
const skies = new Map<Hour, THREE.Texture>();
function skyFor(hour: Hour) {
  let map = skies.get(hour);
  if (map) return map;
  const l = HOURS[hour];
  map = texture(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h / 2);
    g.addColorStop(0, l.top);
    g.addColorStop(0.72, l.mid);
    g.addColorStop(1, l.low);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h / 2 + 1);
    c.fillStyle = '#4b4c50';
    c.fillRect(0, h / 2, w, h / 2);
    if (hour === 'night') for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgb(255 255 255 / ${Math.random() * 0.8})`;
      c.fillRect(Math.random() * w, Math.random() * h * 0.4, 1.3, 1.3);
    }
    // Clouds, each a pile of soft dots, flat underneath.
    c.save();
    c.beginPath();
    c.rect(0, 0, w, h / 2);
    c.clip();
    for (let i = 0; i < 26; i++) {
      const [x, y, s] = [Math.random() * w, h * (0.2 + Math.random() * 0.24), 14 + Math.random() * 26];
      for (let k = 0; k < 24; k++) {
        const [dx, dy, r] = [(Math.random() - 0.5) * s * 5, -Math.random() * Math.random() * s * 0.8, s * (0.3 + Math.random() * 0.5)];
        const dot = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        dot.addColorStop(0, `rgb(${l.cloud} / 0.2)`);
        dot.addColorStop(1, `rgb(${l.cloud} / 0)`);
        c.fillStyle = dot;
        c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
    c.restore();
  });
  map.mapping = THREE.EquirectangularReflectionMapping;
  skies.set(hour, map);
  return map;
}

/* ---------- Things ---------- */
const SKIN = [0xe0b08a, 0xc68d62, 0x9a6844, 0x6a4530];
const HAIR = [0x1c1512, 0x3a2618, 0x6b4a2a, 0x15151a];
const SHIRT = [0x2774ae, 0x2774ae, 0xffd100, 0xf1eee6, 0x1b2b4d, 0x8bb8e8];
const pick = <T>(all: T[]) => all[Math.floor(Math.random() * all.length)];

/** Someone in the crowd, facing +z. */
function person([x, y, z]: At, sit: boolean): Piece[] {
  const [skin, shirt, hair, legs] = [pick(SKIN), pick(SHIRT), pick(HAIR), pick([0x2b3550, 0x3b3b42, 0xb8a888, 0x1d2333])];
  const lift = sit ? 0.45 : 0.86;
  const p = (dx: number, dy: number, dz: number): At => [x + dx, y + dy, z + dz];
  const out: Piece[] = [
    [put(new THREE.CapsuleGeometry(0.17, 0.32, 3, 9), p(0, lift + 0.3, 0), [0, 0, 0], [1.1, 1, 0.75]), shirt],
    [ball(p(0, lift + 0.79, 0.01), [0.105, 0.13, 0.115], 10), skin],
    [ball(p(0, lift + 0.83, -0.025), [0.115, 0.12, 0.115], 10), hair],
  ];
  const up = Math.random() < 0.3;
  for (const s of [-1, 1]) {
    const hand = up ? p(s * 0.3, lift + 1.0, 0.05) : p(s * 0.2, lift + 0.14, 0.18);
    const elbow = up ? p(s * 0.34, lift + 0.62, 0) : p(s * 0.27, lift + 0.22, 0);
    out.push([bar(p(s * 0.18, lift + 0.5, 0), elbow, 0.055, 0.048, 6), shirt], [bar(elbow, hand, 0.045, 0.035, 6), skin]);
    if (sit) out.push([bar(p(s * 0.09, lift, 0), p(s * 0.1, lift, 0.4), 0.075, 0.06, 6), legs], [bar(p(s * 0.1, lift, 0.4), p(s * 0.1, 0.03, 0.42), 0.06, 0.05, 6), legs]);
    else out.push([bar(p(s * 0.09, lift, 0), p(s * 0.11, 0.05, 0), 0.08, 0.055, 6), legs], [ball(p(s * 0.11, 0.05, 0.05), [0.06, 0.05, 0.12], 8), 0xe8e6e0]);
  }
  return out;
}

const RUBBER = [[0.17, -0.1], [0.24, -0.115], [0.29, -0.1], [0.31, -0.06], [0.31, 0.06], [0.29, 0.1], [0.24, 0.115], [0.17, 0.1], [0.17, -0.1]].map(([r, y]) => new THREE.Vector2(r, y));
/** Tires in a pile, `high` of them. Some are painted. */
export function tires(high: number, seed = 0): THREE.Mesh {
  return tinted(Array.from({ length: high }, (_, i): Piece => [
    put(new THREE.LatheGeometry(RUBBER, 18), [Math.sin(i * 7 + seed) * 0.025, 0.115 + i * 0.225, Math.cos(i * 5 + seed) * 0.025]),
    (i + seed) % 4 === 1 ? 0xdedbd2 : (i + seed) % 4 === 3 ? 0x2a6fa8 : 0x26272c,
  ]), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 14, specular: 0x2c2c2c }));
}
export function cone() {
  const g = new THREE.Group();
  g.add(tinted([
    [box([0.36, 0.035, 0.36], [0, 0.02, 0]), 0xe85a14],
    [put(new THREE.CylinderGeometry(0.098, 0.135, 0.15, 14), [0, 0.11, 0]), 0xff6a1c],
    [put(new THREE.CylinderGeometry(0.066, 0.098, 0.13, 14), [0, 0.25, 0]), 0xf6f4ee],
    [put(new THREE.CylinderGeometry(0.028, 0.066, 0.16, 14), [0, 0.395, 0]), 0xff6a1c],
  ]));
  return g;
}
/** A jump, rising along +x and ending at x = 0. */
export function ramp() {
  const shape = new THREE.Shape([new THREE.Vector2(-2.4, 0), new THREE.Vector2(0, 0), new THREE.Vector2(0, 0.6)]);
  const wood = texture(128, 128, (c, w, h) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#b98d57' : '#a97c48'; c.fillRect(i * 16, 0, 15, h); }
    speckle(c, w, h, 500, 3, 0.08, 0.15);
  }, [1, 1]);
  const g = new THREE.Group();
  g.add(fuse([put(new THREE.ExtrudeGeometry(shape, { depth: 1.9, bevelEnabled: false }), [0, 0, -0.95])], new THREE.MeshLambertMaterial({ map: wood })));
  return g;
}

const frond = () => texture(128, 256, (c, w, h) => {
  c.strokeStyle = '#6f8a3e';
  c.lineWidth = 4;
  c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, 6); c.stroke();
  for (let y = 10; y < h - 8; y += 5) for (const s of [-1, 1]) {
    const reach = Math.sin((y / h) * Math.PI * 0.8 + 0.25) * w * 0.47;
    c.strokeStyle = pick(['#3f6a2a', '#547f35', '#6b9343', '#38602a']);
    c.lineWidth = 3.4;
    c.beginPath(); c.moveTo(w / 2, y); c.lineTo(w / 2 + s * reach, y - 4 - reach * 0.55); c.stroke();
  }
});
const leaves = () => texture(256, 256, (c, w, h) => {
  c.fillStyle = '#4a3a2a';
  c.fillRect(w / 2 - 6, h * 0.6, 12, h * 0.4);
  for (let i = 0; i < 1500; i++) {
    const [a, r] = [Math.random() * Math.PI * 2, Math.sqrt(Math.random())];
    const [x, y] = [w / 2 + Math.cos(a) * r * w * 0.44, h * 0.4 + Math.sin(a) * r * h * 0.36];
    // Lit from above.
    const l = 22 + (1 - y / (h * 0.8)) * 26 + Math.random() * 8;
    c.fillStyle = `hsl(${88 + Math.random() * 20} 38% ${l}%)`;
    c.beginPath(); c.arc(x, y, 3 + Math.random() * 6, 0, 7); c.fill();
  }
});

/** A brick front with arched windows, `n` across. */
const bricks = (n: number) => texture(1024, 256, (c, w, h) => {
  c.fillStyle = '#a5604a';
  c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 5) for (let x = (y / 5) % 2 ? -6 : 0; x < w; x += 12) {
    c.fillStyle = `hsl(${12 + Math.random() * 8} ${36 + Math.random() * 10}% ${40 + Math.random() * 12}%)`;
    c.fillRect(x, y, 11, 4);
  }
  c.fillStyle = '#d9cbb2';
  c.fillRect(0, 0, w, 14);
  c.fillRect(0, h * 0.44, w, 8);
  c.fillRect(0, h - 12, w, 12);
  const step = w / n;
  for (let i = 0; i < n; i++) for (const [y, tall] of [[h * 0.12, h * 0.26], [h * 0.55, h * 0.4]]) {
    const [x, ww] = [i * step + step * 0.25, step * 0.5];
    const arch = (grow: number) => {
      c.beginPath();
      c.moveTo(x - grow, y + tall);
      c.lineTo(x - grow, y + ww / 2);
      c.arc(x + ww / 2, y + ww / 2, ww / 2 + grow, Math.PI, 0);
      c.lineTo(x + ww + grow, y + tall);
      c.closePath();
      c.fill();
    };
    c.fillStyle = '#dfd2ba';
    arch(4);
    c.fillStyle = Math.random() < 0.25 ? '#e8c987' : '#39485a';
    arch(0);
    c.fillStyle = 'rgb(223 210 186 / 0.9)';
    c.fillRect(x + ww / 2 - 1, y, 2, tall);
    c.fillRect(x, y + tall * 0.55, ww, 2);
  }
});
const board = (text: string, back: string, ink: string) => texture(512, 64, (c, w, h) => {
  c.fillStyle = back;
  c.fillRect(0, 0, w, h);
  drawLogo(c, 14, 9, 68, ink);
  c.fillStyle = ink;
  c.font = 'italic 800 32px "Arial Black", Arial, sans-serif';
  c.textBaseline = 'middle';
  c.fillText(text, 100, h / 2 + 2, w - 116);
});

/* ---------- Smoke ---------- */
export class Puffs {
  readonly group = new THREE.Group();
  private all: { sprite: THREE.Sprite; speed: THREE.Vector3; age: number; life: number; size: number }[] = [];
  private next = 0;
  constructor(count = 70) {
    const map = texture(64, 64, (c, w) => {
      const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      g.addColorStop(0, 'rgb(255 255 255 / 0.9)');
      g.addColorStop(0.5, 'rgb(255 255 255 / 0.35)');
      g.addColorStop(1, 'rgb(255 255 255 / 0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
    });
    for (let i = 0; i < count; i++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 }));
      sprite.visible = false;
      this.group.add(sprite);
      this.all.push({ sprite, speed: new THREE.Vector3(), age: 1, life: 1, size: 1 });
    }
  }
  puff(at: THREE.Vector3, size: number, color: number, life = 0.9) {
    const p = this.all[this.next++ % this.all.length];
    p.sprite.position.copy(at);
    p.sprite.material.color.setHex(color);
    p.sprite.material.rotation = Math.random() * 6;
    p.speed.set((Math.random() - 0.5) * 1.6, 0.5 + Math.random() * 0.8, (Math.random() - 0.5) * 1.6);
    Object.assign(p, { age: 0, life, size });
    p.sprite.visible = true;
  }
  update(dt: number) {
    for (const p of this.all) {
      if (!p.sprite.visible) continue;
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) { p.sprite.visible = false; continue; }
      p.sprite.position.addScaledVector(p.speed, dt);
      p.sprite.scale.setScalar(p.size * (0.4 + k * 1.6));
      p.sprite.material.opacity = (1 - k) * 0.55;
    }
  }
}

/* ---------- The whole place ---------- */
export class Place {
  private sun = new THREE.DirectionalLight(0xffffff, 1);
  private fill = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  private lamps = new THREE.Group();
  private crowd: THREE.Mesh[] = [];
  private clock = 0;
  /** Flat pictures of leaves. Lighting them would turn the ones facing away black, so each hour tints them instead. */
  private leaves = [new THREE.MeshBasicMaterial({ map: leaves(), alphaTest: 0.5, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ map: frond(), alphaTest: 0.4, side: THREE.DoubleSide })];
  /** How strong the glow should be right now. */
  glow = 0.5;

  constructor(private scene: THREE.Scene) {
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1024);
    Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 10, bottom: -10, near: 1, far: 45 });
    sun.shadow.normalBias = 0.03;
    sun.shadow.bias = -0.0006;
    sun.target.position.set(0, 0, -9);
    scene.add(sun, sun.target, this.fill);
    this.ground();
    this.far();
    this.sides();
    // The near wall of tires. Low enough to see over.
    for (let i = 0; i < 34; i++) {
      const t = tires(2, i);
      t.position.set(-10.6 + i * 0.645, 0, -4.9 + Math.sin(i * 3) * 0.04);
      scene.add(t);
    }
  }

  private flat(w: number, d: number, at: At, material: THREE.Material) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), material);
    m.position.set(...at);
    m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }
  private ground() {
    const grass = texture(256, 256, (c, w, h) => { c.fillStyle = '#7d8449'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { c.fillStyle = pick(['#6a7440', '#8d9152', '#a49a5c', '#5e6a39']); c.fillRect(Math.random() * w, Math.random() * h, 1.5, 4); } }, [60, 60]);
    this.flat(400, 300, [0, -0.04, -60], new THREE.MeshLambertMaterial({ map: grass }));
    const tar = texture(512, 512, (c, w, h) => {
      c.fillStyle = '#6d6e72';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        const [x, y, r] = [Math.random() * w, Math.random() * h, 40 + Math.random() * 70];
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgb(${Math.random() < 0.5 ? '30 30 34' : '150 150 150'} / 0.16)`);
        g.addColorStop(1, 'rgb(90 90 94 / 0)');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      speckle(c, w, h, 22000, 1.8, 0.16, 0.24);
      c.strokeStyle = 'rgb(20 20 22 / 0.6)';
      for (let i = 0; i < 7; i++) {
        let [x, y] = [Math.random() * w, Math.random() * h];
        c.lineWidth = 1 + Math.random() * 1.6;
        c.beginPath();
        c.moveTo(x, y);
        for (let k = 0; k < 14; k++) c.lineTo((x += (Math.random() - 0.4) * 34), (y += (Math.random() - 0.5) * 30));
        c.stroke();
      }
    }, [14, 9]);
    this.flat(110, 62, [0, -0.02, -29], new THREE.MeshLambertMaterial({ map: tar }));
    // Faded parking lines, and black marks from everyone who came before.
    const lines = texture(1024, 256, (c, w, h) => {
      c.fillStyle = 'rgb(240 236 220 / 0.55)';
      for (let i = 0; i < 14; i++) c.fillRect(20 + i * 74, 0, 5, h * 0.42);
      c.fillRect(20, h * 0.42, w - 40, 5);
      c.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 2600; i++) c.fillRect(Math.random() * w, Math.random() * h, Math.random() * 5, Math.random() * 5);
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = 'rgb(18 18 20 / 0.3)';
      c.lineWidth = 7;
      for (let i = 0; i < 7; i++) {
        const [x, y, bend] = [Math.random() * w, h * (0.45 + Math.random() * 0.45), (Math.random() - 0.5) * 120];
        for (const d of [0, 17]) { c.beginPath(); c.moveTo(x, y + d); c.quadraticCurveTo(x + 180, y + d + bend * 0.2, x + 330, y + d + bend); c.stroke(); }
      }
    });
    const paint = new THREE.MeshLambertMaterial({ map: lines, transparent: true, depthWrite: false });
    this.flat(44, 11, [0, -0.012, -11.5], paint);
    this.flat(44, 11, [6, -0.012, -36], paint);
    const dirt = texture(256, 256, (c, w, h) => { c.fillStyle = '#8f8468'; c.fillRect(0, 0, w, h); speckle(c, w, h, 9000, 2.4, 0.2, 0.28); }, [30, 4]);
    this.flat(60, 9, [0, 0, 0], new THREE.MeshLambertMaterial({ map: dirt }));
  }
  private far() {
    const { scene } = this;
    // Hills, bluer the farther away.
    for (const [z, tall, color, seed] of [[-128, 24, 0x7f93a6, 1], [-104, 14, 0x74805f, 5]]) {
      const g = new THREE.PlaneGeometry(420, 1, 90, 1);
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        p.setY(i, p.getY(i) < 0 ? -2 : tall * (0.55 + 0.25 * Math.sin(x * 0.03 + seed) + 0.14 * Math.sin(x * 0.083 + seed * 3) + 0.05 * Math.sin(x * 0.31)));
      }
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.15 }));
      m.position.z = z;
      scene.add(m);
    }
    const hall = (x: number, z: number, w: number, h: number, n: number) => {
      const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, 10), [0, 1, 2, 3, 4, 5].map((i) => (i === 4 ? new THREE.MeshLambertMaterial({ map: bricks(n) }) : matte(0xa5604a))));
      walls.position.set(x, h / 2, z);
      const roof = new THREE.Shape([new THREE.Vector2(-5.8, 0), new THREE.Vector2(5.8, 0), new THREE.Vector2(0, 2.8)]);
      scene.add(walls, tinted([[put(new THREE.ExtrudeGeometry(roof, { depth: w + 1, bevelEnabled: false }), [x - w / 2 - 0.5, h, z], [0, Math.PI / 2, 0]), 0xb8573a]]));
    };
    hall(-25, -72, 34, 10, 9);
    hall(20, -76, 44, 8.5, 12);
    for (const x of [-4.5, 0.5]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(4.4, 17, 5), new THREE.MeshLambertMaterial({ map: bricks(3) }));
      tower.position.set(x, 8.5, -73);
      scene.add(tower, tinted([[put(new THREE.ConeGeometry(3.6, 3, 4), [x, 18.4, -73], [0, Math.PI / 4, 0]), 0xb8573a]]));
    }
    const cards: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 34; i++) {
      const [x, z, s] = [-62 + i * 3.8 + Math.random() * 2, -62.5 + Math.random() * 3, 6 + Math.random() * 3.5];
      for (const turn of [0.3, 1.9]) cards.push(put(new THREE.PlaneGeometry(s, s), [x, s * 0.46, z], [0, turn + i, 0]));
    }
    scene.add(fuse(cards, this.leaves[0], false));

    const trunks: Piece[] = [];
    const tops: THREE.BufferGeometry[] = [];
    for (const [x, z, h] of [[-19, -31, 6.4], [-11.5, -34, 7.6], [-29, -28, 5.8], [9, -33, 7], [15.5, -38, 8.6], [31, -31, 6.2], [36, -40, 8], [-38, -40, 8.5]]) {
      const lean = Math.sin(x) * 0.6;
      let from: At = [x, 0, z];
      for (let k = 1; k <= 5; k++) {
        const to: At = [x + lean * (k / 5) ** 2, (h * k) / 5, z];
        trunks.push([bar(from, to, 0.24 - k * 0.018, 0.225 - k * 0.018, 8), k % 2 ? 0x8a7258 : 0x7d664d]);
        from = to;
      }
      for (let k = 0; k < 15; k++) {
        const leaf = new THREE.PlaneGeometry(1.3, 3.2, 2, 5).translate(0, 1.6, 0);
        const p = leaf.getAttribute('position');
        // Each one bends down and folds along its middle.
        for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, -((y / 3.2) ** 2) * 1.7 - Math.abs(p.getX(i)) * 0.35); }
        leaf.computeVertexNormals();
        tops.push(put(leaf, from, [1.15 - (k % 3) * 0.5, (k / 15) * Math.PI * 2 * 2, 0]));
      }
    }
    scene.add(tinted(trunks), fuse(tops, this.leaves[1], false));
  }
  private sides() {
    const { scene } = this;
    // Bleachers on the left, with people on every row.
    const steel: Piece[] = [];
    const people: Piece[][] = [[], []];
    for (let row = 0; row < 5; row++) {
      const [y, z] = [0.45 + row * 0.42, -21.5 - row * 0.8];
      steel.push([box([15, 0.06, 0.36], [-20, y, z]), 0xc3c8cf], [box([15, 0.05, 0.3], [-20, y - 0.4, z + 0.42]), 0x8b9098]);
      for (let i = 0; i < 6; i++) steel.push([bar([-27.2 + i * 2.9, 0, z], [-27.2 + i * 2.9, y, z], 0.03, 0.03, 5), 0x8b9098]);
      for (let i = 0; i < 17; i++) if (Math.random() < 0.8) people[(i + row) % 2].push(...person([-27 + i * 0.86 + Math.random() * 0.2, y - 0.42, z], true));
    }
    // Pit tents on the right.
    for (const [x, color] of [[11.5, 0x2774ae], [16.2, 0xf2efe6], [20.9, 0xffd100]]) {
      const z = -25;
      for (const [dx, dz] of [[-1.9, -1.6], [1.9, -1.6], [-1.9, 1.6], [1.9, 1.6]]) steel.push([bar([x + dx, 0, z + dz], [x + dx, 2.4, z + dz], 0.04, 0.04, 6), 0xd5d8dc]);
      steel.push([put(new THREE.ConeGeometry(2.95, 1.05, 4), [x, 3.1, z], [0, Math.PI / 4, 0], [1, 1, 0.86]), color], [box([4.1, 0.3, 3.5], [x, 2.5, z]), color]);
      steel.push([box([2.6, 0.05, 0.8], [x, 0.78, z + 0.8]), 0x3a3d45], [box([0.5, 0.34, 0.4], [x - 0.8, 0.97, z + 0.8]), 0xc8372d], [box([0.36, 0.26, 0.05], [x + 0.4, 0.95, z + 0.75], [-0.25, 0, 0]), 0x1b1c21]);
      for (let i = 0; i < 3; i++) people[i % 2].push(...person([x - 1.2 + i * 1.1, 0, z + 1.7 + Math.random() * 0.6], false));
    }
    // A truck, with our name on the side.
    const lorry = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.7, 2.3), [0, 1, 2, 3, 4, 5].map((i) => (i === 4 ? new THREE.MeshLambertMaterial({ map: texture(512, 224, (c, w, h) => {
      c.fillStyle = '#f2f1ec'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#2774ae'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.8); c.quadraticCurveTo(w * 0.5, h * 0.95, w, h * 0.5); c.lineTo(w, h); c.fill();
      c.fillStyle = '#ffd100'; c.beginPath(); c.moveTo(0, h * 0.8); c.quadraticCurveTo(w * 0.5, h * 0.95, w, h * 0.5); c.lineTo(w, h * 0.44); c.quadraticCurveTo(w * 0.5, h * 0.9, 0, h * 0.75); c.fill();
      drawLogo(c, w * 0.32, h * 0.13, w * 0.36, '#14243f');
    }) }) : matte(0xe9e8e2))));
    lorry.position.set(28, 2.0, -25);
    scene.add(lorry);
    steel.push([box([1.9, 2.0, 2.2], [23.9, 1.55, -25]), 0xe9e8e2], [box([0.7, 0.8, 2.0], [22.75, 1.05, -25]), 0xe9e8e2], [box([1.0, 0.75, 2.24], [23.7, 1.95, -25]), 0x26303c]);
    for (const x of [23.4, 26.2, 30.2]) steel.push([put(new THREE.CylinderGeometry(0.48, 0.48, 2.35, 16), [x, 0.48, -25], [Math.PI / 2, 0, 0]), 0x1c1d21]);
    // Boards along both sides. The middle stays open, because cars come from there.
    const signs = [board('BRUIN FORMULA RACING', '#1d5f98', '#ffffff'), board('UCLA', '#ffd100', '#14243f'), board('MK. XII', '#f2f0e8', '#14243f')];
    for (let i = 0; i < 12; i++) {
      const x = i < 6 ? -12.6 - i * 4.15 : 9.6 + (i - 6) * 4.15;
      const sign = new THREE.Mesh(new THREE.BoxGeometry(4, 0.62, 0.08), new THREE.MeshLambertMaterial({ map: signs[i % 3] }));
      sign.position.set(x, 0.42, -17.6);
      sign.castShadow = true;
      scene.add(sign);
      if (i >= 6 || i > 3) for (let k = 0; k < 4; k++) if (Math.random() < 0.75) people[k % 2].push(...person([x - 1.5 + k + Math.random() * 0.3, 0, -18.3 - Math.random() * 0.7], false));
    }
    // Lights on poles.
    const halo = texture(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgb(255 250 230 / 1)'); g.addColorStop(0.25, 'rgb(255 240 200 / 0.4)'); g.addColorStop(1, 'rgb(255 240 200 / 0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
    for (const x of [-32, -10.6, 7.8, 33]) {
      steel.push([bar([x, 0, -20], [x, 9.5, -20], 0.11, 0.07, 8), 0x6e747d], [box([2.2, 0.14, 0.14], [x, 9.5, -20]), 0x6e747d]);
      for (const d of [-0.8, 0, 0.8]) {
        steel.push([box([0.55, 0.4, 0.25], [x + d, 9.65, -19.85], [0.5, 0, 0]), 0x3b4048]);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: new THREE.Color(1.6, 1.6, 1.6) }));
        glow.position.set(x + d, 9.6, -19.6);
        glow.scale.setScalar(3);
        this.lamps.add(glow);
      }
    }
    scene.add(tinted(steel), this.lamps);
    this.crowd = people.map((p) => tinted(p));
    scene.add(...this.crowd);
  }

  /** Changes the time of day, and how thick the fog is (0 to 1). */
  set(hour: Hour, fog: number) {
    const l = HOURS[hour];
    const sky = skyFor(hour);
    const haze = new THREE.Color(l.haze);
    this.scene.background = fog > 0.3 ? haze : sky;
    this.scene.fog = fog > 0.3 ? new THREE.Fog(haze, 5, 30 - fog * 13) : new THREE.Fog(haze, 45, 230);
    reflect(sky);
    this.sun.color.setHex(l.sun);
    this.sun.intensity = l.power * (1 - fog * 0.5);
    this.sun.position.set(l.from[0], l.from[1], l.from[2] - 9).multiplyScalar(1.4);
    this.fill.color.setHex(l.sky);
    this.fill.groundColor.setHex(l.ground);
    this.fill.intensity = l.fill;
    this.leaves.forEach((m) => m.color.setHex(l.leaf));
    this.lamps.visible = hour === 'night';
    this.glow = l.glow;
  }

  /** `excited` is how close the car is, 0 to 1. */
  update(dt: number, excited: number) {
    this.clock += dt * (1 + excited * 2);
    this.crowd.forEach((m, i) => { m.position.y = Math.max(0, Math.sin(this.clock * 6 + i * 2.4)) * (0.015 + excited * 0.13); });
  }
}

/* ---------- The bear ---------- */
/** It lives behind the tires, and thinks you're a terrible photographer. */
export function bear() {
  const g = new THREE.Group();
  const fur = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 6, map: texture(256, 256, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 7000; i++) { c.fillStyle = `rgb(60 30 10 / ${Math.random() * 0.35})`; c.fillRect(Math.random() * w, Math.random() * h, 1.4, 7); }
  }) });
  const [coat, dark, light, ink] = [0x8f5c34, 0x5a371f, 0xd9ad7c, 0x14100d];
  const head = new THREE.Group();
  const face: Piece[] = [
    [ball([0, 0, 0], [0.5, 0.45, 0.43], 26), coat],
    [ball([0.25, -0.13, 0.2], [0.23, 0.2, 0.22], 18), coat], [ball([-0.25, -0.13, 0.2], [0.23, 0.2, 0.22], 18), coat],
    [ball([0, -0.08, 0.42], [0.24, 0.17, 0.22], 20), light],
    [ball([0, 0.02, 0.62], [0.09, 0.065, 0.055], 14), ink],
  ];
  for (const s of [-1, 1]) {
    face.push([ball([s * 0.38, 0.38, -0.02], [0.17, 0.17, 0.1], 16), coat], [ball([s * 0.38, 0.38, 0.05], [0.1, 0.1, 0.06], 14), dark]);
    // Eyes squeezed shut from laughing, under raised brows.
    const lid = new THREE.TorusGeometry(0.075, 0.017, 8, 14, Math.PI);
    face.push([put(lid, [s * 0.19, 0.07, 0.395], [-0.2, s * 0.35, 0]), ink], [put(new THREE.CapsuleGeometry(0.022, 0.1, 3, 8), [s * 0.2, 0.23, 0.37], [0, 0, Math.PI / 2 + s * 0.35]), dark]);
  }
  head.add(tinted(face, fur));
  const jaw = new THREE.Group().add(tinted([[ball([0, 0, 0], [0.17, 0.1, 0.17], 18), light], [ball([0, 0.035, 0.03], [0.135, 0.085, 0.145], 16), 0x7a1c22], [ball([0, 0.05, 0.09], [0.075, 0.05, 0.09], 12), 0xd9646c]], fur));
  jaw.position.set(0, -0.22, 0.4);
  head.add(jaw);
  head.position.y = 1.18;
  const shirt = new THREE.MeshPhongMaterial({ shininess: 6, map: texture(512, 256, (c, w, h) => {
    c.fillStyle = '#2774ae'; c.fillRect(0, 0, w, h);
    speckle(c, w, h, 3000, 2, 0.06, 0.08);
    c.fillStyle = '#ffd100'; c.fillRect(0, h * 0.2, w, 9); c.fillRect(0, h * 0.9, w, 14);
    // The front of a ball is a quarter of the way along its picture, minus the half turn.
    drawLogo(c, w * 0.75 - 38, h * 0.36, 76, '#fff');
  }) });
  const body = fuse([ball([0, 0.32, 0], [0.52, 0.62, 0.4], 26)], shirt);
  const paw = new THREE.Group().add(tinted([[bar([0, -0.4, -0.1], [0, 0, 0], 0.13, 0.11, 12), coat], [ball([0, 0.03, 0.01], [0.14, 0.15, 0.12], 14), coat], [ball([0, 0.02, 0.1], [0.075, 0.07, 0.04], 10), dark]], fur));
  const rest = tinted([[ball([-0.52, 0.42, 0.12], [0.15, 0.32, 0.16], 14), coat], [ball([-0.3, 0.12, 0.42], [0.14, 0.12, 0.14], 12), coat]], fur);
  g.add(body, head, paw, rest);
  return { group: g, head, jaw, paw };
}
