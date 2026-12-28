import './handoff.css';
import { reducedMotion, type Section } from '../contract';

export const handoff: Section = {
  id: 'handoff',
  // The first screen of this is spent under the footage as it lifts away.
  length: 3,
  cut: true,
  poses: (vp) => {
    if (vp.phone && vp.aspect < 1) {
      const base = { el: 11.7, width: 2.5, target: [0.16, 0.2, 0] as [number, number, number], shift: [-0.045, 0] as [number, number] };
      return reducedMotion() ? [{ at: 0, az: 20.7, ...base }] : [{ at: 0, az: 14, ...base }, { at: 1, az: 26, ...base }];
    }
    const narrow = vp.w < 1100;
    // Keep the whole car clear of the headline on wide, short windows.
    const width = Math.max(narrow ? 3.9 : 4, 2.24 * vp.aspect);
    const base = { el: 7.5, width, target: [0.16, narrow ? 0.2 : 0.33, 0] as [number, number, number], shift: [0.05, -0.045] as [number, number] };
    // One turn from start to finish, so the car is already moving when the footage uncovers it.
    return reducedMotion() ? [{ at: 0, az: 43.4, ...base }] : [{ at: 0, az: 34, ...base }, { at: 1, az: 50, ...base }];
  },
  mount(pin) {
    pin.innerHTML = `
      <div class="handoff__text">
        <h2 class="huge">UCLA’s electric race car.</h2>
        <p>Bruin Formula Racing has built Formula SAE cars since 2012.</p>
      </div>`;
  },
};
