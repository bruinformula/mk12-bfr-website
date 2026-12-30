import { css, dither, fill, mix, paint, rgb, sheet, snap, text, W, word, wordmark, type Ctx, type Point, type RGB } from './pixels';

// The places the road goes through, and everything beside it. All drawn here, in code.

/* ---------- Places ---------- */
/** Colors of one place. The sky runs from top to bottom. */
export interface Place {
  name: string;
  sky: RGB[];
  far: RGB; near: RGB;
  grass: [RGB, RGB]; road: [RGB, RGB]; rumble: [RGB, RGB]; line: RGB;
  /** Everything beside the road is tinted with this. */
  light: RGB;
  cloud: RGB;
  sun: RGB;
  /** 0 = none, 1 = all of them. */
  stars: number;
}
const place = (name: string, sky: string[], far: string, near: string, grass: [string, string], road: [string, string], rumble: [string, string], line: string, light: string, cloud: string, sun: string, stars = 0): Place => {
  const two = (p: [string, string]) => p.map(rgb) as [RGB, RGB];
  return { name, sky: sky.map(rgb), far: rgb(far), near: rgb(near), grass: two(grass), road: two(road), rumble: two(rumble), line: rgb(line), light: rgb(light), cloud: rgb(cloud), sun: rgb(sun), stars };
};
export const PLACES: Place[] = [
  place('Coast', ['#0074ce', '#3490ff', '#74ceff', '#ceffff'], '#7490ce', '#349074', ['#e8ce90', '#ceac74'], ['#747474', '#747474'], ['#ff3434', '#ffffff'], '#ffffff', '#ffffff', '#ffffff', '#ffffce'),
  place('Hills', ['#3474ce', '#5790ff', '#90ceff', '#ffffce'], '#5774ac', '#347434', ['#57ac34', '#349034'], ['#747474', '#747474'], ['#3474ce', '#ffffff'], '#ffffff', '#ffffff', '#ffffff', '#ffffce'),
  place('Sunset', ['#573490', '#ce5790', '#ff9057', '#ffce57'], '#74347a', '#4a2657', ['#ac7434', '#905734'], ['#745774', '#745774'], ['#ffce00', '#ce3434'], '#ffce90', '#ffc0a0', '#ff90ac', '#ffff90'),
  place('Night', ['#00000c', '#000034', '#1a1a57', '#343474'], '#1a1a4a', '#101030', ['#1a3a44', '#103038'], ['#343434', '#343434'], ['#3490ff', '#ceceff'], '#ffff90', '#7484c8', '#2a2a5c', '#e8e8ff', 1),
  place('Dawn', ['#345790', '#9074ac', '#ff90ac', '#ffe8ce'], '#90749a', '#57577a', ['#74905a', '#577a4a'], ['#747490', '#747490'], ['#ffffff', '#ff5774'], '#ffffff', '#ffd8d8', '#ffcece', '#ffffce', 0.25),
];
export function between(a: Place, b: Place, t: number): Place {
  const m = (k: 'far' | 'near' | 'line' | 'light' | 'cloud' | 'sun') => mix(a[k], b[k], t);
  const two = (k: 'grass' | 'road' | 'rumble') => [mix(a[k][0], b[k][0], t), mix(a[k][1], b[k][1], t)] as [RGB, RGB];
  return { name: b.name, sky: a.sky.map((c, i) => mix(c, b.sky[i], t)), far: m('far'), near: m('near'), grass: two('grass'), road: two('road'), rumble: two('rumble'), line: m('line'), light: m('light'), cloud: m('cloud'), sun: m('sun'), stars: a.stars + (b.stars - a.stars) * t };
}

/* ---------- Background ---------- */
export const HORIZON = 100;
const WRAP = 640;
/** Layers are drawn a little past the horizon, for when the road dips. */
const DEEP = HORIZON + 40;
const wave = (x: number, ...parts: [times: number, high: number, shift: number][]) => parts.reduce((s, [n, h, p]) => s + Math.sin((x / WRAP) * Math.PI * 2 * n + p) * h, 0);
const farTop = Array.from({ length: WRAP }, (_, x) => Math.round(HORIZON - 21 - wave(x, [3, 7, 0], [7, 4, 1], [17, 2, 2], [41, 1, 0])));
const nearTop = Array.from({ length: WRAP }, (_, x) => Math.round(HORIZON - 7 - wave(x, [4, 3, 2], [9, 2, 0], [31, 1, 1])));
const STARS = Array.from({ length: 70 }, (_, i) => [(i * 197) % W, (i * 71 + ((i * i) % 13)) % 78, (i * 7 % 10) / 10]);
const CLOUDS = [[40, 34, 40], [190, 22, 58], [330, 44, 34], [470, 28, 50], [570, 50, 28]];

export class Backdrop {
  private sky = sheet(W, DEEP);
  private clouds = sheet(WRAP, 70);
  private far = sheet(WRAP, DEEP);
  private near = sheet(WRAP, DEEP);

  set(p: Place) {
    const [, s] = this.sky;
    const img = s.createImageData(W, DEEP);
    const px = new Uint32Array(img.data.buffer);
    // Each row picks between two neighboring colors, in a checkered pattern.
    const tones = p.sky.flatMap((c, i) => (i + 1 < p.sky.length ? [c, mix(c, p.sky[i + 1], 0.5)] : [c])).map(word);
    for (let y = 0; y < DEEP; y++) {
      const v = Math.min(tones.length - 1.01, (y / (HORIZON - 6)) * (tones.length - 1));
      for (let x = 0; x < W; x++) px[y * W + x] = tones[Math.floor(v) + (v % 1 > dither(x, y) ? 1 : 0)];
    }
    s.putImageData(img, 0, 0);
    s.fillStyle = '#fff';
    for (const [x, y, on] of STARS) if (on < p.stars) s.fillRect(x, y, 1, 1);
    s.fillStyle = css(p.sun);
    const low = p.stars === 1 ? 24 : 46;
    const r = p.stars === 1 ? 9 : 15;
    for (let y = -r; y <= r; y++) {
      const half = Math.round(Math.sqrt(r * r - y * y));
      s.fillRect(236 - half, low + y, half * 2, 1);
    }

    const [, c] = this.clouds;
    c.clearRect(0, 0, WRAP, 70);
    for (const [x, y, w] of CLOUDS) for (let k = 0; k < 4; k++) {
      c.fillStyle = css(k === 3 ? mix(p.cloud, p.sky[1], 0.35) : p.cloud);
      const inset = [0.34, 0.18, 0.05, 0][k] * w;
      c.fillRect(Math.round(x + inset), y + k * 3, Math.round(w - inset * 1.7), 3);
    }

    const hills = ([, g]: [HTMLCanvasElement, Ctx], top: number[], color: RGB, shade: RGB) => {
      const pic = g.createImageData(WRAP, DEEP);
      const q = new Uint32Array(pic.data.buffer);
      const [a, b] = [word(color), word(shade)];
      for (let x = 0; x < WRAP; x++) {
        const slope = top[(x + 3) % WRAP] - top[x];
        for (let y = top[x]; y < DEEP; y++) q[y * WRAP + x] = (y - top[x]) / 26 + (slope > 0 ? 0.45 : 0) > dither(x, y) ? b : a;
      }
      g.putImageData(pic, 0, 0);
    };
    hills(this.far, farTop, p.far, mix(p.far, p.sky[3], 0.3));
    hills(this.near, nearTop, p.near, mix(p.near, [0, 0, 24], 0.35));
    // A row of distant palms.
    const [, n] = this.near;
    n.fillStyle = css(mix(p.near, [0, 0, 24], 0.45));
    for (let i = 0; i < 26; i++) {
      const x = (i * 83 + (i % 3) * 11) % WRAP;
      const y = nearTop[x] - 7 - (i % 3) * 2;
      n.fillRect(x, y, 1, 12);
      n.fillRect(x - 2, y, 5, 1);
      n.fillRect(x - 3, y + 1, 2, 1);
      n.fillRect(x + 2, y + 1, 2, 1);
    }
    if (p.stars > 0.6) {
      n.fillStyle = css([255, 206, 116]);
      for (let i = 0; i < 90; i++) { const x = (i * 53) % WRAP; n.fillRect(x, nearTop[x] + 3 + (i * 7) % 9, 1, 1); }
    }
  }

  draw(g: Ctx, turn: number, rise: number) {
    g.drawImage(this.sky[0], 0, 0);
    const layer = (c: HTMLCanvasElement, speed: number, y: number) => {
      const x = -Math.round((((turn * speed) % WRAP) + WRAP) % WRAP);
      g.drawImage(c, x, y);
      if (x < W - WRAP) g.drawImage(c, x + WRAP, y);
    };
    layer(this.clouds[0], 0.25, 0);
    layer(this.far[0], 0.5, Math.round(rise * 0.5));
    layer(this.near[0], 1, Math.round(rise));
  }
}

/* ---------- Beside the road ---------- */
export type Kind = 'palm' | 'bush' | 'pine' | 'lamp' | 'board' | 'poster' | 'left' | 'right' | 'tires' | 'cone' | 'gate' | 'start';
/** How big a sprite's pixels are next to the car's. */
export const SCALE: Record<Kind, number> = { palm: 2.4, bush: 1.8, pine: 2.4, lamp: 2.4, board: 2, poster: 2, left: 1.6, right: 1.6, tires: 1.4, cone: 1, gate: 2.1, start: 2.1 };

function drawAll(): Record<Kind, HTMLCanvasElement> {
  const make = (w: number, h: number, draw: (g: Ctx) => void) => { const [c, g] = sheet(w, h); draw(g); return c; };
  const rect = (g: Ctx, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  const palm = make(64, 86, (g) => {
    for (let y = 22; y < 86; y++) {
      const x = Math.round(31 + Math.sin((86 - y) / 40) * 5 - 3);
      rect(g, '#744a1a', x, y, 5, 1);
      rect(g, y % 5 < 2 ? '#573410' : '#ac7434', x + 1, y, 2, 1);
    }
    // Each leaf is an arc, with the fringe hanging from it.
    const leaves: [dx: number, up: number, drop: number][] = [[-29, 5, 17], [29, 5, 17], [-26, 15, 4], [26, 15, 4], [-15, 19, -9], [15, 19, -9], [-19, 1, 26], [19, 1, 26]];
    leaves.forEach(([dx, up, drop], i) => {
      for (let k = 0; k <= 40; k++) {
        const t = k / 40;
        const x = Math.round(33 + dx * t);
        const y = Math.round(22 - Math.sin(t * Math.PI) * up + drop * t * t);
        const hang = Math.round((1 - Math.abs(t - 0.45) * 1.5) * 6);
        rect(g, i % 2 ? '#107434' : '#0c572c', x, y, 1, Math.max(1, hang - (k % 3)));
        rect(g, i % 2 ? '#74ce34' : '#34ac34', x, y, 1, 1);
      }
    });
    rect(g, '#744a1a', 30, 22, 3, 3);
    rect(g, '#ac7434', 34, 23, 3, 3);
  });
  const leafy = (w: number, h: number, shape: (x: number, y: number) => number, [a, b, c]: string[]) => (g: Ctx) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = shape(x, y);
      if (v <= 0) continue;
      const lump = Math.sin(x * 0.9 + y * 0.4) * 0.16 + Math.sin(y * 1.1 - x * 0.3) * 0.14;
      const light = 0.5 + (w / 2 - x) / w * 0.5 + (h * 0.45 - y) / h * 0.9 + lump + (dither(x, y) - 0.5) * 0.4;
      rect(g, light > 0.75 ? a : light > 0.25 ? b : c, x, y, 1, 1);
    }
  };
  const greens = ['#74ce34', '#109034', '#0c4a28'];
  const bush = make(40, 20, leafy(40, 20, (x, y) => Math.max(...[[11, 13, 10], [22, 9, 9], [31, 13, 8]].map(([cx, cy, r]) => r - Math.hypot(x - cx, (y - cy) * 1.1))), greens));
  const pine = make(44, 78, (g) => {
    rect(g, '#573410', 20, 62, 5, 16);
    leafy(44, 68, (x, y) => (y % 17) * 0.55 + y * 0.17 + 1 - Math.abs(x - 22), ['#57ac57', '#107440', '#0c4034'])(g);
  });
  const lamp = make(26, 80, (g) => {
    rect(g, '#909090', 3, 6, 2, 74);
    rect(g, '#cecece', 3, 6, 1, 74);
    rect(g, '#909090', 3, 5, 17, 2);
    rect(g, '#ffffce', 14, 7, 9, 3);
    rect(g, '#ffce57', 15, 10, 7, 1);
  });
  const legs = (g: Ctx, w: number, h: number, from: number) => { for (const x of [10, w - 14]) { rect(g, '#747480', x, from, 4, h - from); rect(g, '#b0b0b8', x, from, 1, h - from); } };
  const frame = (g: Ctx, w: number, h: number, edge: string, ground: string) => { rect(g, '#14141c', 0, 0, w, h); rect(g, edge, 1, 1, w - 2, h - 2); rect(g, ground, 3, 3, w - 6, h - 6); };
  const board = make(84, 58, (g) => {
    legs(g, 84, 58, 40);
    frame(g, 84, 42, '#ffffff', '#2774ae');
    text(g, 'BFR', 43, 11, '#ffd100', 0.5, 3, '#0c2448');
  });
  const poster = make(96, 52, (g) => {
    legs(g, 96, 52, 34);
    frame(g, 96, 36, '#ffd100', '#1a2448');
    text(g, 'Bruin', 49, 8, '#74ceff', 0.5);
    text(g, 'Formula', 49, 20, '#ffffff', 0.5);
  });
  const arrow = (way: 1 | -1) => make(48, 38, (g) => {
    legs(g, 48, 38, 26);
    frame(g, 48, 28, '#ffffff', '#ce1a1a');
    for (const x of [15, 31]) {
      const q = (dx: number) => x + dx * way + (way < 0 ? 2 : 0);
      fill(g, '#ffffff', [[q(-7), 5], [q(0), 5], [q(7), 14], [q(0), 23], [q(-7), 23], [q(0), 14]] as Point[]);
    }
  });
  const tires = make(44, 24, (g) => {
    for (const [x, y] of [[0, 12], [15, 12], [30, 12], [7, 0], [22, 0]]) {
      rect(g, '#1c1c24', x, y, 14, 12);
      rect(g, y ? '#e8e8e8' : '#ce1a1a', x + 1, y + 2, 12, 7);
      rect(g, '#4a4a57', x + 1, y + 1, 12, 1);
      rect(g, '#909090', x + 1, y + 7, 12, 2);
    }
  });
  const cone = make(16, 20, (g) => {
    fill(g, '#ff7400', [[7, 0], [9, 0], [13, 17], [3, 17]]);
    fill(g, '#ffac57', [[7, 0], [8, 0], [6, 17], [4, 17]]);
    fill(g, '#ffffff', [[6.2, 6], [9.8, 6], [11, 11], [5, 11]]);
    rect(g, '#ce5700', 1, 17, 14, 3);
  });
  const gantry = (words: string, ground: string, ink: string) => make(280, 118, (g) => {
    for (const x of [0, 270]) { rect(g, '#14141c', x, 8, 10, 110); rect(g, '#cecece', x + 1, 8, 8, 110); for (let y = 12; y < 116; y += 8) fill(g, '#747480', [[x + 1, y], [x + 9, y + 5], [x + 9, y + 8], [x + 1, y + 3]]); }
    rect(g, '#14141c', 0, 0, 280, 32);
    rect(g, ground, 1, 1, 278, 30);
    for (const x of [6, 246]) for (let i = 0; i < 28; i++) rect(g, (i % 7 + Math.floor(i / 7)) % 2 ? '#ffffff' : '#14141c', x + (i % 7) * 4, 8 + Math.floor(i / 7) * 4, 4, 4);
    text(g, words, 141, 9, ink, 0.5, 2, '#14141c');
  });
  return { palm, bush, pine, lamp, board, poster, left: arrow(-1), right: arrow(1), tires, cone, gate: gantry('Checkpoint', '#ffd100', '#ffffff'), start: gantry('Start', '#2774ae', '#ffffff') };
}

/** The roadside sprites, in the light of the current place. */
export class Scenery {
  private plain = drawAll();
  now: Record<Kind, HTMLCanvasElement> = { ...this.plain };
  set(light: RGB) {
    for (const k of Object.keys(this.plain) as Kind[]) {
      if (k === 'lamp') continue;
      const from = this.plain[k];
      const [c, g] = sheet(from.width, from.height);
      g.drawImage(from, 0, 0);
      // Signs and cones reflect, so they stay brighter.
      const l = /palm|bush|pine/.test(k) ? light : mix(light, [255, 255, 255], 0.55);
      paint(g, c.width, c.height, (_, __, o) => snap([o[0] * l[0] / 255, o[1] * l[1] / 255, o[2] * l[2] / 255]));
      this.now[k] = c;
    }
  }
}

/** Chrome lettering for the title: a sky above, a dark horizon, and ground below. */
export function title(): HTMLCanvasElement {
  const parts = wordmark(3.3, (at) => (at < 0.5 ? mix([0, 87, 206], [206, 255, 255], at * 2) : at < 0.58 ? [0, 0, 87] : mix([206, 116, 0], [255, 255, 144], (at - 0.58) / 0.42)));
  const [w, h] = [parts[0].width, parts[0].height];
  const [c, g] = sheet(w + 6, h + 6);
  const [ink, i] = sheet(w, h);
  parts.forEach((p) => i.drawImage(p, 0, 0));
  const flat = (color: RGB) => { paint(i, w, h, () => color); return ink; };
  flat([255, 255, 255]);
  for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(ink, x, y);
  flat([0, 0, 52]);
  g.globalCompositeOperation = 'destination-over';
  for (let k = 0; k < 5; k++) g.drawImage(ink, 1 + k, 1 + k);
  g.globalCompositeOperation = 'source-over';
  parts.forEach((p) => g.drawImage(p, 1, 1));
  return c;
}
