import './build.css';
import { range, reducedMotion, type AnchorName, type Section, type Stage, type Viewport } from '../contract';

interface Callout {
  anchor: AnchorName;
  part: string;
  team: string;
  side: 'left' | 'right';
}

/** Names match data-teams.ts. Listed top to bottom within each column, so leaders do not cross. */
const CALLOUTS: Callout[] = [
  { anchor: 'rearWing', part: 'Rear wing', team: 'Aerodynamics', side: 'left' },
  { anchor: 'motor', part: 'Motor', team: 'Powertrain', side: 'left' },
  { anchor: 'accumulator', part: 'Battery pack', team: 'Powertrain & High Voltage', side: 'left' },
  { anchor: 'frame', part: 'Frame', team: 'Chassis', side: 'left' },
  { anchor: 'body', part: 'Bodywork', team: 'Aerodynamics', side: 'right' },
  { anchor: 'steeringWheel', part: 'Driver controls', team: 'Driver Interface', side: 'right' },
  { anchor: 'suspension', part: 'Suspension arms', team: 'Suspension', side: 'right' },
  { anchor: 'frontWing', part: 'Front wing', team: 'Aerodynamics', side: 'right' },
];

const START = 0.34;
const END = 0.86;

// Match the short landscape layout in build.css.
const shortLandscape = (vp: Viewport) => vp.h <= 620 && vp.aspect >= 1;

let pinEl: HTMLElement;
let svg: SVGSVGElement;
let items: { c: Callout; el: HTMLElement; line: SVGPathElement; dot: SVGCircleElement }[] = [];

function place(stage: Stage, shown: (i: number) => number, top: number) {
  const single = stage.viewport.phone || shortLandscape(stage.viewport);
  items.forEach(({ c, el, line, dot }, i) => {
    const k = shown(i);
    el.classList.toggle('is-on', k > 0);
    const a = stage.anchor(c.anchor);
    const on = k > 0 && a.visible;
    line.style.display = dot.style.display = on ? '' : 'none';
    if (!on) return;
    const r = el.getBoundingClientRect();
    // A single leader rises from its label. In columns the leaders start horizontally.
    const from = single ? { x: r.left + 12, y: r.top - top - 8 } : { x: c.side === 'left' ? r.right + 12 : r.left - 12, y: r.top - top + 10 };
    const ay = a.y - top;
    const elbow = single ? { x: from.x, y: from.y - 18 } : { x: from.x + (c.side === 'left' ? 28 : -28), y: from.y };
    const first = Math.hypot(elbow.x - from.x, elbow.y - from.y);
    const total = first + Math.hypot(a.x - elbow.x, ay - elbow.y);
    line.setAttribute('d', `M${from.x} ${from.y}L${elbow.x} ${elbow.y}L${a.x} ${ay}`);
    line.style.strokeDasharray = `${total}`;
    line.style.strokeDashoffset = `${total * (1 - k)}`;
    dot.setAttribute('cx', String(a.x));
    dot.setAttribute('cy', String(ay));
    dot.style.opacity = k >= 1 ? '1' : '0';
  });
}

export const build: Section = {
  id: 'build',
  name: 'Build',
  length: 4,
  poses(vp) {
    const portraitPhone = vp.phone && vp.aspect < 1;
    const besideText = shortLandscape(vp);
    const base = {
      paper: 1,
      az: 40,
      el: 20,
      width: besideText ? Math.max(9, 5.4 * vp.aspect) : portraitPhone ? 4.3 : Math.max(7.2, 4.2 * vp.aspect),
      target: [0.1, 0.45, 0] as [number, number, number],
      shift: (besideText ? [0.24, -0.08] : [0, portraitPhone ? -0.14 : -0.1]) as [number, number],
    };
    if (reducedMotion()) return [{ at: 0, ...base, explode: 1 }];
    return [
      { at: 0, ...base, width: base.width * 0.85 },
      { at: 0.3, ...base, explode: 1 },
      { at: 1, ...base, explode: 1 },
    ];
  },
  mount(pin) {
    pinEl = pin;
    pin.innerHTML = `
      <svg class="build-leaders" aria-hidden="true"></svg>
      <ul class="build-callouts" aria-label="Which subteam makes each part"></ul>
      <div class="build-text">
        <h2 class="huge">11 subteams.<br>One car.</h2>
        <p>Three committees handle sponsors, marketing and inclusion. <a class="plain" href="subteams.html">See what each subteam makes</a></p>
      </div>`;
    svg = pin.querySelector('svg')!;
    const list = pin.querySelector('ul')!;
    const row = { left: 0, right: 0 };
    items = CALLOUTS.map((c) => {
      const el = document.createElement('li');
      el.className = `build-callout is-${c.side} label`;
      el.style.setProperty('--row', String(row[c.side]++));
      el.innerHTML = `<span class="build-part">${c.part}</span> <span>${c.team.replace('&', '&amp;')}</span>`;
      list.append(el);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '3');
      svg.append(line, dot);
      return { c, el, line, dot };
    });
  },
  update(p, stage) {
    const top = pinEl.getBoundingClientRect().top;
    const n = items.length;
    const { phone, h } = stage.viewport;
    const leaving = 1 - range(-top, 0, h * 0.25);
    svg.style.opacity = String(top > 2 ? 0 : leaving);
    if (phone || shortLandscape(stage.viewport)) {
      // One at a time, in the same spot, so the eye never has to hunt.
      const step = reducedMotion() ? range(p, 0, 1) : range(p, 0.3, 0.97);
      const current = step <= 0 && !reducedMotion() ? -1 : Math.min(n - 1, Math.floor(step * n));
      place(stage, (i) => (i === current ? 1 : 0), top);
      return;
    }
    const each = (END - START) / n;
    place(stage, (i) => (reducedMotion() ? 1 : range(p, START + i * each, START + (i + 1) * each)), top);
  },
};
