import * as THREE from 'three';
import { block, paint, picture, type Screen } from './psx';

/** The arcade: a dark room with one cabinet per game. */
export class Room {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(42, 4 / 3, 0.05, 40);
  private cabinets: THREE.Group[];
  private lamps: THREE.PointLight[] = [];
  private clock = 0;
  private closer = 0;
  private entering = false;
  chosen = 0;

  constructor(private screen: Screen, games: { name: string; color: string; open: boolean }[]) {
    const { scene } = this;
    scene.background = new THREE.Color(0x07060d);
    scene.fog = new THREE.Fog(0x07060d, 5, 13);
    scene.add(new THREE.HemisphereLight(0xb9b4f0, 0x4a3468, 3.2));
    for (let x = -8; x < 8; x++) for (let z = -4; z < 7; z++) {
      const tile = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), paint((x + z) % 2 ? 0x4a3a80 : 0x241c44));
      tile.position.set(x + 0.5, 0, z + 0.5);
      scene.add(tile);
    }
    scene.add(block([16, 5, 0.2], [0, 2.5, -1.4], 0x33285a), block([16, 0.1, 0.1], [0, 2.75, -1.25], paint(0x2774ae, false)), block([16, 0.1, 0.1], [0, 2.6, -1.25], paint(0xffd100, false)));
    this.cabinets = games.map((game, i) => {
      const g = new THREE.Group();
      const body = 0x2b2b3a;
      const side = new THREE.Color(game.color).getHex();
      g.add(block([1.1, 0.95, 0.95], [0, 0.475, 0], body), block([1.1, 1.25, 0.6], [0, 1.55, -0.17], body));
      for (const s of [-1, 1]) g.add(block([0.07, 2.25, 1.0], [s * 0.57, 1.12, 0], side));
      const desk = block([1.06, 0.08, 0.5], [0, 0.98, 0.32], 0x4a4a5e);
      desk.rotation.x = 0.2;
      g.add(desk, block([0.05, 0.16, 0.05], [-0.28, 1.08, 0.33], 0x9a9aa6), block([0.1, 0.09, 0.1], [-0.28, 1.18, 0.33], 0xd23a32));
      for (let b = 0; b < 3; b++) g.add(block([0.09, 0.05, 0.09], [0.08 + b * 0.15, 1.04, 0.34], [0xffd100, 0x4ea3dc, 0xd23a32][b]));
      const text = (w: number, h: number, back: string, ink: string, lines: string[], size: number) => picture(w, h, (c) => {
        c.fillStyle = back;
        c.fillRect(0, 0, w, h);
        c.fillStyle = ink;
        c.font = `${size}px "Press Start 2P", monospace`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        lines.forEach((l, n) => c.fillText(l, w / 2, h / 2 + (n - (lines.length - 1) / 2) * size * 1.7));
      }, false);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.7), game.open
        ? text(128, 96, '#123a66', '#ffd100', ['PRESS', 'START'], 16)
        : text(128, 96, '#1c1c20', '#d8d8d8', ['OUT OF', 'ORDER'], 14));
      glass.position.set(0, 1.5, 0.14);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.3), text(160, 45, game.color, '#fff', game.name.toUpperCase().split(' '), 14));
      sign.position.set(0, 2.03, 0.3);
      g.add(glass, block([1.1, 0.34, 0.5], [0, 2.03, 0.04], body), sign);
      g.position.set((i - (games.length - 1) / 2) * 1.75, 0, -0.5);
      g.userData.index = i;
      const lamp = new THREE.PointLight(side, 0, 4);
      lamp.position.set(g.position.x, 1.7, 1.0);
      this.lamps.push(lamp);
      scene.add(g, lamp);
      return g;
    });
  }

  resize() { this.screen.fit(this.camera, 48); }

  /** The cabinet under a point, given as shares of the view. */
  at(x: number, y: number) {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), this.camera);
    let hit: THREE.Object3D | null = ray.intersectObjects(this.cabinets, true)[0]?.object ?? null;
    while (hit && hit.userData.index === undefined) hit = hit.parent;
    return (hit?.userData.index as number | undefined) ?? -1;
  }

  reset() { this.closer = 0; this.entering = false; }
  /** Leans in to the chosen screen. */
  enter() { this.entering = true; }
  get inside() { return this.closer >= 1; }

  update(dt: number, still: boolean) {
    this.clock += dt;
    if (this.entering) this.closer = still ? 1 : Math.min(1, this.closer + dt * 1.6);
    const k = this.closer ** 2;
    const x = this.cabinets[this.chosen].position.x;
    const sway = still ? 0 : Math.sin(this.clock * 0.5) * 0.18;
    this.camera.position.set((sway + x * 0.12) * (1 - k) + x * k, 1.5, 4.6 * (1 - k) + 0.42 * k);
    this.camera.lookAt(x * 0.12 * (1 - k) + x * k, 1.22 * (1 - k) + 1.5 * k, -0.5);
    this.lamps.forEach((l, i) => { l.intensity += ((i === this.chosen ? 9 : 1.2) - l.intensity) * Math.min(1, dt * 8); });
  }
}
