import './release.css';
import type { Section } from '../contract';

export const release: Section = {
  id: 'release',
  name: 'Join or sponsor',
  length: 1,
  // The car leaves: seen from behind, small, above the two choices.
  poses: (vp) => [
    vp.phone && vp.aspect < 1
      ? { at: 0, az: 180, el: 5, width: vp.h < 620 ? 5.2 : 3.4, target: [0, 0.55, 0], shift: [0, vp.h < 620 ? -0.3 : -0.27] }
      : { at: 0, az: 180, el: 5, width: (vp.h < 380 ? 5.2 : 4.2) * vp.aspect, target: [0, 0.55, 0], shift: [0, -0.2] },
  ],
  mount(pin) {
    pin.innerHTML = `
      <div class="release__choices">
        <article id="join" tabindex="-1" aria-labelledby="join-title">
          <h2 class="huge" id="join-title">Join</h2>
          <p>Every major and every year is welcome. No applications, no interviews.</p>
          <a class="release__action go" href="https://www.bruinformula.com/join">How to join</a>
        </article>
        <article id="sponsor" tabindex="-1" aria-labelledby="sponsor-title">
          <h2 class="huge" id="sponsor-title">Sponsor</h2>
          <p>We’re raising funds now for Mk. XII, our next competition car.</p>
          <a class="release__action go" href="sponsor.html">See your logo on the car</a>
        </article>
      </div>`;
    // Let native fragment navigation focus either choice while keeping both in view.
    // On very short screens, keep the regular header clearance for each article.
    const choices = pin.querySelectorAll<HTMLElement>('article');
    const alignChoices = () => {
      const fits = pin.offsetHeight <= window.innerHeight;
      choices.forEach((article) => {
        article.style.scrollMarginTop = fits ? `${article.offsetTop}px` : '';
      });
    };
    alignChoices();
    new ResizeObserver(alignChoices).observe(pin.querySelector('.release__choices')!);
    window.addEventListener('resize', alignChoices);
    // A font swap can rewrap the choices after the browser's initial fragment jump.
    const initialHash = location.hash;
    if (initialHash === '#join' || initialHash === '#sponsor') {
      window.addEventListener('load', async () => {
        await document.fonts.ready;
        if (location.hash !== initialHash) return;
        alignChoices();
        pin.querySelector(initialHash)?.scrollIntoView();
      }, { once: true });
    }
  },
};
