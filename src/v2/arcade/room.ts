import * as THREE from 'three';
import { ball, bar, box, fuse, put, reflect, shiny, speckle, texture, type At, type Draw, type Screen } from './look';
import { drawLogo } from './racer';
import { sound } from './sound';

/** The arcade: a dark room with one cabinet per game and a capsule machine, standing on a polished floor. */

const FONT = '"Chakra Petch", Arial, sans-serif';
export interface Game { name: string; color: string; accent: string; open: boolean; poster?: HTMLCanvasElement; /** The poster already has its own title. */ titled?: boolean; /** It comes out of the capsule machine instead of a cabinet. */ capsule?: boolean }

/** The outline of a cabinet from the side: [depth, height]. The front faces +x here. */
const SIDE: [number, number][] = [[-0.42, 0], [0.34, 0], [0.34, 0.8], [0.5, 0.93], [0.5, 1.02], [0.24, 1.12], [0.12, 1.72], [0.34, 1.82], [0.34, 2.08], [-0.42, 2.08]];

export class Room {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(42, 4 / 3, 0.05, 40);
  private cabinets: THREE.Group[];
  private lamps: THREE.PointLight[] = [];
  private screens: { index: number; m: THREE.MeshBasicMaterial }[] = [];
  private knob = new THREE.Group();
  private prize = new THREE.Group();
  /** Seconds since the machine's knob began to turn. */
  private vend = 0;
  private env: THREE.Texture;
  private clock = 0;
  private closer = 0;
  /** How far along the row the camera stands. */
  private along = 0;
  private entering = false;
  chosen = 0;

  constructor(private screen: Screen, private games: Game[]) {
    const { scene } = this;
    scene.background = new THREE.Color(0x05060d);
    scene.fog = new THREE.Fog(0x05060d, 6, 15);
    scene.add(new THREE.HemisphereLight(0x9aa8e8, 0x3a3048, 1.5));
    const top = new THREE.DirectionalLight(0xbcd0ff, 1.6);
    top.position.set(1, 5, 5);
    scene.add(top);
    this.env = texture(512, 256, (c, w, h) => {
      c.fillStyle = '#0a0c18'; c.fillRect(0, 0, w, h);
      for (const [y, color] of [[96, '#4aa8ff'], [108, '#ffd34d']] as const) { c.fillStyle = color; c.fillRect(0, y, w, 4); }
      for (let i = 0; i < 6; i++) { c.fillStyle = 'rgb(220 230 255 / 0.7)'; c.fillRect(30 + i * 84, 30, 50, 10); }
    });
    this.env.mapping = THREE.EquirectangularReflectionMapping;
    reflect(this.env);

    const set = new THREE.Group();
    const wide: number[] = games.map((g) => (g.capsule ? 0.42 : 1.75));
    let left = -wide.reduce((a, b) => a + b, 0) / 2;
    this.cabinets = games.map((game, i) => {
      const g = game.capsule ? this.machine(game) : this.cabinet(game, i);
      g.position.set(left + wide[i] / 2, 0, game.capsule ? -0.3 : -0.5);
      left += wide[i];
      g.userData.index = i;
      const lamp = new THREE.PointLight(new THREE.Color(game.accent), 0, 4.5);
      lamp.position.set(g.position.x, 1.75, 1.0);
      this.lamps.push(lamp);
      scene.add(lamp);
      set.add(g);
      return g;
    });
    this.walls(set);
    scene.add(set);
    // The floor shines because the whole room hangs upside down underneath it.
    const under = set.clone();
    under.scale.y = -1;
    scene.add(under);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 16).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.86, map: texture(256, 256, (c, w, h) => {
      for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) { c.fillStyle = (x + y) % 2 ? '#24273a' : '#11131f'; c.fillRect(x * 128, y * 128, 128, 128); }
      speckle(c, w, h, 2500, 1.6, 0.1, 0.2);
      c.strokeStyle = 'rgb(0 0 0 / 0.7)'; c.lineWidth = 3; c.strokeRect(0, 0, 128, 128); c.strokeRect(128, 128, 128, 128);
    }, [12, 8]) }));
    floor.position.set(0, 0, 3);
    scene.add(floor);
  }

  private art(w: number, h: number, draw: Draw, glow = 1) {
    return new THREE.MeshBasicMaterial({ map: texture(w, h, draw), color: new THREE.Color(glow, glow, glow) });
  }

  private walls(set: THREE.Group) {
    const plaster = texture(256, 256, (c, w, h) => { c.fillStyle = '#2b3052'; c.fillRect(0, 0, w, h); speckle(c, w, h, 5000, 2, 0.07, 0.16); }, [8, 2]);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(24, 4.4), new THREE.MeshLambertMaterial({ map: plaster }));
    wall.position.set(0, 2.2, -1.5);
    const neon = (color: number, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), fog: false });
    set.add(wall, fuse([bar([-12, 2.62, -1.42], [12, 2.62, -1.42], 0.022)], neon(0x4aa8ff, 2.2)), fuse([bar([-12, 2.5, -1.42], [12, 2.5, -1.42], 0.022)], neon(0xffc21a, 1.8)));
    set.add(fuse([box([24, 0.16, 0.06], [0, 0.08, -1.46])], shiny({ color: 0x15161f })));
    // Our logo in neon.
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.69), new THREE.MeshBasicMaterial({ transparent: true, color: new THREE.Color(1.7, 1.7, 1.7), map: texture(512, 360, (c, w) => {
      c.shadowColor = '#3f9dff'; c.shadowBlur = 26;
      drawLogo(c, 30, 24, w - 60, '#e8f4ff');
    }) }));
    sign.position.set(0, 3.02, -1.4);
    set.add(sign);
    // Framed posters: the real car.
    const photo = new THREE.TextureLoader().load('/media/hero.jpg');
    photo.colorSpace = THREE.SRGBColorSpace;
    for (const x of [-3.15, 3.15]) {
      const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.96), new THREE.MeshBasicMaterial({ map: photo, color: 0xb4b4b4 }));
      poster.position.set(x, 1.62, -1.44);
      set.add(poster, fuse([box([1.82, 0.05, 0.05], [x, 2.12, -1.45]), box([1.82, 0.05, 0.05], [x, 1.12, -1.45]), box([0.05, 1.05, 0.05], [x - 0.88, 1.62, -1.45]), box([0.05, 1.05, 0.05], [x + 0.88, 1.62, -1.45])], shiny({ color: 0x9aa0ad, reflectivity: 0.4 })));
    }
  }

  /** A capsule machine: a glass globe of toys on a blue box, with a knob and a chute. */
  private machine(game: Game) {
    const g = new THREE.Group();
    const [blue, yellow, steel, black] = [[game.color, 0.15], [game.accent, 0.1], [0xb9bec8, 0.45], [0x0d0e13, 0.1]].map(([color, reflectivity]) => shiny({ color, reflectivity: reflectivity as number }));
    const round = (r1: number, r2: number, h: number, y: number) => put(new THREE.CylinderGeometry(r1, r2, h, 32), [0, y, 0]);
    g.add(fuse([round(0.17, 0.21, 0.05, 0.025), round(0.045, 0.045, 0.6, 0.33), round(0.035, 0.035, 0.03, 1.5)], steel));
    g.add(fuse([box([0.44, 0.36, 0.38], [0, 0.8, 0])], blue));
    g.add(fuse([box([0.47, 0.03, 0.41], [0, 0.63, 0]), box([0.47, 0.03, 0.41], [0, 0.985, 0]), round(0.21, 0.225, 0.04, 1.015), round(0.1, 0.17, 0.05, 1.475)], yellow));
    // The capsules: one half colored, one half white.
    const heaps: [number, number, number][] = [[-0.17, 0.09, 5], [-0.08, 0.17, 8], [-0.08, 0.05, 2], [0.02, 0.18, 8], [0.02, 0.06, 3], [0.11, 0.12, 5]];
    const halves: THREE.BufferGeometry[][] = [[], [], [], [], []];
    const half = (from: number, at: At, turn: At) => put(new THREE.SphereGeometry(0.058, 14, 6, 0, Math.PI * 2, from, Math.PI / 2), at, turn);
    let n = 0;
    for (const [y, r, count] of heaps) for (let i = 0; i < count; i++, n++) {
      const a = (i / count) * Math.PI * 2 + y * 9;
      const at: At = [Math.cos(a) * r, 1.24 + y + Math.sin(n * 5) * 0.012, Math.sin(a) * r];
      const turn: At = [n * 1.7, n * 2.3, n];
      halves[n % 4].push(half(0, at, turn));
      halves[4].push(half(Math.PI / 2, at, turn));
    }
    [0x3f9de0, 0xffd100, 0xd3392c, 0x2fae5c, 0xeef2f6].forEach((color, i) => g.add(fuse(halves[i], shiny({ color, reflectivity: 0.08 }))));
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.255, 32, 22), shiny({ color: 0xbfdcf5, transparent: true, opacity: 0.17, depthWrite: false, reflectivity: 0.35, specular: 0xffffff, shininess: 120 }));
    globe.position.y = 1.24;
    g.add(globe);
    // The front: a plate with the knob, and the chute under it.
    g.add(fuse([put(new THREE.CylinderGeometry(0.085, 0.09, 0.02, 32), [0, 0.875, 0.195], [Math.PI / 2, 0, 0])], steel));
    this.knob.add(fuse([put(new THREE.CylinderGeometry(0.05, 0.055, 0.03, 24), [0, 0, 0], [Math.PI / 2, 0, 0]), box([0.12, 0.028, 0.04], [0, 0, 0.025])], yellow));
    this.knob.position.set(0, 0.875, 0.22);
    g.add(this.knob, fuse([box([0.17, 0.115, 0.012], [0, 0.71, 0.19])], black), fuse([box([0.19, 0.012, 0.09], [0, 0.65, 0.23]), box([0.012, 0.045, 0.09], [-0.095, 0.665, 0.23]), box([0.012, 0.045, 0.09], [0.095, 0.665, 0.23]), box([0.19, 0.03, 0.01], [0, 0.66, 0.275])], steel));
    this.prize.add(fuse([half(0, [0, 0, 0], [0.5, 0, 0.4])], shiny({ color: 0xcfe6f7, reflectivity: 0.25 })), fuse([half(Math.PI / 2, [0, 0, 0], [0.5, 0, 0.4])], yellow));
    this.prize.visible = false;
    g.add(this.prize);
    // The sign on top.
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), this.art(512, 205, (c, w, h) => {
      c.fillStyle = game.color;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = game.accent;
      c.lineWidth = 16;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.font = `italic 700 112px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = 16;
      c.strokeStyle = '#0b1530';
      c.strokeText(game.name.toUpperCase(), w / 2, h / 2 + 8, w - 60);
      c.fillStyle = '#fff';
      c.fillText(game.name.toUpperCase(), w / 2, h / 2 + 8, w - 60);
    }, 1.2));
    sign.position.set(0, 1.61, 0.012);
    g.add(sign, fuse([box([0.52, 0.22, 0.02], [0, 1.61, 0])], black));
    return g;
  }

  private cabinet(game: Game, index: number) {
    const g = new THREE.Group();
    const black = shiny({ color: 0x17181f, reflectivity: 0.12 });
    const outline = new THREE.Shape(SIDE.map(([x, y]) => new THREE.Vector2(x, y)));
    const inner = put(new THREE.ExtrudeGeometry(outline, { depth: 1.0, bevelEnabled: false }), [0.5, 0, 0], [0, -Math.PI / 2, 0]);
    g.add(fuse([inner], black));
    // Side panels with artwork, edged in a bright strip.
    const art = texture(512, 1024, (c, w, h) => {
      const back = c.createLinearGradient(0, 0, w, h);
      back.addColorStop(0, game.color);
      back.addColorStop(1, '#0c1222');
      c.fillStyle = back;
      c.fillRect(0, 0, w, h);
      c.fillStyle = game.accent;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(0, h * (0.66 + i * 0.07)); c.lineTo(w, h * (0.4 + i * 0.07)); c.lineTo(w, h * (0.43 + i * 0.07)); c.lineTo(0, h * (0.69 + i * 0.07)); c.fill(); }
      drawLogo(c, w * 0.14, h * 0.12, w * 0.62, '#fff');
    });
    art.repeat.set(1 / 0.92, 1 / 2.08);
    art.offset.set(0.42 / 0.92, 0);
    const panel = new THREE.ExtrudeGeometry(outline, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.012, bevelSegments: 2 });
    for (const x of [-0.53, 0.58]) g.add(fuse([put(panel.clone(), [x, 0, 0], [0, -Math.PI / 2, 0])], shiny({ map: art, reflectivity: 0.1 })));
    const trim: THREE.BufferGeometry[] = [];
    for (const x of [-0.555, 0.555]) SIDE.forEach(([z, y], i) => { const [z2, y2] = SIDE[(i + 1) % SIDE.length]; if (i) trim.push(bar([x, y, z], [x, y2, z2], 0.037, 0.037, 8)); });
    g.add(fuse(trim, new THREE.MeshPhongMaterial({ color: game.accent, shininess: 40 })));

    // The lit sign.
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.25), this.art(512, 128, (c, w, h) => {
      const back = c.createLinearGradient(0, 0, 0, h);
      back.addColorStop(0, '#ffffff');
      back.addColorStop(0.2, game.color);
      back.addColorStop(1, '#0c1a33');
      c.fillStyle = back;
      c.fillRect(0, 0, w, h);
      c.font = `italic 700 74px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = 12;
      c.strokeStyle = '#0b1530';
      c.strokeText(game.name.toUpperCase(), w / 2, h / 2 + 4, w - 40);
      const ink = c.createLinearGradient(0, h * 0.2, 0, h * 0.85);
      ink.addColorStop(0, '#fff');
      ink.addColorStop(0.5, game.accent);
      ink.addColorStop(1, '#fff3c0');
      c.fillStyle = ink;
      c.fillText(game.name.toUpperCase(), w / 2, h / 2 + 4, w - 40);
    }, 1.35));
    sign.position.set(0, 1.95, 0.346);
    // The picture tube, leaning back.
    const tube = this.art(640, 480, (c, w, h) => {
      c.fillStyle = '#04070f';
      c.fillRect(0, 0, w, h);
      c.imageSmoothingEnabled = !game.titled;
      if (game.poster) c.drawImage(game.poster, 0, 0, w, h);
      c.fillStyle = `rgb(0 0 0 / ${game.poster && !game.titled ? 0.18 : 0})`;
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.lineJoin = 'round';
      const say = (t: string, y: number, size: number, ink: string) => { c.font = `italic 700 ${size}px ${FONT}`; c.lineWidth = size * 0.22; c.strokeStyle = '#07102a'; c.strokeText(t, w / 2, y, w - 40); c.fillStyle = ink; c.fillText(t, w / 2, y, w - 40); };
      if (game.titled) { /* Nothing to add. */ } else if (game.open) { say(game.name.toUpperCase(), h * 0.24, 92, '#fff'); say('PRESS START', h * 0.9, 52, '#ffd100'); }
      else { say('COMING', h * 0.46, 92, '#8fa3c8'); say('SOON', h * 0.7, 92, '#8fa3c8'); }
      c.fillStyle = 'rgb(0 0 0 / 0.16)';
      for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 2);
      const edge = c.createRadialGradient(w / 2, h / 2, h * 0.4, w / 2, h / 2, h * 0.85);
      edge.addColorStop(0, 'rgb(0 0 0 / 0)');
      edge.addColorStop(1, 'rgb(0 0 0 / 0.75)');
      c.fillStyle = edge;
      c.fillRect(0, 0, w, h);
    });
    this.screens.push({ index, m: tube });
    const lean = -Math.atan2(0.12, 0.6);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.55), tube);
    glass.position.set(0, 1.42, 0.2);
    glass.rotation.x = lean;
    const bezel = [box([0.96, 0.04, 0.05], [0, 0.29, 0]), box([0.96, 0.04, 0.05], [0, -0.29, 0]), box([0.09, 0.6, 0.05], [0.435, 0, 0]), box([0.09, 0.6, 0.05], [-0.435, 0, 0])].map((b) => put(b, [0, 1.42, 0.205], [lean, 0, 0]));
    g.add(sign, glass, fuse(bezel, shiny({ color: 0x0d0e13, reflectivity: 0.2 })));

    // Controls on the sloped desk.
    const desk = (x: number, z: number, up: number): At => [x, 1.12 - (z - 0.24) * 0.385 + up, z];
    const steel = shiny({ color: 0xb9bec8, reflectivity: 0.45 });
    g.add(fuse([put(new THREE.CylinderGeometry(0.05, 0.055, 0.014, 20), desk(-0.27, 0.36, 0.006), [0.37, 0, 0]), bar(desk(-0.27, 0.36, 0), desk(-0.27, 0.36, 0.13), 0.011)], steel));
    g.add(fuse([ball(desk(-0.27, 0.36, 0.15), 0.034, 18)], shiny({ color: 0xd3281f, reflectivity: 0.18, specular: 0xffffff })));
    [[0.04, 0.35, 0xffc917], [0.15, 0.33, 0x2f8fe0], [0.26, 0.33, 0xd3281f], [0.06, 0.43, 0xf2f2ee], [0.17, 0.41, 0x2fae5c]].forEach(([x, z, color]) => g.add(fuse([put(new THREE.CylinderGeometry(0.03, 0.034, 0.03, 20), desk(x, z, 0.012), [0.37, 0, 0])], shiny({ color, reflectivity: 0.12, specular: 0xffffff }))));
    // The coin door.
    g.add(fuse([box([0.42, 0.5, 0.02], [0, 0.42, 0.345])], shiny({ color: 0x2a2c36, reflectivity: 0.2 })), fuse([box([0.44, 0.012, 0.03], [0, 0.675, 0.345]), box([0.44, 0.012, 0.03], [0, 0.165, 0.345]), box([0.07, 0.1, 0.03], [-0.09, 0.5, 0.35]), box([0.07, 0.1, 0.03], [0.09, 0.5, 0.35])], steel));
    for (const x of [-0.09, 0.09]) g.add(fuse([box([0.045, 0.045, 0.012], [x, 0.51, 0.37])], new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 0.45, 0.2) })));
    return g;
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

  reset() { this.closer = this.vend = 0; this.entering = this.prize.visible = false; this.knob.rotation.z = 0; reflect(this.env); }
  /** Leans in to the chosen screen. */
  enter() { this.entering = true; }
  get inside() { return this.closer >= 1 && (!this.games[this.chosen].capsule || this.vend >= 1.45); }

  /** Two clicks of the knob, then a capsule drops into the tray. */
  private turnKnob(dt: number) {
    const was = this.vend;
    this.vend += dt;
    const past = (t: number) => was < t && this.vend >= t;
    if (past(0.05) || past(0.4)) sound.crank();
    if (past(0.8)) sound.drop();
    const click = (from: number) => Math.min(1, Math.max(0, (this.vend - from) / 0.25));
    this.knob.rotation.z = -(click(0.05) + click(0.4)) * Math.PI / 2;
    const fall = Math.min(1, Math.max(0, (this.vend - 0.75) / 0.18));
    this.prize.visible = this.vend > 0.75;
    this.prize.position.set(0, 0.745 - fall ** 2 * 0.03, 0.17 + fall * 0.065);
    this.prize.rotation.x = fall * 2;
  }

  update(dt: number, still: boolean) {
    this.clock += dt;
    if (this.entering) this.closer = still ? 1 : Math.min(1, this.closer + dt * 1.5);
    const capsule = this.games[this.chosen].capsule;
    if (capsule && this.closer >= 1) this.turnKnob(still ? 2 : dt);
    const k = this.closer ** 2 * (3 - 2 * this.closer);
    const x = this.cabinets[this.chosen].position.x;
    // The camera moves along just far enough for the chosen one to fit, and at least a little, so choosing feels alive.
    const end = Math.max(...this.cabinets.map((c) => Math.abs(c.position.x)));
    const half = Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect * 4.5;
    const goal = x * Math.min(1, Math.max(0.14, (end + 0.8 - half) / end));
    this.along += (goal - this.along) * (still ? 1 : Math.min(1, dt * 7));
    const sway = still ? 0 : Math.sin(this.clock * 0.4) * 0.22;
    this.camera.position.set((sway + this.along) * (1 - k) + x * k, 1.55 * (1 - k) + (capsule ? 1.02 : 1.5) * k, 4.3 * (1 - k) + (capsule ? 0.95 : 0.28) * k);
    this.camera.lookAt(this.along * (1 - k) + x * k, 1.3 * (1 - k) + (capsule ? 0.9 : 1.42) * k, -0.5);
    this.lamps.forEach((l, i) => { l.intensity += ((i === this.chosen ? 5 : 1) - l.intensity) * Math.min(1, dt * 7); });
    this.screens.forEach(({ index, m }) => m.color.setScalar((index === this.chosen ? 1.15 : 0.7) * (still ? 1 : 1 + Math.sin(this.clock * 47) * 0.012)));
    this.screen.glow = 0.75;
  }
}
