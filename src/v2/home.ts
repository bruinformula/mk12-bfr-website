import './base.css';
import { BASE_POSE, clamp01, mixPose, reducedMotion, smooth, type CarPose, type PoseKey, type Section } from './contract';
import { CarStage } from './stage';
import { mountHeader } from './sections/header';
import { mountProgress } from './sections/progress';
import { hero } from './sections/hero';
import { handoff } from './sections/handoff';
import { design } from './sections/design';
import { build } from './sections/build';
import { students } from './sections/students';
import { race } from './sections/race';
import { people } from './sections/people';
import { release } from './sections/release';
import { mountFooter } from './sections/footer';

// home.html?only=design,build shows just those sections, for working on them alone.
const only = new URLSearchParams(location.search).get('only')?.split(',');
const sections: Section[] = [hero, handoff, design, build, students, race, people, release].filter((s) => !only || only.includes(s.id));

const canvas = document.querySelector<HTMLCanvasElement>('#car')!;
const stage = new CarStage(canvas);
const main = document.querySelector('main')!;
const header = document.querySelector('header')!;
mountHeader(header);
const progress = mountProgress(header, sections);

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
  return { section, el, top: 0, height: 0, keys: [] as (CarPose & { at: number })[] };
});

const footer = document.createElement('footer');
footer.className = 'footer';
main.append(footer);
mountFooter(footer);

const full = (k: PoseKey) => ({ ...BASE_POSE, ...k });

/** Where each section starts, then the furthest the page can scroll. */
let edges: number[] = [];

function measure() {
  stage.resize();
  nodes.forEach((n) => {
    n.top = n.el.offsetTop;
    n.height = n.el.offsetHeight;
    n.keys = n.section.poses(stage.viewport).map(full).sort((a, b) => a.at - b.at);
  });
  edges = [...nodes.map((n) => n.top), document.documentElement.scrollHeight - window.innerHeight];
  progress.layout(edges);
}

function poseIn(keys: (CarPose & { at: number })[], p: number): CarPose {
  if (p <= keys[0].at) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (p <= keys[i].at) return mixPose(keys[i - 1], keys[i], smooth((p - keys[i - 1].at) / (keys[i].at - keys[i - 1].at || 1)));
  }
  return keys[keys.length - 1];
}

function poseAt(y: number): CarPose {
  const vh = stage.viewport.h;
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    if (y >= n.top) return n.section.pose && !reducedMotion() ? n.section.pose(clamp01((y - n.top) / Math.max(1, n.height - vh)), stage.viewport) : poseIn(n.keys, clamp01((y - n.top) / Math.max(1, n.height - vh)));
    const prev = nodes[i - 1];
    // The one-viewport stretch where this section is arriving and the last one is leaving.
    if (prev && y > n.top - vh) {
      const t = (y - (n.top - vh)) / vh;
      const moving = !reducedMotion();
      // An unbroken move is already under way as its section slides in from behind an opaque one.
      if (moving && n.section.pose && prev.section.opaque) return n.section.pose((y - n.top) / Math.max(1, n.height - vh), stage.viewport);
      const from = moving && prev.section.pose ? prev.section.pose((y - prev.top) / Math.max(1, prev.height - vh), stage.viewport) : prev.keys[prev.keys.length - 1];
      if (n.section.opaque) return from;
      if (n.section.cut || reducedMotion()) return t < 0.5 ? from : n.keys[0];
      // Black and white swap in one cut. Fading between them passes through grey, where nothing is readable.
      return { ...mixPose(from, n.keys[0], smooth(t)), lap: from.lap, cones: from.cones, clear: from.clear, paper: (t < 0.5 ? from : n.keys[0]).paper };
    }
  }
  return nodes[0].keys[0];
}

let y = window.scrollY;
let queued = false;
function frame() {
  queued = false;
  const goal = window.scrollY;
  // A little follow-through on the scroll, so a mouse wheel does not step the camera.
  y = reducedMotion() || Math.abs(goal - y) < 0.5 || Math.abs(goal - y) > stage.viewport.h * 2 ? goal : y + (goal - y) * 0.22;
  progress.update(goal, edges);
  const vh = stage.viewport.h;
  const pose = poseAt(y);
  // After the last section the car scrolls away with it instead of hanging behind the footer.
  const last = nodes[nodes.length - 1];
  canvas.style.transform = `translateY(${-Math.max(0, window.scrollY - (last.top + last.height - vh))}px)`;
  document.documentElement.classList.toggle('on-paper', pose.paper > 0.5);
  const covered = nodes.some((n) => n.section.opaque && y >= n.top && y + vh <= n.top + n.height);
  if (!covered) stage.render(pose);
  nodes.forEach((n) => {
    if (y + vh > n.top && y < n.top + n.height) n.section.update?.(clamp01((y - n.top) / Math.max(1, n.height - vh)), stage);
  });
  if (y !== goal) request();
}
function request() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(frame);
  }
}

measure();
frame();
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
