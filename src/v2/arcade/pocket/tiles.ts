import { Pic, write } from './screen';

// The ground and everything standing on it. Light comes from the top left, and every shadow is shade 1.

/** Small numbers that look random but are the same every time. */
const noise = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

export const GRASS = [0, 1, 2].map((kind) => {
  const p = new Pic(16, 16, 0);
  const tuft = (x: number, y: number) => { p.dot(x, y, 1); p.dot(x + 1, y + 1, 1); p.dot(x + 2, y, 1); };
  if (kind) tuft(3, 4);
  if (kind === 2) tuft(10, 11);
  return p;
});
/** Road, with a line on each side where the road ends. */
export function road(up: boolean, right: boolean, down: boolean, left: boolean, dash: boolean) {
  const p = new Pic(16, 16, 1);
  if (dash) p.rect(3, 15, 10, 1, 0);
  if (!up) p.rect(0, 0, 16, 1, 2).rect(0, 1, 16, 1, 0);
  if (!down) p.rect(0, 15, 16, 1, 2);
  if (!left) p.rect(0, 0, 1, 16, 2);
  if (!right) p.rect(15, 0, 1, 16, 2);
  return p;
}
const BLOOM = [['..33....', '.3003...', '301103..', '301103..', '.3003...', '..33.2..', '...222..', '...2....'], ['...33...', '..3003..', '.301103.', '.301103.', '..3003..', '.2.33...', '.222....', '..2.....']];
export const FLOWERS = BLOOM.map((b) => { const [p, f] = [new Pic(16, 16, 0), Pic.from(b)]; return p.draw(f, 0, 0).draw(f, 8, 8); });
/** Coolant. */
export const WATER = [0, 3].map((shift) => {
  const p = new Pic(16, 16, 2);
  for (const [x, y] of [[1, 3], [9, 11]]) for (let i = 0; i < 6; i++) p.dot((x + i + shift) % 16, y + (i === 0 || i === 5 ? 1 : 0), i > 3 ? 1 : 0);
  return p;
});
export function shore(p: Pic, up: boolean, right: boolean, down: boolean, left: boolean) {
  const q = new Pic(16, 16).draw(p, 0, 0);
  if (!up) q.rect(0, 0, 16, 4, 1).rect(0, 0, 16, 1, 3).rect(0, 4, 16, 1, 3);
  if (!down) q.rect(0, 14, 16, 2, 0).rect(0, 13, 16, 1, 3);
  if (!left) q.rect(0, 0, 2, 16, 0).rect(2, 0, 1, 16, 3);
  if (!right) q.rect(14, 0, 2, 16, 0).rect(13, 0, 1, 16, 3);
  return q;
}

/* ---------- Things that stand on one square ---------- */
export const BUSH = Pic.from([
  '....33333333....',
  '..331111222233..',
  '.31101122222223.',
  '.31011222122223.',
  '3101122211222223',
  '3111221222222223',
  '3112222222212223',
  '3122212222112233',
  '3222112222222233',
  '3222222212222333',
  '3222222112223233',
  '.32212222223233.',
  '.33222222232333.',
  '..333323233333..',
  '....33322333....',
  '.....111111.....',
]);
export const CONE = Pic.from([
  '................',
  '................',
  '.......33.......',
  '......3223......',
  '......3223......',
  '.....302223.....',
  '.....300003.....',
  '.....300003.....',
  '....30222223....',
  '....30222223....',
  '....30000003....',
  '...3000000003...',
  '...3022222223...',
  '.33322222222333.',
  '.32222222222223.',
  '.33333333333333.',
]);
export const SIGN = Pic.from([
  '................',
  '.33333333333333.',
  '.30000000000003.',
  '.30222022220203.',
  '.30000000000003.',
  '.30222202220003.',
  '.30000000000003.',
  '.30220222202203.',
  '.30000000000003.',
  '.31111111111113.',
  '.33333333333333.',
  '...323....323...',
  '...323....323...',
  '...323....323...',
  '...333....333...',
  '....1111111111..',
]);
export const FENCE = Pic.from([
  '................',
  '................',
  '..333......333..',
  '.30023....30023.',
  '.30023....30023.',
  '3300233333300233',
  '0000200000000200',
  '1100211111100211',
  '3300233333300233',
  '.30023....30023.',
  '3300233333300233',
  '0000200000000200',
  '1100211111100211',
  '3300233333300233',
  '.33333....33333.',
  '..11111....11111',
]);
/** Three old tires. */
export const TIRES = (() => {
  const p = new Pic(16, 24);
  p.rect(3, 22, 13, 2, 1);
  for (const y of [15, 8, 1]) {
    p.rect(1, y + 1, 14, 6, 3).rect(2, y, 12, 8, 3).rect(2, y + 3, 12, 3, 2);
    for (let x = 3; x < 14; x += 3) p.rect(x, y + 3, 1, 3, 3);
  }
  p.rect(3, 1, 10, 3, 2).rect(5, 1, 6, 2, 3);
  return p;
})();

/* ---------- Bigger things ---------- */
/** A palm, 32 wide and 48 tall. Its trunk stands in the middle of the bottom. */
export const PALM = (() => {
  const p = new Pic(32, 48);
  const crown = new Pic(32, 48);
  for (let y = 14; y < 46; y++) {
    const x = 14 + Math.round(Math.sin((y - 14) / 14) * 1.4);
    p.rect(x, y, 4, 1, y % 4 === 0 ? 2 : 1).dot(x, y, 0);
    p.dot(x + 3, y, 2);
  }
  p.outline();
  const fronds: [number, number, number, number][] = [[2, 24, 5, 8], [30, 24, 27, 8], [1, 14, 7, 3], [31, 14, 25, 3], [8, 3, 12, 3], [24, 3, 20, 3], [9, 26, 9, 12], [23, 26, 23, 12]];
  for (const [ex, ey, cx, cy] of fronds) for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const at = (a: number, b: number, c: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
    const [x, y] = [Math.round(at(16, cx, ex)), Math.round(at(12, cy, ey))];
    const thick = t > 0.85 ? 1 : 3;
    crown.rect(x - 1, y, thick, thick, 2);
  }
  for (const [ex, ey, cx, cy] of fronds) for (let i = 3; i <= 34; i++) {
    const t = i / 40;
    const at = (a: number, b: number, c: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
    if (i % 5) crown.dot(Math.round(at(16, cx, ex)) - 1, Math.round(at(12, cy, ey)), 1);
  }
  crown.outline();
  crown.rect(13, 14, 3, 3, 3).rect(17, 14, 3, 3, 3).dot(13, 14, 1).dot(17, 14, 1);
  return p.draw(crown, 0, 0);
})();

function windowpane(p: Pic, x: number, y: number, w = 14, h = 12) {
  p.box(x, y, w, h, 2).rect(x + 1, y + 1, w - 2, 1, 3);
  p.rect(x + (w >> 1), y + 1, 1, h - 2, 3).rect(x + 1, y + (h >> 1), w - 2, 1, 3);
  for (const i of [0, w >> 1]) for (let k = 0; k < 3; k++) p.dot(x + 2 + i + k, y + 4 - k, 0);
  p.rect(x - 1, y + h, w + 2, 2, 0).rect(x - 1, y + h + 1, w + 2, 1, 3);
}
/** The shadow a building throws to its right, checkered at the edge. */
function shadow(p: Pic, x: number, y: number, h: number) { for (let j = 0; j < h; j++) for (let i = 0; i < 5; i++) if (i < 3 || (i + j) % 2) p.dot(x + i, y + j, 1); }

/** A small house, 4 by 4 squares, with its door in the second square. */
export function house(wide: boolean) {
  const p = new Pic(70, 64);
  shadow(p, 63, 36, 28);
  p.box(3, 28, 58, 36, 0);
  for (let y = 38; y < 63; y += 4) p.rect(4, y, 56, 1, 1);
  p.rect(4, 32, 56, 3, 2);
  // The roof: rows of tiles, lighter at the top.
  p.box(46, 0, 9, 14, 1).rect(45, 0, 11, 3, 3).rect(46, 1, 9, 1, 0);
  for (let y = 5; y < 32; y++) {
    const inset = Math.max(0, Math.round((14 - y) * 0.6));
    p.rect(inset, y, 64 - inset * 2, 1, 3).rect(inset + 1, y, 62 - inset * 2, 1, y < 12 ? 1 : 2);
    if ((y - 5) % 5 === 0) p.rect(inset + 1, y, 62 - inset * 2, 1, 3);
    else for (let x = ((Math.floor((y - 5) / 5) % 2) * 4) + 4; x < 63 - inset; x += 8) if (x > inset) p.dot(x, y, 3);
  }
  p.rect(0, 29, 64, 3, 0).rect(0, 31, 64, 1, 3).rect(0, 28, 64, 1, 3).rect(0, 28, 1, 4, 3).rect(63, 28, 1, 4, 3);
  // The door, two steps and the windows.
  p.box(17, 42, 14, 22, 2).box(20, 45, 8, 7, 0).dot(28, 55, 0).dot(28, 56, 0).rect(16, 62, 16, 2, 1);
  windowpane(p, 40, 42);
  if (wide) p.rect(39, 57, 16, 5, 3).rect(40, 58, 14, 3, 1);
  else p.box(5, 45, 9, 9, 1).rect(7, 47, 5, 1, 3).rect(7, 49, 5, 1, 3); // Too many notices.
  return p;
}

/** The team's shop, 6 by 4 squares: a jagged roof, a roll-up door and a small door in the fifth square. */
export const SHOP = (() => {
  const p = new Pic(102, 64);
  shadow(p, 95, 26, 38);
  p.box(1, 18, 94, 46, 0);
  for (let y = 34; y < 63; y += 5) { p.rect(2, y, 92, 1, 1); for (let x = (y % 2) * 5 + 6; x < 94; x += 10) p.rect(x, y + 1, 1, 4, 1); }
  // Factory roof: four slopes, each with a window facing the light.
  for (let n = 0; n < 4; n++) {
    const x = n * 24;
    for (let i = 0; i < 24; i++) {
      const top = Math.round(2 + i * 0.58);
      p.rect(x + i, top, 1, 20 - top, i < 2 ? 3 : i % 6 === 0 ? 3 : 2);
      p.dot(x + i, top, 3);
      if (i > 1) p.dot(x + i, top + 1, 1);
    }
    p.rect(x, 2, 1, 18, 3);
  }
  p.rect(0, 18, 96, 4, 1).rect(0, 18, 96, 1, 3).rect(0, 21, 96, 1, 3).rect(95, 16, 1, 6, 3);
  // The board with our name.
  p.box(33, 11, 30, 15, 3).box(34, 12, 28, 13, 3, 0);
  write(p, 'BFR', 36, 15, 0);
  // The roll-up door, open a little.
  p.box(6, 29, 48, 35, 1);
  for (let y = 32; y < 56; y += 4) p.rect(7, y, 46, 1, 0).rect(7, y + 1, 46, 1, 2);
  p.rect(7, 57, 46, 7, 3).rect(7, 56, 46, 1, 0);
  p.rect(14, 59, 7, 5, 2).rect(38, 59, 7, 5, 2).rect(15, 61, 5, 1, 0).rect(39, 61, 5, 1, 0); // Two tires inside.
  // The small door, and a light over it.
  p.box(65, 40, 14, 24, 2).box(68, 43, 8, 8, 0).dot(76, 55, 0).dot(76, 56, 0).rect(64, 62, 16, 2, 1);
  p.box(68, 33, 8, 4, 0);
  windowpane(p, 81, 40, 11, 12);
  return p;
})();

/** A snack stand, 3 by 3 squares. */
export const STAND = (() => {
  const p = new Pic(54, 48);
  shadow(p, 47, 22, 26);
  p.box(1, 16, 46, 32, 0).box(4, 22, 40, 13, 3).rect(6, 24, 36, 4, 2);
  p.box(8, 28, 6, 7, 1).box(17, 26, 9, 9, 0).rect(19, 29, 5, 1, 2).rect(19, 31, 5, 1, 2).box(33, 29, 7, 6, 1);
  p.box(1, 34, 46, 5, 1).rect(2, 35, 44, 1, 0);
  for (let x = 6; x < 46; x += 6) p.rect(x, 40, 1, 7, 1);
  for (let i = 0; i < 6; i++) p.rect(i * 8, 11, 8, 11, i % 2 ? 0 : 2).rect(i * 8, 21, 8, 1, 3).rect(i * 8 + 1, 22, 6, 1, 3).rect(i * 8, 11, 1, 11, 3);
  p.rect(47, 11, 1, 11, 3).rect(0, 10, 48, 1, 3);
  p.box(5, 0, 38, 11, 3);
  write(p, 'TACO', 8, 2, 0);
  return p;
})();

/** Something low and fast under a sheet, 3 squares long. */
export const TARP = (() => {
  const p = new Pic(50, 24);
  // Its height from back to front: a wing, the hoop behind the driver, then a long low nose.
  const shape: [number, number][] = [[1, 5], [2, 3], [9, 3], [10, 5], [12, 11], [15, 10], [18, 3], [20, 1], [22, 1], [24, 4], [27, 9], [33, 11], [40, 14], [45, 17], [47, 20]];
  for (let x = 1; x < 48; x++) {
    const n = Math.max(1, shape.findIndex(([at]) => at >= x));
    const [[x0, y0], [x1, y1]] = [shape[n - 1], shape[n]];
    const y = Math.round(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
    p.rect(x, y, 1, 22 - y, 1).rect(x, y, 1, 2, 0);
  }
  // Folds where the sheet hangs.
  for (const [x, y, h] of [[4, 7, 12], [8, 9, 6], [13, 14, 7], [18, 8, 11], [23, 7, 8], [28, 13, 8], [34, 14, 6], [41, 17, 4]]) p.rect(x, y, 1, h, 2);
  p.outline();
  for (const x of [5, 33]) p.rect(x, 18, 9, 5, 3).rect(x + 1, 17, 7, 1, 3).rect(x + 3, 19, 3, 2, 1); // Tires peek out.
  p.rect(4, 23, 44, 1, 1);
  return p;
})();
/** Drawn over whoever has something to say without words. */
export const BUBBLES = Object.fromEntries(Object.entries({
  shock: ['..333..', '..333..', '..333..', '...3...', '.......', '..333..', '.......'],
  heart: ['.......', '.33.33.', '3333333', '.33333.', '..333..', '...3...', '.......'],
  huh: ['..333..', '.3...3.', '....3..', '...3...', '.......', '...3...', '.......'],
  dots: ['.......', '.......', '.......', '3..3..3', '.......', '.......', '.......'],
}).map(([k, rows]) => {
  const p = new Pic(14, 15);
  p.rect(1, 0, 12, 12, 3).rect(0, 1, 14, 10, 3).rect(1, 1, 12, 10, 0).rect(5, 11, 4, 1, 0).rect(5, 12, 4, 1, 3).rect(6, 12, 2, 1, 0).rect(6, 13, 2, 1, 3);
  return [k, p.draw(Pic.from(rows), 3, 3)];
})) as Record<'shock' | 'heart' | 'huh' | 'dots', Pic>;
/** Which grass a square gets. */
export const grass = (x: number, y: number) => { const n = noise(x, y); return GRASS[n < 0.45 ? 0 : n < 0.8 ? 1 : 2]; };
