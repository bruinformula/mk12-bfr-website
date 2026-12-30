import './people.css';
import { range, reducedMotion, type PoseKey, type Section } from '../contract';
import { Airflow } from './airflow';

/** From the alumni graphic on bruinformula.com. */
const ALUMNI = ['SpaceX', 'Rivian', 'Tesla', 'Apple', 'NVIDIA', 'Boeing', 'Northrop Grumman', 'Blue Origin', 'Anduril', 'Honda', 'Lucid', 'Google'];
const LEAD = 'Our alumni work at';

/** Section progress at which the car starts to turn, is seen from above, and the names begin. */
const TURN = 0.14;
const ABOVE = 0.37;
const BLOW = 0.35;

let pinned: HTMLElement;
let air: Airflow | undefined;

/** Rows in the order they arrive, as many names to each as fit. A phrase too long for a row breaks between its words. */
function rows(fits: (s: string) => boolean): string[] {
  const out: string[] = [];
  const add = (items: string[], glue: string) => {
    const from = out.length;
    let row = '';
    items.forEach((item) => {
      const next = row ? `${row}${glue}${item}` : item;
      if (row && !fits(next)) {
        out.push(row);
        row = item;
      } else row = next;
    });
    if (row) out.push(row);
    // Later rows sit higher up, so a phrase that wraps goes in backwards to read the right way down.
    if (glue === ' ') out.push(...out.splice(from).reverse());
  };
  let batch: string[] = [];
  ALUMNI.forEach((name) => {
    if (fits(name)) return batch.push(name);
    add(batch, ', ');
    batch = [];
    add(name.split(' '), ' ');
  });
  add(batch, ', ');
  return out;
}

export const people: Section = {
  id: 'people',
  length: 3.6,
  poses: (vp) => {
    const beside =
      vp.aspect < 1
        ? { az: 35, el: 9, width: 3.5, target: [0.1, 0.5, 0] as [number, number, number], shift: [0, -0.08] as [number, number] }
        : { az: 28, el: 8, width: Math.max(4.6, 2.75 * vp.aspect), target: [0.1, 0.5, 0] as [number, number, number], shift: [0.12, -0.1] as [number, number] };
    const still = reducedMotion();
    // From above, nose up the screen. The next section looks from behind at the same angle, so the camera just drops.
    const above = {
      az: 180,
      el: 90,
      flat: 1,
      width: vp.aspect < 1 ? Math.max(4.7, 8.2 * vp.aspect) : 6.6 * vp.aspect,
      target: [0.12, 0.35, 0] as [number, number, number],
      shift: [0, still ? 0 : vp.aspect < 1 ? 0.03 : -0.09] as [number, number],
    };
    const keys: PoseKey[] = still
      ? [{ at: 0, ...beside }, { at: ABOVE, ...above }]
      : [{ at: 0, ...beside }, { at: TURN, ...beside }, { at: ABOVE, ...above }];
    return keys;
  },
  mount(pin, stage) {
    pinned = pin;
    const half = ALUMNI.length / 2;
    const names = (list: string[]) => `<ul class="huge">${list.map((a) => `<li>${a}</li>`).join('')}</ul>`;
    pin.innerHTML = `
      <div class="people-team">
        <h2 class="huge">Any major. No interview.</h2>
        <p>No application either. Just show up.</p>
      </div>
      <div class="people-alumni">
        <h2>${LEAD}</h2>
        ${names(ALUMNI.slice(0, half))}
        ${names(ALUMNI.slice(half))}
      </div>`;
    // The names above stay for screen readers. Without motion or WebGL they are also what everyone sees.
    if (reducedMotion()) return;
    try {
      air = new Airflow({
        lines: rows,
        failed(error) {
          console.warn('Moving names unavailable, showing them still.', error);
          air?.canvas.remove();
          air = undefined;
          pin.classList.remove('has-air');
        },
      }, stage);
    } catch (error) {
      console.warn('Moving names unavailable, showing them still.', error);
      return;
    }
    air.canvas.className = 'people-air';
    air.canvas.setAttribute('aria-hidden', 'true');
    pin.append(air.canvas);
    pin.classList.add('has-air');
  },
  update(p) {
    pinned.classList.toggle('is-alumni', p >= (air ? ABOVE - 0.04 : ABOVE));
    air?.update(range(p, BLOW, 0.99));
  },
};
