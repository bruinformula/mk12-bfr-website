import './base.css';
import './join.css';
import { BASE_POSE, mixPose, range, reducedMotion, smooth, type CarPose } from './contract';
import { LINKS, PATH, QUESTIONS, SHOP, SKILLS, VISIT } from './data-join';
import { assistScroll, scrollCamera } from './scroll';
import { followEdges } from './edges';
import { mountFooter } from './sections/footer';
import { mountHeader } from './sections/header';
import { mountTelemetry } from './sections/telemetry';
import { CarStage } from './stage';

// The Join page: the car starts as a drawing, and each thing you can learn makes one more part of it real.

mountHeader(document.querySelector('header')!, '/', 'join.html');
const stage = new CarStage(document.querySelector<HTMLCanvasElement>('#car')!);
const main = document.querySelector('main')!;
const form = `<a class="go" href="${LINKS.form}">Fill out the interest form</a>`;
main.innerHTML = `
  <section class="open screen" aria-labelledby="open-title">
    <h1 class="huge" id="open-title">Learn to build a race car.</h1>
    <div class="aside">
      <p>Every major and every year is welcome. You don’t need any experience.</p>
      ${form}
      <p>Or come by any ${VISIT.day} during the school year at ${VISIT.time}: ${VISIT.place}.</p>
    </div>
  </section>
  <section class="learn" aria-label="What you can learn">
    <div class="learn__pin">
    <div class="learn__bar label">
      <span aria-hidden="true"></span>
      <a class="plain" href="#how">How to join</a>
    </div>
    <ol>
      ${SKILLS.map(({ skill, how, team, data }) => `
        <li class="screen">
          <h2 class="huge">${skill}</h2>
          <div class="aside"><p>${how}</p><p class="label">${team}${data ? '<span class="learn__note"> (example data, simulated lap)</span>' : ''}</p></div>
        </li>`).join('')}
    </ol>
    </div>
    <canvas class="learn__data" aria-hidden="true"></canvas>
  </section>
  <section class="path screen on-paper" id="how" aria-labelledby="path-title">
    <h2 id="path-title">How you become a member</h2>
    <ol>
      ${PATH.map(({ when, what, detail }) => `<li><h3 class="huge">${what}</h3><div><p>${when}</p><p>${detail}</p></div></li>`).join('')}
    </ol>
    <p>You don’t have to wait until then. Come to any meeting or event from day one.</p>
  </section>
  <section class="ask screen on-paper" aria-labelledby="ask-title">
    <h2 class="huge" id="ask-title">Good questions.</h2>
    <dl>${QUESTIONS.map(([q, a]) => `<div><dt>${q}</dt><dd>${a}</dd></div>`).join('')}</dl>
  </section>
  <section class="visit screen" aria-labelledby="visit-title">
    <div class="visit__photo">${SHOP.src ? `<img src="${SHOP.src}" alt="${SHOP.alt ?? ''}">` : '<span class="label">Photo to come: a Saturday in the shop</span>'}</div>
    <h2 class="huge" id="visit-title">See you ${VISIT.day}.</h2>
    <div class="aside">
      <p>During the school year we’re in the shop every ${VISIT.day} at ${VISIT.time}: ${VISIT.place}.</p>
      <p>Take the alley between Boelter Hall and Parking Structure 9. The courtyard entrance is on the left, just before the steps.</p>
      ${form}
      <p><a class="plain" href="${LINKS.slack}">Join our Slack</a> with your UCLA email.</p>
    </div>
  </section>
  <footer class="footer"></footer>`;
mountFooter(main.querySelector<HTMLElement>('footer')!, '/');
followEdges();

const still = reducedMotion() || !stage.available;
// Without the moving car, everything you can learn is one plain list.
if (still) document.documentElement.classList.add('is-short');

const learn = main.querySelector<HTMLElement>('.learn')!;
const path = main.querySelector<HTMLElement>('.path')!;
const ask = main.querySelector<HTMLElement>('.ask')!;
const visit = main.querySelector<HTMLElement>('.visit')!;
const skills = [...learn.querySelectorAll<HTMLElement>('li')];
const bar = learn.querySelector<HTMLElement>('.learn__bar')!;
const count = bar.querySelector('span')!;

/** Screens of scrolling each skill gets, and how much of that the camera spends moving. */
const EACH = 0.85;
const MOVE = 0.5;
learn.style.setProperty('--screens', String(SKILLS.length * EACH + 1));

/** Fits a view to the screen, leaving the bottom to the words. */
function framed(view: Partial<CarPose>): CarPose {
  const { aspect, h } = stage.viewport;
  const pose = { ...BASE_POSE, fill: 1, ...view };
  if (h <= 520 && aspect > 1) return { ...pose, width: pose.width * Math.max(1.4, aspect / 1.2), shift: [0.2, -0.1] };
  return aspect < 1 ? { ...pose, width: pose.width * 0.85, shift: [0, -0.13] } : { ...pose, width: pose.width * Math.max(1, aspect / 1.5), shift: [0.04, -0.13] };
}
const OPEN: Partial<CarPose> = { az: 48, el: 12, width: 4.3, target: [0.16, 0.4, 0] };
/** The opening has the most words, so on phones the car sits higher than in the rest. */
function opening(): CarPose {
  const pose = framed(OPEN);
  const { aspect, h } = stage.viewport;
  if (h <= 520 && aspect > 1) return { ...pose, shift: [0.2, -0.19] };
  return aspect < 1 ? { ...pose, width: pose.width * (h < 620 ? 1.12 : 1), shift: [0, h < 620 ? -0.2 : -0.17] } : pose;
}
const BODY = 5;
const AERO = SKILLS.findIndex((s) => s.part === 4);
const BATTERY = SKILLS.findIndex((s) => s.part === 3);
const DATA = SKILLS.findIndex((s) => s.data);
const telemetry = mountTelemetry(learn.querySelector('canvas')!, stage);
const viewOf = (i: number) => (i === DATA ? telemetry.pose() : framed(SKILLS[i].view));
const dataShown = (q: number) => Math.min(range(q - DATA, 0.35, 0.65), 1 - range(q - DATA, 0.94, 1.02));

/** `q` counts skills: 0 = the first is arriving, 1 = the second is. Below 0 the page is still at its opening. */
function learnPose(q: number, now: number): CarPose {
  const i = Math.max(0, Math.min(SKILLS.length - 1, Math.floor(q)));
  const from = i ? viewOf(i - 1) : opening();
  // The first move starts early, while the opening words leave.
  const t = i ? range(q - i, 0, MOVE) : range(q, -0.8, MOVE);
  const pose = mixPose(from, viewOf(i), smooth(t));
  const solid = Array<number>(BODY + 1).fill(0);
  SKILLS.forEach(({ part }, s) => {
    if (part !== undefined) solid[part] = smooth(range(q - s, 0.2, 0.55));
  });
  // The bodywork lifts off to show the frame, slides back on for the wind tunnel, and gets its color last.
  const air = q - AERO;
  if (solid[BODY] < 1) pose.build = { solid, cover: air < 0 ? 1 - smooth(range(q, -0.6, -0.1)) : smooth(range(air, 0, 0.2)), away: air < 0 ? 0 : 1 - smooth(range(air, 0, 0.35)) };
  const shown = Math.min(range(air, 0.25, 0.4), 1 - range(air, 0.98, 1.2));
  // Power first, then the sensors join in, until the air takes over.
  const live = 1 - range(air, 0, 0.2);
  const power = Math.min(range(q - BATTERY, 0.35, 0.8), live);
  if (power > 0) pose.pulse = { time: now / 1000, power, signal: Math.min(range(q - BATTERY - 1, 0.1, 0.6), live) };
  Object.assign(pose, telemetry.driving(now, dataShown(q)));
  if (shown > 0) pose.wind = { time: now / 1000, reach: range(air, 0.25, 0.7), shown };
  return pose;
}

const cameraY = scrollCamera();
let queued = false;
function request() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(frame);
}
function frame(now: number) {
  queued = false;
  const vh = stage.viewport.h;
  const y = cameraY(now, vh);
  const q = (y - learn.offsetTop) / (vh * EACH);
  // From the timeline on, the screens are solid and the car is out of sight.
  if (window.scrollY > path.offsetTop + 1) return;
  const pose = still ? opening() : learnPose(q, now);
  stage.render(pose);
  if (!still) {
    telemetry.draw(now, dataShown(q));
    // Arrives with the first skill, so it never crosses the opening on its way up.
    bar.classList.toggle('is-in', q > 0.08);
    const words = `${Math.max(0, Math.min(skills.length - 1, Math.floor(q))) + 1} of ${skills.length}`;
    if (count.textContent !== words) count.textContent = words;
    skills.forEach((li, i) => {
      // One is gone before the next arrives, so words never cross.
      const out = i === skills.length - 1 ? 0 : range(q, i + 0.94, i + 1.02);
      const shown = Math.min(range(q, i + 0.08, i + 0.18), 1 - out);
      li.style.opacity = String(shown);
      li.style.visibility = shown ? '' : 'hidden';
    });
  }
  // The wind, the pulses and the readings keep going while the page is still.
  if (y !== window.scrollY || pose.wind || pose.pulse) request();
}

assistScroll(() => {
  const h = stage.viewport.h;
  const end = (el: HTMLElement) => el.offsetTop + Math.max(0, el.offsetHeight - h);
  return [
    [0, learn.offsetTop + (still ? 0 : h * EACH * 0.3)],
    [end(learn), path.offsetTop],
    [end(path), ask.offsetTop],
    [end(ask), visit.offsetTop],
  ].map(([a, b]) => [Math.round(a), Math.round(b)] as [number, number]);
});
window.addEventListener('scroll', request, { passive: true });
window.addEventListener('resize', () => {
  stage.resize();
  request();
});
request();
if (!still) void stage.warm(() => [
  { ...stage.pose, pulse: { time: 0, power: 1, signal: 1 } },
  { ...stage.pose, lap: 0, cones: 1 },
  { ...stage.pose, wind: { time: 0, reach: 1, shown: 1 } },
]);
