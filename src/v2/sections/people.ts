import './people.css';
import type { Section } from '../contract';

/** Add src (and a real alt) to replace the placeholder with the team photo. */
const TEAM_PHOTO: { src?: string; alt: string } = { alt: 'The Bruin Formula Racing team with the car' };

/** From the alumni graphic on bruinformula.com. */
const ALUMNI = ['SpaceX', 'Rivian', 'Tesla', 'Apple', 'NVIDIA', 'Boeing', 'Northrop Grumman', 'Blue Origin', 'Anduril', 'Honda', 'Lucid', 'Google'];

let pinned: HTMLElement;

export const people: Section = {
  id: 'people',
  length: 2.5,
  poses: (vp) => {
    const beside =
      vp.aspect < 1
        ? { az: 35, el: 9, width: 4.4, target: [0.1, 0.5, 0] as [number, number, number], shift: [0.02, 0.09] as [number, number] }
        : { az: 28, el: 8, width: 8.8, target: [0.1, 0.5, 0] as [number, number, number], shift: [0.33, -0.02] as [number, number] };
    // The car leaves with the photo, so the names get an empty screen.
    return [{ at: 0, ...beside }, { at: 0.499, ...beside }, { at: 0.5, ...beside, opacity: 0 }];
  },
  mount(pin) {
    pinned = pin;
    pin.innerHTML = `
      <div class="people-team">
        <figure class="people-photo">
          ${TEAM_PHOTO.src ? `<img src="${TEAM_PHOTO.src}" alt="${TEAM_PHOTO.alt}" loading="lazy" />` : '<figcaption class="label">Team photo goes here</figcaption>'}
        </figure>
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
