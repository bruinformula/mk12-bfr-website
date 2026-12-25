import './footer.css';
import { mountAsciiCar } from './asciiCar';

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
  ['Sponsor us', '#sponsor'],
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

export function mountFooter(el: HTMLElement, home = '') {
  el.innerHTML = `
    <div class="ascii" role="img" aria-label="The race car turning slowly, drawn in text characters"></div>
    <nav class="footer__links label" aria-label="Footer">
      ${list(home ? 'Main page' : 'On this page', PAGE, '', home)}
      ${list('The team', SITE)}
      ${list('Get involved', SUPPORT, '<li class="footer__soon">Shop, coming soon</li>', home)}
      ${list('Follow', SOCIAL)}
    </nav>
    <div class="footer__end label">
      <address>Bruin Formula Racing, 580 Portola Plaza, 2730A, Los Angeles, CA 90095</address>
      <a href="#${home ? '' : 'hero'}">Back to top</a>
    </div>`;
  mountAsciiCar(el.querySelector<HTMLElement>('.ascii')!);
}
