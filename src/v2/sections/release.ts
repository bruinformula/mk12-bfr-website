import './release.css';
import type { Section } from '../contract';

export const release: Section = {
  id: 'release',
  name: 'Join or sponsor',
  length: 1,
  // The car leaves: seen from behind, small, above the two choices.
  poses: (vp) => [
    vp.phone
      ? { at: 0, az: 180, el: 5, width: 3.4, target: [0, 0.55, 0], shift: [0, -0.27] }
      : { at: 0, az: 180, el: 5, width: 4.2 * vp.aspect, target: [0, 0.55, 0], shift: [0, -0.2] },
  ],
  mount(pin) {
    pin.innerHTML = `
      <div class="release__choices">
        <article id="join" tabindex="-1" aria-labelledby="join-title">
          <h2 class="huge" id="join-title">Join</h2>
          <p>Every major and every year is welcome. No applications, no interviews.</p>
          <a class="release__action" href="https://www.bruinformula.com/join">How to join</a>
        </article>
        <article id="sponsor" tabindex="-1" aria-labelledby="sponsor-title">
          <h2 class="huge" id="sponsor-title">Sponsor</h2>
          <p>We’re raising funds now for Mk. XII, our next competition car.</p>
          <a class="release__action" href="mailto:bfr@bruinracing.org">Email bfr@bruinracing.org</a>
        </article>
      </div>`;
    // The page is built after the browser has already looked for the hash, so honour it here.
    if (location.hash === '#join' || location.hash === '#sponsor') {
      window.addEventListener('load', () => document.querySelector(location.hash)?.scrollIntoView(), { once: true });
    }
  },
};
