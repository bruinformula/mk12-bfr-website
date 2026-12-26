import './race.css';
import { BASE_POSE, clamp01, range, reducedMotion, smooth, type CarPose, type Section, type Viewport } from '../contract';
import { headingAt, lazyHeadingAt, paceThroughCorners, TYRE_RADIUS } from '../course';

interface Finish {
  car: string;
  place: number;
  field: number;
}
interface Result extends Finish {
  ordinal: string;
  event: string;
  note?: string;
  /** Earlier finishes that put this one in context. */
  before?: (Finish & { ordinal: string })[];
}

/** From bruinformula.com/our-cars. */
const RESULTS: Result[] = [
  { car: 'Mk. 7', ordinal: '5th', place: 5, field: 43, event: 'Formula SAE Michigan, June 2022' },
  { car: 'Mk. 8', ordinal: '10th', place: 10, field: 114, event: 'Formula SAE Michigan 2023. Our last combustion car.' },
  {
    car: 'Mk. 11',
    ordinal: '26th',
    place: 26,
    field: 89,
    event: 'Formula SAE Michigan Electric 2026',
    note: 'We started over with electric. This was our first electric car to pass every technical inspection and finish all four dynamic events, including the 22 km endurance race.',
    before: [
      { car: 'Mk. 9', ordinal: '37th', place: 37, field: 70 },
      { car: 'Mk. 10', ordinal: '35th', place: 35, field: 80 },
    ],
  },
];

/** Cut directly between results, even when scrolling pauses on the boundary. */
const CUTS = [0, 0.38, 0.67];
/** The held frame for each result when motion is reduced. */
const STILLS = [0.17, 0.5, 0.92];

const LENGTH = 5;
/** Progress runs on past 1 while the section scrolls away. */
const EXIT = 1 / (LENGTH - 1);
/** Metres per section. Picked so the wheels finish a whole turn just as the car stops, and nothing jumps when the lap ends. */
const SPEED = (84 * 2 * Math.PI * TYRE_RADIUS) / (1 + EXIT / 2);

/** The straights keep the same pace on entry and exit, then brake to a stop. */
const lapAt = (p: number) => {
  if (p <= 1) return paceThroughCorners(SPEED * p);
  const over = Math.min(EXIT, p - 1);
  return SPEED * (1 + over - (over * over) / (2 * EXIT));
};

/** progress, az behind the lagging heading, el, width, target x, target y, shift x, shift y */
type Shot = [number, number, number, number, number, number, number, number];
const WIDE: Shot[] = [
  [-0.25, 176, 7, 5.6, 0, 0.45, 0.22, 0.18],
  [0, 169, 6, 5.6, 0, 0.45, 0.09, 0.18],
  [0.2, 158, 6, 5.8, 0, 0.45, 0, 0.18],
  [0.32, 142, 5.5, 5.8, 0, 0.45, 0, 0.18],
  [0.42, 118, 4, 5.8, 0, 0.45, 0, 0.17],
  [0.51, 92, 3, 5.8, 0, 0.45, 0, 0.18],
  [0.66, 58, 4, 6, 0, 0.45, 0.02, 0.2],
  [0.82, 36, 4, 5.8, 0, 0.45, 0.08, 0.2],
  [1, 24, 4, 5.6, 0, 0.45, 0.1, 0.2],
  [1.25, 22, 5, 5.4, 0, 0.45, 0.12, 0.1],
];
const TALL: Shot[] = [
  [-0.25, 176, 5, 2.7, 0, 0.45, 0, -0.08],
  [0, 170, 4, 2.8, 0, 0.45, 0, -0.08],
  [0.2, 159, 4, 3.2, 0, 0.45, 0, -0.08],
  [0.32, 142, 4, 3.4, 0, 0.45, 0, -0.09],
  [0.42, 118, 3, 3.6, 0, 0.45, 0, -0.11],
  [0.51, 92, 3, 3.7, 0, 0.45, 0, -0.15],
  [0.66, 58, 3, 3.6, 0, 0.45, 0, -0.24],
  [0.82, 36, 3, 3.3, 0, 0.45, 0, -0.27],
  [1, 25, 3, 3, 0, 0.45, 0, -0.27],
  [1.25, 24, 4, 2.9, 0, 0.45, 0, -0.2],
];

const shot = new Float64Array(8);
/** A curve through every shot that never stops at one. */
function between(shots: Shot[], p: number): Float64Array {
  const last = shots.length - 1;
  let i = 1;
  while (i < last && p > shots[i][0]) i++;
  const a = shots[i - 1];
  const b = shots[i];
  const before = shots[Math.max(0, i - 2)];
  const after = shots[Math.min(last, i + 1)];
  const span = b[0] - a[0];
  const t = clamp01((p - a[0]) / span);
  for (let k = 1; k < 8; k++) {
    const m0 = ((b[k] - before[k]) / (b[0] - before[0])) * span;
    const m1 = ((after[k] - a[k]) / (after[0] - a[0])) * span;
    const d = b[k] - a[k];
    shot[k] = a[k] + t * (m0 + t * (3 * d - 2 * m0 - m1 + t * (m0 + m1 - 2 * d)));
  }
  return shot;
}

function lapPose(p: number, vp: Viewport): CarPose {
  const tall = vp.aspect <= 1;
  const sideways = vp.h <= 520 && !tall;
  const s = between(tall ? TALL : WIDE, p);
  const lap = lapAt(p);
  // Follow some of the steering so the slalom doesn't swing the car all the way across the frame.
  const lag = ((lazyHeadingAt(lap) - headingAt(lap)) * 180) / Math.PI;
  // Leave space for the wing as it swings towards the lens and the header on portrait tablets.
  const y = tall ? Math.max(s[7], -0.38 + 0.2 * vp.aspect) : s[7];
  return {
    ...BASE_POSE,
    az: s[1] + lag * 0.6,
    el: s[2],
    width: s[3] * (tall ? 1.12 : Math.max(sideways ? 1.25 : 1, vp.aspect / 1.78)),
    target: [s[4], s[5], 0],
    // On a phone held sideways there is no sky to put text in, so the lap keeps to the right half.
    shift: sideways ? [0.24, 0.08] : [s[6], y],
    lap,
    cones: 1 - smooth(range(p, 1 + EXIT * 0.1, 1 + EXIT * 0.6)),
    clear: tall ? 10 : 0,
  };
}

/** One tick per team in the field, with ours standing tall. */
const field = (f: Finish) => {
  const ticks = Array.from({ length: f.field }, (_, i) => `M${i * 4 + 1} ${i + 1 === f.place ? 0 : 14}V24`);
  const ours = ticks.splice(f.place - 1, 1)[0];
  return `<svg class="race-field" viewBox="0 0 ${f.field * 4 - 2} 24" preserveAspectRatio="none" aria-hidden="true"><path d="${ticks.join('')}"/><path class="is-ours" d="${ours}"/></svg>`;
};

const markup = (r: Result) => `
  <li class="race-result">
    <h3 class="huge">${r.ordinal} of ${r.field}</h3>
    <p>${r.car}, ${r.event}</p>
    ${r.note ? `<p class="race-note">${r.note}</p>` : ''}
    ${
      r.before
        ? `<ul class="race-years label">${[...r.before, r]
            .map((f) => `<li><span>${f.car}</span>${field(f)}<span>${f.ordinal} of ${f.field}</span></li>`)
            .join('')}</ul>`
        : field(r)
    }
  </li>`;

let items: HTMLElement[] = [];

export const race: Section = {
  id: 'race',
  name: 'Race',
  length: LENGTH,
  poses(vp) {
    if (!reducedMotion()) return [{ ...lapPose(0, vp), at: 0 }, { ...lapPose(1, vp), at: 1 }];
    // One held frame per result, cutting exactly when the number does.
    return STILLS.map((p, i) => ({ ...lapPose(p, vp), at: CUTS[i] }));
  },
  pose: lapPose,
  mount(pin) {
    pin.innerHTML = `<h2 class="race-title">Race results</h2><ol class="race-results">${RESULTS.map(markup).join('')}</ol>`;
    items = [...pin.querySelectorAll<HTMLElement>('.race-result')];
    items[0].classList.add('is-on');
  },
  update(p) {
    items.forEach((el, i) => {
      el.classList.toggle('is-on', p >= CUTS[i] && p < (CUTS[i + 1] ?? Infinity));
    });
  },
};
