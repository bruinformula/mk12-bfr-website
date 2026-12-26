import './design.css';
import { lerp, range, reducedMotion, smooth, type Section, type Stage } from '../contract';

type P = [number, number, number];
type View = 'side' | 'plan';

/** Drafting lines, listed in the order an engineer would draw them. World points in metres. */
interface Line {
  view: View;
  kind: 'centre' | 'ext' | 'dim';
  a: P;
  b: P;
  /** Stroke start and end, as progress through this view's own 0..1 drawing time. */
  from: number;
  to: number;
  name?: string;
}

const LINES: Line[] = [
  { view: 'side', kind: 'centre', a: [-0.95, 0.205, 0.66], b: [1, 0.205, 0.66], from: 0, to: 0.3 },
  { view: 'side', kind: 'centre', a: [-0.75, 0.47, 0.66], b: [-0.75, -0.02, 0.66], from: 0.15, to: 0.35 },
  { view: 'side', kind: 'centre', a: [0.8, 0.47, 0.66], b: [0.8, -0.02, 0.66], from: 0.2, to: 0.4 },
  { view: 'side', kind: 'ext', a: [-1.52, 0, 0], b: [1.0, 0, 0], from: 0.35, to: 0.6 },
  { view: 'side', kind: 'ext', a: [-1.3, 1.15, 0], b: [-1.52, 1.15, 0], from: 0.5, to: 0.6 },
  { view: 'side', kind: 'ext', a: [-0.75, -0.04, 0.66], b: [-0.75, -0.24, 0.66], from: 0.5, to: 0.62 },
  { view: 'side', kind: 'ext', a: [0.8, -0.04, 0.66], b: [0.8, -0.24, 0.66], from: 0.55, to: 0.66 },
  { view: 'side', kind: 'dim', a: [-0.75, -0.2, 0.66], b: [0.8, -0.2, 0.66], from: 0.65, to: 0.85, name: 'Wheelbase' },
  { view: 'side', kind: 'dim', a: [-1.47, 0, 0], b: [-1.47, 1.15, 0], from: 0.78, to: 1, name: 'Height' },

  { view: 'plan', kind: 'centre', a: [-1.36, 0, 0], b: [1.6, 0, 0], from: 0, to: 0.35 },
  { view: 'plan', kind: 'centre', a: [-0.75, 0, -0.57], b: [-0.75, 0, 0.57], from: 0.2, to: 0.45 },
  { view: 'plan', kind: 'centre', a: [0.8, 0, -0.57], b: [0.8, 0, 0.57], from: 0.25, to: 0.5 },
  { view: 'plan', kind: 'ext', a: [0.8, 0, -0.57], b: [1.72, 0, -0.57], from: 0.45, to: 0.7 },
  { view: 'plan', kind: 'ext', a: [0.8, 0, 0.57], b: [1.72, 0, 0.57], from: 0.5, to: 0.75 },
  { view: 'plan', kind: 'dim', a: [1.67, 0, 0.57], b: [1.67, 0, -0.57], from: 0.75, to: 1, name: 'Track' },
];

const NS = 'http://www.w3.org/2000/svg';
const node = <K extends keyof SVGElementTagNameMap>(tag: K, cls: string, parent: Element) => {
  const el = document.createElementNS(NS, tag);
  el.setAttribute('class', cls);
  parent.append(el);
  return el;
};

let pinEl: HTMLElement;
let svg: SVGSVGElement;
let textEl: HTMLElement;
const groups = {} as Record<View, SVGGElement>;
const drawn: { line: Line; path: SVGPathElement; heads?: SVGPathElement; text?: SVGTextElement }[] = [];

function arrow(x: number, y: number, ux: number, uy: number): string {
  const L = 11;
  const W = 3;
  const bx = x - ux * L;
  const by = y - uy * L;
  return `M${x} ${y}L${bx - uy * W} ${by + ux * W}L${bx + uy * W} ${by - ux * W}Z`;
}

function drawView(view: View, t: number, stage: Stage) {
  const show = t > 0;
  groups[view].style.display = show ? '' : 'none';
  if (!show) return;
  drawn.forEach(({ line, path, heads, text }) => {
    if (line.view !== view) return;
    const k = smooth(range(t, line.from, line.to));
    const a = stage.project(line.a);
    const b = stage.project(line.b);
    // Dimension lines grow out from the middle; everything else is drawn from one end.
    const s = line.kind === 'dim' ? 0.5 - k / 2 : 0;
    const e = line.kind === 'dim' ? 0.5 + k / 2 : k;
    path.style.visibility = k > 0 ? '' : 'hidden';
    const q = (u: number) => `${lerp(a.x, b.x, u)} ${lerp(a.y, b.y, u)}`;
    path.setAttribute('d', `M${q(s)}L${q(e)}`);
    if (heads && text) {
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      heads.setAttribute('d', arrow(a.x, a.y, -ux, -uy) + arrow(b.x, b.y, ux, uy));
      heads.style.opacity = text.style.opacity = k === 1 ? '1' : '0';
      const vertical = Math.abs(uy) > Math.abs(ux);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      text.setAttribute('transform', vertical ? `translate(${mx + (view === 'plan' ? 18 : -9)} ${my}) rotate(-90)` : `translate(${mx} ${my + 21})`);
    }
  });
}

export const design: Section = {
  id: 'design',
  name: 'Design',
  length: 3.6,
  poses(vp) {
    const portraitPhone = vp.phone && vp.aspect < 1;
    const wide = portraitPhone ? 3.45 : Math.max(4.3, 2.75 * vp.aspect);
    const up = portraitPhone ? -0.07 : -0.1;
    const side = { paper: 1, flat: 1, az: 90, el: 0, width: wide, target: [0.02, 0.48, 0] as P, shift: [0, up] as [number, number] };
    const plan = { ...side, el: 90, target: [0.16, 0.3, 0] as P };
    if (reducedMotion()) return [{ at: 0, ...side }, { at: 0.5, ...plan }];
    return [
      { at: 0, ...side },
      { at: 0.46, ...side },
      { at: 0.66, ...plan },
      { at: 1, ...plan },
    ];
  },
  mount(pin) {
    pinEl = pin;
    pin.innerHTML = `
      <div class="design-text">
        <h2 class="huge">Drawn first.</h2>
        <p>Students design the whole car in CAD before anyone cuts metal.</p>
      </div>`;
    textEl = pin.querySelector('.design-text')!;
    svg = node('svg', 'design-draft', pin);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Dimension lines on the car drawing: wheelbase, height and track');
    (['side', 'plan'] as const).forEach((v) => (groups[v] = node('g', '', svg)));
    LINES.forEach((line) => {
      const g = groups[line.view];
      const path = node('path', `is-${line.kind}`, g);
      if (!line.name) return void drawn.push({ line, path });
      const heads = node('path', 'is-head', g);
      const text = node('text', 'label', g);
      text.textContent = line.name;
      drawn.push({ line, path, heads, text });
    });
  },
  update(p, stage) {
    // The car is fixed to the screen while the pin scrolls, so hold the drawing over the car.
    const top = pinEl.getBoundingClientRect().top;
    svg.style.transform = `translateY(${-top}px)`;
    const leaving = 1 - range(-top, 0, stage.viewport.h * 0.2);
    // Clear the headline before the scroll carries it across the car.
    textEl.style.opacity = String(1 - range(-top, stage.viewport.h * 0.04, stage.viewport.h * 0.28));
    if (reducedMotion()) {
      groups.side.style.opacity = '1';
      svg.style.opacity = Math.abs(top) < 2 ? '1' : '0';
      drawView('side', p < 0.5 ? 1 : 0, stage);
      drawView('plan', p < 0.5 ? 0 : 1, stage);
      return;
    }
    svg.style.opacity = String(leaving);
    groups.side.style.opacity = String(1 - range(p, 0.45, 0.49));
    drawView('side', p < 0.5 ? range(p, 0.01, 0.28) : 0, stage);
    drawView('plan', range(p, 0.66, 0.86), stage);
  },
};
