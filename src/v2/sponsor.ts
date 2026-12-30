import './base.css';
import { assistScroll, scrollCamera } from './scroll';
import './sponsor.css';
import { BASE_POSE, clamp01, lerp, mixPose, range, reducedMotion, smooth, type CarPose } from './contract';
import { COSTS } from './data-costs';
import { mountHeader } from './sections/header';
import { mountFooter } from './sections/footer';
import { mountBackers, mountPhoto, pinTo } from './sections/photo';
import { mountPlacing, type Camera } from './sections/placing';
import { rollTire, TIRE } from './sections/tire';
import { colorEdges } from './edges';
import { CarStage } from './stage';

// The Sponsor us page, in progress. See PRD.md for all the scenes.

mountHeader(document.querySelector('header')!, '/', 'sponsor.html');
/** The people a sponsor could hire. Add `src` and `alt` to replace a placeholder. Photos crop to fill their slot. */
const HIRES: { name: string; src?: string; alt?: string }[] = [
  { name: 'Building the car' },
  { name: 'Wiring the electronics' },
  { name: 'Writing code' },
];

const canvas = document.querySelector<HTMLCanvasElement>('#car')!;
const stage = new CarStage(canvas);
const main = document.querySelector('main')!;
main.innerHTML = `
  <div class="reveal">
    <p class="reveal__cue label" aria-hidden="true">Scroll</p>
    <section class="place" aria-label="Put your logo on our car"></section>
  </div>
  <section class="why" aria-labelledby="why-title">
    <h2 class="huge" id="why-title">26th of 89.</h2>
    <div class="why__facts">
      <p>Our result at Formula SAE Michigan Electric 2026, where we finished all four dynamic events, including the 22 km endurance race.</p>
      <p>Rivian and Northrop Grumman already back us. <a class="plain" href="sponsors.html">See all our sponsors</a></p>
    </div>
  </section>
  <section class="terms terms--hire on-paper" aria-labelledby="get-title">
    <ul class="terms__photos">
      ${HIRES.map(({ name, src, alt }) => `<li>${src ? `<img src="${src}" alt="${alt ?? name}">` : `<span class="label">${name}</span>`}</li>`).join('')}
    </ul>
    <div>
      <p>What you get</p>
      <h2 class="huge" id="get-title">Hire people who’ve already built a car.</h2>
    </div>
    <div class="terms__more">
      <p>Get your name in front of UCLA engineers.</p>
      <p>See the car up close.</p>
      <p class="label"><strong>Draft.</strong> The business team still has to confirm what sponsors get.</p>
    </div>
  </section>
  <section class="help on-paper" aria-labelledby="help-title">
    <div class="help__pin">
      <h2 id="help-title">Ways to help</h2>
      <ul class="huge"><li>Money,</li> <li>parts,</li> <li>machining,</li> <li>software,</li> <li>advice.</li></ul>
      <div class="road">${TIRE}</div>
      <h3>Where your money goes</h3>
      <dl class="costs">${COSTS.map(({ part, cost }) => `<div><dt>${part}</dt><dd${cost ? '' : ' class="label"'}>${cost ?? 'Cost to come'}</dd></div>`).join('')}</dl>
    </div>
  </section>
  <div class="flyby" aria-hidden="true"></div>
  <section class="photo" id="contact" aria-labelledby="photo-title"></section>
  <section class="backers on-paper"></section>
  <footer class="footer"></footer>`;
mountBackers(main.querySelector<HTMLElement>('.backers')!);
mountFooter(main.querySelector<HTMLElement>('footer')!, '/', 'sponsor.html');

const reveal = main.querySelector<HTMLElement>('.reveal')!;
const place = main.querySelector<HTMLElement>('.place')!;
// With reduced motion, or no 3D, the page opens on the logo step instead.
if (reducedMotion() || !stage.available) document.documentElement.classList.add('is-short');
if (!stage.available) document.documentElement.classList.add('no-car');
const why = main.querySelector<HTMLElement>('.why')!;
const help = main.querySelector<HTMLElement>('.help')!;
const helpPin = help.querySelector<HTMLElement>('.help__pin')!;
const road = help.querySelector<HTMLElement>('.road')!;
const flyby = main.querySelector<HTMLElement>('.flyby')!;
const contact = main.querySelector<HTMLElement>('.photo')!;
const whites = [...main.querySelectorAll<HTMLElement>('.on-paper')];

/* ---------- Camera ---------- */
// While placing a logo the visitor holds the camera. As they scroll on, it glides from wherever they left it to the
// next scene's own view, and scrolling back returns it to where they had it.

/** Fits a view to the screen, leaving the bottom to the controls. */
function framed(view: Partial<CarPose>): CarPose {
  const { phone, aspect, h } = stage.viewport;
  const pose = { ...BASE_POSE, fill: 1, ...view };
  // On sideways phones the controls scroll in the left column beside the car.
  if (h <= 520 && aspect > 1) return { ...pose, width: pose.width * Math.max(1.9, aspect / 1.2), shift: [0.24, 0.04] };
  // Small phones: between the views and the controls, with nothing to spare.
  if (phone && h < 640) return { ...pose, width: pose.width * 1.2, shift: [0, -0.165] };
  return phone ? { ...pose, width: pose.width * 0.95, shift: [0, -0.14] } : { ...pose, width: pose.width * Math.max(1, aspect / 1.5), shift: [0, -0.12] };
}

/** Until here the letters fill the screen, corners included. */
const BLUE_UNTIL = 0.3;
/** The bodywork as it looks from that close. */
const BODY_BLUE = '#3b80bb';

const HOME: Partial<CarPose> = { az: 48, el: 17, width: 4.3, target: [0.16, 0.36, 0] };
const whyPose = () => framed({ az: 62, el: 9, width: 4, target: [0.16, 0.42, 0] });

/** `a` turned by whole circles until it is the short way round from `b`. */
const nearest = (a: number, b: number) => a - Math.round((a - b) / 360) * 360;

/**
 * The opening move. It starts so close to the letters on the bodywork that they look like a flat poster, then pulls
 * back without a cut until the whole car is in view, exactly where the logo step picks it up.
 */
function revealPose(p: number): CarPose {
  const patch = placing.lead();
  if (!patch) return held;
  const { at, right, up, out, w, h } = patch;
  const { aspect } = stage.viewport;
  const close = Math.min(w * 0.42, h * 0.36 * aspect);
  const el = (Math.asin(out[1]) * 180) / Math.PI;
  const start: CarPose = {
    ...held,
    // Square on to the panel, so nothing gives away that it's curved.
    az: (Math.atan2(out[2], out[0]) * 180) / Math.PI,
    el,
    target: at,
    shift: [0, 0],
  };
  const end = { ...held, az: nearest(held.az, start.az) };
  const e = lerp(p, smooth(p), 0.6);
  // Each step back is the same share of the distance, which reads as one steady pull.
  const width = close * Math.pow(end.width / close, e);
  // Hold square on until the words can be read, then start to come round.
  const turn = smooth(range(e, 0.36, 1));
  const back = (width - close) / (end.width - close);
  // Begins off center, so the letters are cropped into shapes, and centers on the words as they become readable.
  const crop = 1 - smooth(range(e, 0.05, 0.4));
  return {
    ...mixPose(start, end, turn),
    width,
    target: start.target.map((v, i) => lerp(v + crop * (up[i] * h * 0.14 - right[i] * w * 0.12), end.target[i], back)) as CarPose['target'],
    shift: [lerp(0, end.shift[0], back), lerp(0, end.shift[1], back)],
  };
}

let held = framed(HOME);
let view = HOME;
/** True once the visitor has turned the car themselves, so a resize doesn't undo it. */
let turned = false;
/** `to` is only for a view that has no name, such as a zoomed one. */
let flight: { from: CarPose; to?: CarPose; began: number } | null = null;
let press: number | null = null;
const cameraY = scrollCamera();
let queued = false;

function request() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(frame);
}

function frame(now: number) {
  queued = false;
  let more = false;
  if (flight) {
    const t = reducedMotion() ? 1 : clamp01((now - flight.began) / 900);
    held = mixPose(flight.from, flight.to ?? framed(view), smooth(t));
    if (t === 1) flight = null;
    else more = true;
  }
  if (press !== null) {
    const t = reducedMotion() ? 1 : clamp01((now - press) / 1000);
    stage.setPress(smooth(t));
    if (t === 1) press = null;
    else more = true;
  }
  const vh = stage.viewport.h;
  const y = cameraY(now, vh);
  if (y !== window.scrollY) more = true;

  // How far through the reveal, then how far on the way to the next scene.
  const p = steps.reveal ? clamp01(y / steps.reveal) : 1;
  const t = clamp01((y - steps.leave) / vh);
  const next = whyPose();
  const from = { ...held, az: nearest(held.az, next.az) };
  // The car leaves with the words beside it. Then the flyby starts in the dark.
  const freeze = steps.contact - vh;
  const inPhoto = reducedMotion() ? y > steps.contact - vh * 0.5 : y >= steps.flyby;
  if (inPhoto) {
    const run = freeze - steps.flyby;
    stage.render(photo.pose(run > 0 && !reducedMotion() ? (y - steps.flyby) / run : 1));
    photo.settle(reducedMotion() ? 1 : clamp01((y - freeze) / vh));
  } else {
    photo.release();
    pinTo(canvas, window.scrollY > steps.away ? steps.away : null);
    if (p < 1) stage.render(revealPose(p));
    else {
      stage.render(reducedMotion() ? (t < 0.5 ? from : next) : mixPose(from, next, smooth(t)));
    }
  }
  // The tire is halfway in when the screen settles, and rolls out as the screen leaves.
  const rolled = (y - steps.help + vh) / (help.offsetHeight + vh * 0.5);
  if (reducedMotion()) rollTire(road, 0.6);
  else if (rolled > -0.5 && rolled < 1.5) rollTire(road, rolled);
  const whiteAt = (line: number) => whites.some((el) => {
    const { top, bottom } = el.getBoundingClientRect();
    return top < line && bottom > line;
  });
  document.documentElement.classList.toggle('on-white', whiteAt(40));
  placing.draw(p === 1 && t < 0.02 && press === null);
  document.documentElement.classList.toggle('on-blue', p < BLUE_UNTIL);
  const edge = (line: number) => (p < BLUE_UNTIL ? BODY_BLUE : whiteAt(line) ? '#fff' : '#000');
  colorEdges(edge(1), edge(window.innerHeight - 1));
  place.classList.toggle('is-waiting', p < 0.97);
  reveal.style.setProperty('--cue', String(clamp01(1 - p * 12)));
  // The controls clear out before they reach the car.
  place.style.setProperty('--shown', String(Math.min(range(p, 0.9, 0.98), clamp01(1 - t * 4))));
  if (more) request();
}

/** Scroll positions, in pixels: where the reveal ends, the logo step and then the car start to leave, Ways to help is in place, the flyby starts, and the photo is in place. */
let steps = { reveal: 0, leave: 0, away: 0, help: 0, flyby: 0, contact: 0 };
function measure() {
  const end = reveal.offsetHeight - place.offsetHeight;
  const { h } = stage.viewport;
  // Hold still for the tire only where everything fits. Otherwise the words would stop halfway under the header.
  help.style.height = helpPin.offsetHeight > h + 1 ? 'auto' : '';
  steps = {
    // Hold the editor at full opacity through the tail of a swipe.
    reveal: Math.max(0, end - Math.round(h * 0.35)),
    leave: end + Math.max(0, place.offsetHeight - h),
    // A phone's screen runs a little long, to reach under the shrunk address bar. That isn't something to scroll through.
    away: why.offsetTop + (why.offsetHeight - h > 120 ? why.offsetHeight - h : 0),
    help: help.offsetTop,
    flyby: flyby.offsetTop - Math.round(h * 0.3),
    contact: contact.offsetTop,
  };
}

const camera: Camera = {
  get az() {
    return held.az;
  },
  fly(to) {
    view = to;
    turned = false;
    const target = framed(to);
    flight = { from: { ...held, az: nearest(held.az, target.az) }, began: performance.now() };
    request();
  },
  orbit(dx, dy) {
    flight = null;
    turned = true;
    held = { ...held, az: held.az + dx * 0.35, el: Math.min(88, Math.max(0, held.el + dy * 0.3)) };
    request();
  },
  zoom(by, glide) {
    const from = flight?.to ?? held;
    const to = { ...from, width: Math.min(7, Math.max(0.9, from.width / by)) };
    turned = true;
    if (glide) flight = { from: held, to, began: performance.now() - 450 };
    else {
      flight = null;
      held = { ...held, width: to.width };
    }
    request();
  },
  pinch(by, x, y, dx, dy) {
    const middle = stage.project(held.target);
    const before = held.width;
    camera.zoom(by);
    const grew = before / held.width - 1;
    camera.pan(dx - (x - middle.x) * grew, dy - (y - middle.y) * grew);
  },
  pan(dx, dy) {
    flight = null;
    turned = true;
    const metres = held.width / stage.viewport.w;
    const az = (held.az * Math.PI) / 180;
    const el = (held.el * Math.PI) / 180;
    const [rx, ry] = [-dx * metres, dy * metres];
    const move = [rx * Math.sin(az) - ry * Math.sin(el) * Math.cos(az), ry * Math.cos(el), -rx * Math.cos(az) - ry * Math.sin(el) * Math.sin(az)];
    // Never so far that the car is lost.
    const limit = [[-1.3, 1.5], [0, 1.1], [-0.7, 0.7]];
    held = { ...held, target: held.target.map((v, i) => Math.min(limit[i][1], Math.max(limit[i][0], v + move[i]))) as CarPose['target'] };
    request();
  },
};

const photo = mountPhoto(contact, stage, canvas, () => placing.placed());
let mounted = false;
const placing = mountPlacing(place, stage, camera, {
  home: HOME,
  changed() {
    if (mounted) photo.describe();
    request();
  },
  stick() {
    stage.setPress(0);
    press = performance.now();
    request();
  },
});

mounted = true;
photo.describe();
assistScroll(() => {
  const h = stage.viewport.h;
  const [hire, , backers] = whites;
  return [
    // Let the camera pull back freely until the editor controls begin to appear.
    // One swipe on a phone stops just short of them, so there the page carries on.
    stage.viewport.phone ? [Math.round(steps.reveal * 0.6), steps.reveal, true] : [Math.round(steps.reveal * 0.9), steps.reveal],
    [steps.leave, why.offsetTop],
    [steps.away, hire.offsetTop],
    [Math.max(hire.offsetTop, help.offsetTop - h), help.offsetTop],
    [Math.max(help.offsetTop, flyby.offsetTop - h), flyby.offsetTop],
    [steps.contact - h, steps.contact],
    [Math.max(steps.contact, backers.offsetTop - h), backers.offsetTop],
  ];
});
measure();
// The page is built after the browser has already looked for the hash, so honor it here.
if (location.hash === '#contact') window.addEventListener('load', () => contact.scrollIntoView(), { once: true });
request();
// Hold the first picture until the letters are in our typeface, so they don't change shape on a screen full of them.
Promise.race([placing.ready, new Promise((done) => setTimeout(done, 1500))]).then(() => {
  document.documentElement.classList.remove('is-loading');
  // Off the visitor's path: they are still looking at the first picture.
  setTimeout(() => void stage.warm(() => [{ ...stage.pose, pass: 60, opacity: 1 }]), 600);
});
// The controls can't be seen during the reveal, so tabbing into them goes straight there.
place.addEventListener('focusin', () => {
  if (window.scrollY < steps.reveal - 1) window.scrollTo(0, steps.reveal);
});
window.addEventListener('scroll', request, { passive: true });
window.addEventListener('resize', () => {
  // A phone's address bar coming and going changes the window, not the car's space.
  const { w, h } = stage.viewport;
  stage.resize();
  measure();
  if (stage.viewport.w === w && stage.viewport.h === h) return;
  if (!turned && !flight) held = framed(view);
  else held = { ...held, shift: framed(view).shift };
  request();
});
// This screen is pinned, so a phone can't scroll the name field out from behind its keyboard. It tries anyway, and
// shoves the page on to the next screen. So the field moves above the keys the moment it's tapped, before the phone
// looks for it, and the page is held where it was until the typing is done.
const seen = window.visualViewport;
const field = place.querySelector<HTMLInputElement>('.add__name input')!;
const thumbs = window.matchMedia('(pointer: coarse)');
let hold: number | null = null;
let letGo: number | undefined;
let watch: number | undefined;
/** How much of the screen the keyboard took last time. The first time, just under half is a fair guess. */
let keys = 0;
const lift = (px: number) => {
  place.classList.toggle('is-typing', px > 0);
  place.style.setProperty('--keys', `${Math.round(px)}px`);
};
const stay = () => {
  if (hold !== null && Math.abs(window.scrollY - hold) > 1) window.scrollTo({ top: hold, behavior: 'instant' });
};
const release = () => {
  window.clearInterval(watch);
  window.clearTimeout(letGo);
  hold = null;
};
const keyboard = () => {
  if (!seen || hold === null || document.activeElement !== field) return;
  stay();
  const covered = place.getBoundingClientRect().bottom - seen.offsetTop - seen.height;
  // Zoomed in, or typing on a real keyboard: there's nothing to clear.
  if (seen.scale !== 1 || covered < 120) return lift(0);
  keys = covered;
  lift(keys);
};
field.addEventListener('focus', () => {
  if (!seen || !thumbs.matches) return;
  release();
  hold = Math.min(Math.max(window.scrollY, steps.reveal), reveal.offsetHeight - place.offsetHeight);
  lift(keys || place.offsetHeight - stage.viewport.h * 0.53);
  letGo = window.setTimeout(keyboard, 1000);
  // A busy phone reports a scroll late, or drops ours while the keyboard is moving. So look, rather than wait to be told.
  watch = window.setInterval(stay, 100);
});
field.addEventListener('blur', () => {
  window.clearTimeout(letGo);
  lift(0);
  // The page can move once more as the keyboard slides away.
  letGo = window.setTimeout(() => {
    stay();
    release();
  }, 600);
});
seen?.addEventListener('resize', keyboard);
window.addEventListener('scroll', stay, { passive: true });
// Swiping means they're done typing.
window.addEventListener('touchmove', () => {
  if (hold === null) return;
  field.blur();
  release();
}, { passive: true });
// Return has nothing to submit, so on a phone it puts the keyboard away.
place.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && place.classList.contains('is-typing')) (document.activeElement as HTMLElement).blur();
});
