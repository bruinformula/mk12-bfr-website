import type { Dir } from './people';
import { H, panel, W, wrap, write, type Pic } from './screen';
import { play } from './audio';

// The box at the bottom, and the menus that open over it. Both answer with a promise, so a scene reads like a script.

const LETTERS = 45;
const ROWS = 2;
interface Menu { options: string[]; at: number; cols: number; x: number; y: number; w: number; h: number; row: number; back: boolean; answer: (i: number) => void }
export interface MenuLook { x: number; y: number; w: number; cols?: number; /** B closes it and answers -1. */ back?: boolean; at?: number; /** Three rows in the space of the text box. */ snug?: boolean }

export class Talk {
  private lines: string[] = [];
  private shown = 0;
  private clock = 0;
  private done: (() => void) | null = null;
  /** Seconds to wait before going on without a press. */
  private linger = 0;
  private menu: Menu | null = null;
  constructor(private still: boolean, private tell: (words: string) => void) {}

  get open() { return this.lines.length > 0 || !!this.menu; }
  private get page() { return this.lines.slice(0, ROWS).join('').length; }
  private set(words: string) {
    this.lines = words ? wrap(words) : [];
    this.shown = this.still ? 999 : 0;
    this.clock = 0;
    if (words) this.tell(words);
  }
  /** Says something. `auto` goes on by itself, as in a battle. */
  say(words: string, auto = false) {
    this.set(words);
    this.linger = auto ? (this.still ? 1.6 : 0.8) : 0;
    return new Promise<void>((r) => { this.done = r; });
  }
  /** Shows a menu, and answers with the number of the choice. `words` stay in the box while it's open. */
  async ask(words: string, options: string[], look: MenuLook) {
    this.set(words);
    const cols = look.cols ?? 1;
    const answer = await new Promise<number>((r) => {
      this.menu = { options, at: look.at ?? 0, cols, x: look.x, y: look.y, w: look.w, h: look.snug ? 44 : Math.ceil(options.length / cols) * 12 + 18, row: look.snug ? 10 : 12, back: !!look.back, answer: r };
      this.tell(`${words} ${options.join(', ')}. ${options[this.menu.at]}?`.trim());
    });
    return answer;
  }
  yes(words: string) { return this.ask(words, ['Yes', 'No'], { x: W - 52, y: H - 86, w: 52, back: true }).then((i) => i === 0); }

  private close(i: number) {
    const { answer } = this.menu!;
    this.menu = null;
    this.lines = [];
    play.next();
    answer(i);
  }
  private next() {
    this.lines = this.lines.slice(ROWS);
    this.shown = this.still ? 999 : 0;
    this.clock = 0;
    if (this.lines.length) return;
    const { done } = this;
    this.done = null;
    done?.();
  }
  press() {
    if (this.shown < this.page) this.shown = this.page;
    else if (this.menu) this.close(this.menu.at);
    else if (this.lines.length) { play.next(); this.next(); }
  }
  back() {
    if (this.shown < this.page) this.shown = this.page;
    else if (this.menu) { if (this.menu.back) this.close(-1); }
    else this.press();
  }
  steer(dir: Dir) {
    const m = this.menu;
    if (!m || this.shown < this.page) return;
    const to = m.at + { up: -m.cols, down: m.cols, left: m.cols > 1 ? -1 : 0, right: m.cols > 1 ? 1 : 0 }[dir];
    if (to < 0 || to >= m.options.length || to === m.at) return;
    // Left and right stay on their own row.
    if ((dir === 'left' || dir === 'right') && Math.floor(to / m.cols) !== Math.floor(m.at / m.cols)) return;
    m.at = to;
    play.move();
    this.tell(m.options[to]);
  }
  update(dt: number) {
    if (!this.open) return;
    const was = Math.floor(this.shown);
    if (was < this.page) {
      this.shown = Math.min(this.page, this.shown + dt * LETTERS);
      if (Math.floor(this.shown / 3) !== Math.floor(was / 3)) play.letter();
      return;
    }
    this.clock += dt;
    if (this.linger && !this.menu && this.lines.length && this.clock > this.linger) this.next();
  }
  draw(pic: Pic) {
    const m = this.menu;
    if (this.lines.length) {
      panel(pic, 0, H - 44, W, 44);
      let left = Math.floor(this.shown);
      this.lines.slice(0, ROWS).forEach((line, i) => {
        write(pic, line.slice(0, Math.max(0, left)), 9, H - 33 + i * 14);
        left -= line.length;
      });
      if (!m && !this.linger && left >= 0 && (this.still || this.clock % 0.8 < 0.5)) for (let i = 0; i < 4; i++) pic.rect(W - 18 + i, H - 9 + i, 7 - i * 2, 1, 3);
    }
    if (!m || this.shown < this.page) return;
    panel(pic, m.x, m.y, m.w, m.h);
    const wide = Math.floor((m.w - 14) / m.cols);
    m.options.forEach((o, i) => {
      const [x, y] = [m.x + 8 + (i % m.cols) * wide, m.y + (m.row === 10 ? 9 : 11) + Math.floor(i / m.cols) * m.row];
      if (i === m.at) for (let k = 0; k < 4; k++) pic.rect(x + k, y + k, 1, 7 - k * 2, 3);
      write(pic, o, x + 7, y);
    });
  }
}
