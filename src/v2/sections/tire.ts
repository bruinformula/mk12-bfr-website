import { clamp01, lerp } from '../contract';

/** Side view of the wheel in car.ts, at the same proportions. 100 units = the tire's radius. */
const spokes = [0, 1, 2, 3, 4].map((i) => `<path d="M-9 -12 L-5.5 -58 H5.5 L9 -12 Z" transform="rotate(${i * 72})"/>`).join('');
const name = (at: number) => `<text transform="rotate(${at})"><textPath href="#tire-ring" startOffset="50%">Bruin Formula Racing</textPath></text>`;

export const TIRE = `
  <svg class="tire" viewBox="-100 -100 200 200" aria-hidden="true">
    <path id="tire-ring" d="M-75 0 A75 75 0 0 1 75 0" fill="none"/>
    <g class="tire__turn">
    <path fill-rule="evenodd" d="M-100 0a100 100 0 1 0 200 0a100 100 0 1 0 -200 0Z M-62 0a62 62 0 1 0 124 0a62 62 0 1 0 -124 0Z"/>
    <circle r="57" fill="none" stroke="#000" stroke-width="3"/>
    ${spokes}
    <circle r="17"/><circle r="7" fill="#fff"/>
    <g class="tire__name">${name(0)}${name(180)}</g>
    </g>
  </svg>`;

/** Rolls the tire along its road without slipping. 0 = just off the left edge, 1 = just off the right. */
export function rollTire(road: HTMLElement, progress: number) {
  const tire = road.querySelector<SVGElement>('.tire')!;
  const size = tire.clientHeight;
  const x = lerp(-size, road.clientWidth, clamp01(progress));
  tire.style.transform = `translateX(${x}px)`;
  // Turned inside the drawing, so the edges are redrawn sharp at every angle.
  tire.querySelector('.tire__turn')!.setAttribute('transform', `rotate(${((x / (size / 2)) * 180) / Math.PI})`);
}
