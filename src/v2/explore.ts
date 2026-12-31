import './base.css';
import './explore.css';
import { BASE_POSE, clamp01, mixPose, range, reducedMotion, smooth, type CarPose, type Zone } from './contract';
import { FINISH } from './course';
import { PARTS, TEAMS, esc, pageOf, type Team } from './data-teams';
import { slider } from './marker';
import { watchPinch } from './pinch';
import { mountFooter } from './sections/footer';
import { mountHeader } from './sections/header';
import { CarStage, HALF_FOV_TAN, zoneOf } from './stage';

// The Car page. Pick a subteam and its parts light up. Point at a part and it says whose it is.

mountHeader(document.querySelector('header')!, '/', 'car.html');
const canvas = document.querySelector<HTMLCanvasElement>('#car')!;
const stage = new CarStage(canvas);
const main = document.querySelector('main')!;
const still = reducedMotion();

const coarse = window.matchMedia('(pointer: coarse)').matches;
/** What a switch changes. Bodywork starts on. */
type Switch = 'body' | 'wiring' | 'wind' | 'track' | 'drive';
const SWITCHES: [Switch, string][] = [['body', 'Bodywork'], ['wiring', 'Wiring'], ['wind', 'Wind tunnel'], ['track', 'Track'], ['drive', 'Drive']];
const on: Record<Switch, boolean> = { body: true, wiring: false, wind: false, track: false, drive: false };

const choice = (t: Team) => `<li><button type="button" data-team="${t.id}" aria-pressed="false">${t.name}</button></li>`;
main.innerHTML = `
  <section class="explore${stage.available ? '' : ' is-flat'}" aria-label="The car and its subteams">
    <div class="explore__car"></div>
    <nav class="explore__teams label" aria-label="Subteams">
      <i class="marker" aria-hidden="true"></i>
      <ul><li><button type="button" data-team="" aria-pressed="true">Whole car</button></li>${TEAMS.filter((t) => !t.committee).map(choice).join('')}</ul>
      <ul aria-label="Committees">${TEAMS.filter((t) => t.committee).map(choice).join('')}</ul>
    </nav>
    <div class="explore__tools label" role="group" aria-label="View">
      <div class="switches">
        ${SWITCHES.filter(([s]) => s !== 'drive' || !still).map(([s, name]) => `<button type="button" role="switch" data-switch="${s}" aria-checked="${on[s]}">${name}<i aria-hidden="true"></i></button>`).join('')}
        <button type="button" role="switch" data-switch="apart" aria-checked="false">Taken apart<i aria-hidden="true"></i></button>
      </div>
      <div class="lens">
        <div class="lens__drag" role="group" aria-label="What dragging does">
          <i class="marker" aria-hidden="true"></i>
          <button type="button" data-drag="turn" aria-pressed="true">Turn</button><button type="button" data-drag="move" aria-pressed="false">Move</button>
        </div>
        <button type="button" class="key" data-nudge="-1" aria-label="Left">←</button><button type="button" class="key" data-nudge="1" aria-label="Right">→</button><button type="button" class="key" data-zoom="0.8" aria-label="Zoom out">−</button><button type="button" class="key" data-zoom="1.25" aria-label="Zoom in">+</button><button type="button" class="key" data-reset>Reset</button>
      </div>
      <p>${coarse ? 'Drag to turn. Pinch to zoom. Tap a part.' : 'Drag to turn it.<br>Shift and drag to move it.<br>Click a part to see whose it is.'}</p>
    </div>
    <div class="explore__words" aria-live="polite"></div>
    <p class="explore__tag label" aria-hidden="true"></p>
  </section>
  <footer class="footer"></footer>`;
mountFooter(main.querySelector<HTMLElement>('footer')!, '/');
const explore = main.querySelector<HTMLElement>('.explore')!;
const words = explore.querySelector<HTMLElement>('.explore__words')!;
const tag = explore.querySelector<HTMLElement>('.explore__tag')!;
/** The space the car has to itself. A finger here turns it. A finger on the words scrolls the page. */
const surface = explore.querySelector<HTMLElement>('.explore__car')!;
const switchRow = explore.querySelector<HTMLElement>('.switches')!;
const lens = explore.querySelector<HTMLElement>('.lens')!;

/* ---------- What the car is doing ---------- */
const ZONES = Object.keys(PARTS) as Zone[];
const HOME: Partial<CarPose> = { az: 46, el: 14, width: 4.4, target: [0.14, 0.42, 0] };
/** How far the bodywork fades back when the parts under it are the point. */
const GHOST = 0.3;
/** Metres a second when it drives. */
const SPEED = 8;

let team: Team | null = null;
/** The subteam whose name the mouse is on. Its parts light up before you pick it. */
let glance: Team | null = null;
let open = false;

/** The camera, fitted to the screen, for what's being shown. */
function framed(): CarPose {
  const { aspect, h } = stage.viewport;
  const pose: CarPose = { ...BASE_POSE, fill: 1, ...(team?.view ?? HOME) };
  // Apart, the car is about half as big again, and there is no point in standing close to one piece.
  if (open) Object.assign(pose, { width: Math.max(pose.width, 4.2) * 1.4, target: [-0.05, 0.45, 0] });
  // The wind and the cones need room round the car.
  if (on.track) Object.assign(pose, { width: Math.max(pose.width, 4.2) * 1.55, el: Math.max(pose.el, 16) });
  else if (on.wind) Object.assign(pose, { width: Math.max(pose.width, 4.2) * 1.15 });
  // Sideways with Safari's tabs showing: in the gap between the heading and the words.
  if (h < 340 && aspect > 1) return { ...pose, width: Math.max(pose.width, 4.2) * Math.max(2.3, aspect / 1.02), shift: [-0.06, 0.25] };
  if (h <= 520 && aspect > 1) return { ...pose, width: Math.max(pose.width, 4.2) * Math.max(1.7, aspect / 1.05), shift: [-0.12, 0.15] };
  if (innerWidth <= 700 && aspect < 1) {
    // In the middle of the space between the switches and the buttons, and no taller than it.
    const [top, bottom] = [switchRow.getBoundingClientRect().bottom, lens.getBoundingClientRect().top];
    const room = (bottom - top) / h;
    return { ...pose, width: pose.width * Math.max(0.95, (0.52 * aspect) / room), shift: [0, (top + bottom) / 2 / h - 0.475] };
  }
  return aspect < 1 ? { ...pose, width: pose.width * 0.95, shift: [0, -0.12] } : { ...pose, width: pose.width * Math.max(1.05, aspect / 1.4), shift: [0.02, -0.09] };
}

/* Everything but the camera eases to where it should be on its own, so any switch can change its mind halfway. */
type Effect = Zone | 'cover' | 'power' | 'signal' | 'wind' | 'track' | 'speed' | 'apart';
/** How long each takes, as the time to get about two thirds of the way, in milliseconds. */
const PACE: Partial<Record<Effect, number>> = { wind: 420, speed: 450, apart: 260, track: 200 };
/** Set while the car is carried back to the start of the course. */
let restarting = false;
function aims(): Record<Effect, number> {
  const seen = glance ?? team;
  const lit = Object.fromEntries(ZONES.map((z) => [z, !seen?.zones || seen.zones.includes(z) ? 1 : 0])) as Record<Zone, number>;
  return {
    ...lit,
    cover: !on.body ? 0 : seen?.under || on.wiring ? GHOST : 1,
    power: !open && (seen?.power || on.wiring) ? 1 : 0,
    signal: !open && (seen?.signal || on.wiring) ? 1 : 0,
    wind: on.wind ? 1 : 0,
    track: on.track && !restarting ? 1 : 0,
    speed: on.drive ? SPEED : 0,
    apart: open ? 1 : 0,
  };
}
const fx = aims();
const EFFECTS = Object.keys(fx) as Effect[];
/** Metres driven. */
let driven = 0;

let held = framed();
let flight: { from: CarPose; to: CarPose; began: number; time: number } | null = null;
/** The visitor has moved the camera since the last pick. */
let turned = false;

/** The same angle, written so the camera takes the short way there. */
const nearest = (az: number, to: number) => az + Math.round((to - az) / 360) * 360;
/** `keep` leaves the angle where the visitor put it. */
function fly(time = 900, keep = false) {
  const to = framed();
  if (keep && turned) Object.assign(to, { az: held.az, el: held.el });
  else turned = false;
  if (still) { held = to; flight = null; }
  else flight = { from: { ...held, az: nearest(held.az, to.az) }, to, began: performance.now(), time };
  request();
}

let queued = false;
function request() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(frame);
}
let last = 0;
let focus: CarPose['focus'];
let build: CarPose['build'];
function frame(time: number) {
  queued = false;
  const gone = window.scrollY;
  canvas.style.transform = gone ? `translateY(${-gone}px)` : '';
  if (gone >= explore.offsetHeight) return;
  const dt = Math.min(120, last ? time - last : 16);
  if (flight) {
    const t = clamp01((time - flight.began) / flight.time);
    held = mixPose(flight.from, flight.to, smooth(t));
    if (t === 1) flight = null;
  }
  const to = aims();
  let easing = false;
  EFFECTS.forEach((k) => {
    if (fx[k] === to[k]) return;
    easing = true;
    fx[k] += (to[k] - fx[k]) * (still ? 1 : 1 - Math.exp(-dt / (PACE[k] ?? 90)));
    if (Math.abs(to[k] - fx[k]) < 0.004) fx[k] = to[k];
  });
  if (easing || !focus) {
    focus = Object.fromEntries(ZONES.map((z) => [z, fx[z]]));
    build = fx.cover < 1 ? { solid: Array(6).fill(1), cover: fx.cover, away: 0 } : undefined;
  }
  driven += (fx.speed * dt) / 1000;
  // Past the last cones the course fades, and comes back from the start.
  if (driven > FINISH + 6) restarting = true;
  if (restarting && fx.track === 0) {
    driven = 0;
    restarting = false;
  }
  const pose: CarPose = { ...held, explode: fx.apart, focus, build };
  if (fx.track > 0) {
    // Cones between the car and the camera fade out, because that's where the words are.
    const away = held.width / stage.viewport.aspect / (2 * HALF_FOV_TAN);
    Object.assign(pose, { lap: driven, cones: fx.track, clear: Math.max(0, away - 1.6) });
  }
  else pose.roll = driven;
  // Without motion, the smoke and the pulses hold still partway through.
  const clock = still ? 2.4 : time / 1000;
  if (fx.wind > 0) pose.wind = { time: clock, reach: range(fx.wind, 0, 0.98), shown: Math.min(1, fx.wind * 4) };
  if (fx.power > 0 || fx.signal > 0) pose.pulse = { time: clock, power: fx.power, signal: fx.signal };
  stage.render(pose);
  const live = !!pose.wind || !!pose.pulse || fx.speed > 0;
  if (flight || easing || restarting || (live && !still)) {
    last = time;
    request();
  } else last = 0;
}

/* ---------- Switches ---------- */
const switches = [...explore.querySelectorAll<HTMLButtonElement>('[data-switch]')];
const showSwitches = () => switches.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.switch === 'apart' ? open : on[b.dataset.switch as Switch])));
switches.forEach((b) => b.addEventListener('click', () => {
  const name = b.dataset.switch as Switch | 'apart';
  if (name === 'apart') {
    open = !open;
    // A car in pieces can't drive.
    if (open) Object.assign(on, { wiring: false, wind: false, track: false, drive: false });
  } else {
    on[name] = !on[name];
    if (on[name] && name !== 'body') open = false;
  }
  showSwitches();
  if (name === 'body' || name === 'wiring' || name === 'drive') {
    if (name !== 'body' && held.width > framed().width * 1.2) fly(900, true);
    request();
  } else fly(name === 'apart' ? 1100 : 900, true);
}));

/* ---------- Picking a subteam ---------- */
const list = explore.querySelector<HTMLElement>('.explore__teams')!;
const buttons = [...list.querySelectorAll<HTMLButtonElement>('[data-team]')];
const slide = slider(list, list.querySelector<HTMLElement>('.marker')!);
function say() {
  words.innerHTML = team
    ? `<h1 class="huge">${team.name}</h1>
       <div><p>${esc(team.blurb)}</p>${team.makes ? `<p class="label">${esc(team.makes)}</p>` : ''}<p><a class="plain" href="${pageOf(team)}">More about ${team.name}</a></p></div>`
    : `<h1 class="huge">Every part has a team.</h1>
       <div><p>Students design and build this car in ${TEAMS.filter((t) => !t.committee).length} subteams. Pick one to see what it makes.</p></div>`;
}
function pick(id: string, time?: number) {
  team = TEAMS.find((t) => t.id === id) ?? null;
  glance = null;
  // There's nothing to see of a subteam's bodywork while it's off.
  if (team?.zones?.includes('body')) on.body = true;
  showSwitches();
  say();
  buttons.forEach((b) => {
    const chosen = b.dataset.team === (team?.id ?? '');
    b.setAttribute('aria-pressed', String(chosen));
    // On phones the names are one long row.
    if (chosen) {
      slide(b);
      const left = b.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft;
      list.scrollTo({ left: left - (list.clientWidth - b.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
    }
  });
  history.replaceState(null, '', team ? `#${team.id}` : location.pathname + location.search);
  fly(time);
}
buttons.forEach((b) => b.addEventListener('click', () => pick(b.dataset.team!)));
// Pointing at a name lights its parts up. The camera waits for the click.
list.addEventListener('pointerover', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-team]');
  if (e.pointerType !== 'mouse') return;
  glance = TEAMS.find((t) => t.id === b?.dataset.team) ?? null;
  request();
});
list.addEventListener('pointerleave', () => { glance = null; request(); });

/* ---------- Turning it, and pointing at parts ---------- */
const free = (e: PointerEvent) => (e.pointerType === 'touch' ? e.target === surface : !(e.target as Element).closest('a, button'));
/** A fingertip covers more than the thin parts it aims for, so look around it too. */
const AROUND = [10, 20].flatMap((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [r * Math.cos((n * Math.PI) / 4), r * Math.sin((n * Math.PI) / 4)]));
function point(x: number, y: number, finger = false) {
  if (!stage.available) return null;
  let hit = stage.pick(x, y);
  if (finger) for (const [dx, dy] of AROUND) hit ??= stage.pick(x + dx, y + dy);
  return hit ? PARTS[zoneOf(hit.group, hit.kind)] : null;
}
function label(x = 0, y = 0, shown = false) {
  const under = shown ? point(x, y) : null;
  explore.classList.toggle('is-on-part', !!under);
  buttons.forEach((b) => b.classList.toggle('is-pointed', b.dataset.team === under?.team));
  tag.hidden = !under;
  if (!under) return;
  tag.textContent = `${under.part}: ${TEAMS.find((t) => t.id === under.team)!.name}`;
  // Beside the mouse, on whichever side has room.
  const left = x + 18 + tag.offsetWidth > stage.viewport.w - 12 ? x - 14 - tag.offsetWidth : x + 18;
  tag.style.transform = `translate(${left}px, ${y + 14}px)`;
}
label();

/** Takes the camera over from whatever it was doing. */
function hold(change: Partial<CarPose>) {
  flight = null;
  turned = true;
  held = { ...held, ...change };
  request();
}
const orbit = (dx: number, dy: number) => hold({ az: held.az + dx * 0.35, el: Math.min(88, Math.max(0, held.el + dy * 0.3)) });
function pan(dx: number, dy: number) {
  const metres = held.width / stage.viewport.w;
  const [az, el] = [(held.az * Math.PI) / 180, (held.el * Math.PI) / 180];
  const [rx, ry] = [-dx * metres, dy * metres];
  const by = [rx * Math.sin(az) - ry * Math.sin(el) * Math.cos(az), ry * Math.cos(el), -rx * Math.cos(az) - ry * Math.sin(el) * Math.sin(az)];
  // Never so far that the car is lost.
  const limit = [[-1.6, 1.8], [-0.2, 1.3], [-0.9, 0.9]];
  hold({ target: held.target.map((v, i) => Math.min(limit[i][1], Math.max(limit[i][0], v + by[i]))) as CarPose['target'] });
}
function zoom(by: number, glide = false) {
  const from = flight?.to ?? held;
  const width = Math.min(12, Math.max(1, from.width / by));
  hold(glide && !still ? {} : { width });
  if (glide && !still) flight = { from: held, to: { ...from, width }, began: performance.now(), time: 350 };
}

/** The point between the fingers stays between them. */
function pinch(by: number, x: number, y: number, dx: number, dy: number) {
  const middle = stage.project(held.target);
  const before = held.width;
  zoom(by);
  const grew = before / held.width - 1;
  pan(dx - (x - middle.x) * grew, dy - (y - middle.y) * grew);
}

/* What dragging does. Holding Shift borrows Move, and the block slides over to say so. */
const dragging = explore.querySelector<HTMLElement>('.lens__drag')!;
const slideDrag = slider(dragging, dragging.querySelector<HTMLElement>('.marker')!);
let mode = 'turn';
let shift = false;
const moving = () => shift !== (mode === 'move');
function showDrag() {
  explore.classList.toggle('is-moving', moving());
  dragging.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.drag === mode));
    const now = (b.dataset.drag === 'move') === moving();
    b.classList.toggle('is-now', now);
    if (now) slideDrag(b);
  });
}
dragging.addEventListener('click', (e) => {
  mode = (e.target as Element).closest<HTMLElement>('[data-drag]')?.dataset.drag ?? mode;
  showDrag();
});
const holdShift = (down: boolean) => { if (shift !== down) { shift = down; showDrag(); } };
window.addEventListener('keyup', (e) => { if (e.key === 'Shift') holdShift(false); });
window.addEventListener('blur', () => holdShift(false));
showDrag();
explore.querySelectorAll<HTMLElement>('[data-zoom]').forEach((b) => b.addEventListener('click', () => zoom(Number(b.dataset.zoom), true)));
// The arrows do what dragging does, for anyone who can't drag.
explore.querySelectorAll<HTMLElement>('[data-nudge]').forEach((b) => b.addEventListener('click', () => {
  const way = Number(b.dataset.nudge);
  if (moving()) return pan(way * 90, 0);
  const from = flight?.to ?? held;
  hold({});
  if (still) hold({ az: from.az + way * 30 });
  else flight = { from: held, to: { ...from, az: from.az + way * 30 }, began: performance.now(), time: 450 };
}));
explore.querySelector('[data-reset]')!.addEventListener('click', () => fly(700));
// Pinching on a trackpad arrives as a wheel with ctrl. The plain wheel still belongs to the page.
explore.addEventListener('wheel', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  zoom(Math.exp(-e.deltaY * 0.01));
}, { passive: false });

let drag: { id: number; x: number; y: number; far: number; touch: boolean } | null = null;
let pinching = false;
/** One finger has lifted after a pinch. The other goes on turning the car. */
let leftover = false;
watchPinch(explore, {
  start() {
    pinching = true;
    drag = null;
    explore.classList.remove('is-turning');
    explore.classList.add('is-touched');
    label();
  },
  move: pinch,
  end(left) {
    pinching = false;
    leftover = left;
  },
});
explore.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !free(e) || !stage.available) return;
  leftover = false;
  if (drag || pinching) return;
  holdShift(e.shiftKey);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, touch: e.pointerType === 'touch' };
});
let looked = 0;
window.addEventListener('pointermove', (e) => {
  if (pinching) return;
  if (leftover && e.pointerType === 'touch') {
    leftover = false;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 99, touch: true };
  }
  if (drag && e.pointerId === drag.id) {
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
    // Fingers wobble while they tap, so they have to go further before it counts as a drag.
    drag.far = Math.max(drag.far, Math.hypot(dx, dy));
    if (drag.far < (drag.touch ? 10 : 5)) return;
    if (!explore.classList.contains('is-turning')) {
      explore.setPointerCapture(drag.id);
      explore.classList.add('is-turning', 'is-touched');
      label();
    }
    if (moving()) pan(dx, dy);
    else orbit(dx, dy);
    Object.assign(drag, { x: e.clientX, y: e.clientY });
  } else if (!drag && e.pointerType === 'mouse' && !looked) {
    looked = requestAnimationFrame(() => {
      looked = 0;
      if (!drag) label(e.clientX, e.clientY, !flight && explore.contains(e.target as Node) && free(e));
    });
  }
});
const drop = (e: PointerEvent) => {
  if (!drag || e.pointerId !== drag.id) return;
  const click = e.type === 'pointerup' && drag.far < (drag.touch ? 10 : 5);
  drag = null;
  explore.classList.remove('is-turning');
  if (!click) return;
  const under = point(e.clientX, e.clientY, e.pointerType === 'touch');
  label();
  if (under) pick(under.team);
};
window.addEventListener('pointerup', drop);
window.addEventListener('pointercancel', drop);
document.documentElement.addEventListener('pointerleave', () => label());

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
window.addEventListener('keydown', (e) => {
  if (e.key === 'Shift') holdShift(true);
  if (e.metaKey || e.ctrlKey || e.altKey || document.documentElement.classList.contains('has-menu') || window.scrollY > explore.offsetHeight / 2) return;
  const arrow = ARROWS[e.key];
  if (arrow && moving()) { e.preventDefault(); pan(arrow[0] * 40, arrow[1] * 40); }
  else if (arrow?.[0]) { e.preventDefault(); orbit(arrow[0] * 40, 0); }
  // Single keys only count while a control here has focus: voice control can type them by accident.
  else if ((e.key === '+' || e.key === '=' || e.key === '-') && !explore.contains(document.activeElement)) return;
  else if (e.key === '+' || e.key === '=') zoom(1.25, true);
  else if (e.key === '-') zoom(0.8, true);
  else if (e.key === 'Escape' && team) pick('');
});

window.addEventListener('scroll', request, { passive: true });
window.addEventListener('resize', () => {
  // A phone's address bar coming and going changes the window, not the car's space.
  const { w, h } = stage.viewport;
  stage.resize();
  if (stage.viewport.w === w && stage.viewport.h === h) return;
  const to = framed();
  held = turned ? { ...held, width: to.width, shift: to.shift } : to;
  flight = null;
  request();
});
window.addEventListener('hashchange', () => pick(location.hash.slice(1)));
// It turns into place as the page opens, which says it can be turned.
if (!still) held = { ...held, az: held.az + 70, el: 6 };
pick(location.hash.slice(1), 1600);
// So the switches answer at once.
void stage.warm(() => [
  { ...held, pulse: { time: 0, power: 1, signal: 1 } },
  { ...held, lap: 0, cones: 1 },
  { ...held, wind: { time: 0, reach: 1, shown: 1 } },
]);
