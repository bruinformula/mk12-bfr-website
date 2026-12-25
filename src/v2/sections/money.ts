import './money.css';
import { clamp01, lerp, range, reducedMotion, smooth, type CarPose } from '../contract';
import { COSTS } from '../data-costs';

// Not on any page right now: the main page already shows the car being built. See PRD.md, Sponsor us.

/** Everything here is measured in screens scrolled since the scene locked in place. */
const FIRST = 0.55;
const EACH = 0.45;
const BODY = COSTS.length - 1;
/** The bodywork has further to come, so it gets longer. */
const DONE = FIRST + EACH * BODY + 0.8;
/** How long the scene stays on screen. Its height in CSS is one more than this. */
export const MONEY_SCREENS = DONE + 0.75;

/** How finished each part is. Below 0 the scene is still arriving. */
export function buildAt(q: number): CarPose['build'] {
  if (reducedMotion()) return { solid: COSTS.map(() => 0), cover: 1, away: 0 };
  // The color drops out of the whole car at once, just before the scene locks in place.
  const left = 1 - range(q, -0.32, -0.12);
  const began = (i: number) => FIRST + EACH * i;
  const solid = COSTS.map((_, i) => (q < 0 ? left : smooth(i === BODY ? range(q, began(i) + 0.42, began(i) + 0.72) : range(q, began(i), began(i) + EACH * 0.6))));
  // Finished: hand back the ordinary car.
  if (solid.every((s) => s === 1)) return undefined;
  const land = range(q, began(BODY), began(BODY) + 0.42);
  return {
    solid,
    // First the bodywork lifts off, so the frame can be seen. It comes back last.
    cover: q < began(BODY) ? 1 - smooth(range(q, 0.1, 0.45)) : smooth(range(land, 0, 0.5)),
    away: q < began(BODY) ? 0 : 1 - smooth(land),
  };
}

/** The slow turn while it's being built, as extra degrees round the car. */
export const buildTurn = (q: number) => lerp(0, -16, smooth(range(q, 0, DONE)));

/** `still`: list every part at once, for reduced motion or when there is no car to build. */
export function mountMoney(el: HTMLElement, still: boolean) {
  el.innerHTML = `
    <div class="money__pin">
      <ol class="money__parts" aria-label="What sponsors pay for">
        ${COSTS.map(({ part, cost }) => (cost ? `<li><strong class="huge">${cost}</strong> <span>${part}</span></li>` : `<li><strong class="huge">${part}</strong> <span>Cost to come</span></li>`)).join('')}
      </ol>
      <h2 class="huge money__end">Without sponsors, it’s a drawing.</h2>
    </div>`;
  el.style.setProperty('--screens', String(MONEY_SCREENS + 1));
  const parts = [...el.querySelectorAll<HTMLElement>('li')];
  const end = el.querySelector<HTMLElement>('.money__end')!;

  /** Names one part at a time, then says the point. */
  return function draw(q: number) {
    if (still) return;
    parts.forEach((li, i) => {
      const from = FIRST + EACH * i;
      const to = i === BODY ? DONE : from + EACH;
      // One is gone before the next arrives, so words never cross.
      li.style.opacity = String(Math.min(range(q, from - 0.02, from + 0.05), 1 - range(q, to - 0.08, to - 0.02)));
    });
    end.style.opacity = String(clamp01(range(q, DONE, DONE + 0.12)));
  };
}
