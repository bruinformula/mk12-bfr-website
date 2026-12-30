import { reducedMotion } from '../contract';
import { PhotoGame, type Shot } from './photo';
import { Screen } from './look';
import { Room, type Game } from './room';
import { formulaPoster, mountFormula } from './formula/index';
import { mountPet } from './pet/index';
import { mountPocket, pocketPoster } from './pocket/index';
import { mute, muted, sound, wake } from './sound';

// The arcade's screens, buttons and keys.

const GAMES: Game[] = [
  { name: 'Photo Finish', color: '#2774ae', accent: '#ffd100', open: true },
  { name: 'Pit Pet', color: '#2774ae', accent: '#ffd100', open: true, capsule: true },
  { name: 'Formula', color: '#a3231d', accent: '#ff8a2b', open: true, titled: true },
  { name: 'Pocket Formula', color: '#2f7a4c', accent: '#b9e07c', open: true, titled: true },
];
const still = reducedMotion();
const main = document.querySelector('main')!;
main.innerHTML = `
  <canvas aria-label="A small arcade, like a game from the early 2000s"></canvas>
  <div class="finder" hidden><i></i><i></i><i></i><i></i></div>
  <div class="flash"></div>
  <div class="top"><p class="status" hidden></p><div><button type="button" data-do="sound"></button><button type="button" data-do="leave">Leave</button></div></div>
  <p class="film" hidden></p>
  <div class="menu" hidden>
    <h1>BFR Arcade</h1>
    <div>${GAMES.map((g, i) => `<button type="button" data-game="${i}"${g.open ? '' : ' disabled'}>${g.open ? g.name : `${g.name}: coming soon`}</button>`).join('')}</div>
  </div>
  <div class="card" aria-live="polite" hidden></div>
  <div class="boot"><b>BFR</b><span>Bruin Formula Racing</span></div>`;
const $ = <T extends HTMLElement>(s: string) => main.querySelector<T>(s)!;
const canvas = $<HTMLCanvasElement>('canvas');
const [finder, flash, status, film, menu, card, boot] = ['.finder', '.flash', '.status', '.film', '.menu', '.card', '.boot'].map((s) => $(s));

const screen = new Screen(canvas);
let mode: 'room' | 'entering' | 'photo' | 'formula' | 'pet' | 'pocket' = 'room';

/* ---------- Photo Finish ---------- */
const points = (n: number) => n.toLocaleString('en-US');
const record = () => { try { return Number(localStorage.getItem('photo-finish-endless')) || 0; } catch { return 0; } };
let total = 0;
/** What the top corner says. */
const tell = (round: number, lives: number) => {
  status.innerHTML = `<span>Round <b>${round}</b></span><span>Score <b>${points(total)}</b></span><span class="lives" aria-label="${lives} ${lives === 1 ? 'life' : 'lives'} left">${[0, 1, 2].map((i) => `<i${i < lives ? ' class="is-left"' : ''}></i>`).join('')}</span>`;
};
let now = 1;
const say = (html: string, kind = '') => {
  card.hidden = !html;
  card.className = `card ${kind}`;
  card.innerHTML = html;
};
const print = (shot: Shot) => {
  shot.photo.className = 'print';
  card.classList.add('has-print');
  card.prepend(shot.photo);
};
const game = new PhotoGame(screen, {
  round({ number, need, film, fog, hour }, lives) {
    now = number;
    tell(number, lives);
    const news = number === 1 ? 'Click or tap the blue car to take its photo.' : number === 8 ? 'Only 2 shots from now on.' : number === 16 ? 'Only 1 shot from now on.' : number === 4 ? 'Only the blue car counts.' : fog ? 'Fog is rolling in.' : (number - 1) % 3 === 0 && hour === 'night' ? 'Night falls.' : '';
    say(`<h2>Round ${number}</h2><p>Get ${points(need)} points in one photo${number === 1 ? `. You have ${film} shots` : ''}.</p>${news ? `<p>${news}</p>` : ''}`);
    window.clearTimeout(hush);
    hush = window.setTimeout(() => { if (game.state === 'run' || game.state === 'ready') say(''); }, number === 1 ? 2100 : 1500);
  },
  film(left, of) { film.innerHTML = `Film ${Array.from({ length: of }, (_, i) => `<i${i < left ? ' class="is-left"' : ''}></i>`).join('')}`; film.setAttribute('aria-label', `${left} shots left`); },
  judged({ best, passed, wrong, need, total: sum, lives, won }) {
    total = sum;
    tell(now, lives);
    if (!passed) return say(`<h2>${best ? 'Not good enough!' : wrong ? 'Wrong car!' : 'You missed it!'}</h2>${best ? `<p>${points(best.score)} of ${points(need)} points</p>` : ''}<p>${lives ? `${lives} ${lives === 1 ? 'life' : 'lives'} left` : 'No lives left'}</p>`);
    say(`<dl>${best!.lines.map(([name, p], i) => `<div style="--n: ${i}"><dt>${name}</dt><dd>${points(p)}</dd></div>`).join('')}<div style="--n: ${best!.lines.length}"><dt>Total</dt><dd>${points(best!.score)}</dd></div></dl>${won ? '<p class="won">5 in a row. You got a life back.</p>' : ''}`, 'photo');
    print(best!);
  },
  over(best, sum, rounds) {
    finder.hidden = film.hidden = true;
    const before = record();
    if (sum > before) try { localStorage.setItem('photo-finish-endless', String(sum)); } catch { /* Storage is blocked. */ }
    say(`<h2>${points(sum)} points</h2><p>You made it to round ${rounds}. ${!sum ? 'The bear is still laughing.' : sum > before ? 'New best!' : `Your best: ${points(before)}`}</p>
      <div class="card__do"><button type="button" data-do="again">Play again</button>${best ? '<button type="button" data-do="save">Save best photo</button>' : ''}<button type="button" data-do="room">Back to arcade</button></div>`, 'photo');
    if (best) { print(best); keep = best; }
    card.querySelector('button')!.focus({ preventScroll: true });
  },
});
let keep: Shot | null = null;
let hush = 0;
GAMES[0].poster = game.poster();
GAMES[2].poster = formulaPoster();
GAMES[3].poster = pocketPoster();
const room = new Room(screen, GAMES);

/** The best shot, as a print with a white border. */
function save() {
  if (!keep) return;
  const c = document.createElement('canvas');
  [c.width, c.height] = [1120, 1000];
  const x = c.getContext('2d')!;
  x.fillStyle = '#f4f1e8';
  x.fillRect(0, 0, 1120, 1000);
  x.drawImage(keep.photo, 48, 48, 1024, 768);
  x.fillStyle = '#15151c';
  x.font = 'italic 700 46px "Chakra Petch", Arial, sans-serif';
  x.fillText('Bruin Formula Racing', 48, 890);
  x.font = '600 30px "Chakra Petch", Arial, sans-serif';
  x.fillText(`Photo Finish, ${points(keep.score)} points`, 48, 940);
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
  finder.hidden = film.hidden = status.hidden = false;
  resize();
  game.start();
  (document.activeElement as HTMLElement | null)?.blur();
}
/* ---------- FORMULA ---------- */
let formula: ReturnType<typeof mountFormula> | null = null;
/** It has its own screen, keys and buttons, so the arcade waits underneath until it's done. */
function race() {
  mode = 'formula';
  main.inert = true;
  formula = mountFormula(document.body, toRoom);
}

/* ---------- Pocket Formula ---------- */
let pocket: ReturnType<typeof mountPocket> | null = null;
/** The arcade waits underneath, as it does for FORMULA. The game saves itself as you go. */
function adventure() {
  mode = 'pocket';
  main.inert = true;
  pocket = mountPocket(document.body, toRoom);
}

/* ---------- Pit Pet ---------- */
let pet: ReturnType<typeof mountPet> | null = null;
/** The toy is held up in front of the arcade, which stays behind it as a blurred picture. */
function hatch() {
  mode = 'pet';
  pet = mountPet(main, screen, canvas);
  canvas.style.cursor = '';
  resize();
  mark();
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
  formula?.stop();
  formula = null;
  pocket?.stop();
  pocket = null;
  pet?.stop();
  pet = null;
  main.inert = false;
  mode = 'room';
  mark(); // The sound may have been switched inside a game.
  room.reset();
  say('');
  finder.hidden = film.hidden = status.hidden = true;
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
function mark() {
  $('[data-do="sound"]').textContent = muted() ? 'Sound off' : 'Sound on';
  $('[data-do="leave"]').textContent = mode === 'pet' ? 'Back to arcade' : 'Leave';
}
mark();
main.addEventListener('click', (e) => {
  wake();
  const b = (e.target as Element).closest<HTMLElement>('button');
  if (!b) return;
  if (b.dataset.game) return pick(Number(b.dataset.game));
  ({ sound() { mute(!muted()); mark(); b.blur(); }, leave: mode === 'pet' ? toRoom : leave, again: play, save, room: toRoom } as Record<string, () => void>)[b.dataset.do!]?.();
});
const share = (e: PointerEvent): [number, number] => [e.clientX / canvas.clientWidth, e.clientY / canvas.clientHeight];
const aimAt = (e: PointerEvent) => { [game.aim.x, game.aim.y] = share(e); };
window.addEventListener('pointermove', (e) => {
  if (mode === 'photo') return aimAt(e);
  if (mode === 'pet') return pet?.lean(...share(e));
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
  if (e.key === 'Escape') return mode === 'room' ? leave() : toRoom();
  const onButton = (document.activeElement as Element | null)?.closest('button');
  if (mode === 'pet' && !(onButton && (e.key === ' ' || e.key === 'Enter'))) {
    if (!e.repeat && pet?.key(e.key)) e.preventDefault();
    return;
  }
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
function resize() { (mode === 'photo' ? game : pet ?? room).resize(); }
new ResizeObserver(resize).observe(canvas);
let last = performance.now();
function tick(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (mode === 'formula' || mode === 'pocket') return void requestAnimationFrame(tick);
  if (pet) {
    pet.update(dt);
    screen.draw(pet.scene, pet.camera);
  } else if (mode === 'photo') {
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
    if (mode === 'entering' && room.inside) [play, hatch, race, adventure][room.chosen]();
  }
  requestAnimationFrame(tick);
}
resize();
requestAnimationFrame(tick);
window.setTimeout(() => { boot.remove(); menu.hidden = mode !== 'room'; }, still ? 0 : 1500);
