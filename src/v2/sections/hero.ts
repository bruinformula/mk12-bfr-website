import './hero.css';
import { reducedMotion, type Section } from '../contract';

/** Flat drawing of a track edge, in the video's place until there is footage. */
function trackPlaceholder(): string {
  const vp = [1120, 330];
  const at = (x: number, depth: number) => [vp[0] + (x - vp[0]) / depth, vp[1] + (900 - vp[1]) / depth];
  const quad = (xa: number, xb: number, near: number, far: number, fill: string) =>
    `<polygon fill="${fill}" points="${[at(xa, near), at(xb, near), at(xb, far), at(xa, far)].map((p) => p.map((n) => n.toFixed(1)).join()).join(' ')}"/>`;
  let kerb = '';
  for (let i = 0; i < 40; i++) kerb += quad(1640, 2000, 0.55 + i * 0.42, 0.55 + (i + 1) * 0.42, i % 2 ? '#fff' : '#2774ae');
  return `
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <rect width="1600" height="900" fill="#262626"/>
      <rect y="${vp[1]}" width="1600" height="570" fill="#111"/>
      ${quad(-1500, -1380, 0.5, 60, '#fff')}
      ${kerb}
    </svg>`;
}

let root: HTMLElement;
let video: HTMLVideoElement;
let ready = false;
let pausedByUser = false;
let cut = false;

const play = () => void video.play().catch(() => undefined);

export const hero: Section = {
  id: 'hero',
  name: 'Start',
  length: 1.7,
  opaque: true,
  poses: () => [{ at: 0, opacity: 0 }],
  mount(pin) {
    root = pin.parentElement!;
    pin.innerHTML = `
      <div class="hero__picture">
        ${trackPlaceholder()}
        <video muted loop playsinline preload="auto" aria-hidden="true" tabindex="-1" src="/media/hero.mp4"></video>
      </div>
      <p class="hero__note label">Placeholder for track video</p>
      <button class="hero__toggle key label" type="button" hidden>Pause video</button>
      <div class="hero__text">
        <h1 class="huge">Bruin Formula Racing</h1>
        <p>We design, build and race an electric car at UCLA.</p>
      </div>`;
    video = pin.querySelector('video')!;
    video.muted = true;
    const toggle = pin.querySelector('button')!;
    const label = () => (toggle.textContent = video.paused ? 'Play video' : 'Pause video');
    video.addEventListener('play', label);
    video.addEventListener('pause', label);
    toggle.addEventListener('click', () => {
      pausedByUser = !video.paused;
      if (video.paused) play();
      else video.pause();
    });
    video.addEventListener('loadeddata', () => {
      ready = true;
      root.classList.add('has-video');
      toggle.hidden = false;
      label();
      pausedByUser = reducedMotion();
      if (!pausedByUser && !cut) play();
    }, { once: true });
  },
  update(progress) {
    const next = progress >= 1;
    if (next === cut) return;
    cut = next;
    root.classList.toggle('is-cut', cut);
    if (!ready) return;
    if (cut) video.pause();
    else if (!pausedByUser) play();
  },
};
