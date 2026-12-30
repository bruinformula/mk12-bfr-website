import './pocket.css';
import { reducedMotion } from '../../contract';
import { mute, muted, wake } from '../sound';
import { drawTitle, Game } from './game';
import type { Dir } from './people';
import { Display, H, W, write } from './screen';

// POCKET FORMULA, a Game Boy style adventure for the hidden arcade. This file has its buttons and keys.
//   game.ts     what is on screen, fades      story.ts    every scene and line of text
//   world.ts    walking around                maps.ts     the places
//   battle.ts   the rules of a battle         fight.ts    shows a battle
//   talk.ts     the text box and menus        save.ts     the saved game
//   screen.ts   the picture and letters       audio.ts    every sound
//   people.ts, cars.ts, tiles.ts, inside.ts   the drawings

const KEYS: Record<string, Dir | 'a' | 'b'> = {
  ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right',
  z: 'a', ' ': 'a', Enter: 'a', x: 'b', Backspace: 'b',
};
/** The title, for the screen of its cabinet. That screen is wider, so the sky and the ground carry on past both sides. */
export function pocketPoster() {
  const small = document.createElement('canvas');
  const display = new Display(small);
  drawTitle(display.pic, 0);
  write(display.pic, 'Press start', 36, 118);
  display.show();
  const poster = document.createElement('canvas');
  const side = 16;
  [poster.width, poster.height] = [W + side * 2, H];
  const g = poster.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(small, 0, 0, 1, H, 0, 0, side, H);
  g.drawImage(small, W - 1, 0, 1, H, W + side, 0, side, H);
  g.drawImage(small, side, 0);
  return poster;
}

/** Puts the game in `host` and starts it. `onLeave` runs when the player presses Esc or the leave button. `stop` removes everything. */
export function mountPocket(host: HTMLElement, onLeave: () => void) {
  const still = reducedMotion();
  const root = document.createElement('div');
  root.className = 'pocket';
  root.innerHTML = `
    <div class="pocket__top"><button type="button" data-do="sound"></button><button type="button" data-do="leave">Leave</button></div>
    <div class="pocket__shell">
      <div class="pocket__glass"><canvas role="img" aria-label="Pocket Formula, an adventure in the style of a 1990s handheld"></canvas></div>
      <p class="pocket__name">Pocket <b>Formula</b></p>
    </div>
    <div class="pocket__pad" aria-hidden="true"><i></i><i></i></div>
    <div class="pocket__keys"><button type="button" data-key="b" aria-label="B">B</button><button type="button" data-key="a" aria-label="A">A</button></div>
    <p class="pocket__said" aria-live="polite"></p>`;
  host.append(root);
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const [canvas, pad, said, speaker] = [$<HTMLCanvasElement>('canvas'), $('.pocket__pad'), $('.pocket__said'), $('[data-do="sound"]')];
  const display = new Display(canvas);
  const game = new Game(display, still, (words) => { said.textContent = words; });

  /* ---------- Size ---------- */
  function layout() {
    const [w, h] = [root.clientWidth, root.clientHeight];
    if (!w || !h) return;
    const tall = h > w * 1.1;
    const touch = matchMedia('(pointer: coarse)').matches || w < 700;
    root.classList.toggle('is-tall', tall);
    root.classList.toggle('has-pads', touch);
    const dots = devicePixelRatio || 1;
    const fit = tall && touch ? Math.min((w - 32) / W, (h - 330) / H) : touch ? Math.min((w - 390) / W, (h - 24) / H) : Math.min((w - 80) / W, (h - 150) / H);
    // Whole numbers of screen pixels keep every game pixel square.
    const k = Math.max(1, Math.floor(fit * dots)) / dots;
    canvas.style.width = `${W * k}px`;
    canvas.style.height = `${H * k}px`;
  }
  const watcher = new ResizeObserver(layout);
  watcher.observe(root);

  /* ---------- Buttons, keys and fingers ---------- */
  const off = new AbortController();
  /** Directions being held, newest last. The newest one wins. */
  let held: Dir[] = [];
  let thumb: number | null = null;
  let thumbDir: Dir | null = null;
  const press = (key?: string) => (key === 'b' ? game.back() : game.press());
  const mark = () => { speaker.textContent = muted() ? 'Sound off' : 'Sound on'; };
  mark();
  root.addEventListener('click', (e) => {
    wake();
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.do === 'leave') return onLeave();
    if (b.dataset.do === 'sound') { mute(!muted()); mark(); }
    // Fingers already pressed it on the way down. This is for keyboards and screen readers.
    else if (!e.detail) press(b.dataset.key);
    if (e.detail) b.blur();
  });
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  root.addEventListener('touchstart', (e) => { if (!(e.target as Element).closest('[data-do]')) e.preventDefault(); }, { passive: false });
  const steer = (e: PointerEvent) => {
    const box = pad.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2];
    if (Math.hypot(x, y) > box.width * 0.1) thumbDir = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
    pad.dataset.dir = thumbDir ?? '';
  };
  const lift = () => { thumb = thumbDir = null; pad.dataset.dir = ''; };
  root.addEventListener('pointerdown', (e) => {
    wake();
    const key = (e.target as Element).closest<HTMLElement>('[data-key]');
    if (key) { press(key.dataset.key); return; }
    if ((e.target as Element).closest('.pocket__pad')) { thumb = e.pointerId; pad.setPointerCapture(e.pointerId); steer(e); }
  });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === thumb) steer(e); });
  for (const end of ['pointerup', 'pointercancel'] as const) pad.addEventListener(end, (e) => { if (e.pointerId === thumb) lift(); });

  const name = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab' || e.key === 'Shift') return;
    const onButton = root.contains(document.activeElement) && document.activeElement?.closest('button');
    if (onButton && (e.key === 'Enter' || e.key === ' ')) return e.stopImmediatePropagation();
    if (e.key !== 'Escape' && !KEYS[name(e)]) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    wake();
    if (e.key === 'Escape') return onLeave();
    if (e.repeat) return;
    const k = KEYS[name(e)];
    if (k === 'a' || k === 'b') press(k);
    else held = [...held.filter((d) => d !== k), k];
  }, { signal: off.signal, capture: true });
  window.addEventListener('keyup', (e) => { held = held.filter((d) => d !== KEYS[name(e)]); }, { signal: off.signal, capture: true });
  window.addEventListener('blur', () => { held = []; lift(); }, { signal: off.signal });

  /* ---------- Every frame ---------- */
  let frame = 0;
  let last = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    game.update(dt, thumbDir ?? held[held.length - 1] ?? null);
    game.draw();
    display.show();
    frame = requestAnimationFrame(tick);
  };
  layout();
  frame = requestAnimationFrame(tick);

  return {
    stop() { cancelAnimationFrame(frame); off.abort(); watcher.disconnect(); root.remove(); },
  };
}
