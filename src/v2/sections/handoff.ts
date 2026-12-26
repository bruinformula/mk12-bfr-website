import './handoff.css';
import { reducedMotion, type Section } from '../contract';

export const handoff: Section = {
  id: 'handoff',
  name: 'The car',
  length: 2,
  cut: true,
  poses: (vp) => {
    if (vp.phone && vp.aspect < 1) {
      const base = { el: 11.7, width: 2.5, target: [0.16, 0.2, 0] as [number, number, number], shift: [-0.045, 0] as [number, number] };
      const start = { at: 0, az: 20.7, ...base };
      return reducedMotion() ? [start] : [start, { at: 1, az: 24, ...base }];
    }
    const narrow = vp.w < 1100;
    // Keep the whole car clear of the headline on wide, short windows.
    const width = Math.max(narrow ? 3.9 : 4, 2.24 * vp.aspect);
    const base = { el: 7.5, width, target: [0.16, narrow ? 0.2 : 0.33, 0] as [number, number, number], shift: [0.05, -0.045] as [number, number] };
    const start = { at: 0, az: 43.4, ...base };
    return reducedMotion() ? [start] : [start, { at: 1, az: 48, ...base }];
  },
  mount(pin) {
    pin.innerHTML = `
      <div class="handoff__text">
        <h2 class="huge">UCLA’s electric race car.</h2>
        <p>Bruin Formula Racing has built Formula SAE cars since 2012.</p>
      </div>`;
  },
};
