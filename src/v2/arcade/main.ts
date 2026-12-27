import { reducedMotion } from '../contract';
import { PhotoGame, type Shot } from './photo';
import { Screen } from './psx';
import { Room } from './room';
import { mute, muted, sound, wake } from './sound';

// The arcade's screens, buttons and keys.

const GAMES = [
  { name: 'Photo Finish', color: '#2774ae', open: true },
  { name: 'Coming soon', color: '#7a4a1a', open: false },
];
const still = reducedMotion();
const main = document.querySelector('main')!;
main.innerHTML = `
  <canvas aria-label="A small arcade, drawn like an old console game"></canvas>
  <div class="finder" hidden><i></i><i></i><i></i><i></i></div>
  <div class="flash"></div>
  <div class="top"><p class="status"></p><div><button type="button" data-do="sound"></button><button type="button" data-do="leave">Leave</button></div></div>
  <p class="film" hidden></p>
  <div class="menu" hidden>
    <h1>BFR Arcade</h1>
    <div>${GAMES.map((g, i) => `<button type="button" data-game="${i}"${g.open ? '' : ' disabled'}>${g.open ? g.name : 'Out of order'}</button>`).join('')}</div>
  </div>
  <div class="card" aria-live="polite" hidden></div>
  <div class="boot"><b>BFR</b><span>Entertainment system</span></div>`;
const $ = <T extends HTMLElement>(s: string) => main.querySelector<T>(s)!;
const canvas = $<HTMLCanvasElement>('canvas');
const [finder, flash, status, film, menu, card, boot] = ['.finder', '.flash', '.status', '.film', '.menu', '.card', '.boot'].map((s) => $(s));

const screen = new Screen(canvas);
const room = new Room(screen, GAMES);
let mode: 'room' | 'entering' | 'photo' = 'room';

/* ---------- Photo Finish ---------- */
const points = (n: number) => n.toLocaleString('en-US');
const record = () => { try { return Number(localStorage.getItem('photo-finish')) || 0; } catch { return 0; } };
let place = '';
let total = 0;
const tell = () => { status.textContent = `${place}  ${points(total)} pts`; };
const say = (html: string, kind = '') => {
  card.hidden = !html;
  card.className = `card ${kind}`;
  card.innerHTML = html;
};
const print = (shot: Shot) => {
  shot.photo.className = 'print';
  card.prepend(shot.photo);
};
const game = new PhotoGame(screen, {
  pass(n, of, name) {
    place = `Pass ${n}/${of}`;
    tell();
    say(`<p>Pass ${n}</p><h2>${name}</h2>${n === 1 ? '<p>Click or tap the car to take its photo. You get 3 shots.</p>' : ''}`);
    window.setTimeout(() => { if (game.state === 'run' || game.state === 'ready') say(''); }, 1450);
  },
  film(left) { film.innerHTML = `Film ${[0, 1, 2].map((i) => `<i${i < left ? ' class="is-left"' : ''}></i>`).join('')}`; film.setAttribute('aria-label', `${left} shots left`); },
  judged(best, sum) {
    total = sum;
    tell();
    if (!best) return say('<h2>You missed it!</h2>');
    say(`<dl>${best.lines.map(([name, p], i) => `<div style="--n: ${i}"><dt>${name}</dt><dd>${points(p)}</dd></div>`).join('')}<div style="--n: ${best.lines.length}"><dt>Total</dt><dd>${points(best.score)}</dd></div></dl>`, 'photo');
    print(best);
  },
  over(best, sum) {
    finder.hidden = film.hidden = true;
    const before = record();
    if (sum > before) try { localStorage.setItem('photo-finish', String(sum)); } catch { /* Storage is blocked. */ }
    say(`<h2>${points(sum)} pts</h2><p>${!sum ? 'The bear is still laughing.' : sum > before ? 'New best!' : `Your best: ${points(before)}`}</p>
      <div class="card__do"><button type="button" data-do="again">Play again</button>${best ? '<button type="button" data-do="save">Save best photo</button>' : ''}<button type="button" data-do="room">Back to arcade</button></div>`, 'photo');
    if (best) { print(best); keep = best; }
    card.querySelector('button')!.focus({ preventScroll: true });
  },
});
let keep: Shot | null = null;

/** The best shot, as a print with a white border. */
function save() {
  if (!keep) return;
  const c = document.createElement('canvas');
  [c.width, c.height] = [1120, 1000];
  const x = c.getContext('2d')!;
  x.fillStyle = '#f4f1e8';
  x.fillRect(0, 0, 1120, 1000);
  x.imageSmoothingEnabled = false;
  x.drawImage(keep.photo, 48, 48, 1024, 768);
  x.fillStyle = '#15151c';
  x.font = '30px "Press Start 2P", monospace';
  x.fillText('Bruin Formula Racing', 48, 890);
  x.font = '20px "Press Start 2P", monospace';
  x.fillText(`Photo Finish  ${points(keep.score)} pts`, 48, 940);
  c.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bfr-photo-finish.png';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

function play() {
  mode = 'photo';
  total = 0;
  menu.hidden = true;
  finder.hidden = film.hidden = false;
  resize();
  game.start();
  (document.activeElement as HTMLElement | null)?.blur();
}
function shoot() {
  if (game.state === 'judge' || game.state === 'bear') return game.skip();
  if (!game.shoot()) return;
  finder.classList.remove('is-shot');
  flash.classList.remove('is-on');
  void flash.offsetWidth;
  finder.classList.add('is-shot');
  if (!still) flash.classList.add('is-on');
}

/* ---------- The room ---------- */
function toRoom() {
  game.stop();
  mode = 'room';
  room.reset();
  say('');
  status.textContent = '';
  finder.hidden = film.hidden = true;
  menu.hidden = false;
  resize();
}
function pick(i: number) {
  if (mode !== 'room') return;
  room.chosen = i;
  if (!GAMES[i].open) return sound.empty();
  mode = 'entering';
  menu.hidden = true;
  sound.pick();
  room.enter();
}
/** Back to the page they came from, where they left it. */
function leave() {
  if (document.referrer.startsWith(location.origin) && history.length > 1) history.back();
  else location.href = '/';
}

/* ---------- Buttons, keys and pointer ---------- */
const mark = () => { const b = $('[data-do="sound"]'); b.textContent = muted() ? 'Sound off' : 'Sound on'; };
mark();
main.addEventListener('click', (e) => {
  wake();
  const b = (e.target as Element).closest<HTMLElement>('button');
  if (!b) return;
  if (b.dataset.game) return pick(Number(b.dataset.game));
  ({ sound() { mute(!muted()); mark(); b.blur(); }, leave, again: play, save, room: toRoom } as Record<string, () => void>)[b.dataset.do!]?.();
});
const share = (e: PointerEvent) => [e.clientX / canvas.clientWidth, e.clientY / canvas.clientHeight];
const aimAt = (e: PointerEvent) => { [game.aim.x, game.aim.y] = share(e); };
window.addEventListener('pointermove', (e) => {
  if (mode === 'photo') return aimAt(e);
  if (mode !== 'room' || e.pointerType !== 'mouse') return;
  const i = room.at(share(e)[0], share(e)[1]);
  canvas.style.cursor = i >= 0 && GAMES[i].open ? 'pointer' : '';
  if (i >= 0 && i !== room.chosen) { room.chosen = i; sound.move(); }
});
main.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || (e.target as Element).closest('button')) return;
  wake();
  if (mode === 'photo') { aimAt(e); shoot(); }
});
canvas.addEventListener('click', (e) => {
  if (mode !== 'room') return;
  const i = room.at(e.clientX / canvas.clientWidth, e.clientY / canvas.clientHeight);
  if (i >= 0) pick(i);
});
const held = new Set<string>();
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  wake();
  if (e.key === 'Escape') return mode === 'photo' ? toRoom() : leave();
  const onButton = (document.activeElement as Element | null)?.closest('button');
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    held.add(e.key);
    if (mode === 'room' && !e.repeat && /Left|Right/.test(e.key)) {
      room.chosen = Math.min(GAMES.length - 1, Math.max(0, room.chosen + (e.key === 'ArrowRight' ? 1 : -1)));
      sound.move();
    }
  } else if ((e.key === ' ' || e.key === 'Enter') && !onButton && !e.repeat) {
    e.preventDefault();
    if (mode === 'photo') shoot();
    else pick(room.chosen);
  }
});
window.addEventListener('keyup', (e) => held.delete(e.key));
window.addEventListener('blur', () => held.clear());

/* ---------- Every frame ---------- */
function resize() { (mode === 'photo' ? game : room).resize(); }
new ResizeObserver(resize).observe(canvas);
let last = performance.now();
function tick(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (mode === 'photo') {
    const by = dt * 0.75;
    const { aim } = game;
    aim.x = Math.min(1, Math.max(0, aim.x + ((held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0)) * by));
    aim.y = Math.min(1, Math.max(0, aim.y + ((held.has('ArrowDown') ? 1 : 0) - (held.has('ArrowUp') ? 1 : 0)) * by));
    game.update(dt);
    const [x, y, w, h] = game.frame();
    Object.assign(finder.style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });
    screen.draw(game.scene, game.camera);
  } else {
    room.update(dt, still);
    screen.draw(room.scene, room.camera);
    if (mode === 'entering' && room.inside) play();
  }
  requestAnimationFrame(tick);
}
resize();
requestAnimationFrame(tick);
window.setTimeout(() => { boot.remove(); menu.hidden = false; }, still ? 0 : 1500);
