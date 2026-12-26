import './footer.css';
import { motionOff, reducedMotion } from '../contract';

const PAGE = [
  ['Design', '#design'],
  ['Build', '#build'],
  ['Students', '#students'],
  ['Race', '#race'],
  ['People', '#people'],
];
// These point at the current live site until the new pages exist.
const SITE = [
  ['Cars', 'https://www.bruinformula.com/our-cars'],
  ['Subteams', 'https://www.bruinformula.com/subteams'],
  ['Team', 'https://www.bruinformula.com/our-team'],
  ['Alumni', 'https://www.bruinformula.com/our-alumni'],
  ['Gallery', 'https://www.bruinformula.com/gallery'],
];
const SUPPORT = [
  ['Join', '#join'],
  ['Sponsor us', 'sponsor.html'],
  ['Our sponsors', 'sponsors.html'],
];
const SOCIAL = [
  ['Instagram', 'https://www.instagram.com/bruinformula/'],
  ['LinkedIn', 'https://www.linkedin.com/company/bruin-formula/'],
  ['YouTube', 'https://www.youtube.com/channel/UCXsu03ui23FuYkC3Wus4JPA'],
  ['TikTok', 'https://www.tiktok.com/@bruinformula'],
];

const list = (title: string, links: string[][], extra = '', home = '') => `
  <div>
    <h2 class="label">${title}</h2>
    <ul>${links.map(([name, href]) => `<li><a href="${href.startsWith('#') ? home + href : href}">${name}</a></li>`).join('')}${extra}</ul>
  </div>`;

/** `home` is the main page's address, for pages other than it. `current` is the page you're on, if it's Sponsor us. */
export function mountFooter(el: HTMLElement, home = '', current = '') {
  // Reloading Sponsor us would throw away the visitor's logo, so there the link jumps to the contact part.
  const support = SUPPORT.map(([name, href]) => (href === current ? ['Contact us', '#contact'] : [name, href.startsWith('#') ? home + href : href]));
  el.setAttribute('role', 'contentinfo');
  // Nothing to turn off when the visitor's device already asks for less motion.
  const motion = motionOff() ? 'Turn motion on' : reducedMotion() ? '' : 'Turn motion off';
  el.innerHTML = `
    <div class="ascii" role="img" aria-label="The race car turning slowly, drawn in text characters"></div>
    <nav class="footer__links label" aria-label="Footer">
      ${list(home ? 'Main page' : 'On this page', PAGE, '', home)}
      ${list('The team', SITE)}
      ${list('Get involved', support, '<li class="footer__soon">Shop, coming soon</li>')}
      ${list('Follow', SOCIAL)}
    </nav>
    <div class="footer__end label">
      <address>Bruin Formula Racing, 580 Portola Plaza, 2730A, Los Angeles, CA 90095</address>
      ${motion ? `<button type="button" class="key footer__motion">${motion}</button>` : ''}
      <a class="plain" href="#${home ? '' : 'hero'}">Back to top</a>
    </div>`;
  el.querySelector('.footer__motion')?.addEventListener('click', () => {
    try {
      if (motionOff()) localStorage.removeItem('motion');
      else localStorage.setItem('motion', 'off');
    } catch { /* Storage is blocked, so the choice can't be kept. */ }
    location.reload();
  });
  // The text car needs all of three.js, more than the rest of a plain page put together. So it's fetched only as the
  // footer gets close.
  const car = el.querySelector<HTMLElement>('.ascii')!;
  new IntersectionObserver(([entry], watch) => {
    if (!entry.isIntersecting) return;
    watch.disconnect();
    import('./asciiCar').then((m) => m.mountAsciiCar(car)).catch(() => { car.hidden = true; });
  }, { rootMargin: '50%' }).observe(car);
}
