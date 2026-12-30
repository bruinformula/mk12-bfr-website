import type { Dir, Who } from './people';
import type { Place } from './screen';
import type { State } from './save';

// Each place as text, one letter per square.
//   outside:  . grass  = road  * flowers  ~ coolant  B bush  F fence  c cone  t tires  s sign  P palm
//   inside:   W wall  - wooden floor  o concrete  m doormat  t tires  c cone

export type MapId = 'room' | 'town' | 'shop';
export type Thing = 'shop' | 'home' | 'rival' | 'stand' | 'bed' | 'desk' | 'shelf' | 'window' | 'poster' | 'rug' | 'tools' | 'board' | 'stands' | 'sheet' | 'sofa' | 'bench';
type When = (s: State) => boolean;
/** Words for a square you face. `{you}` and `{rival}` become their names. */
export interface Spot { x: number; y: number; words: string; when?: When }
export interface Someone { who: Who; x: number; y: number; dir: Dir; /** Looks around now and then. */ restless?: boolean; when?: When }
export interface Door { x: number; y: number; to: MapId; at: { x: number; y: number; dir: Dir } }
export interface Map {
  place: Place;
  rows: string[];
  /** The square at the top left, and how many squares it blocks. None for a rug or something on the wall. */
  things: { kind: Thing; x: number; y: number; w?: number; h?: number; when?: When }[];
  signs: Spot[];
  people: Someone[];
  doors: Door[];
}

const ROOM: Map = {
  place: 'shop',
  rows: [
    'WWWWWWWWWW',
    'WWWWWWWWWW',
    '----------',
    '----------',
    '----------',
    '----------',
    '----------',
    '----------',
    '----m-----',
  ],
  things: [
    { kind: 'window', x: 2, y: 0 },
    { kind: 'poster', x: 6, y: 0 },
    { kind: 'rug', x: 3, y: 4 },
    { kind: 'bed', x: 1, y: 2, w: 1, h: 2 },
    { kind: 'desk', x: 5, y: 2, w: 2, h: 1 },
    { kind: 'shelf', x: 8, y: 2, w: 1, h: 1 },
  ],
  signs: [
    { x: 1, y: 2, words: 'Your bed. It won.' },
    { x: 1, y: 3, words: 'Your bed. It won.' },
    { x: 5, y: 2, words: '412 unread messages. The last one says "Cars are first come, first served. Be there at 8."' },
    { x: 6, y: 2, words: 'It is 11:47. The lamp is judging you.' },
    { x: 8, y: 2, words: 'Books about race cars. You have read the covers.' },
    { x: 2, y: 1, words: 'The sun is very high up.' },
    { x: 3, y: 1, words: 'The sun is very high up.' },
    { x: 7, y: 1, words: "A race car. One day you'll build one. Maybe today, if you hurry." },
  ],
  people: [],
  doors: [{ x: 4, y: 8, to: 'town', at: { x: 7, y: 14, dir: 'down' } }],
};

const TOWN: Map = {
  place: 'town',
  rows: [
    'BBBBBBBBBBBBBBBBBBBB',
    'B..................B',
    'B.........P.......PB',
    'B..................B',
    'B........t.........B',
    'B..c...............B',
    'B==================c',
    'B===================',
    'B..*==*s.........*.B',
    'B..*==*..........*.B',
    'B...==.............B',
    'B...==.............B',
    'BP..==.........FFFFB',
    'B...==.........~~~~B',
    'B...==========.~~~~B',
    'B...==========.~~~~B',
    'BP.*..**..**..*..**B',
    'BBBBBBBBBBBBBBBBBBBB',
  ],
  things: [
    { kind: 'shop', x: 2, y: 1, w: 6, h: 4 },
    { kind: 'stand', x: 14, y: 2, w: 3, h: 3 },
    { kind: 'home', x: 6, y: 10, w: 4, h: 4 },
    { kind: 'rival', x: 11, y: 10, w: 4, h: 4 },
  ],
  signs: [
    { x: 7, y: 8, words: 'FORMULA TOWN. Smells like tires.' },
    { x: 12, y: 13, words: "{rival}'s house. The doormat says TEAM CAPTAIN. It's written in marker." },
    { x: 14, y: 4, words: 'The menu has one item.' },
    { x: 15, y: 4, words: 'One taco, please. The cook hands you a zip tie. Close enough.' },
    { x: 16, y: 4, words: 'The menu has one item.' },
    { x: 9, y: 4, words: 'Old race tires. Nobody is allowed to throw them away.' },
    { x: 3, y: 5, words: "It's a cone. It has seen things." },
    { x: 19, y: 6, words: "It's a cone. It is guarding Route 1." },
  ],
  people: [
    { who: 'guard', x: 17, y: 6, dir: 'left' },
    { who: 'seeker', x: 12, y: 8, dir: 'down', restless: true },
    { who: 'keen', x: 3, y: 10, dir: 'right', restless: true },
    { who: 'roommate', x: 14, y: 14, dir: 'right' },
  ],
  doors: [
    { x: 7, y: 13, to: 'room', at: { x: 4, y: 7, dir: 'up' } },
    { x: 6, y: 4, to: 'shop', at: { x: 5, y: 10, dir: 'up' } },
  ],
};

const SHOP: Map = {
  place: 'shop',
  rows: [
    'WWWWWWWWWWWW',
    'WWWWWWWWWWWW',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    'oooooooooooo',
    'oooooootoooo',
    'oooooooooooc',
    'ooooomoooooo',
  ],
  things: [
    { kind: 'tools', x: 1, y: 0 },
    { kind: 'board', x: 6, y: 0 },
    { kind: 'stands', x: 0, y: 3, w: 3, h: 1 },
    { kind: 'stands', x: 4, y: 3, w: 3, h: 1 },
    { kind: 'sheet', x: 8, y: 3, w: 3, h: 1, when: (s) => !s.lifted },
    { kind: 'stands', x: 8, y: 3, w: 3, h: 1, when: (s) => s.lifted },
    { kind: 'sofa', x: 0, y: 7, w: 3, h: 1 },
    { kind: 'bench', x: 9, y: 6, w: 3, h: 1 },
  ],
  signs: [
    ...[0, 1, 2].map((x) => ({ x, y: 3, words: 'The card says MK 7. NOVA signed for it at 7:59.' })),
    ...[4, 5, 6].map((x) => ({ x, y: 3, words: 'The card says MK 8. {rival} signed for it at 8:00, twice.' })),
    ...[8, 9, 10].map((x) => ({ x, y: 3, words: "The card says MK 11. That's yours now.", when: (s: State) => s.car })),
    ...[0, 1, 2].map((x) => ({ x, y: 7, words: "Zzz... don't touch... the calipers... zzz..." })),
    ...[1, 2, 3, 4].map((x) => ({ x, y: 1, words: 'Every tool has an outline, so you can see which ones are missing. A 10 mm socket is missing.' })),
    ...[6, 7, 8].map((x) => ({ x, y: 1, words: 'A list says: 1. Build car. 2. Sleep. Number 2 is crossed out.' })),
    { x: 9, y: 6, words: 'A folder with 41 files. Every one of them is named FINAL.' },
    { x: 10, y: 6, words: 'A drill, a coffee, and a coffee with a drill bit in it.' },
    { x: 11, y: 6, words: 'A drill, a coffee, and a coffee with a drill bit in it.' },
    { x: 7, y: 9, words: 'Tires. They make a good chair.' },
    { x: 11, y: 10, words: "An indoor cone. It's having a better day than the others." },
  ],
  people: [
    { who: 'palm', x: 6, y: 5, dir: 'down' },
    { who: 'blake', x: 4, y: 6, dir: 'up', when: (s) => !s.race },
  ],
  doors: [{ x: 5, y: 11, to: 'town', at: { x: 6, y: 5, dir: 'down' } }],
};

export const MAPS: Record<MapId, Map> = { room: ROOM, town: TOWN, shop: SHOP };
