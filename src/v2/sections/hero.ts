import './hero.css';
import { range, reducedMotion, smooth, type Section } from '../contract';

/** The track footage. Each can be any address, so the files can move to another host. The small one is for phones. */
const VIDEO = { large: '/media/hero.mp4', small: '/media/hero-small.mp4' };
/** How long the footage gets to be ready to play through. After that the photo stays and the download stops. */
const PATIENCE = 8000;

/** The photo that shows first, and stays on a slow connection. It is the loop's first frame, so recut both together. */
const PHOTO = '/media/hero.jpg';

/** Only some browsers can tell. The rest are caught by PATIENCE. `/?novideo` shows what a slow connection gets. */
function slow() {
  if (new URLSearchParams(location.search).has('novideo')) return true;
  const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!net && (!!net.saveData || /2g|3g/.test(net.effectiveType ?? ''));
}

let root: HTMLElement;
let video: HTMLVideoElement;
let toggle: HTMLButtonElement;
let ready = false;
let paused = false;
let cut = false;
let text: HTMLElement;
let picture: HTMLElement;
/** Out of sight, including after a jump further down the page. */
let away = false;

/** Moves whichever is showing, the footage or the photo, unless the visitor paused it or scrolled past. */
function run() {
  const go = !paused && !cut && !away;
  if (ready) {
    // A phone saving power can refuse to play by itself. The button then offers to.
    if (go) video.play().catch((e: DOMException) => {
      if (e.name !== 'NotAllowedError') return;
      paused = true;
      label();
    });
    else video.pause();
  }
  root.classList.toggle('is-still', !go);
  label();
}
const label = () => (toggle.textContent = paused ? 'Play' : 'Pause');

/** Waits for the rest of the page, then swaps the footage in only once it can play without stopping. */
function fetchVideo() {
  if (slow()) return;
  const drop = () => {
    window.clearTimeout(timer);
    if (ready) return;
    video.removeEventListener('canplaythrough', show);
    video.removeAttribute('src');
    video.load();
  };
  const show = () => {
    window.clearTimeout(timer);
    ready = true;
    // It has been playing unseen. Back to the frame in the photo.
    video.currentTime = 0;
    root.classList.add('has-video');
    run();
  };
  const timer = window.setTimeout(drop, PATIENCE);
  video.addEventListener('canplaythrough', show, { once: true });
  video.addEventListener('error', drop, { once: true });
  video.preload = 'auto';
  video.src = window.matchMedia('(max-width: 900px)').matches ? VIDEO.small : VIDEO.large;
  // iPhones fetch almost nothing until told to play, so it starts unseen, behind the photo.
  if (paused) video.load();
  else video.play().catch(() => undefined);
}

/** How much of the 3D car has come up behind the footage, for a progress through the hero. */
export const carShown = (progress: number) => (reducedMotion() ? 0 : smooth(range(progress, 0.3, 0.9)));

export const hero: Section = {
  id: 'hero',
  length: 1.7,
  opaque: true,
  poses: () => [{ at: 0, opacity: 0 }],
  mount(pin) {
    root = pin.parentElement!;
    pin.innerHTML = `
      <div class="hero__picture">
        <img src="${PHOTO}" alt="" fetchpriority="high">
        <video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
      </div>
      <button class="hero__toggle key label" type="button"></button>
      <div class="hero__text">
        <h1 class="huge">Bruin Formula Racing</h1>
        <p>We design, build and race an electric car at UCLA.</p>
      </div>`;
    video = pin.querySelector('video')!;
    video.muted = true;
    toggle = pin.querySelector('button')!;
    text = pin.querySelector('.hero__text')!;
    picture = pin.querySelector('.hero__picture')!;
    paused = reducedMotion();
    toggle.addEventListener('click', () => {
      paused = !paused;
      run();
    });
    run();
    new IntersectionObserver(([entry]) => {
      away = !entry.isIntersecting;
      run();
    }).observe(root);
    if (document.readyState === 'complete') fetchVideo();
    else window.addEventListener('load', fetchVideo, { once: true });
  },
  update(progress) {
    // The words go first, then the footage dissolves into the 3D car behind it. Reduced motion keeps the cut.
    const still = reducedMotion();
    text.style.opacity = toggle.style.opacity = String(still ? 1 : 1 - range(progress, 0.08, 0.38));
    picture.style.opacity = String(still ? 1 : 1 - smooth(range(progress, 0.2, 1)));
    root.classList.toggle('is-fading', !still && progress > 0.2);
    const next = progress >= 1;
    if (next === cut) return;
    cut = next;
    root.classList.toggle('is-cut', cut);
    run();
  },
};
