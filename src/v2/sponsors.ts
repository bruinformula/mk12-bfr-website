import './base.css';
import './sponsors.css';
import { mountHeader } from './sections/header';
import { mountFooter } from './sections/footer';
import { DONORS, HEADLINERS, SECOND, THIRD, type Sponsor } from './data-sponsors';

const EMAIL = 'bfr@bruinracing.org';
const ALL = [...HEADLINERS, ...SECOND, ...THIRD];
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

mountHeader(document.querySelector('header')!, 'home.html');

/** Wide logos get more width and tall ones more height, so each covers about the same area. */
const picture = ({ name, logo }: Sponsor) =>
  `<img src="${logo.src}" width="${logo.w}" height="${logo.h}" alt="${esc(name)}" style="--shape: ${Math.sqrt(logo.w / logo.h).toFixed(3)}" />`;

const tier = (sponsors: Sponsor[], name: string) => `
  <ul class="tier tier--${name}">
    ${sponsors.map((s) => {
      const i = ALL.indexOf(s);
      return `<li>${s.href
        ? `<a data-i="${i}" href="${s.href}" target="_blank" rel="noopener"${s.about ? ` aria-description="${esc(s.about)}"` : ''}>${picture(s)}</a>`
        : `<span data-i="${i}">${picture(s)}</span>`}</li>`;
    }).join('')}
  </ul>`;

const main = document.querySelector('main')!;
main.innerHTML = `
  <svg class="mono" aria-hidden="true"><filter id="mono" color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="0" />
    <feComponentTransfer>${['R', 'G', 'B'].map((c) => `<feFunc${c} type="gamma" amplitude="1.03" exponent="2.4" />`).join('')}</feComponentTransfer>
  </filter></svg>
  <section class="lineup" aria-labelledby="lineup-title">
    <h1 id="lineup-title">Bruin Formula Racing is built with help from</h1>
    ${tier(HEADLINERS, 'first')}
    ${tier(SECOND, 'second')}
    ${tier(THIRD, 'third')}
    <p class="donors">and ${DONORS.slice(0, -1).join(', ')} and the ${DONORS[DONORS.length - 1]}</p>
    <div class="about" aria-hidden="true"></div>
  </section>
  <section class="yours" aria-labelledby="yours-label">
    <label id="yours-label" for="yours">Next on the list</label>
    <input id="yours" type="text" placeholder="Your name here" maxlength="40" autocomplete="off" spellcheck="false" />
    <a class="yours__action" href="mailto:${EMAIL}">Ask about sponsoring</a>
  </section>
  <footer class="footer"></footer>`;
mountFooter(main.querySelector('footer')!, 'home.html');

const lineup = main.querySelector<HTMLElement>('.lineup')!;
const about = main.querySelector<HTMLElement>('.about')!;
const touch = matchMedia('(hover: none)');
let current = -1;

function show(i: number) {
  if (i === current && about.innerHTML) return;
  current = i;
  lineup.classList.toggle('is-picking', i >= 0);
  lineup.querySelectorAll<HTMLElement>('[data-i]').forEach((el) => el.classList.toggle('is-picked', Number(el.dataset.i) === i));
  const s = ALL[i];
  if (!s) {
    about.innerHTML = `<p class="about__hint">${touch.matches ? 'Tap' : 'Point at'} a logo to see who they are.</p>`;
    return;
  }
  const site = s.href ? new URL(s.href).hostname.replace(/^www\./, '') : '';
  about.innerHTML = `
    <p><strong>${esc(s.name)}</strong>${s.about ? ` ${esc(s.about)}` : ''}</p>
    ${site ? `<a href="${s.href}" target="_blank" rel="noopener" tabindex="-1">${site}</a>` : ''}`;
}
show(-1);

const indexAt = (e: Event) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-i]');
  return el ? Number(el.dataset.i) : -1;
};
lineup.addEventListener('pointerover', (e) => {
  if (e.pointerType === 'touch' || about.contains(e.target as Node)) return;
  // Moving through the gaps keeps the last logo, so the page does not flicker.
  if (indexAt(e) >= 0) show(indexAt(e));
});
lineup.addEventListener('pointerleave', (e) => {
  if (e.pointerType !== 'touch') show(-1);
});
lineup.addEventListener('focusin', (e) => {
  if (indexAt(e) >= 0 && (e.target as Element).matches(':focus-visible')) show(indexAt(e));
});
lineup.addEventListener('focusout', (e) => {
  if (!lineup.contains(e.relatedTarget as Node | null)) show(-1);
});
// With a finger there is no pointing, so a tap picks the logo and the link in the panel opens the site.
let lastPointer = 'mouse';
lineup.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; }, true);
lineup.addEventListener('click', (e) => {
  if (lastPointer !== 'touch' || about.contains(e.target as Node)) return;
  const i = indexAt(e);
  if (i >= 0) e.preventDefault();
  show(i);
});

/** Sets text as large as fits one line, up to `max` px. */
const ruler = document.createElement('canvas').getContext('2d')!;
function fit(el: HTMLElement, text: string, max: number) {
  const style = getComputedStyle(el);
  ruler.font = `${style.fontWeight} 100px ${style.fontFamily}`;
  ruler.fontStretch = 'expanded';
  ruler.letterSpacing = '-4px';
  const length = ruler.measureText(text).width;
  const room = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  el.style.fontSize = `${Math.min(max, (room / length) * 97)}px`;
}

const input = main.querySelector<HTMLInputElement>('#yours')!;
const action = main.querySelector<HTMLAnchorElement>('.yours__action')!;
function layout() {
  fit(input, input.value || input.placeholder, innerHeight * 0.2);
}
input.addEventListener('input', () => {
  layout();
  const name = input.value.trim();
  action.href = `mailto:${EMAIL}${name ? `?subject=${encodeURIComponent(`Sponsoring Bruin Formula Racing: ${name}`)}` : ''}`;
});
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') action.focus();
});
layout();
window.addEventListener('resize', layout);
document.fonts.load('600 100px "Mona Sans"').then(layout);
document.fonts.ready.then(layout);
