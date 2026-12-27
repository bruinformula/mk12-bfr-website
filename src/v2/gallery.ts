import './base.css';
import './gallery.css';
import { reducedMotion } from './contract';
import { PICTURES, type Picture } from './data-gallery';
import { mountHeader } from './sections/header';

// A wall of photos with no edges. Each column is a loop, and the columns loop sideways, so it goes on in every direction.

const params = new URLSearchParams(location.search);
const testing = import.meta.env.DEV && params.has('archive');
const pictures: Picture[] = testing ? (await import('./data-archive')).ARCHIVE : PICTURES;
const still = reducedMotion();

mountHeader(document.querySelector('header')!, '/', 'gallery.html');
const main = document.querySelector('main')!;
const words = testing
  ? 'Test only: old public domain pictures, not ours'
  : pictures.some((p) => !p.src) ? 'Placeholder photos for now' : '';
const touch = window.matchMedia('(pointer: coarse)').matches;
main.innerHTML = `
  <div class="wall" role="group" aria-label="Photos. Arrow keys move the wall."></div>
  <div class="wall__foot label">
    <h1>Gallery</h1>
    ${words ? `<p>${words}</p>` : ''}
    ${testing ? '<button type="button" class="wall__color key">Show original colors</button>' : ''}
    <p class="wall__hint">${touch ? 'Drag any way. Tap a photo.' : 'Drag or scroll any way. Click a photo.'}</p>
  </div>
  <dialog class="large" aria-label="Photo">
    <div class="large__photo"></div>
    <div class="large__foot label">
      <p aria-live="polite"></p>
      <div><button type="button" class="key" data-step="-1">Previous</button><button type="button" class="key" data-step="1">Next</button><button type="button" class="key" data-close>Close</button></div>
    </div>
  </dialog>`;
const wall = main.querySelector<HTMLElement>('.wall')!;
const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const inside = (p: Picture, large = false) =>
  p.src ? `<img src="${safe(large ? p.large ?? p.src : p.src)}" alt="${safe(p.alt ?? p.caption)}" draggable="false">` : `<span class="label">${safe(p.caption)}</span>`;

/* ---------- The wall ---------- */
interface Tile { el: HTMLButtonElement; index: number; x: number; y: number; w: number; h: number; loop: number; dx: number; dy: number }
let tiles: Tile[] = [];
let across = 1;
let view = { w: 0, h: 0 };
/** How far the wall has been moved, and how fast it is still going, in pixels per millisecond. */
const at = { x: 0, y: 0 };
const speed = { x: 0, y: 0 };
/** Where a key press or a focused photo is taking it. */
let goal: { x: number; y: number } | null = null;
const PER_COLUMN = 4;

const wrap = (v: number, size: number) => ((v % size) + size) % size;

function build() {
  view = { w: wall.clientWidth, h: wall.clientHeight };
  const gap = view.w < 700 ? 10 : 20;
  const width = Math.round(view.w < 700 ? view.w * 0.44 : Math.min(420, Math.max(230, view.w * 0.225)));
  const step = width + gap;
  // One column more than fits, so none is seen jumping from one side to the other.
  const columns = Math.max(Math.ceil(view.w / step) + 1, Math.ceil(pictures.length / PER_COLUMN));
  across = columns * step;
  tiles = [];
  const used = new Set<number>();
  const list = document.createDocumentFragment();
  for (let c = 0; c < columns; c++) {
    const column: Tile[] = [];
    let y = 0;
    let tallest = 0;
    // The same goes for the height: enough to fill the screen with one photo to spare.
    for (let i = 0; i < PER_COLUMN || y < view.h + tallest; i++) {
      // A tall screen needs more per column. The extras come from the far half of the list, so none repeats next to itself.
      const index = (c * PER_COLUMN + i + (i < PER_COLUMN ? 0 : Math.floor(pictures.length / 2))) % pictures.length;
      const p = pictures[index];
      const h = Math.round((width * p.h) / p.w);
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'wall__photo';
      el.innerHTML = inside(p);
      el.style.width = `${width}px`;
      el.style.height = `${h}px`;
      // Repeats are for the eye only. The keyboard and screen readers get each photo once.
      if (used.has(index)) { el.tabIndex = -1; el.setAttribute('aria-hidden', 'true'); }
      used.add(index);
      column.push({ el, index, x: c * step, y, w: width, h, loop: 0, dx: 0, dy: 0 });
      list.append(el);
      tallest = Math.max(tallest, h);
      y += h + gap;
    }
    // Columns start at different heights, or the photos would line up in rows.
    column.forEach((t) => { t.loop = y; t.y += ((c * 0.38) % 1) * y; });
    tiles.push(...column);
  }
  wall.replaceChildren(list);
  draw();
}

function draw() {
  for (const t of tiles) {
    t.dx = wrap(t.x + at.x + t.w, across) - t.w;
    t.dy = wrap(t.y + at.y + t.h, t.loop) - t.h;
    // Not `transform`: the shrink on a press would scale that too, and slide the photo out from under the pointer.
    t.el.style.translate = `${t.dx.toFixed(1)}px ${t.dy.toFixed(1)}px`;
    t.el.style.visibility = t.dx < view.w && t.dy < view.h ? '' : 'hidden';
  }
}

let frame = 0;
let last = 0;
function tick(now: number) {
  const dt = Math.min(40, now - last);
  last = now;
  if (goal) {
    const k = still ? 1 : 1 - Math.exp(-dt / 90);
    at.x += (goal.x - at.x) * k;
    at.y += (goal.y - at.y) * k;
    if (Math.hypot(goal.x - at.x, goal.y - at.y) < 0.3) { Object.assign(at, goal); goal = null; }
  } else {
    at.x += speed.x * dt;
    at.y += speed.y * dt;
    // Rolls to a stop.
    const k = Math.exp(-dt / 320);
    speed.x *= k;
    speed.y *= k;
    if (Math.hypot(speed.x, speed.y) < 0.008) speed.x = speed.y = 0;
  }
  draw();
  frame = goal || speed.x || speed.y ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
const halt = () => { goal = null; speed.x = speed.y = 0; };
const glide = (x: number, y: number) => { const from = goal ?? at; speed.x = speed.y = 0; goal = { x: from.x + x, y: from.y + y }; run(); };

/* Dragging. The wall stays under the pointer, then rolls on from the speed it was let go at. */
let drag: { id: number; x: number; y: number; t: number; far: number } | null = null;
let dragged = false;
wall.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || drag) return;
  halt();
  dragged = false;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, far: 0 };
});
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
  drag.far += Math.hypot(dx, dy);
  if (!dragged) {
    if (drag.far < 6) return;
    dragged = true;
    wall.setPointerCapture(drag.id);
    wall.classList.add('is-dragging');
  }
  at.x += dx;
  at.y += dy;
  const dt = Math.max(1, e.timeStamp - drag.t);
  // Averaged over a few moves, because single ones are uneven.
  const k = Math.min(1, dt / 50);
  speed.x += (dx / dt - speed.x) * k;
  speed.y += (dy / dt - speed.y) * k;
  Object.assign(drag, { x: e.clientX, y: e.clientY, t: e.timeStamp });
  draw();
});
const drop = (e: PointerEvent) => {
  if (!drag || e.pointerId !== drag.id) return;
  // Held still before letting go: no roll.
  if (!dragged || still || e.timeStamp - drag.t > 80) speed.x = speed.y = 0;
  drag = null;
  wall.classList.remove('is-dragging');
  run();
};
window.addEventListener('pointerup', drop);
window.addEventListener('pointercancel', drop);
wall.addEventListener('dragstart', (e) => e.preventDefault());

wall.addEventListener('wheel', (e) => {
  if (e.ctrlKey) return;
  e.preventDefault();
  halt();
  const unit = e.deltaMode === 1 ? 18 : 1;
  // Shift turns an ordinary mouse wheel sideways, as it does on any page.
  const sideways = e.shiftKey && !e.deltaX;
  at.x -= (sideways ? e.deltaY : e.deltaX) * unit;
  at.y -= (sideways ? 0 : e.deltaY) * unit;
  run();
}, { passive: false });

const KEYS: Record<string, [number, number]> = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
window.addEventListener('keydown', (e) => {
  const way = KEYS[e.key];
  if (!way || e.metaKey || e.ctrlKey || e.altKey) return;
  if (large.open) {
    if (way[0]) show(shown - way[0]);
    return;
  }
  if (document.documentElement.classList.contains('has-menu')) return;
  e.preventDefault();
  glide(way[0] * 260, way[1] * 260);
});

/** Brings a photo to the middle, the short way round. */
const centre = (t: Tile, now = still) => {
  const short = (v: number, size: number) => wrap(v + size / 2, size) - size / 2;
  const x = short((view.w - t.w) / 2 - t.dx, across);
  const y = short((view.h - t.h) / 2 - t.dy, t.loop);
  if (!now) return glide(x, y);
  halt();
  at.x += x;
  at.y += y;
  draw();
};
wall.addEventListener('focusin', (e) => {
  const el = e.target as HTMLElement;
  const tile = tiles.find((t) => t.el === el);
  if (tile && el.matches(':focus-visible') && !large.open) { goal = null; centre(tile); }
});

/* ---------- One photo, large ---------- */
const large = main.querySelector<HTMLDialogElement>('.large')!;
const frameEl = large.querySelector<HTMLElement>('.large__photo')!;
const caption = large.querySelector<HTMLElement>('p')!;
let shown = 0;
let opened: Tile | null = null;

function show(index: number) {
  shown = wrap(index, pictures.length);
  const p = pictures[shown];
  // The small copy sits behind until the sharp one arrives.
  frameEl.innerHTML = `<div class="large__fit" style="--shape: ${p.w / p.h}${p.src ? `; background-image: url(&quot;${safe(p.src)}&quot;)` : ''}">${inside(p, true)}</div>`;
  caption.innerHTML = safe(p.caption) + (p.source ? ` <a class="plain" href="${safe(p.source)}" target="_blank" rel="noopener">Source</a>` : '');
  if (opened && opened.index !== shown) {
    // The wall follows along behind, so closing always lands on the photo you were looking at.
    opened = tiles.find((t) => t.index === shown) ?? opened;
    centre(opened, true);
  }
}

/** Grows the photo out of its place on the wall, or shrinks it back into it. */
function grow(back = false) {
  const fit = frameEl.querySelector<HTMLElement>('.large__fit')!;
  if (still || !opened) return Promise.resolve();
  const to = fit.getBoundingClientRect();
  const from = opened.el.getBoundingClientRect();
  const small = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
  const move = fit.animate([{ transform: small }, { transform: 'none' }], { duration: back ? 260 : 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', direction: back ? 'reverse' : 'normal', fill: 'both' });
  return move.finished.then(() => undefined, () => undefined);
}

wall.addEventListener('click', (e) => {
  if (dragged && e.detail) return;
  const tile = tiles.find((t) => t.el === (e.target as Element).closest('.wall__photo'));
  if (!tile) return;
  halt();
  opened = tile;
  show(tile.index);
  large.showModal();
  large.focus();
  void grow();
});
let closing = false;
async function close() {
  if (closing || !large.open) return;
  closing = true;
  large.classList.add('is-closing');
  await grow(true);
  large.classList.remove('is-closing');
  large.close();
  opened?.el.focus({ preventScroll: true });
  closing = false;
}
large.addEventListener('cancel', (e) => { e.preventDefault(); void close(); });
large.addEventListener('click', (e) => {
  const button = (e.target as Element).closest('button');
  if (button?.dataset.step) return show(shown + Number(button.dataset.step));
  if (button || !(e.target as Element).closest('.large__foot')) void close();
});
// A sideways swipe steps through the photos.
let swipe = 0;
frameEl.addEventListener('pointerdown', (e) => { swipe = e.clientX; });
frameEl.addEventListener('click', (e) => {
  const d = e.clientX - swipe;
  if (Math.abs(d) < 40) return;
  e.stopPropagation();
  show(shown + (d < 0 ? 1 : -1));
});

if (testing) {
  document.body.classList.add('is-gray');
  main.querySelector('.wall__color')!.addEventListener('click', (e) => {
    const gray = document.body.classList.toggle('is-gray');
    (e.target as HTMLElement).textContent = gray ? 'Show original colors' : 'Show black and white';
  });
}

build();
new ResizeObserver(() => {
  if (wall.clientWidth !== view.w || wall.clientHeight !== view.h) build();
}).observe(wall);
// It arrives already moving, which says it can be moved.
if (!still) { speed.x = -0.9; speed.y = -1.3; run(); }
