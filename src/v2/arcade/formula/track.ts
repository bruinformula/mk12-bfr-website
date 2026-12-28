import { PLACES, type Kind } from './scenery';

// The road, made one leg at a time. The same seed every time, so players can learn it.

export interface Thing { kind: Kind; /** 0 is the middle of the road, 1 its right edge. */ x: number; gone?: boolean }
/** One slice of road, about a meter long. */
export interface Slice { curve: number; /** Height at its far end. */ y: number; leg: number; things: Thing[]; gate?: boolean }

export const LEG = 1300;
const START = 60;
/** 0 for the first leg, up to 1 for the hardest. */
export const hardness = (leg: number) => Math.min(1, leg / 7);

export class Track {
  slices: Slice[] = [];
  /** Where each leg ends. */
  gates: number[] = [];
  private seed = 66;

  constructor() { this.extend(); this.extend(); }

  private random = () => {
    this.seed = (this.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  at(i: number): Slice {
    while (i + 400 > this.slices.length) this.extend();
    return this.slices[Math.max(0, i)];
  }

  /** Adds the next leg. */
  private extend() {
    const { slices, random } = this;
    const leg = this.gates.length;
    const hard = hardness(leg);
    const from = slices.length;
    const end = from + LEG + (leg === 0 ? START : 0);
    const pick = (a: number, b: number) => a + random() * (b - a);
    const road = (enter: number, hold: number, leave: number, curve: number, climb: number) => {
      const y0 = slices.length ? slices[slices.length - 1].y : 0;
      const all = enter + hold + leave;
      for (let i = 0; i < all && slices.length < end; i++) {
        const bend = i < enter ? (i / enter) ** 2 : i < enter + hold ? 1 : 1 - smooth((i - enter - hold) / leave);
        slices.push({ curve: curve * bend, y: y0 + climb * smooth((i + 1) / all), leg, things: [] });
      }
    };
    if (leg === 0) road(20, 150, 20, 0, 0);
    let side = random() < 0.5 ? -1 : 1;
    while (slices.length < end) {
      const kind = random();
      // Climbs and drops even out, so the road never wanders far up or down.
      const climb = () => (random() < 0.7 ? pick(1800, 4200 + hard * 2000) * (slices[slices.length - 1].y > 0 ? -1 : 1) : 0);
      const bend = () => pick(2.2 + hard * 1.2, 4.2 + hard * 3.4);
      const long = () => Math.round(pick(35, 80));
      if (kind < 0.2) road(20, long(), 20, 0, climb());
      else if (kind < 0.68) {
        side = random() < 0.7 ? -side : side;
        road(40, long(), 40, side * bend(), climb());
      } else if (kind < 0.88) {
        const c = bend() * 0.9;
        road(30, 25, 30, side * c, climb());
        road(30, 25, 30, -side * c, climb());
      } else for (let i = 0; i < 3; i++) road(8, 14, 8, 0, (i % 2 ? -1 : 1) * pick(700, 1300));
    }
    this.gates.push(end);
    slices[end - 1].gate = true;
    slices[end - 1].things.push({ kind: 'gate', x: 0 });
    if (leg === 0) slices[14].things.push({ kind: 'start', x: 0 });
    this.dress(leg, from, end);
  }

  /** Puts trees, signs and cones along a leg. */
  private dress(leg: number, from: number, end: number) {
    const { slices, random } = this;
    const put = (i: number, kind: Kind, x: number) => { if (i > from && i < end) slices[i].things.push({ kind, x }); };
    const where = PLACES[leg % PLACES.length].name;
    for (let i = from + 4; i < end; i++) {
      const near = 1.5 + random() * 0.5;
      const far = 2.4 + random() * 3;
      const flip = random() < 0.5 ? -1 : 1;
      if (where === 'Coast' || where === 'Sunset') {
        if (i % 14 === 0) { put(i, 'palm', -1.55); put(i, 'palm', 1.55); }
        if (i % 5 === 0) put(i, random() < 0.6 ? 'palm' : 'bush', flip * far);
      } else if (where === 'Hills') {
        if (i % 4 === 0) put(i, random() < 0.6 ? 'pine' : 'bush', flip * (near + random() * 3));
      } else if (where === 'Night') {
        if (i % 18 === 0) { put(i, 'lamp', -1.3); put(i + 9, 'lamp', 1.3); }
        if (i % 9 === 0) put(i, 'palm', flip * far);
      } else {
        if (i % 5 === 0) put(i, (['pine', 'palm', 'bush'] as const)[Math.floor(random() * 3)], flip * (near + random() * 3));
      }
      if (i % 170 === 90) put(i, random() < 0.5 ? 'board' : 'poster', flip * 1.95);
    }
    // Arrows warn of a tight corner, on its outside.
    for (let i = from + 10; i < end - 30; i++) {
      const c = slices[i + 25].curve;
      if (Math.abs(c) > 4.4 && i % 12 === 0) put(i + 25, c > 0 ? 'right' : 'left', c > 0 ? -1.45 : 1.45);
    }
    if (leg === 0) for (let i = 6; i < 60; i += 6) { put(i, 'tires', -1.3); put(i, 'tires', 1.3); }
    // Rows of cones that close part of the road. The first leg has two, so everyone meets them early.
    const rows = leg === 0 ? 2 : 3 + Math.round(hardness(leg) * 4);
    for (let r = 0; r < rows; r++) {
      const i = Math.round(from + (leg === 0 ? 320 : 100) + ((r + random() * 0.5) / rows) * (LEG - (leg === 0 ? 420 : 220)));
      const s = random() < 0.5 ? -1 : 1;
      const reach = 0.35 + hardness(leg) * 0.35 + random() * 0.2;
      for (let k = 0; k < 7; k++) put(i + k * 5, 'cone', s * (0.95 - (reach * Math.min(k, 5)) / 5));
    }
  }
}
function smooth(t: number) { return t * t * (3 - 2 * t); }
