import './closeups.css';
import { reducedMotion, type Section } from '../contract';

interface Shot {
  /** The photo to take. Shown as the caption while the slot is a placeholder. */
  name: string;
  /** Stand-in drawing, on a 400 x 400 canvas that is cropped to fill the cell. */
  art: string;
  /** Add both to replace the drawing with a real photo. */
  src?: string;
  alt?: string;
}

const n = (v: number) => v.toFixed(1);
const list = (count: number, fn: (i: number) => string) => Array.from({ length: count }, (_, i) => fn(i)).join('');
const ring = (cx: number, cy: number, r: number, stroke: string, w: number) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
const ground = (c: string) => `<rect width="400" height="400" fill="${c}"/>`;
const polygon = (cx: number, cy: number, r: number, sides: number, fill: string, turn = 0) =>
  `<polygon fill="${fill}" points="${list(sides, (i) => {
    const a = (i / sides) * Math.PI * 2 + turn;
    return `${n(cx + r * Math.cos(a))},${n(cy + r * Math.sin(a))} `;
  })}"/>`;

const wheelNut =
  ground('#111') + ring(200, 200, 300, '#e8e8e8', 34) + ring(200, 200, 190, '#3a3a3a', 70) +
  polygon(200, 200, 132, 6, '#fff', 0.2) + `<circle cx="200" cy="200" r="74" fill="#111"/>` + ring(200, 200, 56, '#8a8a8a', 5) + ring(200, 200, 42, '#8a8a8a', 5);

const weld =
  ground('#c9c9c9') + `<g transform="rotate(-24 200 200)"><rect x="-150" y="150" width="700" height="100" fill="#111"/>` +
  list(24, (i) => `<ellipse cx="${-120 + i * 28}" cy="200" rx="34" ry="54" fill="#e9e9e9" stroke="#111" stroke-width="5"/>`) + '</g>';

const tyre =
  ground('#000') + `<circle cx="470" cy="420" r="455" fill="#2b2b2b"/>` + ring(470, 420, 455, '#fff', 5) + ring(470, 420, 330, '#fff', 3) + ring(470, 420, 318, '#fff', 3) +
  `<circle cx="470" cy="420" r="230" fill="#e8e8e8"/><circle cx="470" cy="420" r="196" fill="#000"/>`;

const carbon =
  ground('#0c0c0c') +
  list(196, (i) => {
    const x = i % 14;
    const y = Math.floor(i / 14);
    const over = (x + y) % 4 < 2;
    return `<rect x="${x * 29 - 2}" y="${y * 29 - 2}" width="27" height="27" fill="${over ? '#5c5c5c' : '#1f1f1f'}"/>` +
      list(3, (k) => (over ? `<path d="M${x * 29 - 2} ${y * 29 + 5 + k * 7}h27" stroke="#8c8c8c"/>` : `<path d="M${x * 29 + 5 + k * 7} ${y * 29 - 2}v27" stroke="#3b3b3b"/>`));
  });

const wiring =
  ground('#e8e8e8') +
  list(9, (i) => {
    const d = `M${-20 + i * 34} -20C${-20 + i * 34} 190 ${150 + i * 26} 170 ${150 + i * 26} 420`;
    return `<path d="${d}" fill="none" stroke="#000" stroke-width="28"/><path d="${d}" fill="none" stroke="${['#1c1c1c', '#fff', '#777'][i % 3]}" stroke-width="21"/>`;
  });

const wrench =
  ground('#fff') + `<g transform="rotate(-38 200 200)"><rect x="205" y="152" width="420" height="96" fill="#111"/><circle cx="165" cy="200" r="122" fill="#111"/>` +
  `<path d="M-20 142H172L206 200L172 258H-20Z" fill="#fff"/></g>`;

const spring =
  ground('#000') + `<rect x="168" width="64" height="400" fill="#777"/>` +
  list(8, (i) => `<path d="M78 ${i * 62 - 20}L322 ${i * 62 - 58}" stroke="#000" stroke-width="42" stroke-linecap="round"/><path d="M78 ${i * 62 - 20}L322 ${i * 62 - 58}" stroke="#fff" stroke-width="30" stroke-linecap="round"/>`);

const disc =
  ground('#1a1a1a') + `<circle cx="90" cy="200" r="290" fill="#d6d6d6"/><circle cx="90" cy="200" r="150" fill="#1a1a1a"/>` +
  list(60, (i) => {
    const a = (Math.floor(i / 3) / 20) * Math.PI * 2 + (i % 3) * 0.11;
    const r = 182 + (i % 3) * 38;
    return `<circle cx="${n(90 + r * Math.cos(a))}" cy="${n(200 + r * Math.sin(a))}" r="10" fill="#1a1a1a"/>`;
  });

const cells =
  ground('#111') +
  list(30, (i) => {
    const row = Math.floor(i / 5);
    const x = (i % 5) * 96 + (row % 2 ? 48 : 0);
    const y = row * 83 - 8;
    return `<circle cx="${x}" cy="${y}" r="43" fill="#dedede"/><circle cx="${x}" cy="${y}" r="17" fill="#111"/>`;
  });

const tubes =
  ground('#9a9a9a') +
  ['M-40 330L440 250', 'M210 295L60 -40', 'M210 295L390 -40'].map((d) => `<path d="${d}" stroke="#000" stroke-width="78"/><path d="${d}" stroke="#f2f2f2" stroke-width="68"/>`).join('');

const sprocket =
  ground('#e8e8e8') +
  list(26, (i) => `<rect x="-14" y="-292" width="28" height="60" rx="10" fill="#111" transform="translate(330 370) rotate(${n((i / 26) * 360)})"/>`) +
  `<circle cx="330" cy="370" r="252" fill="#111"/><circle cx="330" cy="370" r="170" fill="#e8e8e8"/><circle cx="330" cy="370" r="120" fill="#111"/>`;

const visor =
  ground('#fff') + `<path d="M-20 130C120 90 300 96 420 150V290C290 262 130 262 -20 300Z" fill="#000"/><path d="M-20 172C120 134 300 138 420 190" fill="none" stroke="#fff" stroke-width="4"/><circle cx="352" cy="214" r="27" fill="#8a8a8a" stroke="#fff" stroke-width="4"/>`;

/** The order is the edit: the first shot fills the screen, the first two split it, and so on. */
const SHOTS: Shot[] = [
  { name: 'Wheel nut', art: wheelNut },
  { name: 'Carbon weave', art: carbon },
  { name: 'Weld', art: weld },
  { name: 'Tire', art: tyre },
  { name: 'Hands on a wrench', art: wrench },
  { name: 'Wiring loom', art: wiring },
  { name: 'Spring', art: spring },
  { name: 'Battery cells', art: cells },
  { name: 'Frame joint', art: tubes },
  { name: 'Brake disc', art: disc },
  { name: 'Sprocket', art: sprocket },
  { name: 'Visor down', art: visor },
];

const CUTS: [from: number, panels: number][] = [
  [0, 1],
  [0.24, 2],
  [0.44, 4],
  [0.62, 12],
  [0.9, 0],
];

let grid: HTMLElement;

export const closeups: Section = {
  id: 'closeups',
  length: 3,
  opaque: true,
  poses: () => [{ at: 0, opacity: 0 }],
  mount(pin) {
    pin.innerHTML = `
      <h2 class="closeups-title">Close-ups from the shop</h2>
      <ul class="closeups-grid" data-panels="1">
        ${SHOTS.map(
          (s) => `<li>${
            s.src
              ? `<img src="${s.src}" alt="${s.alt ?? s.name}" loading="lazy" />`
              : `<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s.art}</svg><span class="label">${s.name}</span>`
          }</li>`
        ).join('')}
      </ul>`;
    grid = pin.querySelector('.closeups-grid')!;
    if (reducedMotion()) grid.dataset.panels = '12';
  },
  update(p) {
    if (reducedMotion()) return;
    const panels = String(CUTS.filter(([from]) => p >= from).pop()![1]);
    if (grid.dataset.panels !== panels) grid.dataset.panels = panels;
  },
};
