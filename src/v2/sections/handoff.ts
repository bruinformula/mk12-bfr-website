import './handoff.css';
import type { Section } from '../contract';

export const handoff: Section = {
  id: 'handoff',
  length: 2,
  cut: true,
  poses: (vp) => {
    if (vp.phone) {
      const base = { el: 11.7, width: 2.25, target: [0.16, 0.2, 0] as [number, number, number], shift: [-0.035, 0] as [number, number] };
      return [{ at: 0, az: 20.7, ...base }, { at: 1, az: 17, ...base }];
    }
    const narrow = vp.w < 1100;
    // Keep the whole car clear of the headline on wide, short windows.
    const width = Math.max(narrow ? 3.9 : 4, 2.24 * vp.aspect);
    const base = { el: 7.5, width, target: [0.16, narrow ? 0.2 : 0.33, 0] as [number, number, number], shift: [0.05, 0] as [number, number] };
    return [{ at: 0, az: 43.4, ...base }, { at: 1, az: 38, ...base }];
  },
  mount(pin) {
    pin.innerHTML = `
      <div class="handoff__text">
        <h2 class="huge">Built by students.</h2>
        <p>UCLA’s electric Formula SAE team. Building race cars since 2012.</p>
      </div>`;
  },
};
