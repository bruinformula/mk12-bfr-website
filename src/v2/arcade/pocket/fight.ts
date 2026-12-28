import { play } from './audio';
import { choose, fighter, MOVES, use, type Fighter, type MoveId } from './battle';
import { CARS, type CarId } from './cars';
import { H, panel, type Pic, W, write } from './screen';
import type { Talk } from './talk';

// Shows a battle and asks what to do. The rules are in battle.ts.

/** The ground under a car. */
function patch(p: Pic, cx: number, cy: number, rx: number, ry: number) {
  for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); p.rect(cx - w, cy + y, w * 2, 1, 1); }
}
export const BOLT = [[2, 0], [1, 1], [0, 2], [1, 2], [2, 2], [3, 2], [2, 3], [1, 4], [0, 5]];
/** What sets each car apart while it waits: smoke, wind or sparks. `x`, `y` is the car's corner. */
function idle(p: Pic, car: CarId, back: boolean, x: number, y: number, beat: number) {
  if (car === 'mk7') {
    const [i, j] = back ? [x + 6, y + 27] : [x + 50, y + 9];
    const up = beat % 4;
    for (const [n, r] of [[0, 2], [1, 3]] as const) {
      const [cx, cy] = [i + n * 3 * (back ? -1 : 1), j - up * 2 - n * 6];
      p.rect(cx - r, cy - r + 1, r * 2, r * 2 - 2, 1).rect(cx - r + 1, cy - r, r * 2 - 2, r * 2, 1).rect(cx - r + 1, cy - r + 1, r, 1, 0);
    }
  } else if (car === 'mk8') {
    const slip = (beat % 4) * 4;
    for (const [n, j] of [6, 16, 33].entries()) p.rect(back ? x + 48 - slip + n * 3 : x - 4 + slip - n, y + (back ? j + 2 : j), 9 - n * 2, 1, 2);
  } else {
    const [i, j] = (back ? [[2, 14], [46, 10], [50, 42]] : [[5, 20], [52, 6], [20, 8]])[beat % 3];
    BOLT.forEach(([a, b]) => p.dot(x + i + a, y + j + b, 3));
  }
}
function badge(p: Pic, f: Fighter, hp: number, x: number, y: number, mine: boolean) {
  const { name, type } = CARS[f.car];
  const w = 78;
  write(p, name, x + 2, y);
  write(p, `L${f.level}`, x + w - 18, y);
  write(p, 'HP', x + 2, y + 10);
  p.box(x + 20, y + 10, w - 22, 7, 0);
  p.rect(x + 22, y + 12, Math.ceil((hp / f.most) * (w - 26)), 3, hp / f.most > 0.3 ? 2 : 3);
  const under = mine ? `${Math.ceil(hp)}/${f.most}` : type;
  write(p, under, x + w - under.length * 8 - 1, y + 19, mine ? 3 : 2);
  // A bracket that points at its car.
  if (mine) p.rect(x, y + 29, w, 2, 3).rect(x + w - 1, y + 9, 2, 22, 3).rect(x - 3, y + 30, 6, 1, 3);
  else p.rect(x, y + 29, w, 2, 3).rect(x - 1, y + 9, 2, 22, 3).rect(x + w - 3, y + 30, 6, 1, 3);
}

/** One car on screen, and what is happening to it. */
interface Shown { f: Fighter; hp: number; lunge: number; hurt: number; gone: number }
/** What Mk 11 does when it isn't listening. */
const DISTRACTED = ['Mk 11 is looking at a cone.', 'Mk 11 is pretending to be asleep.'];

export class Fight {
  private clock = 0;
  private in = 0;
  private mine: Shown;
  private theirs: Shown;
  private turn = 0;
  private ignored = 0;
  constructor(private o: { mine: CarId; theirs: CarId; level: number; rival: string; ties: number; /** It doesn't trust you yet. */ wary: boolean }, private talk: Talk, private wait: (s: number) => Promise<void>, private still: boolean, private tieUsed: () => void) {
    const make = (car: CarId, level: number): Shown => { const f = fighter(car, level); return { f, hp: f.hp, lunge: 0, hurt: 0, gone: 0 }; };
    this.mine = make(o.mine, o.level);
    this.theirs = make(o.theirs, 5);
  }

  /** Plays it to the end. Answers whether you won. */
  async run() {
    const { mine, theirs, o, talk } = this;
    const [me, them] = [CARS[o.mine].name, CARS[o.theirs].name];
    await this.wait(1);
    if (o.theirs === 'mk8') play.mk8();
    await talk.say(`${o.rival} wants to race! ${them} rolls out.`);
    play.mk11();
    await talk.say(`Go, ${me}!`, true);
    for (;;) {
      this.turn++;
      const move = await this.pick();
      if (move) await this.act(mine, theirs, move);
      if (!theirs.f.hp) break;
      await this.act(theirs, mine, choose(theirs.f, mine.f));
      if (!mine.f.hp) break;
    }
    const won = !theirs.f.hp;
    const loser = won ? theirs : mine;
    play.out();
    loser.gone = 0.001;
    await talk.say(won ? `${them} spun out!` : `${me} ran out of charge!`);
    if (won) play.win();
    await talk.say(won ? `You beat ${o.rival}!` : `${o.rival} is already celebrating.`);
    return won;
  }
  /** Asks for a move. Null when the turn went to something else. */
  private async pick(): Promise<MoveId | null> {
    const { mine, talk, o } = this;
    for (;;) {
      const i = await talk.ask('', ['DRIVE', 'BAG', 'CAR', 'RUN'], { x: 0, y: H - 44, w: W, cols: 2 });
      if (i === 0) {
        const { moves } = mine.f;
        const options = moves.map(({ id, left }) => { const m = MOVES[id]; return `${m.name.padEnd(9)}${m.uses ? `${left}/${m.uses}` : m.type ?? ''}`; });
        const n = await talk.ask('', options, { x: 0, y: H - 44, w: W, snug: true, back: true, at: Math.min(1, moves.length - 1) });
        if (n < 0) continue;
        if (!moves[n].left) { await talk.say(`No ${MOVES[moves[n].id].name} left!`); continue; }
        if (moves[n].id === 'regen' && mine.f.hp === mine.f.most) { await talk.say('Mk 11 is already full.'); continue; }
        // It ignores you on the second turn, and maybe once more.
        if (o.wary && this.ignored < 2 && (this.turn === 2 || (this.turn > 3 && Math.random() < 0.3))) {
          await talk.say(DISTRACTED[this.ignored++], true);
          return null;
        }
        return moves[n].id;
      }
      if (i === 1) {
        if (!o.ties) { await talk.say('Your bag has a granola bar and a calculus book. Neither one helps.'); continue; }
        if (mine.f.hp === mine.f.most) { await talk.say(`${o.ties} zip ties. Nothing is broken yet.`); continue; }
        if (!(await talk.yes(`Use a zip tie? You have ${o.ties}.`))) continue;
        o.ties--;
        this.tieUsed();
        mine.f.hp = Math.min(mine.f.most, mine.f.hp + 10);
        play.heal();
        await talk.say('Good as new. Do not look closely.', true);
        return null;
      }
      if (i === 2) await talk.say(o.wary ? 'Mk 11, POWER type. Strong against AERO. It is not sure about you.' : 'Mk 11, POWER type. Strong against AERO. It trusts you.');
      else await talk.say(`You can't run! ${o.rival} is standing in the doorway.`);
    }
  }
  private async act(a: Shown, b: Shown, id: MoveId) {
    const { talk } = this;
    const [name, other] = [CARS[a.f.car].name, CARS[b.f.car].name];
    await talk.say(`${name} used ${MOVES[id].name}!`, true);
    const out = use(a.f, b.f, id);
    if (out.kind === 'heal') { play.heal(); await this.wait(0.5); return talk.say(`${name} coasted and got ${out.by} HP back.`, true); }
    if (out.kind === 'haze') { play.miss(); await this.wait(0.3); return talk.say(`The air around ${other} gets messy.`, true); }
    a.lunge = 1;
    await this.wait(0.18);
    if (out.kind === 'miss') { play.miss(); return talk.say(`${name} slid wide and missed!`, true); }
    if (MOVES[id].type === 'POWER') play.zap(); else play.hit();
    b.hurt = 0.55;
    await this.wait(0.7);
    if (out.match) await talk.say(out.match > 0 ? `${MOVES[id].type} beats ${CARS[b.f.car].type}! That hurt.` : `${other} barely noticed.`, true);
  }

  update(dt: number) {
    this.clock += dt;
    this.in = this.still ? 1 : Math.min(1, this.in + dt / 0.9);
    for (const s of [this.mine, this.theirs]) {
      // The bar empties slowly, so you can watch it.
      s.hp += Math.sign(s.f.hp - s.hp) * Math.min(Math.abs(s.f.hp - s.hp), this.still ? 99 : dt * 14);
      s.lunge = Math.max(0, s.lunge - dt * 3.5);
      s.hurt = Math.max(0, s.hurt - dt);
      if (s.gone) s.gone = this.still ? 1 : Math.min(1, s.gone + dt * 1.6);
    }
  }
  draw(pic: Pic) {
    const { still } = this;
    const away = Math.round((1 - this.in) * 150);
    const beat = still ? 0 : Math.floor(this.clock * 4);
    // They tremble a little, the way an engine or a nervous driver does.
    const shake = this.in < 1 || still ? 0 : beat % 2;
    pic.rect(0, 0, W, H, 0);
    patch(pic, 126 - away, 54, 32, 5);
    patch(pic, 34 + away, 96, 36, 6);
    const car = (s: Shown, back: boolean, x: number, y: number, way: number) => {
      if (s.gone >= 1) return;
      if (this.in === 1 && !s.gone) idle(pic, s.f.car, back, x, y, beat);
      if (s.hurt && !still && Math.floor(s.hurt * 11) % 2) return;
      const push = still ? 0 : Math.round(Math.sin(s.lunge * Math.PI) * 10) * way;
      const slide = Math.round(s.gone ** 2 * 90) * -way;
      pic.draw(back ? CARS[s.f.car].back : CARS[s.f.car].front, x + push + slide, y - Math.round(push * 0.4) + (back ? -shake : shake));
    };
    car(this.theirs, false, 98 - away, 2, -1);
    car(this.mine, true, 4 + away, 44, 1);
    panel(pic, 0, H - 44, W, 44);
    if (this.in < 1) return;
    badge(pic, this.theirs.f, this.theirs.hp, 6, 6, false);
    badge(pic, this.mine.f, this.mine.hp, 76, 66, true);
  }
}
