import './race.css';
import { reducedMotion, type PoseKey, type Section } from '../contract';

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

/** Progress at which each result cuts in. */
const CUTS = [0, 0.3, 0.6];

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
  length: 4,
  cut: true,
  poses(vp) {
    const wide: PoseKey[][] = [
      [{ at: 0, az: 16, el: 1.5, width: 2.9, target: [0.7, 0.42, 0], shift: [0.2, -0.05] }, { at: 0.27, az: 27, el: 2, width: 3, target: [0.6, 0.42, 0], shift: [0.2, -0.05] }],
      [{ at: 0.33, az: 84, el: 1, width: 3.3, target: [0.1, 0.5, 0], shift: [0.03, 0.17] }, { at: 0.57, az: 96, el: 1, width: 3.3, target: [0.1, 0.5, 0], shift: [0.03, 0.17] }],
      [{ at: 0.63, az: 152, el: 5, width: 3.9, target: [-0.3, 0.5, 0], shift: [0.27, -0.1] }, { at: 1, az: 140, el: 6, width: 4.2, target: [-0.2, 0.5, 0], shift: [0.27, -0.1] }],
    ];
    const tall: PoseKey[][] = [
      [{ at: 0, az: 14, el: 2, width: 2.1, target: [0.45, 0.45, 0], shift: [0, -0.08] }, { at: 0.27, az: 24, el: 2, width: 2.3, target: [0.4, 0.45, 0], shift: [0, -0.08] }],
      [{ at: 0.33, az: 62, el: 2, width: 3.1, target: [0.12, 0.5, 0], shift: [0, -0.06] }, { at: 0.57, az: 74, el: 2, width: 3.1, target: [0.12, 0.5, 0], shift: [0, -0.06] }],
      [{ at: 0.63, az: 158, el: 6, width: 2.3, target: [-0.3, 0.5, 0], shift: [0, -0.28] }, { at: 1, az: 148, el: 7, width: 2.4, target: [-0.3, 0.5, 0], shift: [0, -0.28] }],
    ];
    const shots = vp.aspect < 1 ? tall : wide;
    if (!reducedMotion()) return shots.flat();
    // One held frame per result, cutting exactly when the number does.
    return shots.flatMap(([first], i) => [
      { ...first, at: CUTS[i] },
      { ...first, at: (CUTS[i + 1] ?? 1.001) - 0.001 },
    ]);
  },
  mount(pin) {
    pin.innerHTML = `<h2 class="race-title">Race results</h2><ol class="race-results">${RESULTS.map(markup).join('')}</ol>`;
    items = [...pin.querySelectorAll<HTMLElement>('.race-result')];
    items[0].classList.add('is-on');
  },
  update(p) {
    const on = CUTS.filter((from) => p >= from).length - 1;
    items.forEach((el, i) => el.classList.toggle('is-on', i === on));
  },
};
