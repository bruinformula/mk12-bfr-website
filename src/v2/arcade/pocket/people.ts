import { Pic } from './screen';

// Everyone is 16 by 16 pixels and built from the same drawings, with their own shades and extras.

export type Dir = 'down' | 'up' | 'left' | 'right';
// K edge, H hair, h shine, S skin, J jacket, B bag, b bag pocket, P legs
const FRONT = [
  '................',
  '....KKKKKKKK....',
  '...KHHHHHHHHK...',
  '..KHHhhHHHHHHK..',
  '..KHhHHHHHHHHK..',
  '..KHHSHHHSHHHK..',
  '..KHSSSSSSSSHK..',
  '..KKSKSSSSKSKK..',
  '..KSSKSSSSKSSK..',
  '...KSSSSSSSSK...',
  '...KKKSSSSKKK...',
  '..KJJBJJJJBJJK..',
  '..KSJBJJJJBJSK..',
  '...KKJJJJJJKK...',
  '....KPPKKPPK....',
  '....KKK..KKK....',
];
const BACK = [
  '................',
  '....KKKKKKKK....',
  '...KHHHHHHHHK...',
  '..KHHhhHHHHHHK..',
  '..KHhHHHHHHHHK..',
  '..KHHHHHHHHHHK..',
  '..KHHHHHHHHHHK..',
  '..KHHHHHHHHHHK..',
  '...KHHHHHHHHK...',
  '...KKHHHHHHKK...',
  '..KJKKKKKKKKJK..',
  '..KJKBbbbbBKJK..',
  '..KSKBBBBBBKSK..',
  '...KKBBBBBBKK...',
  '....KPPKKPPK....',
  '....KKK..KKK....',
];
const SIDE = [
  '................',
  '.....KKKKKKK....',
  '....KHHHHHHHK...',
  '...KHHhhHHHHHK..',
  '...KHhHHHHHHHK..',
  '...KSSHHHHHHHK..',
  '...KSSSSHHHHHK..',
  '...KSKSSSHHHK...',
  '...KSKSSSSHHK...',
  '....KSSSSSKK....',
  '.....KKKKKKKK...',
  '.....KJJJJKBBK..',
  '.....KJSSJKBbK..',
  '.....KJJJJKBBK..',
  '.....KPPPPKKK...',
  '.....KKKKKK.....',
];
/** The last three rows while a foot is in the air. */
const FRONT_STEP = ['...KSJJJJJJKK...', '....KPPKKKK.....', '....KKK.........'];
const BACK_STEP = ['...KSBBBBBBKK...', '....KPPKKKK.....', '....KKK.........'];
const SIDE_STEP = ['.....KJJJJKBBK..', '....KPPKKPPKK...', '....KKK..KKK....'];

/** Drawn over a head: a cap from the front, back and left side. It starts at the top row. */
const CAP: Record<'down' | 'up' | 'left', string[]> = {
  down: ['................', '....KKKKKKKK....', '...KCCCCCCCCK...', '..KCCCccccCCCK..', '..KCCCccccCCCK..', '.KKKKKKKKKKKKKK.'],
  up: ['................', '....KKKKKKKK....', '...KCCCCCCCCK...', '..KCCCCCCCCCCK..', '..KCCCKKKKCCCK..', '..KKKKHHHHKKKK..'],
  left: ['................', '.....KKKKKKK....', '....KCCCCCCCK...', '...KCCCCCCCCCK..', '...KcCCCCCCCCK..', '.KKKKKKKKKKKKK..'],
};
/** A mug held in front. */
const MUG = [[4, 11, 3], [5, 11, 3], [6, 11, 3], [3, 12, 3], [4, 12, 0], [5, 12, 0], [6, 12, 3], [4, 13, 3], [5, 13, 3], [6, 13, 3]];

export interface Looks { hair: number; jacket: number; bag: number; legs: number; cap?: boolean; mug?: boolean }
const LOOKS = {
  you: { hair: 2, jacket: 1, bag: 2, legs: 2 },
  palm: { hair: 3, jacket: 2, bag: 2, legs: 1, cap: true, mug: true },
  roommate: { hair: 1, jacket: 0, bag: 0, legs: 2 },
  seeker: { hair: 3, jacket: 0, bag: 1, legs: 1 },
  blake: { hair: 1, jacket: 3, bag: 2, legs: 2 },
  guard: { hair: 3, jacket: 1, bag: 2, legs: 2, cap: true },
  keen: { hair: 1, jacket: 2, bag: 1, legs: 1, cap: true },
} satisfies Record<string, Looks>;
export type Who = keyof typeof LOOKS;

/** Standing, then a step with one foot and a step with the other. */
export type Person = Record<Dir, [Pic, Pic, Pic]>;
function person(l: Looks): Person {
  const ink = { K: 3, H: l.hair, h: Math.max(0, l.hair - 1), S: 0, J: l.jacket, B: l.bag, b: l.bag ? l.bag - 1 : 1, P: l.legs, C: l.jacket === 2 ? 2 : 1, c: 0 };
  const make = (rows: string[], way: 'down' | 'up' | 'left', step?: string[]) => {
    const p = Pic.from(step ? [...rows.slice(0, 13), ...step] : rows, ink);
    if (l.cap) p.draw(Pic.from(CAP[way], ink), 0, 0);
    if (l.mug && way === 'down') MUG.forEach(([x, y, s]) => p.dot(x, y, s));
    return p;
  };
  const [side, stride] = [make(SIDE, 'left'), make(SIDE, 'left', SIDE_STEP)];
  const both = (rows: string[], way: 'down' | 'up', step: string[]): [Pic, Pic, Pic] => { const a = make(rows, way, step); return [make(rows, way), a, a.flip()]; };
  return { down: both(FRONT, 'down', FRONT_STEP), up: both(BACK, 'up', BACK_STEP), left: [side, stride, stride], right: [side.flip(), stride.flip(), stride.flip()] };
}
export const PEOPLE = Object.fromEntries(Object.entries(LOOKS).map(([k, l]) => [k, person(l)])) as Record<Who, Person>;

/* ---------- The cars, small enough to follow you ---------- */
// K edge, W wing, H helmet, V visor, B body, L bolt, T tire, D the dark parts
const CAR_FRONT = [
  '................',
  '....KKKKKKKK....',
  '....KWWWWWWK....',
  '....KKKKKKKK....',
  '.....KHHHHK.....',
  '.KKKKHHHHHHKKKK.',
  '.KTTKHVVVVHKTTK.',
  '.KTTKHVVVVHKTTK.',
  '.KTTKKHHHHKKTTK.',
  '.KTTKBBBLLBKTTK.',
  '.KTTKBBLLBBKTTK.',
  '.KKKKBLLLLBKKKK.',
  '....KBBLLBBK....',
  '..KKKBLLBBBKKK..',
  '..KWWWWWWWWWWK..',
  '..KKKKKKKKKKKK..',
];
const CAR_BACK = [
  '................',
  '................',
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '.KKKKHHHHHHKKKK.',
  '.KTTKHHHHHHKTTK.',
  '.KTTKBHHHHBKTTK.',
  '.KKKKKKKKKKKKKK.',
  '.KWWWWWWWWWWWWK.',
  '.KWWWWWWWWWWWWK.',
  '.KKKKKKKKKKKKKK.',
  '.KTTKDDDDDDKTTK.',
  '.KTTKDKKKKDKTTK.',
  '.KTTKDDDDDDKTTK.',
  '.KKKKKKKKKKKKKK.',
  '................',
];
const CAR_SIDE = [
  '................',
  '................',
  '......KKKK......',
  '.....KHHHHK.KKKK',
  '....KHHHHHHKKWWK',
  '....KVVVHHHKKWWK',
  '....KVVVHHHKKKKK',
  '.....KHHHHKKBBK.',
  '....KKKKKKBBBBK.',
  '..KKBBBLLBBBBBK.',
  '.KBKKKLLBBBKKKK.',
  'KWKTTTKLLBKTTTK.',
  'KWKTDTKBBBKTDTK.',
  'KKKTTTKKKKKTTTK.',
  '...KKK.....KKK..',
  '................',
];
function small(ink: Record<string, number>): Person {
  const three = (p: Pic): [Pic, Pic, Pic] => { const up = new Pic(16, 16).draw(p, 0, -1); return [p, up, up]; };
  const side = Pic.from(CAR_SIDE, ink);
  return { down: three(Pic.from(CAR_FRONT, ink)), up: three(Pic.from(CAR_BACK, ink)), left: three(side), right: three(side.flip()) };
}
export const SMALL = {
  mk11: small({ K: 3, W: 0, H: 0, V: 3, B: 2, L: 0, T: 2, D: 1 }),
  mk8: small({ K: 3, W: 2, H: 2, V: 0, B: 1, L: 1, T: 2, D: 1 }),
};
