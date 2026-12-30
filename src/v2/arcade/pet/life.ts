import type { Icon } from './lcd';

// What the car wants, how it feels about what you did, and what it grows up to be. No drawing and no sound in here.

/** The toy thinks eight times a second, like the cheap chip it is. */
export const TICKS = 8;
export type Need = Exclude<Icon, 'mood'>;
const NEEDS: Need[] = ['charge', 'tires', 'wash', 'fix', 'sleep'];
export type Stage = 'baby' | 'teen' | 'full';
export const ENDINGS = ['champion', 'menace', 'diva', 'asleep'] as const;
export type Ending = (typeof ENDINGS)[number];
export type State = 'crate' | 'hatch' | 'idle' | 'refuse' | 'ignore' | 'hunt' | 'grow' | 'comp' | 'end' | Icon;
export type Event = 'knock' | 'burst' | 'hello' | 'want' | 'happy' | 'treat' | 'refuse' | 'ignore' | 'sulk' | 'work' | 'hunt' | 'miss' | 'grow' | 'comp' | 'clatter' | 'end';

/** How long each state lasts, in ticks. Idle lasts until something happens, and the end until a new crate. */
const LENGTH: Record<Exclude<State, 'idle' | 'end'>, number> = { crate: 44, hatch: 22, refuse: 12, ignore: 16, hunt: 14 * TICKS, grow: 28, comp: 90, charge: 26, tires: 30, wash: 28, sleep: 34, fix: 26, mood: 18 };
/** When the crate shakes, in ticks. */
export const KNOCKS = [[8, 11], [20, 25], [32, 44]];
/** Competition day: how long the banner stays up, then when the car reaches each cone, in ticks. */
export const BANNER = 18;
export const CONES = [30, 40, 50, 60];
/** How old it is, in ticks since it hatched, when each stage is over. */
const GROWN: Record<Stage, number> = { baby: 50 * TICKS, teen: 108 * TICKS, full: 150 * TICKS };
/** How far right it can drive before it runs out of screen. */
const ROOM: Record<Stage, number> = { baby: 19, teen: 15, full: 7 };
/** How long it waits before it gets upset, in ticks. */
const PATIENCE = 14 * TICKS;
export const HEARTS = 4;
/** Places a loose bolt can hide, back to front. */
export const SPOTS = 4;
/** This many mistakes make a cone menace. This many tires it never asked for make a diva. */
const TROUBLE = 3;
const SPOILED = 3;

export class Life {
  state: State = 'crate';
  /** Ticks since this state began. */
  n = 0;
  stage: Stage = 'baby';
  /** What it was before it last grew. */
  was: Stage = 'baby';
  /** Who it turned into. It shows once the car is full grown. */
  kind: Exclude<Ending, 'asleep'> = 'champion';
  ending: Ending = 'champion';
  want: Need | null = null;
  hearts = 2;
  /** Just looked after: it shows for a moment. */
  glad = 0;
  x = 10;
  left = false;
  walking = false;
  /** The hunt for a rattle: where you are looking, and where the loose bolt is. */
  spot = 0;
  bolt = 0;
  /** Ticks left of a poke in the wrong place. */
  missed = 0;
  private age = 0;
  private trouble = 0;
  private treats = 0;
  private ignored = false;
  private waited = 0;
  private calm = 4 * TICKS;
  private bag: Need[] = [];

  constructor(private tell: (e: Event) => void) {}

  get born() { return this.state !== 'crate' && this.state !== 'hatch'; }
  get busy() { return this.state !== 'idle'; }
  /** From competition day on, it is out of your hands. */
  get done() { return this.state === 'comp' || this.state === 'end'; }

  private to(state: State) { this.state = state; this.n = 0; }

  tick() {
    this.n++;
    if (this.born) this.age++;
    if (this.missed) this.missed--;
    if (this.state === 'crate' && KNOCKS.some(([a, b]) => this.n >= a && this.n < b) && this.n % 2 === 0) this.tell('knock');
    if (this.state === 'comp' && this.ending === 'menace' && CONES.includes(this.n)) this.tell('clatter');
    if (this.state === 'end') return;
    if (this.state !== 'idle') {
      if (this.n >= LENGTH[this.state]) this.finish(this.state);
      return;
    }
    if (this.glad) this.glad--;
    else if (this.age >= GROWN[this.stage]) return this.grow();
    this.wander();
    if (!this.want) {
      if (--this.calm > 0) return;
      // Everything comes up once before anything repeats.
      if (!this.bag.length) this.bag = [...NEEDS].sort(() => Math.random() - 0.5);
      this.want = this.bag.pop()!;
      this.waited = 0;
      this.ignored = false;
      this.walking = false;
      this.tell('want');
      return;
    }
    this.waited++;
    if (this.waited % PATIENCE === 0) {
      this.hearts = Math.max(0, this.hearts - 1);
      this.trouble++;
      this.tell('sulk');
    } else if (this.waited % (5 * TICKS) === 0) this.tell('want');
  }

  private grow() {
    if (this.stage === 'full') {
      this.ending = this.hearts ? this.kind : 'asleep';
      this.want = null;
      this.to('comp');
      return this.tell('comp');
    }
    this.was = this.stage;
    this.stage = this.stage === 'baby' ? 'teen' : 'full';
    if (this.stage === 'full') this.kind = this.treats >= SPOILED ? 'diva' : this.trouble >= TROUBLE ? 'menace' : 'champion';
    this.x = Math.min(this.x, ROOM[this.stage]);
    this.to('grow');
    this.tell('grow');
  }

  private finish(was: Exclude<State, 'idle' | 'end'>) {
    this.to(was === 'crate' ? 'hatch' : was === 'comp' ? 'end' : 'idle');
    if (was === 'crate') this.tell('burst');
    else if (was === 'hatch') { this.glad = 12; this.tell('hello'); }
    else if (was === 'grow') this.glad = 14;
    else if (was === 'comp') this.tell('end');
    else if (was === this.want) {
      this.want = null;
      this.hearts = Math.min(HEARTS, this.hearts + 1);
      this.glad = 14;
      this.calm = (5 + Math.random() * 4) * TICKS;
      this.tell('happy');
    } else if (was === 'tires') { this.treats++; this.glad = 14; this.tell('treat'); }
  }

  private wander() {
    // It stops to complain, and to celebrate.
    if (this.want || this.glad) { this.walking = false; return; }
    if (this.n % 12 === 0) {
      this.walking = Math.random() < 0.65;
      if (Math.random() < 0.35) this.left = !this.left;
    }
    if (!this.walking || this.n % 2) return;
    this.x += this.left ? -1 : 1;
    if (this.x <= 1) this.left = false;
    if (this.x >= ROOM[this.stage]) this.left = true;
  }

  /** The player picked an icon. Anything it didn't ask for gets a no, except that an older car never turns down new tires. */
  give(icon: Icon) {
    if (this.busy) return;
    const older = this.stage !== 'baby';
    if (icon !== 'mood' && icon !== this.want && !(older && icon === 'tires')) {
      this.trouble++;
      this.to('refuse');
      return this.tell('refuse');
    }
    // A teenager sometimes acts like it didn't hear you, but only once.
    if (this.stage === 'teen' && icon === this.want && !this.ignored && Math.random() < 0.4) {
      this.ignored = true;
      this.left = !this.left;
      this.to('ignore');
      return this.tell('ignore');
    }
    if (older && icon === 'fix') {
      this.spot = 0;
      this.missed = 0;
      this.bolt = Math.floor(Math.random() * SPOTS);
      this.to('hunt');
      return this.tell('hunt');
    }
    this.to(icon);
    if (icon !== 'mood') this.tell('work');
  }

  /* The hunt for a loose bolt. */
  look(by: number) { this.spot = (this.spot + by + SPOTS) % SPOTS; }
  poke() {
    if (this.spot === this.bolt) { this.to('fix'); this.tell('work'); return; }
    this.missed = 6;
    this.tell('miss');
  }
  giveUp() { this.to('idle'); }
}
