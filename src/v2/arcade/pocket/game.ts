import { play } from './audio';
import { CARS } from './cars';
import { BOLT, Fight } from './fight';
import { PEOPLE, SMALL, type Dir, type Who } from './people';
import { fresh, load, save, type State } from './save';
import { H, panel, type Display, type Pic, W, write } from './screen';
import { answers, dream } from './story';
import { Talk } from './talk';
import { World } from './world';

// What is on screen: the title, the dream, the world or a battle. Scenes in story.ts call the helpers here.

type Mode = 'title' | 'dream' | 'world' | 'fight';

/** The title picture. `beat` moves the car and its sparks. */
export function drawTitle(pic: Pic, beat: number) {
  pic.rect(0, 0, W, H, 0).rect(0, 82, W, 62, 1).rect(0, 82, W, 1, 3).rect(0, 84, W, 1, 0);
  const big = (words: string, y: number, size: number) => {
    const x = Math.round((W - words.length * 8 * size + size) / 2);
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 2], [1, 2], [2, 1]]) write(pic, words, x + i, y + j, 3, size);
    write(pic, words, x, y, 1, size);
  };
  write(pic, 'POCKET', 56, 7);
  big('FORMULA', 18, 2);
  // Mk 11, waiting for someone who is late.
  pic.draw(CARS.mk11.front, 52, 38 + (beat % 2));
  const [x, y] = [[46, 58], [108, 44], [66, 40]][beat % 3];
  BOLT.forEach(([a, b]) => pic.dot(x + a, y + b, 3));
}

export class Game {
  state: State = fresh();
  talk: Talk;
  world!: World;
  /** Who stands on the empty screen in the dream. */
  guest: Who | null = null;
  /** A picture shown in the middle, such as a car you just found. */
  picture: Pic | null = null;
  /** 0 is normal light, below 0 is darker. */
  light = 0;
  /** The card at the end of what is built so far. */
  ending = false;
  private mode: Mode = 'title';
  private fight: Fight | null = null;
  private fade = 3;
  private clock = 0;
  private wipe = 0;
  private sparks = 0;
  private waits: { left: number; go: () => void }[] = [];
  private lastDir: Dir | null = null;

  constructor(private display: Display, readonly still: boolean, tell: (words: string) => void) {
    this.talk = new Talk(still, tell);
    display.place = 'town';
    void this.title();
  }

  /* ---------- Helpers for scenes ---------- */
  wait(s: number) { return new Promise<void>((go) => { this.waits.push({ left: s, go }); }); }
  async fadeOut() { for (const n of this.still ? [3] : [1, 2, 3]) { this.fade = n; await this.wait(0.08); } }
  async fadeIn() { for (const n of this.still ? [0] : [2, 1, 0]) { this.fade = n; await this.wait(0.08); } }
  /** Sparks all over the screen. */
  async zap() { if (this.still) return; this.sparks = 0.5; await this.wait(0.55); }
  /** Saves the game where you stand. */
  keep() {
    const { you, id } = this.world;
    this.state.at = { map: id, x: you.x, y: you.y, dir: you.dir };
    save(this.state);
  }
  /** Puts you in the world, wherever the saved game says. */
  start() {
    this.world = new World(this.state, this.still, answers(this));
    this.world.enter(this.state.at.map, this.state.at);
    if (this.world.id === 'shop') { const blake = this.world.find('blake'); if (blake) this.world.follow(blake, SMALL.mk8, 3, 6, 'right'); }
    this.mode = 'world';
  }
  /** Plays a battle and comes back. Answers whether you won. */
  async battle(o: ConstructorParameters<typeof Fight>[0]) {
    play.battle();
    if (!this.still) { this.wipe = 0.001; await this.wait(0.8); }
    this.wipe = 0;
    this.fight = new Fight(o, this.talk, (s) => this.wait(s), this.still, () => { this.state.ties--; });
    this.mode = 'fight';
    const won = await this.fight.run();
    await this.fadeOut();
    this.fight = null;
    this.mode = 'world';
    await this.fadeIn();
    return won;
  }

  /* ---------- The title ---------- */
  private async title() {
    await this.fadeIn();
    const saved = load();
    let go = 1;
    if (saved) {
      go = await this.talk.ask('', ['Continue', 'New game'], { x: 30, y: 98, w: 100 });
      if (go === 1 && !(await this.talk.yes('Start over? Your saved game will be gone.'))) { void this.title(); return; }
    } else await this.talk.ask('', ['Press A'], { x: 40, y: 106, w: 80 });
    play.start();
    await this.fadeOut();
    if (saved && go === 0) {
      this.state = saved;
      this.start();
      return this.fadeIn();
    }
    this.state = fresh();
    this.mode = 'dream';
    await dream(this);
  }
  private drawDream(pic: Pic) {
    pic.rect(0, 0, W, H, 0);
    if (this.guest) pic.rect(74, 88, 54, 6, 1).draw(PEOPLE[this.guest].down[0].grow(4), 68, 30);
  }

  /* ---------- Buttons and every frame ---------- */
  press() {
    if (this.fade) return;
    if (this.talk.open) this.talk.press();
    else if (this.mode === 'world') this.world.press();
  }
  back() { if (this.talk.open) this.talk.back(); }
  update(dt: number, dir: Dir | null) {
    this.clock += dt;
    this.sparks = Math.max(0, this.sparks - dt);
    if (this.wipe) this.wipe = Math.min(1, this.wipe + dt / 0.7);
    // Goes through a copy: whatever ends a wait often starts the next one.
    const due = this.waits.filter((w) => (w.left -= dt) <= 0);
    this.waits = this.waits.filter((w) => w.left > 0);
    due.forEach((w) => w.go());
    if (dir && dir !== this.lastDir) this.talk.steer(dir);
    this.lastDir = dir;
    this.talk.update(dt);
    if (this.mode === 'fight') this.fight?.update(dt);
    else if (this.mode === 'world') this.world.update(dt, this.fade || this.talk.open ? null : dir);
  }
  draw() {
    const { display, mode } = this;
    const { pic } = display;
    if (mode === 'title') drawTitle(pic, this.still ? 0 : Math.floor(this.clock * 4));
    else if (mode === 'dream') this.drawDream(pic);
    else if (mode === 'fight') this.fight?.draw(pic);
    else if (this.ending) {
      pic.rect(0, 0, W, H, 0);
      write(pic, 'TO BE CONTINUED', 20, 30);
      pic.draw(SMALL.mk11.right[0].grow(2), 78, 54).draw(PEOPLE.you.right[0].grow(2), 46, 52).rect(40, 84, 80, 2, 3);
    } else this.world.draw(pic);
    if (this.picture) { panel(pic, 44, 16, 72, 72); pic.draw(this.picture, 52, 24); }
    this.talk.draw(pic);
    if (this.sparks) for (let i = 0; i < 26; i++) { const [x, y] = [Math.floor(Math.random() * W), Math.floor(Math.random() * H)]; BOLT.forEach(([a, b]) => pic.rect(x + a * 2, y + b * 2, 2, 2, 3)); }
    // A checkered flag covers the screen before a battle.
    if (this.wipe) for (let y = 0; y < 9; y++) for (let x = 0; x < 10; x++) if ((x + y) / 18 < this.wipe * 1.1) pic.rect(x * 16, y * 16, 16, 16, (x + y) % 2 ? 3 : 0);
    display.place = mode === 'fight' ? 'battle' : mode === 'world' && !this.ending ? this.world.map.place : 'town';
    display.fade = this.fade || (mode === 'world' && this.world.id === 'shop' && !this.wipe ? this.light : 0);
  }
}
