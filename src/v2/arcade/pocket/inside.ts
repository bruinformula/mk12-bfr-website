import { Pic } from './screen';

// Everything indoors: floors, walls and furniture.

export const FLOOR = (() => { const p = new Pic(16, 16, 0); return p.rect(0, 7, 16, 1, 1).rect(0, 15, 16, 1, 1).rect(5, 0, 1, 7, 1).rect(12, 8, 1, 7, 1); })();
/** Smooth concrete with a crack or two. */
export const CONCRETE = [0, 1].map((n) => { const p = new Pic(16, 16, 0).rect(0, 15, 16, 1, 1).rect(15, 0, 1, 16, 1); return n ? p.dot(4, 6, 1).dot(5, 7, 1).dot(6, 7, 1).dot(7, 8, 1) : p; });
export const WALL = [new Pic(16, 16, 1).rect(0, 0, 16, 2, 3), new Pic(16, 16, 1).rect(0, 11, 16, 1, 3).rect(0, 12, 16, 3, 2).rect(0, 15, 16, 1, 3)];
export const MAT = new Pic(16, 16, 0).box(0, 2, 16, 12, 2).rect(2, 4, 12, 1, 1).rect(2, 11, 12, 1, 1).rect(7, 5, 2, 4, 0).rect(5, 8, 6, 1, 0).rect(6, 9, 4, 1, 0).rect(7, 10, 2, 1, 0);

export const BED = new Pic(16, 36).box(0, 0, 16, 36, 0).rect(1, 1, 14, 4, 2).rect(1, 5, 14, 1, 3).box(2, 7, 12, 8, 0).rect(3, 13, 10, 1, 1)
  .rect(1, 17, 14, 16, 2).rect(1, 17, 14, 3, 0).rect(1, 16, 14, 1, 3).rect(1, 20, 14, 1, 3).rect(4, 21, 1, 12, 1).rect(11, 21, 1, 12, 1).rect(1, 33, 14, 2, 1).rect(1, 32, 14, 1, 3);
/** A desk with an open laptop and a lamp. */
export const DESK = new Pic(32, 26).box(0, 10, 32, 7, 1).rect(1, 11, 30, 1, 0).box(1, 16, 30, 10, 2).box(19, 18, 10, 7, 1).rect(23, 21, 2, 1, 3).rect(3, 17, 14, 9, 3)
  .box(5, 0, 15, 10, 1).rect(7, 2, 11, 6, 0).rect(8, 3, 6, 1, 2).rect(8, 5, 8, 1, 2).box(4, 10, 17, 4, 0).rect(6, 11, 13, 1, 2).rect(25, 5, 2, 6, 3).box(22, 1, 8, 5, 0).rect(23, 10, 6, 2, 3);
export const SHELF = (() => {
  const p = new Pic(16, 28).box(0, 0, 16, 28, 2);
  for (const y of [2, 11, 20]) { p.rect(2, y, 12, 6, 3); [0, 1, 2, 3].forEach((n) => p.rect(2 + n * 3, y + (n + y) % 3, 2, 6 - (n + y) % 3, (n + y) % 2)); }
  return p;
})();
export const WINDOW = new Pic(28, 18).box(0, 0, 28, 18, 0).box(2, 2, 24, 13, 0).rect(13, 2, 2, 13, 3).rect(4, 4, 5, 1, 1).rect(18, 6, 6, 1, 1).rect(3, 11, 10, 3, 1).rect(15, 12, 10, 2, 1);
/** A poster of a race car. */
export const POSTER = new Pic(24, 18).box(0, 0, 24, 18, 2).rect(2, 2, 20, 9, 0).rect(5, 8, 12, 2, 3).rect(9, 6, 4, 2, 3).rect(4, 5, 3, 2, 3).rect(5, 9, 3, 2, 3).rect(14, 9, 3, 2, 3).rect(4, 13, 16, 1, 0).rect(7, 15, 10, 1, 0);
export const RUG = (() => { const p = new Pic(48, 32).box(0, 0, 48, 32, 1).box(3, 3, 42, 26, 0, 2); for (let x = 0; x < 42; x++) for (let y = 0; y < 26; y++) if ((Math.floor(x / 6) + Math.floor(y / 6)) % 2) p.dot(3 + x, 3 + y, 1); return p.box(3, 3, 0, 0, 0); })();

/** Tools on a board, each with its outline. One is missing. */
export const TOOLS = (() => {
  const p = new Pic(66, 26).box(0, 0, 66, 26, 0);
  for (let y = 3; y < 24; y += 4) for (let x = 3; x < 64; x += 4) p.dot(x, y, 1);
  [5, 13, 21].forEach((x, n) => { const h = 18 - n * 3; p.rect(x, 4, 5, 4, 3).rect(x + 2, 4, 1, 2, 0).rect(x + 1, 8, 3, h - 6, 2).rect(x, h, 5, 4, 3).rect(x + 2, h + 2, 1, 2, 0); });
  p.rect(30, 4, 9, 5, 3).rect(33, 9, 3, 12, 2).rect(32, 9, 1, 12, 3).rect(36, 9, 1, 12, 3);
  p.box(44, 4, 5, 9, 2).rect(46, 13, 1, 8, 3);
  for (let i = 0; i < 9; i += 2) p.dot(54 + i, 6, 2).dot(54 + i, 16, 2).dot(54, 6 + i, 2).dot(62, 6 + i, 2);
  return p;
})();
export const BOARD = (() => {
  const p = new Pic(46, 24).box(0, 0, 46, 22, 0).rect(2, 21, 42, 3, 2).rect(6, 21, 6, 1, 0);
  [4, 8, 12].forEach((y, n) => p.rect(4, y, 14 - n * 3, 1, 3));
  p.rect(24, 12, 16, 1, 3).rect(27, 9, 7, 3, 2).box(24, 11, 5, 5, 0).box(35, 11, 5, 5, 0).rect(22, 6, 5, 1, 3);
  return p.rect(4, 16, 9, 1, 2).rect(30, 5, 12, 1, 2);
})();
/** Where a car used to be: four stands and a card. */
export const STANDS = (() => {
  const p = new Pic(48, 24);
  p.rect(4, 19, 42, 4, 1);
  for (const x of [5, 33]) p.rect(x + 4, 7, 2, 10, 2).rect(x + 1, 6, 8, 3, 3).rect(x + 3, 9, 1, 8, 3).rect(x + 6, 9, 1, 8, 3).rect(x, 17, 10, 4, 3).rect(x + 1, 18, 8, 1, 2);
  return p.box(18, 9, 12, 8, 0).rect(20, 11, 8, 1, 2).rect(20, 13, 5, 1, 2).rect(23, 17, 2, 4, 3);
})();
/** The sofa, with someone who has clearly been here all night. */
export const SOFA = (() => {
  const p = new Pic(48, 28);
  p.box(1, 2, 46, 15, 2).rect(2, 3, 44, 2, 1).box(0, 8, 7, 18, 2).box(41, 8, 7, 18, 2).box(6, 14, 36, 11, 1).rect(3, 26, 4, 2, 3).rect(41, 26, 4, 2, 3);
  p.box(8, 7, 11, 11, 3).rect(9, 11, 9, 6, 0).rect(10, 13, 2, 1, 3).rect(14, 13, 2, 1, 3).box(17, 10, 23, 10, 0).rect(20, 12, 1, 6, 2).rect(26, 12, 1, 6, 2).rect(32, 12, 1, 6, 2).box(37, 12, 5, 7, 3);
  return p;
})();
export const BENCH = (() => {
  const p = new Pic(48, 28).box(0, 12, 48, 6, 1).rect(1, 13, 46, 1, 0).box(2, 17, 44, 11, 2).rect(4, 19, 18, 8, 3).box(26, 19, 17, 4, 1).box(26, 23, 17, 4, 1);
  return p.box(4, 2, 14, 11, 3).rect(6, 4, 10, 6, 0).rect(7, 6, 3, 1, 2).rect(10, 5, 2, 1, 2).rect(12, 7, 3, 1, 2).box(24, 6, 9, 7, 2).rect(26, 4, 5, 2, 3).box(37, 8, 7, 5, 0).rect(44, 9, 2, 3, 3);
})();
