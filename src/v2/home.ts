import './base.css';
import { assistScroll, scrollCamera } from './scroll';
import { BASE_POSE, clamp01, mixPose, reducedMotion, smooth, type CarPose, type PoseKey, type Section } from './contract';
import { colorEdges } from './edges';
import { CarStage } from './stage';
import { mountHeader } from './sections/header';
import { carShown, hero } from './sections/hero';
import { handoff } from './sections/handoff';
import { design } from './sections/design';
import { build } from './sections/build';
import { students } from './sections/students';
import { race } from './sections/race';
import { people } from './sections/people';
import { release } from './sections/release';
import { mountFooter } from './sections/footer';

// /?only=design,build shows just those sections, for working on them alone.
const only = new URLSearchParams(location.search).get('only')?.split(',');
const sections: Section[] = [hero, handoff, design, build, students, race, people, release].filter((s) => !only || only.includes(s.id));

const canvas = document.querySelector<HTMLCanvasElement>('#car')!;
const stage = new CarStage(canvas);
const main = document.querySelector('main')!;
const header = document.querySelector('header')!;
mountHeader(header);

const nodes = sections.map((section) => {
  const el = document.createElement('section');
  el.id = section.id;
  el.className = section.opaque ? 'section is-opaque' : 'section';
  el.style.setProperty('--length', String(section.length));
  const pin = document.createElement('div');
  pin.className = 'pin';
  el.append(pin);
  main.append(el);
  section.mount(pin, stage);
  return { section, el, pin, top: 0, height: 0, keys: [] as (CarPose & { at: number })[] };
});

const footer = document.createElement('footer');
footer.className = 'footer';
main.append(footer);
mountFooter(footer);

const full = (k: PoseKey) => ({ ...BASE_POSE, ...k });

function measure() {
  stage.resize();
  nodes.forEach((n) => {
    n.top = n.el.offsetTop;
    n.height = n.el.offsetHeight;
    n.keys = n.section.poses(stage.viewport).map(full).sort((a, b) => a.at - b.at);
  });
}

function poseIn(keys: (CarPose & { at: number })[], p: number): CarPose {
  // A still holds until the next cut, including when scrolling one pixel at a time.
  if (reducedMotion()) {
    for (let i = keys.length - 1; i > 0; i--) {
      if (p >= keys[i].at) return keys[i];
    }
    return keys[0];
  }
  if (p <= keys[0].at) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (p <= keys[i].at) return mixPose(keys[i - 1], keys[i], smooth((p - keys[i - 1].at) / (keys[i].at - keys[i - 1].at || 1)));
  }
  return keys[keys.length - 1];
}

/** The footage opens on the real car, side on. The 3D car comes up in the same place, then turns and settles into the handoff. */
function openingPose(y: number, from: (typeof nodes)[number], to: (typeof nodes)[number]): CarPose {
  const end = to.keys[0];
  const sideOn: CarPose = { ...end, az: 88, el: 3, width: end.width * 0.82, shift: [0, 0.16] };
  const pose = mixPose(sideOn, end, smooth((y - from.top) / (to.top - from.top)));
  pose.opacity = carShown((y - from.top) / Math.max(1, from.height - stage.viewport.h));
  return pose;
}

function poseAt(y: number): CarPose {
  const vh = stage.viewport.h;
  const [first, second] = nodes;
  if (first.section === hero && second?.section === handoff && y < second.top && !reducedMotion()) return openingPose(y, first, second);
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    if (y >= n.top) return n.section.pose && !reducedMotion() ? n.section.pose(clamp01((y - n.top) / Math.max(1, n.height - vh)), stage.viewport) : poseIn(n.keys, clamp01((y - n.top) / Math.max(1, n.height - vh)));
    const prev = nodes[i - 1];
    // The one-viewport stretch where this section is arriving and the last one is leaving.
    if (prev && y >= n.top - vh) {
      const t = (y - (n.top - vh)) / vh;
      const moving = !reducedMotion();
      // An unbroken move is already under way as its section slides in from behind an opaque one.
      if (moving && n.section.pose && prev.section.opaque) return n.section.pose((y - n.top) / Math.max(1, n.height - vh), stage.viewport);
      const from = moving && prev.section.pose ? prev.section.pose((y - prev.top) / Math.max(1, prev.height - vh), stage.viewport) : prev.keys[prev.keys.length - 1];
      if (n.section.opaque) return from;
      if (prev.section === hero) return n.keys[0];
      if (n.section.cut || reducedMotion()) return t < 0.5 ? from : n.keys[0];
      const k = smooth(t);
      const pose = mixPose(from, n.keys[0], k);
      const portraitPhone = stage.viewport.phone && stage.viewport.aspect < 1;
      const intoBuild = prev.section === design && n.section === build;
      // Pull back early enough for the wings to clear the edges without reversing the zoom.
      if (intoBuild || (portraitPhone && prev.section === handoff && n.section === design)) {
        pose.width += (n.keys[0].width - from.width) * 0.7 * k * (1 - k);
      }
      if (intoBuild && !portraitPhone) pose.shift[1] += 0.045 * Math.sin(Math.PI * t) ** 2;
      // Black and white swap in one cut. Fading between them passes through grey, where nothing is readable.
      return { ...pose, lap: from.lap, cones: from.cones, clear: from.clear, paper: (t < 0.5 ? from : n.keys[0]).paper };
    }
  }
  return nodes[0].keys[0];
}

const cameraY = scrollCamera();
let queued = false;
function frame(now: number) {
  queued = false;
  const goal = window.scrollY;
  const y = cameraY(now, stage.viewport.h);
  const vh = stage.viewport.h;
  const pose = poseAt(y);
  // After the last section the car scrolls away with it instead of hanging behind the footer.
  const last = nodes[nodes.length - 1];
  canvas.style.transform = `translateY(${-Math.max(0, window.scrollY - (last.top + last.height - vh))}px)`;
  document.documentElement.classList.toggle('on-paper', pose.paper > 0.5);
  const first = nodes[0];
  document.documentElement.classList.toggle('on-footage', first.section === hero && goal < first.top + first.height - stage.viewport.h);
  colorEdges(pose.paper > 0.5 ? '#fff' : '#000');
  const covered = nodes.some((n) => n.section.opaque && n.section !== hero && y >= n.top && y + vh < n.top + n.height);
  if (!covered) stage.render(pose);
  nodes.forEach((n) => {
    if (y + vh <= n.top || y >= n.top + n.height) return;
    // Clear outgoing copy before it crosses the fixed car.
    if ([handoff, build, race, people].includes(n.section)) {
      const exit = (goal - (n.top + n.height - vh)) / vh;
      n.pin.style.opacity = String(1 - clamp01(exit / 0.12));
    }
    n.section.update?.(clamp01((y - n.top) / Math.max(1, n.height - vh)), stage);
  });
  if (y !== goal) request();
}
function request() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(frame);
  }
}

assistScroll(() => nodes.map((n, i) => {
  const end = nodes[i + 1]?.top ?? footer.offsetTop;
  // The footage dissolves while the hero is pinned, so settle on the footage or on the car, never in between.
  const start = n.section === hero && nodes[i + 1]?.section === handoff ? n.top : end - stage.viewport.h - (n.section === hero ? 1 : 0);
  // The opening is a long gap, so a normal scroll should carry through it.
  return n.section === hero ? [start, end, false, 0.3] : [start, end];
}));
measure();
frame(performance.now());
window.addEventListener('scroll', request, { passive: true });
new ResizeObserver(() => {
  measure();
  request();
}).observe(main);
window.addEventListener('resize', () => {
  measure();
  request();
});
document.fonts.ready.then(() => {
  measure();
  request();
});
