import './formula.css';
import { reducedMotion } from '../../contract';
import { audio, mute, muted, wake } from '../sound';
import { Engine, hush, Music, play, sing, SUNG, SYLLABLES } from './audio';
import { H, mix, sheet, text, W, wordmark, type RGB } from './pixels';
import { Race, TOP, type Happening } from './race';
import { PLACES, title } from './scenery';
import { View } from './view';

// FORMULA, a 16-bit style racing game for the hidden arcade. This file has its screens, buttons and keys.
//   race.ts     the rules      track.ts    the road
//   view.ts     draws a race   scenery.ts  places, trees and signs
//   car.ts      the cars       pixels.ts   colors, text and lettering
//   audio.ts    every sound

type Screen = 'off' | 'boot' | 'title' | 'race' | 'paused' | 'over';
const BEST = 'formula-best';
const best = () => { try { return Number(localStorage.getItem(BEST)) || 0; } catch { return 0; } };
const km = (m: number) => `${(Math.floor(m / 10) / 100).toFixed(2)} km`;
const KEYS: Record<string, 'left' | 'right' | 'brake' | 'boost'> = {
  ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowDown: 'brake', s: 'brake', ArrowUp: 'boost', w: 'boost', ' ': 'boost',
};
const ICONS = {
  sound: 'M2 6h3l4-4v12l-4-4H2zM11 5h1v6h-1zM13 3h1v10h-1z',
  quiet: 'M2 6h3l4-4v12l-4-4H2zM11 5h1v1h1v1h1V6h1V5h1v1h-1v1h-1v2h1v1h1v1h-1v-1h-1V9h-1v1h-1v1h-1v-1h1V9h1V7h-1V6h-1z',
  leave: 'M3 2h2v2h2v2h2V4h2V2h2v2h-2v2H9v4h2v2h2v2h-2v-2H9v-2H7v2H5v2H3v-2h2v-2h2V6H5V4H3z',
  left: 'M10 2h2v12h-2v-2H8v-2H6V9H4V7h2V6h2V4h2z',
  right: 'M6 2H4v12h2v-2h2v-2h2V9h2V7h-2V6H8V4H6z',
};
const icon = (d: string) => `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;

/** A still for the arcade cabinet's screen: the car on the road, under the title. */
export function formulaPoster() {
  const [c, g] = sheet(W, H);
  const race = new Race(() => undefined);
  race.z = 70; // Past the start.
  new View(g, true).draw(race, 0);
  g.drawImage(c, 0, -26);
  const logo = title();
  g.drawImage(logo, Math.round((W - logo.width) / 2), 26);
  text(g, 'Press start', W / 2, 104, '#ffd100', 0.5, 2, '#000034');
  g.fillStyle = '#000034';
  g.fillRect(0, H - 27, W, 27);
  text(g, 'Bruin Formula Racing', W / 2, H - 17, '#ffffff', 0.5);
  return c;
}

/** Puts the game in `host` and starts it. `onLeave` runs when the player presses Esc or the leave button. `stop` removes everything. */
export function mountFormula(host: HTMLElement, onLeave: () => void): { stop(): void } {
  const still = reducedMotion();
  const root = document.createElement('div');
  root.className = 'formula';
  root.innerHTML = `
    <canvas width="${W}" height="${H}" role="img" aria-label="FORMULA, a racing game in the style of a 16-bit console"></canvas>
    <div class="formula__top"><button type="button" data-do="sound"></button><button type="button" data-do="leave" aria-label="Leave the game">${icon(ICONS.leave)}</button></div>
    <div class="formula__pads" hidden><i data-pad="left">${icon(ICONS.left)}</i><i data-pad="boost">Boost</i><i data-pad="right">${icon(ICONS.right)}</i></div>
    <p class="formula__said" aria-live="polite"></p>`;
  host.append(root);
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const canvas = $<HTMLCanvasElement>('canvas');
  const [pads, said, speaker] = [$<HTMLElement>('.formula__pads'), $('.formula__said'), $<HTMLButtonElement>('[data-do="sound"]')];
  const g = canvas.getContext('2d', { alpha: false })!;
  g.imageSmoothingEnabled = false;

  const view = new View(g, still);
  const engine = new Engine();
  const music = new Music();
  const logo = title();
  const blues: RGB[] = [[0, 0, 116], [0, 87, 206], [116, 206, 255]];
  // The same letters three times: waiting, lit, and the light that sweeps over them.
  const boot = [() => [206, 206, 220] as RGB, (at: number) => mix(blues[1], blues[0], at * 0.7), (at: number) => mix([206, 255, 255], blues[2], at)].map((c) => wordmark(3.4, c));

  let screen: Screen = 'off';
  /** Seconds this screen has been up. */
  let since = 0;
  let race = new Race(() => undefined);
  /** The car that drives itself behind the title. */
  let demo = race;
  let was = 0;
  let isBest = false;
  let touch = matchMedia('(pointer: coarse)').matches;
  const held = new Set<string>();
  const fingers = new Map<number, 'left' | 'right' | 'boost'>();

  const tell = (words: string) => { said.textContent = words; };
  function go(to: Screen) {
    screen = to;
    since = 0;
    fingers.clear();
    held.clear();
    showPads();
  }
  const showPads = () => { pads.hidden = !(touch && screen === 'race'); layout(); };

  function toBoot() { go('boot'); sing(); tell('Formula'); }
  function toTitle() {
    hush();
    engine.stop();
    go('title');
    demo = new Race(() => undefined);
    demo.z = 70; // Past the start.
    view.reset();
    tell(`Formula. Press start. ${best() ? `Best: ${km(best())}.` : ''}`);
  }
  function toRace() {
    hush();
    was = best();
    isBest = false;
    race = new Race(happened);
    view.reset();
    music.rewind();
    go('race');
    engine.start();
    play.start();
    tell(touch ? 'Hold the left or right side to steer. Hold both to brake.' : 'Left and right to steer. Down to brake. Up to boost.');
  }
  function toOver() {
    engine.stop();
    isBest = race.distance > was;
    if (isBest) {
      try { localStorage.setItem(BEST, String(Math.floor(race.distance))); } catch { /* Storage is blocked. */ }
      play.best();
    }
    go('over');
    tell(`You drove ${km(race.distance)}. ${isBest ? 'New best.' : `Your best is ${km(was)}.`} Press start to race again.`);
  }
  function pause() {
    if (screen !== 'race') return;
    engine.stop();
    hush();
    go('paused');
    tell('Paused. Press start to go on.');
  }
  function resume() {
    go('race');
    engine.start();
  }
  function happened(what: Happening) {
    if (what === 'over') return toOver();
    play[what]();
    if (what === 'checkpoint') tell(race.message);
  }
  /** The start button: whatever moves this screen on. */
  function start() {
    if (screen === 'off') toBoot();
    else if (screen === 'boot') toTitle();
    else if (screen === 'title') toRace();
    else if (screen === 'paused') resume();
    // A short wait, so a press meant for the race doesn't skip the result.
    else if (screen === 'over' && since > 0.8) toRace();
  }

  /* ---------- Drawing ---------- */
  const blink = () => still || since % 1 < 0.62;
  /** Darkens the picture with a checkered pattern, as consoles without see-through colors did. */
  const [veil, v] = sheet(W, H);
  v.fillStyle = '#000014';
  for (let y = 0; y < H; y++) for (let x = y & 1; x < W; x += 2) v.fillRect(x, y, 1, 1);

  function drawBoot() {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, H);
    const [w, h] = [boot[0][0].width, boot[0][0].height];
    const [x, y] = [Math.round((W - w) / 2), 82];
    const end = SYLLABLES[2] + 0.5;
    SYLLABLES.forEach((at, i) => g.drawImage(boot[since >= at ? 1 : 0][i], x, y));
    if (!still) {
      // Each syllable lights up as a bright band passes over it, and one last band crosses the whole word.
      const band = (part: HTMLCanvasElement, at: number, wide: number, clipTo: number) => {
        if (at < -wide || at > clipTo + wide) return;
        for (let row = 0; row < h; row++) {
          const l = Math.round(at + (h - row) * 0.5);
          g.drawImage(part, l, row, wide, 1, x + l, y + row, wide, 1);
        }
      };
      [0, 113, 170].forEach((left, i) => { const t = since - SYLLABLES[i]; if (t > 0 && t < 0.4) band(boot[2][i], left - 30 + t * 420, 22, w); });
      if (since > end) boot[2].forEach((part) => band(part, -40 + (since - end) * 420, 26, w));
    }
    if (since > SYLLABLES[2] + 0.3) text(g, 'Bruin Formula Racing', W / 2, y + h + 14, '#7490ac', 0.5, 1, null);
    if (since > SUNG + 0.5) toTitle();
  }

  function drawTitle(dt: number) {
    if (!still) {
      // The car behind the title steers itself.
      const curve = demo.track.at(Math.floor(demo.z) + 10).curve;
      const aim = -curve * 0.05 - demo.x;
      demo.time = 60;
      demo.update(dt, { left: aim < -0.06, right: aim > 0.06, brake: demo.speed > 44, boost: false });
    }
    view.draw(demo, still ? 0 : dt);
    g.drawImage(canvas, 0, -26); // Makes room for the controls below.
    g.drawImage(logo, Math.round((W - logo.width) / 2), 26);
    text(g, 'Bruin Formula Racing', W / 2, 76, '#ffffff', 0.5, 1, '#000034');
    if (blink()) text(g, touch ? 'Tap to start' : 'Press start', W / 2, 104, '#ffd100', 0.5, 2, '#000034');
    if (best()) text(g, `Best ${km(best())}`, W / 2, 11, '#ffffff', 0.5, 1, '#000034');
    g.fillStyle = '#000034';
    g.fillRect(0, H - 27, W, 27);
    text(g, touch ? 'Hold left or right side to steer' : 'Left right steer   Down brake', W / 2, H - 23, '#ffffff', 0.5);
    text(g, touch ? 'Both sides brake and charge' : 'Up boost   Braking charges it', W / 2, H - 11, '#74ceff', 0.5);
  }

  const bar = (x: number, y: number, name: string, much: number, color: (at: number) => string, right = false) => {
    text(g, name, right ? x + 77 : x, y - 10, '#ffffff', right ? 1 : 0);
    g.fillStyle = '#000000';
    g.fillRect(x - 1, y - 1, 78, 10);
    for (let i = 0; i < 15; i++) {
      const n = right ? 14 - i : i;
      g.fillStyle = n / 15 < much ? color(n / 15) : '#343444';
      g.fillRect(x + 1 + i * 5, y + 1, 4, 6);
    }
  };
  function drawPanel() {
    text(g, 'Distance', 8, 8, '#74ceff');
    text(g, km(race.distance), 8, 18);
    text(g, 'Best', W - 7, 8, '#74ceff', 1);
    text(g, km(Math.max(was, race.distance)), W - 7, 18, race.distance > was && was ? '#ffd100' : '#ffffff', 1);
    const left = Math.ceil(race.time);
    text(g, 'Time', W / 2, 8, '#ffd100', 0.5);
    text(g, String(left), W / 2, 18, left <= 5 ? '#ff5734' : '#ffffff', 0.5, 3);
    bar(8, H - 16, 'Speed', race.speed / (TOP * 1.28), (at) => (at > 0.78 ? '#74ffff' : at > 0.55 ? '#ffd100' : '#34ce34'));
    bar(W - 84, H - 16, 'Charge', race.charge, () => (race.braking ? '#ffffff' : race.charge < 0.1 ? '#ff5734' : '#74ceff'), true);
    if (race.phase === 'lights') {
      g.fillStyle = '#000000';
      g.fillRect(W / 2 - 38, 58, 76, 26);
      for (let i = 0; i < 3; i++) {
        g.fillStyle = i < race.lights ? '#ff3434' : '#340c0c';
        const x = W / 2 - 33 + i * 24;
        g.fillRect(x + 3, 62, 12, 18);
        g.fillRect(x, 65, 18, 12);
      }
      if (race.lights === 0) text(g, PLACES[0].name, W / 2, 92, '#ffffff', 0.5, 2);
    }
    if (race.message) text(g, race.message, W / 2, 56, '#ffd100', 0.5, 2, '#000034');
    if (race.message.startsWith('Check')) text(g, PLACES[race.leg % PLACES.length].name, W / 2, 78, '#ffffff', 0.5, 1, '#000034');
  }

  function draw(dt: number) {
    since += dt;
    if (screen === 'off') {
      g.fillStyle = '#000000';
      g.fillRect(0, 0, W, H);
      if (blink()) text(g, touch ? 'Tap to turn on' : 'Press any key to turn on', W / 2, H / 2 - 4, '#9090ac', 0.5);
      g.fillStyle = '#ce1a1a';
      g.fillRect(W / 2 - 3, H / 2 + 20, 6, 3);
    } else if (screen === 'boot') drawBoot();
    else if (screen === 'title') drawTitle(dt);
    else if (screen === 'race') {
      const down = (k: 'left' | 'right' | 'brake' | 'boost') => held.has(k);
      const sides = [...fingers.values()];
      const [l, r] = [sides.includes('left'), sides.includes('right')];
      const input = { left: down('left') || (l && !r), right: down('right') || (r && !l), brake: down('brake') || (l && r), boost: down('boost') || sides.includes('boost') };
      // Two short steps instead of one long one, so a slow frame can't jump through a car.
      for (let i = 0; i < 2 && screen === 'race'; i++) race.update(dt / 2, input);
      view.draw(race, dt);
      if ((screen as Screen) !== 'race') return;
      drawPanel();
      if (race.phase === 'drive' && race.time > 0) music.update();
      engine.set(race.speed / TOP, race.boosting ? 1 : race.braking || race.time <= 0 ? 0 : 0.55, race.slide);
    } else {
      view.draw(race, 0);
      g.drawImage(veil, 0, 0);
      if (screen === 'paused') {
        text(g, 'Paused', W / 2, 88, '#ffffff', 0.5, 3);
        if (blink()) text(g, touch ? 'Tap to go on' : 'Press start', W / 2, 124, '#ffd100', 0.5);
      } else {
        text(g, 'You drove', W / 2, 44, '#74ceff', 0.5);
        text(g, km(race.distance), W / 2, 58, '#ffffff', 0.5, 4, '#000034');
        text(g, isBest ? 'New best!' : `Best ${km(was)}`, W / 2, 98, isBest ? '#ffd100' : '#ffffff', 0.5, isBest ? 2 : 1);
        text(g, `Cars passed ${race.passed}`, W / 2, 122, '#ffffff', 0.5);
        text(g, `Checkpoints ${race.leg}`, W / 2, 136, '#ffffff', 0.5);
        if (since > 0.8 && blink()) text(g, touch ? 'Tap to race again' : 'Press start', W / 2, 164, '#ffd100', 0.5, 2);
      }
    }
  }

  /* ---------- Size ---------- */
  function layout() {
    const [w, h] = [root.clientWidth, root.clientHeight];
    if (!w || !h) return;
    const tall = h > w * 1.1;
    // The two buttons need room beside the picture or above it, whichever leaves it larger.
    const fit = tall ? Math.min(w / W, (h - 60) / H) : Math.max(Math.min((w - 112) / W, h / H), Math.min(w / W, (h - 56) / H));
    // Whole numbers of screen pixels keep every game pixel the same size. Skip that when it would waste too much space.
    const dots = devicePixelRatio || 1;
    const whole = Math.floor(fit * dots) / dots;
    const k = whole > fit * 0.9 ? whole : fit;
    canvas.style.width = `${W * k}px`;
    canvas.style.height = `${H * k}px`;
    root.classList.toggle('is-tall', tall);
    // On a tablet there is no room beside the picture, so the thumb hints move up, off the speed and charge bars.
    root.classList.toggle('is-snug', !tall && (w - W * k) / 2 < 64);
  }
  const watcher = new ResizeObserver(layout);
  watcher.observe(root);

  /* ---------- Buttons, keys and fingers ---------- */
  const mark = () => {
    speaker.innerHTML = icon(muted() ? ICONS.quiet : ICONS.sound);
    speaker.setAttribute('aria-label', muted() ? 'Turn sound on' : 'Turn sound off');
  };
  const off = new AbortController();
  const listen = <K extends keyof WindowEventMap>(name: K, f: (e: WindowEventMap[K]) => void, capture = false) => window.addEventListener(name, f, { signal: off.signal, capture });
  const inside = (e: Event) => e.target instanceof Node && root.contains(e.target);

  root.addEventListener('click', (e) => {
    wake();
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) { if (screen !== 'race') start(); return; }
    b.blur();
    if (b.dataset.do === 'leave') return onLeave();
    mute(!muted());
    mark();
  });
  // Presses stay inside the game, so the page around it doesn't react to them too.
  for (const t of ['click', 'pointerdown', 'pointermove']) root.addEventListener(t, (e) => e.stopPropagation());
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  // Stops the magnifier and text selection that iPhones start on a long press.
  root.addEventListener('touchstart', (e) => { if (screen === 'race' && !(e.target as Element).closest('button')) e.preventDefault(); }, { passive: false });
  const aim = (e: PointerEvent) => {
    const box = root.getBoundingClientRect();
    fingers.set(e.pointerId, e.clientX - box.left < box.width / 2 ? 'left' : 'right');
  };
  const show = () => { for (const p of pads.children as HTMLCollectionOf<HTMLElement>) p.classList.toggle('is-down', [...fingers.values()].includes(p.dataset.pad as 'left')); };
  listen('pointerdown', (e) => {
    if (!inside(e) || (e.target as Element).closest('button')) return;
    if ((e.pointerType === 'touch') !== touch) { touch = e.pointerType === 'touch'; showPads(); }
    if (screen !== 'race' || e.button) return;
    if ((e.target as Element).closest('[data-pad="boost"]')) fingers.set(e.pointerId, 'boost');
    else aim(e);
    show();
  }, true);
  listen('pointermove', (e) => { const f = fingers.get(e.pointerId); if (f && f !== 'boost') { aim(e); show(); } }, true);
  for (const end of ['pointerup', 'pointercancel'] as const) listen(end, (e) => { fingers.delete(e.pointerId); show(); }, true);

  // Keys are caught before anything else on the page hears them, so the arcade behind the game stays still.
  const name = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  listen('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab' || e.key === 'Shift') return;
    const onButton = document.activeElement?.closest('button') && root.contains(document.activeElement);
    if (onButton && (e.key === 'Enter' || e.key === ' ')) return e.stopImmediatePropagation();
    e.stopImmediatePropagation();
    if (/^F\d/.test(e.key)) return;
    e.preventDefault();
    wake();
    if (e.key === 'Escape') return onLeave();
    if (e.repeat) return;
    const key = name(e);
    if (key === 'm') { mute(!muted()); mark(); return; }
    if (touch) { touch = false; showPads(); }
    if (screen === 'race') {
      if (key === 'p' || key === 'Enter') return pause();
      if (KEYS[key]) held.add(KEYS[key]);
    } else if (screen === 'off' || screen === 'boot' || key === 'Enter' || key === ' ') start();
  }, true);
  listen('keyup', (e) => { const k = KEYS[name(e)]; if (k) held.delete(k); }, true);
  listen('blur', () => { held.clear(); fingers.clear(); pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, { signal: off.signal });

  /* ---------- Every frame ---------- */
  let frame = 0;
  let last = performance.now();
  const tick = (t: number) => {
    const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
    last = t;
    draw(dt);
    frame = requestAnimationFrame(tick);
  };
  mark();
  layout();
  // Browsers stay silent until something is pressed. If that already happened, the console turns itself on.
  if (audio()?.ctx.state === 'running') toBoot();
  else go('off');
  frame = requestAnimationFrame(tick);

  let done = false;
  return {
    stop() {
      if (done) return;
      done = true;
      cancelAnimationFrame(frame);
      off.abort();
      watcher.disconnect();
      engine.stop();
      hush();
      root.remove();
    },
  };
}
