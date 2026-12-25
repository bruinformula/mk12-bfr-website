import './students.css';
import { lerp, range, reducedMotion, type Section } from '../contract';

interface Photo {
  /** The photo to use here. Shown as the caption while the slot is a placeholder. */
  name: string;
  /** Add both to replace the placeholder. Any shape works: the slot takes the photo's own proportions. */
  src?: string;
  alt?: string;
  /** Placeholder shape only. */
  shape: 'tall' | 'wide';
  /** Front photos are bigger and faster and pass over the words. Back ones pass behind. */
  layer: 'front' | 'back';
  /** Centre of the photo across the screen, 0..1. */
  x: number;
  /** Section progress at which the photo is level with the middle of the screen. */
  at: number;
  /** Also shown on phones, which have room for fewer. */
  phone?: boolean;
}

/** In story order: the shop, late nights, competition, having fun. */
const PHOTOS: Photo[] = [
  { name: 'Working in the shop', shape: 'tall', layer: 'back', x: 0.2, at: 0.02, phone: true },
  { name: 'Hands on the car', shape: 'wide', layer: 'front', x: 0.84, at: 0.09, phone: true },
  { name: 'Making a part', shape: 'wide', layer: 'back', x: 0.56, at: 0.17 },
  { name: 'Teaching a new member', shape: 'tall', layer: 'front', x: 0.13, at: 0.22, phone: true },
  { name: 'Late night in the shop', shape: 'tall', layer: 'back', x: 0.8, at: 0.31, phone: true },
  { name: 'Asleep at a desk', shape: 'wide', layer: 'back', x: 0.32, at: 0.4 },
  { name: 'Pushing the car at comp', shape: 'wide', layer: 'front', x: 0.82, at: 0.44, phone: true },
  { name: 'Driver getting ready', shape: 'tall', layer: 'front', x: 0.15, at: 0.55, phone: true },
  { name: 'In the paddock', shape: 'wide', layer: 'back', x: 0.64, at: 0.57 },
  { name: 'Celebrating', shape: 'tall', layer: 'front', x: 0.85, at: 0.67, phone: true },
  { name: 'Team dinner', shape: 'wide', layer: 'back', x: 0.36, at: 0.72, phone: true },
];
/** Fills the screen at the end. Crops to fit, so keep faces near the middle. */
const FINALE: Pick<Photo, 'name' | 'src' | 'alt'> = { name: 'The whole team with the car' };

const LENGTH = 5.5;
const SPEED = { front: 1.3, back: 0.75 };
/** Side of a square with the photo's area, relative to the screen. */
const SIZE = { front: 0.32, back: 0.23 };
const FINALE_FROM = 0.74;
const FINALE_TO = 0.93;

interface Slot {
  photo: Photo;
  el: HTMLElement;
  ratio: number;
}
let slots: Slot[] = [];
let finale: HTMLElement;
let layout = '';

const fill = (p: Pick<Photo, 'name' | 'src' | 'alt'>) =>
  p.src ? `<img src="${p.src}" alt="${p.alt ?? p.name}">` : `<span class="label">${p.name}</span>`;

/** Sizes by area, so tall and wide photos carry the same weight. */
function place(w: number, h: number, phone: boolean) {
  const edge = phone ? 20 : w * 0.03;
  slots.forEach(({ photo, el, ratio }) => {
    const side = SIZE[photo.layer] * Math.sqrt(w * h) * (phone ? 0.95 : 1);
    const width = Math.min(side * Math.sqrt(ratio), w - edge * 2);
    el.hidden = phone && !photo.phone;
    el.style.width = `${width}px`;
    el.style.height = `${width / ratio}px`;
    el.style.left = `${Math.min(w - edge - width, Math.max(edge, photo.x * w - width / 2))}px`;
  });
}

export const students: Section = {
  id: 'students',
  name: 'Students',
  length: LENGTH,
  opaque: true,
  poses: () => [{ at: 0, opacity: 0 }],
  mount(pin) {
    pin.innerHTML = `
      <h2 class="students__words">Built by students.</h2>
      <ul class="students__photos">
        ${PHOTOS.map((p) => `<li class="students__photo is-${p.layer}">${fill(p)}</li>`).join('')}
        <li class="students__finale">${fill(FINALE)}</li>
      </ul>`;
    finale = pin.querySelector('.students__finale')!;
    const els = pin.querySelectorAll<HTMLElement>('.students__photo');
    slots = PHOTOS.map((photo, i) => {
      const slot: Slot = { photo, el: els[i], ratio: photo.shape === 'tall' ? 2 / 3 : 3 / 2 };
      const img = els[i].querySelector('img');
      const measure = () => {
        if (!img?.naturalWidth) return;
        slot.ratio = img.naturalWidth / img.naturalHeight;
        layout = '';
        // Ask the page for a frame, so the new shape shows without scrolling.
        window.dispatchEvent(new Event('resize'));
      };
      img?.addEventListener('load', measure);
      return slot;
    });
  },
  update(p, stage) {
    const { w, h, phone } = stage.viewport;
    if (layout !== `${w}x${h}`) {
      layout = `${w}x${h}`;
      place(w, h, phone);
    }
    const travel = (LENGTH - 1) * h;
    slots.forEach(({ photo, el }) => {
      // Without depth, everything simply scrolls with the page.
      const speed = reducedMotion() ? 1 : SPEED[photo.layer];
      const y = h / 2 + (photo.at - p) * travel * speed;
      el.style.transform = `translate3d(0, ${y}px, 0) translateY(-50%)`;
    });
    finale.style.transform = `translate3d(0, ${lerp(h, 0, range(p, FINALE_FROM, FINALE_TO))}px, 0)`;
  },
};
