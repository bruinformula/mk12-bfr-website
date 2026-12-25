import './people.css';
import type { Section } from '../contract';

/** From the alumni graphic on bruinformula.com. */
const ALUMNI = ['SpaceX', 'Rivian', 'Tesla', 'Apple', 'NVIDIA', 'Boeing', 'Northrop Grumman', 'Blue Origin', 'Anduril', 'Honda', 'Lucid', 'Google'];

let pinned: HTMLElement;

export const people: Section = {
  id: 'people',
  name: 'People',
  length: 2.2,
  poses: (vp) => {
    const beside =
      vp.aspect < 1
        ? { az: 35, el: 9, width: 3.5, target: [0.1, 0.5, 0] as [number, number, number], shift: [0, -0.08] as [number, number] }
        : { az: 28, el: 8, width: Math.max(4.6, 2.75 * vp.aspect), target: [0.1, 0.5, 0] as [number, number, number], shift: [0.12, -0.1] as [number, number] };
    // The car leaves with the first line, so the names get an empty screen.
    return [{ at: 0, ...beside }, { at: 0.499, ...beside }, { at: 0.5, ...beside, opacity: 0 }];
  },
  mount(pin) {
    pinned = pin;
    pin.innerHTML = `
      <div class="people-team">
        <h2 class="huge">Any major. No interview.</h2>
        <p>No application either. Just show up.</p>
      </div>
      <div class="people-alumni">
        <h2>Our alumni work at</h2>
        <p class="huge">${ALUMNI.map((a) => `<span>${a}</span>`).join(', ')}.</p>
      </div>`;
  },
  update(p) {
    pinned.classList.toggle('is-alumni', p >= 0.5);
  },
};
