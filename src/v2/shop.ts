import './base.css';
import './shop.css';
import logo from './bfr-logo.svg?raw';
import { reducedMotion } from './contract';
import { mountFooter } from './sections/footer';
import { mountHeader } from './sections/header';
import { openArcade } from './secret';
import { Smoke } from './smoke';

// The shop, until there is something to sell: our logo bouncing around a wind tunnel. You can throw it, and stir the air.

mountHeader(document.querySelector('header')!, '/', 'shop.html');
const main = document.querySelector('main')!;
main.innerHTML = `
  <section class="tunnel">
    <div class="tunnel__air"><canvas aria-hidden="true"></canvas><div class="tunnel__logo" aria-hidden="true">${logo}</div></div>
    <button class="tunnel__toggle key label" type="button"></button>
    <h1 class="huge">Shop</h1>
    <p>Coming soon. Shirts and stickers.</p>
  </section>
  <footer class="footer"></footer>`;
mountFooter(main.querySelector<HTMLElement>('footer')!, '/');

const air = main.querySelector<HTMLElement>('.tunnel__air')!;
const canvas = air.querySelector('canvas')!;
const mark = air.querySelector<HTMLElement>('.tunnel__logo')!;
const toggle = main.querySelector('button')!;

const smoke = new Smoke(canvas);

/** The logo, by its top left corner. It drifts around and bounces off the walls, like the old DVD player screensaver. */
const drift = { x: 0, y: 0, vx: 1, vy: 1, w: 0, h: 0 };
/** It switches color at every bounce. */
const COLORS = ['#fff', 'var(--blue)'];
let color = 0;
/** Its usual speed, in pixels a second. After a throw it slows back down to this. */
let cruise = 0;
let grip: { id: number; dx: number; dy: number; x: number; y: number; t: number } | null = null;

let paused = reducedMotion();
let away = false;
/** False until the air has found its way around the logo. */
let ready = false;
let frame = 0;
let last = 0;
/** The pointer, and how fast it's going. `fresh` until a frame has used it. */
const hand = { x: 0, y: 0, vx: 0, vy: 0, t: 0, fresh: false };

function advance(dt: number) {
  const [right, bottom] = [air.clientWidth - drift.w, air.clientHeight - drift.h];
  const within = (v: number, max: number) => Math.min(max, Math.max(0, v));
  if (grip) {
    const [x, y] = [within(hand.x - grip.dx, right), within(hand.y - grip.dy, bottom)];
    // Averaged over a few frames, because single ones are uneven.
    const k = 1 - Math.exp(-dt / 0.04);
    drift.vx += ((x - drift.x) / dt - drift.vx) * k;
    drift.vy += ((y - drift.y) / dt - drift.vy) * k;
    Object.assign(drift, { x, y });
  } else {
    drift.x += drift.vx * dt;
    drift.y += drift.vy * dt;
    let hit = false;
    if (drift.x < 0 || drift.x > right) { drift.vx = Math.abs(drift.vx) * (drift.x < 0 ? 1 : -1); hit = true; }
    if (drift.y < 0 || drift.y > bottom) { drift.vy = Math.abs(drift.vy) * (drift.y < 0 ? 1 : -1); hit = true; }
    drift.x = within(drift.x, right);
    drift.y = within(drift.y, bottom);
    if (hit) mark.style.color = COLORS[(color = (color + 1) % COLORS.length)];
    const speed = Math.hypot(drift.vx, drift.vy) || 1;
    const k = 1 + (cruise / speed - 1) * (1 - Math.exp(-dt / 0.6));
    drift.vx *= k;
    drift.vy *= k;
    // Thrown nearly flat, it would only ever touch two walls.
    const least = cruise * 0.45;
    if (Math.abs(drift.vx) < least) drift.vx = least * (drift.vx < 0 ? -1 : 1);
    if (Math.abs(drift.vy) < least) drift.vy = least * (drift.vy < 0 ? -1 : 1);
  }
  smoke.place(drift.x, drift.y, drift.vx, drift.vy);
  smoke.step(dt);
}
function show() {
  mark.style.translate = `${drift.x.toFixed(1)}px ${drift.y.toFixed(1)}px`;
  smoke.draw();
}

// While paused, it only moves in your hand.
const going = () => ready && !away && (!paused || !!grip);
function tick(now: number) {
  frame = 0;
  if (!going()) return;
  const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
  last = now;
  if (hand.fresh && !grip) smoke.stir(hand.x, hand.y, hand.vx, hand.vy, Math.max(26, canvas.clientHeight * 0.07));
  hand.fresh = false;
  advance(dt);
  show();
  frame = requestAnimationFrame(tick);
}
function run() {
  toggle.textContent = paused ? 'Play' : 'Pause';
  if (!going() || frame) return;
  last = performance.now();
  frame = requestAnimationFrame(tick);
}

/** Moments of air to work out before anyone sees it, so nobody sees it start. */
const SETTLE = 100;
/** How long to work on that at a time, in milliseconds, so a slow computer can still show the page and answer clicks. */
const SLICE = 30;
let settling = 0;
function start() {
  const [w, h] = [air.clientWidth, air.clientHeight];
  Object.assign(drift, { w: mark.offsetWidth, h: mark.offsetHeight });
  cruise = 60 + w * 0.04;
  Object.assign(drift, { x: (w - drift.w) * 0.2, y: (h - drift.h) * 0.25, vx: cruise * 0.75, vy: cruise * 0.66 });
  smoke.setShape(drift.w, drift.h, (ctx) => {
    ctx.scale(drift.w / 151, drift.h / 102);
    ctx.lineWidth = 9;
    ctx.lineJoin = 'round';
    for (const el of mark.querySelectorAll<SVGPathElement>('svg > path')) {
      const path = new Path2D(el.getAttribute('d')!);
      if (el.getAttribute('fill') !== 'none') ctx.fill(path);
      ctx.stroke(path);
    }
  });
  smoke.build();
  window.clearTimeout(settling);
  let left = SETTLE;
  const settle = () => {
    const began = performance.now();
    // After a resize the picture is already up, so it's finished in one go instead of blinking.
    while (left > 0 && (ready || performance.now() - began < SLICE)) {
      advance(1 / 40);
      left--;
    }
    if (left > 0) return void (settling = window.setTimeout(settle));
    ready = true;
    air.style.visibility = '';
    show();
    run();
  };
  if (ready) return settle();
  // The words first, then the tunnel.
  air.style.visibility = 'hidden';
  requestAnimationFrame(() => { settling = window.setTimeout(settle); });
}

const follow = (e: PointerEvent) => {
  const box = air.getBoundingClientRect();
  const [x, y] = [e.clientX - box.left, e.clientY - box.top];
  const dt = (e.timeStamp - hand.t) / 1000;
  // After a rest, the first move only says where the pointer is.
  if (dt > 0 && dt < 0.1) Object.assign(hand, { vx: (x - hand.x) / dt, vy: (y - hand.y) / dt, fresh: true });
  Object.assign(hand, { x, y, t: e.timeStamp });
};
air.addEventListener('pointermove', follow);
mark.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || grip) return;
  e.preventDefault();
  follow(e);
  grip = { id: e.pointerId, dx: hand.x - drift.x, dy: hand.y - drift.y, x: hand.x, y: hand.y, t: e.timeStamp };
  mark.setPointerCapture(e.pointerId);
  mark.classList.add('is-held');
  run();
});
/** Five quick taps open the hidden arcade. Each one shakes the logo harder, as a hint. */
let taps = 0;
let tapped = -Infinity;
function tap(now: number) {
  taps = now - tapped < 1500 ? taps + 1 : 1;
  tapped = now;
  if (taps >= 5) return openArcade();
  const turn = taps * 4;
  if (!reducedMotion()) mark.querySelector('svg')!.animate([0, turn, -turn, turn / 2, 0].map((r) => ({ rotate: `${r}deg` })), 320);
}
const release = (e: PointerEvent) => {
  if (e.pointerId !== grip?.id) return;
  if (e.type === 'pointerup' && e.timeStamp - grip.t < 350 && Math.hypot(hand.x - grip.x, hand.y - grip.y) < 8) tap(e.timeStamp);
  grip = null;
  mark.classList.remove('is-held');
};
mark.addEventListener('pointerup', release);
mark.addEventListener('pointercancel', release);

toggle.addEventListener('click', () => { paused = !paused; run(); });
new IntersectionObserver(([entry]) => { away = !entry.isIntersecting; run(); }).observe(air);
let size = '';
new ResizeObserver(() => {
  const next = `${air.clientWidth} ${air.clientHeight}`;
  if (next === size) return;
  size = next;
  start();
}).observe(air);
run();
