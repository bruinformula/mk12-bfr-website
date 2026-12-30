import { H, W, type Lcd, type Sprite } from './lcd';
import { BANNER, CONES, ENDINGS, HEARTS, KNOCKS, SPOTS, type Ending, type Life, type Need, type Stage } from './life';

// Every picture on the toy's screen. "#" is on, "o" is off, "." lets what's behind show.

/** The baby: a bare frame, all roll hoop and nose. The nose is on the right, and its wheels and face are drawn on top. */
const FRAME: Sprite = [
  '......#####.................',
  '.....#ooooo#................',
  '....#oo###oo#...............',
  '....#o#...#o#....######.....',
  '....#o#...#o#..##oooooo##...',
  '...#oo#...#oo##oooooooooo#..',
  '...#o#.....#oooooooooooooo#.',
  '..#oo#######ooooooooooooooo#',
  '..#oooooooooooooooooooooooo#',
  '..#o#####o####ooooooooooooo#',
  '..#oo###ooo##oooooooooooooo#',
  '..#ooo#ooooo#oooooooooooo##.',
  '..########################..',
];
/** The teenager: a rolling car with its battery on show. */
const ROLLER: Sprite = [
  '.......#####....................',
  '......#ooooo#...................',
  '......#o###o#......#######......',
  '.####.#o#.#o#....##ooooooo##....',
  '#oooo##o#.#o#..##ooooooooooo##..',
  '#o##o#oo#.#oo##ooooooooooooooo#.',
  '#o##o#o#...#ooooooooooooooooooo#',
  '#oooo#o#####ooooooooooooooooooo#',
  '#oooooooooooooooooooooooooooooo#',
  '#o######o####oooooooooooooooooo#',
  '#oooooooooooooooooooooooooooooo#',
  '.##############################.',
];
/** The full car: body, wings and a stripe. */
const RACER: Sprite = [
  '#########...............................',
  '#ooooooo#......#####....................',
  '#########.....#ooooo#...................',
  '#oo#.#........#o###o#....########.......',
  '#oo#.#.......#oo#.#o#..##oooooooo##.....',
  '#oo#.#......#ooo#.#oo##oooooooooooo##...',
  '####.#..#####ooo###oooooooooooooooooo#..',
  '.....###oooooooooooooooooooooooooooooo#.',
  '....#ooooooooooooooooooooooooooooooooo#.',
  '....#oo#########ooooooooooooooooooooooo#',
  '....#oo#########ooooooooooooooooooooo###',
  '....#ooooooooooooooooooooooooooooo######',
  '.....###################################',
];
const WHEEL: Sprite[] = [
  ['.#####.', '##ooo##', '#o#o#o#', '#oo#oo#', '#o#o#o#', '##ooo##', '.#####.'],
  ['.#####.', '##o#o##', '#oo#oo#', '#######', '#oo#oo#', '##o#o##', '.#####.'],
];
/** Each stage: its body, where its wheels and face go, and how far in from the back its tail starts. */
const CARS: Record<Stage, { body: Sprite; long: number; axles: number[]; face: [number, number]; tail: number }> = {
  baby: { body: FRAME, long: 28, axles: [3, 18], face: [16, 5], tail: 0 },
  teen: { body: ROLLER, long: 32, axles: [3, 21], face: [18, 4], tail: 0 },
  full: { body: RACER, long: 40, axles: [6, 27], face: [24, 4], tail: 4 },
};
const FACE = {
  calm: ['.........', '.##...##.', '.##...##.', '.........', '...#.#...', '....#....'],
  blink: ['.........', '.........', '###...###', '.........', '...#.#...', '....#....'],
  glad: ['.##...##.', '#..#.#..#', '.........', '..#####..', '..#ooo#..', '...###...'],
  sad: ['.........', '.##...##.', '.##...##.', '.........', '...###...', '..#...#..'],
  meh: ['.........', '####.####', '.##...##.', '.........', '....####.', '.........'],
  cross: ['.........', '##.....##', '..##.##..', '.##...##.', '.........', '..#####..'],
} satisfies Record<string, Sprite>;

const SIX: Sprite = ['.#####', '##....', '##....', '#####.', '##..##', '##..##', '##..##', '.####.'];
/** Laid over the crate, a little more each time it shakes. */
const CRACK: Sprite = ['.....##', '....##', '...##', '....##', '.....##', '......##', '.....##', '....##', '...##', '..##', '...##', '....##', '.....##', '....##', '...##'];
/** The top edge of the car cover: how high it is at each point along it. */
const COVER = [[0, 0], [2, 9], [5, 17], [8, 20], [12, 20], [16, 16], [20, 14], [25, 14], [29, 9], [32, 0]];
const PLANK: Sprite[] = [['########', '#oooooo#', '########'], ['..##....', '.#oo##..', '.#oooo#.', '..##oo#.', '....##..'], ['###', '#o#', '#o#', '#o#', '#o#', '#o#', '###']];
const HEART: Sprite[] = [['.##.##.', '#oo#oo#', '#ooooo#', '.#ooo#.', '..#o#..', '...#...'], ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']];
const WRENCH: Sprite = ['.#..#..', '##..##.', '##..##.', '.####..', '..##...', '..##...', '..##...', '..##...'];
const STAR: Sprite = ['..#..', '#.#.#', '.###.', '#.#.#', '..#..'];
const TWINKLE: Sprite = ['.#.', '###', '.#.'];
const BUBBLE: Sprite[] = [['.##.', '#oo#', '#oo#', '.##.'], ['.#.', '#o#', '.#.']];
const Z: Sprite = ['####', '..#.', '.#..', '####'];
const PLUG: Sprite = ['..###.', '###oo##', '..#oo#.', '###oo##', '..###.'];
const THOUGHT: Sprite = ['..###########..', '.#ooooooooooo#.', '#ooooooooooooo#', '#ooooooooooooo#', '#ooooooooooooo#', '#ooooooooooooo#', '#ooooooooooooo#', '#ooooooooooooo#', '#ooooooooooooo#', '.#ooooooooooo#.', '..###########..'];
/** What it is thinking of, 7 by 7. The same signs as the icons round the screen. */
const WANTS: Record<Need, Sprite> = {
  charge: ['....#..', '...##..', '..##...', '.#####.', '...##..', '..##...', '..#....'],
  tires: ['.#####.', '##ooo##', '#ooooo#', '#oo#oo#', '#ooooo#', '##ooo##', '.#####.'],
  wash: ['...#...', '..###..', '..###..', '.#####.', '#######', '#######', '.#####.'],
  sleep: ['..###..', '.##....', '##.....', '##.....', '##....#', '.######', '..####.'],
  fix: ['....#..', '...##.#', '...####', '..####.', '.###...', '###....', '.#.....'],
};

// What it wears.
const CAP: Sprite = ['...#####..', '..#ooooo#.', '.#ooooooo#', '##########'];
const CONE: Sprite = ['...##...', '...##...', '..#oo#..', '..####..', '.#oooo#.', '########'];
const TIPPED: Sprite = ['#.....', '##....', '#o##..', '#o#o##', '#o#o##', '#o##..', '##....', '#.....'];
const FLAG: Sprite = ['#######', '#.##.##', '##..#..', '#.##.##', '#######', '#......', '#......'];
const GLASSES: Sprite = ['#########', '####.####', '.##...##.'];

const TROPHY: Sprite = ['#########', '#.#ooo#.#', '#.#ooo#.#', '.##ooo##.', '...#o#...', '....#....', '..#####..'];
const CUP: Sprite = ['#######', '#.###.#', '.#####.', '..###..', '...#...', '...#...', '.#####.'];
const NOTE: Sprite = ['#########', '#ooooooo#', '#o###o#o#', '#ooooooo#', '#o#o###o#', '#ooooooo#', '#########'];
const ARROW: Sprite = ['..#..', '..#..', '#####', '.###.', '..#..'];
const BOLT: Sprite = ['####', '#oo#', '####'];
const LETTERS: Record<string, Sprite> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'], C: ['###', '#..', '#..', '#..', '###'], D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'],
  I: ['#', '#', '#', '#', '#'], M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], N: ['#..#', '##.#', '#.##', '#..#', '#..#'], O: ['###', '#.#', '#.#', '#.#', '###'],
  P: ['###', '#.#', '###', '#..', '#..'], R: ['##.', '#.#', '##.', '#.#', '#.#'], S: ['###', '#..', '###', '..#', '###'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], Z: ['###', '..#', '.#.', '#..', '###'], ' ': ['..', '..', '..', '..', '..'],
  1: ['.#', '##', '.#', '.#', '.#'], 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '###', '..#', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'], 6: ['###', '#..', '###', '#.#', '###'],
  '/': ['..#', '..#', '.#.', '#..', '#..'], '?': ['###', '..#', '.##', '...', '.#.'],
};
/** The sign over each ending, and its badge once found. */
const SIGNS: Record<Ending, string> = { champion: '1ST', menace: '66 CONES', diva: 'NEW TIRES', asleep: 'ZZZ' };
const BADGES: Record<Ending, Sprite> = { champion: CUP, menace: ['...#...', '..###..', '..#o#..', '..###..', '.#ooo#.', '.#####.', '#######'], diva: WANTS.tires, asleep: WANTS.sleep };

const FLOOR = H - 1;
type Face = keyof typeof FACE;
interface Pose { x?: number; face?: Face; up?: number; left?: boolean; roll?: boolean; /** Off the ground, wheels and all. */ air?: number; /** Its wheels aren't on it. */ bare?: boolean; stage?: Stage }
/** Where a car sits when it isn't wandering. */
const middle = (stage: Stage) => (W - CARS[stage].long) / 2;
/** `up` lifts the body and leaves the wheels on the ground, so it bounces on its suspension. */
function car(s: Lcd, life: Life, { stage = life.stage, x = middle(stage), face = 'calm', up = 0, left = false, roll = false, air = 0, bare = false }: Pose) {
  const { body, long, axles, face: [fx, fy] } = CARS[stage];
  const top = FLOOR - 5 - body.length - up - air;
  const on = (sprite: Sprite, at: number, y: number) => s.draw(sprite, x + (left ? long - at - sprite[0].length : at), top + y, left);
  on(body, 0, 0);
  if (!bare) for (const at of axles) on(WHEEL[roll ? 1 : 0], at, FLOOR - 7 - air - top);
  on(FACE[face], fx, fy);
  if (stage === 'teen') on(CAP, 17, -1);
  if (stage !== 'full') return;
  if (life.kind === 'champion') on(FLAG, 17, -5);
  else if (life.kind === 'menace') on(CONE, 25, -3);
  else on(GLASSES, fx, fy);
}
/** Letters as wide as they need to be, centered. */
function words(s: Lcd, text: string, y: number) {
  const all = [...text].map((ch) => LETTERS[ch]);
  let x = Math.floor((W - all.reduce((a, l) => a + l[0].length + 1, -1)) / 2);
  for (const l of all) { s.draw(l, x, y); x += l[0].length + 1; }
}
/** A checkered pattern. */
function checks(s: Lcd, x: number, y: number, w: number, h: number, size = 2, shift = 0) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.dot(x + i, y + j, (Math.floor((i + shift) / size) + Math.floor(j / size)) % 2 ? 0 : 1);
}
function crate(s: Lcd, x: number, y: number) {
  s.rect(x, y, 30, 20);
  for (const [a, b, w, h] of [[1, 1, 28, 3], [1, 16, 28, 3], [1, 5, 3, 10], [26, 5, 3, 10], [5, 5, 20, 10]]) s.rect(x + a, y + b, w, h, 0);
  for (const a of [2, 27]) for (const b of [2, 17]) s.dot(x + a, y + b);
  s.draw(SIX, x + 8, y + 6);
  s.draw(SIX, x + 16, y + 6);
}
/** A car under its cover, `wide` pixels across. */
function cover(s: Lcd, stage: Stage, down = 0) {
  const wide = CARS[stage].long + 4;
  const k = wide / 32;
  const [x, bottom] = [Math.floor((W - wide) / 2), FLOOR - 1 - down];
  const high = Array.from({ length: wide + 1 }, (_, i) => {
    const at = i / k;
    const next = Math.max(1, COVER.findIndex(([a]) => a >= at));
    const [[a, p], [b, q]] = [COVER[next - 1], COVER[next]];
    return Math.round(p + ((at - a) / (b - a)) * (q - p));
  });
  high.forEach((h, i) => {
    s.rect(x + i, bottom - h, 1, h, 0);
    const beside = Math.min(high[i - 1] ?? 0, high[i + 1] ?? 0);
    s.rect(x + i, bottom - h, 1, Math.max(1, h - beside));
    s.dot(x + i, bottom);
  });
  // Folds.
  for (const [at, from, lean] of [[7, 13, -2], [12, 15, 1], [18, 9, -1], [25, 10, 2]]) for (let i = 0; i < from; i++) s.dot(x + at * k + lean * (1 - i / from), bottom - i);
}
function snore(s: Lcd, n: number) {
  for (let i = 0; i < 3; i++) if (n > i * 4) s.draw(Z, 31 + i * 5, 11 - i * 5 - (n + i >> 2 & 1));
}

/** Competition day, once the banner is gone. */
function compete(s: Lcd, life: Life) {
  const n = life.n - BANNER;
  /** The ground going by. */
  const road = (gone: number) => { for (let i = 0; i < W; i++) if ((i + gone) % 8 < 5) s.dot(i, FLOOR); };
  const line = (x: number) => checks(s, x, 6, 4, FLOOR - 6);
  switch (life.ending) {
    case 'champion': {
      // Clean past every cone, and over the line.
      road(n * 2);
      for (const hit of CONES) s.draw(CONE, 40 + (hit - life.n) * 3, FLOOR - 9);
      line(44 + (54 - n) * 3);
      car(s, life, { x: 3 + Math.max(0, n - 54) * 3, face: n > 46 ? 'glad' : 'calm', roll: n % 4 < 2, up: beatOf(n) });
      return;
    }
    case 'menace': {
      road(n * 2);
      for (const [i, hit] of CONES.entries()) {
        const since = life.n - hit;
        if (since < 0) s.draw(CONE, 40 - since * 3, FLOOR - 6);
        else s.draw(since >> 1 & 1 ? TIPPED : CONE, 34 - since * (2 + i % 2), FLOOR - 8 - since * 6 + since * since * 0.45);
      }
      const hurt = CONES.some((hit) => life.n >= hit && life.n < hit + 3);
      car(s, life, { x: 2 + Math.max(0, n - 54) * 3, face: 'glad', roll: n % 4 < 2, up: hurt ? 2 : beatOf(n) });
      return;
    }
    case 'diva': {
      // It gets as far as the start line, and asks for new tires.
      const stop = Math.min(n * 2 - 42, 0);
      road(0);
      line(44);
      car(s, life, { x: stop, face: n > 24 ? 'meh' : 'calm', roll: stop < 0 && n % 4 < 2, left: n > 58 && n % 8 < 4 });
      if (n > 26 && n % 12 < 9) { s.draw(THOUGHT, 0, 0); s.draw(WANTS.tires, 4, 2); s.rect(5, 12, 2, 2); }
      return;
    }
    case 'asleep': {
      // Everyone else is racing. It is in bed, and there's a note.
      cover(s, life.stage);
      snore(s, n);
      if (n > 34) s.draw(NOTE, 19, Math.min(20, (n - 34) * 2 - 7));
    }
  }
}
const beatOf = (n: number) => Math.floor(n / 4) % 2;

export function paint(s: Lcd, life: Life, found: readonly Ending[]) {
  const { n, x, left, stage } = life;
  const { long, axles, tail } = CARS[stage];
  const home = middle(stage);
  const beat = beatOf(n);
  s.clear();

  switch (life.state) {
    case 'crate': {
      const shaking = KNOCKS.findIndex(([a, b]) => n >= a && n < b);
      const cracks = KNOCKS.filter(([a]) => n >= a).length;
      const [cx, cy] = [9 + (shaking >= 0 ? (n % 2 ? 1 : -1) : 0), FLOOR - 20 - (shaking >= 1 && n % 4 === 0 ? 1 : 0)];
      crate(s, cx, cy);
      if (cracks > 1) s.draw(CRACK.slice(0, cracks === 2 ? 7 : 15), cx + 11, cy + 1);
      if (shaking >= 0) for (const side of [cx - 4, cx + 32]) for (let i = 0; i < 3; i++) s.rect(side, cy + 3 + i * 5 + n % 2, 2, 1);
      return;
    }
    case 'hatch': {
      // It drops out of the crate, and squashes when it lands.
      const air = [6, 9, 11, 9, 5, 0, 0, 3, 2, 0][n] ?? 0;
      car(s, life, { face: n < 13 ? 'blink' : n % 4 < 2 ? 'calm' : 'blink', air, up: n === 5 || n === 9 ? -2 : 0 });
      for (let i = 0; i < 6; i++) {
        const side = i % 2 ? 1 : -1;
        const px = 21 + side * (4 + n * (1.6 + i * 0.35));
        const py = 14 - n * (2.4 - i * 0.2) + n * n * 0.42;
        s.draw(PLANK[(i + (n >> 1)) % 3], px, py);
      }
      if (n < 2) s.invert();
      return;
    }
    case 'idle': {
      const upset = life.hearts === 0;
      const hop = life.glad ? (n % 4 < 2 ? 3 : 0) : 0;
      const face: Face = life.glad ? 'glad' : life.want ? (upset ? 'cross' : 'sad') : n % 24 < 2 ? 'blink' : upset ? 'cross' : stage === 'teen' ? 'meh' : 'calm';
      // Its thoughts need the room, so it backs up to one side to complain.
      car(s, life, { x, left, face, up: hop + (hop ? 0 : beat), roll: life.walking && n % 4 < 2 });
      if (life.glad) for (const [i, [a, b]] of [[-4, 14], [long - 7, 7], [13, 5]].entries()) if ((n + i * 2) % 6 < 3) s.draw(TWINKLE, Math.min(W - 3, Math.max(0, x + a)), b);
      if (life.want && n % 8 < 6) {
        // A baby thinks over its nose. Older cars wear something there, so they think over their tail.
        const tx = Math.min(W - 15, Math.max(0, stage === 'baby' ? x + (left ? -2 : 15) : x + (left ? long - 15 : 0)));
        s.draw(THOUGHT, tx, 0);
        s.draw(WANTS[life.want], tx + 4, 2);
        s.rect(tx + (left ? 8 : 5), 12, 2, 2);
      }
      return;
    }
    case 'refuse': return car(s, life, { x, left: n % 4 < 2, face: 'cross' });
    case 'ignore': return car(s, life, { x, left, face: 'meh', up: beat });
    case 'hunt': {
      // Something rattles. The loose bolt jumps now and then, if you watch for it.
      const at = (i: number) => home + 3 + Math.round((i * (long - 8)) / (SPOTS - 1));
      const jump = n % 16 < 6;
      car(s, life, { x: home + (jump ? n % 2 : 0), face: life.missed ? 'cross' : jump ? 'sad' : 'calm' });
      if (jump) s.draw(BOLT, at(life.bolt) - 1, 11 - [0, 2, 3, 3, 2, 0][n % 16]);
      s.draw(ARROW, at(life.spot) - 2, life.missed ? 3 : beat);
      return;
    }
    case 'grow': {
      // The old shape and the new one trade places, then the new one stays.
      const fresh = n > 17 || n % 6 > 2;
      car(s, life, { stage: fresh ? stage : life.was, face: n > 17 ? 'glad' : 'blink', up: n > 17 && n % 4 < 2 ? 2 : 0 });
      if (n === 18) s.invert();
      return;
    }
    case 'comp':
      if (n < BANNER) {
        checks(s, 0, 0, W, 8, 4, n >> 1);
        words(s, 'COMP DAY', 14);
        checks(s, 0, H - 8, W, 8, 4, n >> 1);
      } else compete(s, life);
      return;
    case 'end': {
      // Its portrait, then every ending found so far, and back again.
      if (n % 64 >= 36) {
        words(s, `${found.length}/${ENDINGS.length}`, 3);
        ENDINGS.forEach((e, i) => {
          const bx = 1 + i * 12;
          s.rect(bx, 13, 11, 11); s.rect(bx + 1, 14, 9, 9, 0);
          if (found.includes(e)) s.draw(BADGES[e], bx + 2, 15);
          else s.draw(LETTERS['?'], bx + 4, 16);
        });
        return;
      }
      words(s, SIGNS[life.ending], 1);
      if (life.ending === 'asleep') { cover(s, stage); s.draw(NOTE, 19, 20); return; }
      car(s, life, { face: life.ending === 'diva' ? 'meh' : 'glad', up: beat });
      if (life.ending === 'champion') { s.draw(TROPHY, 1, 1); s.draw(TROPHY, W - 10, 1); }
      return;
    }
    case 'charge': {
      const cx = Math.min(W - long, 19);
      car(s, life, { x: cx, face: n > 18 ? 'glad' : beat ? 'blink' : 'calm', up: n > 8 ? n % 2 : 0 });
      const at = Math.min(n * 2, cx + tail - 5);
      s.rect(0, FLOOR - 9, at, 1);
      s.draw(PLUG, at, FLOOR - 11);
      s.rect(2, 2, 19, 8); s.rect(3, 3, 17, 6, 0); s.rect(21, 4, 2, 4);
      for (let i = 0; i < Math.min(4, Math.floor((n - 7) / 4)); i++) s.rect(4 + i * 4, 4, 3, 4);
      return;
    }
    case 'tires': {
      // Old wheels roll off to the left, new ones roll in from the right.
      const lift = n < 5 ? n : n > 24 ? Math.max(0, 29 - n) : 5;
      car(s, life, { up: lift, bare: true, face: n > 24 ? 'glad' : n % 10 < 2 ? 'blink' : 'calm' });
      s.rect(23, FLOOR - 3 - lift, 2, 3 + lift);
      for (const at of axles.map((a) => a + home)) {
        const away = n < 5 ? 0 : (n - 4) * 3.5;
        s.draw(WHEEL[n >> 1 & 1], at - away, FLOOR - 7);
        const come = Math.max(0, (24 - n) * 3.5);
        if (n > 13) s.draw(WHEEL[come ? n >> 1 & 1 : 0], at + come, FLOOR - 7);
      }
      return;
    }
    case 'wash': {
      const done = n > 21;
      car(s, life, { face: done ? 'glad' : 'blink', up: done && n % 4 < 2 ? 2 : 0 });
      if (done) { for (const [i, [a, b]] of [[5, 14], [39, 11], [27, 6]].entries()) if ((n + i) % 3) s.draw(TWINKLE, a, b); return; }
      s.rect(home + 1 + Math.abs((n * 3) % (2 * long - 16) - (long - 8)), 11, 7, 4);
      for (let i = 0; i < Math.min(14, n); i++) s.draw(BUBBLE[i % 2], home - 2 + (i * 11) % (long + 3), 12 + (i * 7) % 16 - ((n + i) % 4));
      return;
    }
    case 'sleep': {
      const down = Math.max(0, 6 - n) * 3;
      if (down) car(s, life, { face: 'blink' });
      cover(s, stage, down);
      snore(s, n - 10);
      return;
    }
    case 'fix': {
      const hit = n % 6 > 3 && n < 20;
      const at = stage === 'full' ? 7 : 15; // Clear of the flag.
      car(s, life, { face: n > 19 ? 'glad' : hit ? 'blink' : 'calm', up: hit ? -1 : 0 });
      if (n < 20) s.draw(WRENCH, at, hit ? 5 : 0);
      if (hit) { s.draw(STAR, at + 9, 6); s.draw(STAR, at - 8, 7); }
      return;
    }
    case 'mood': {
      for (let i = 0; i < HEARTS; i++) s.draw(HEART[i < life.hearts ? 1 : 0], 5 + i * 10, 3 - (i < life.hearts && (n + i) % 8 < 2 ? 1 : 0));
      car(s, life, { face: life.hearts > 2 ? 'glad' : life.hearts ? 'calm' : 'cross', up: beat });
    }
  }
}
