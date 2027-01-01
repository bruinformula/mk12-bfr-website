import type { Sponsor, SponsorList } from './data-sponsors';
import { esc } from './esc';

/** Every sponsor in the order they show. `data-i` counts in this order. */
export const everyone = ({ first, second, third }: SponsorList) => [...first, ...second, ...third];

/** Wide logos get more width and tall ones more height, so each covers about the same area. */
const picture = ({ name, logo }: Sponsor) =>
  `<img src="${esc(logo.src)}" width="${logo.w}" height="${logo.h}" alt="${esc(name)}" style="--shape: ${Math.sqrt(logo.w / logo.h).toFixed(3)}" />`;

/** Everything inside the poster. The public page and the editor's preview both use it, so they always look the same. */
export function lineup(list: SponsorList) {
  const all = everyone(list);
  const tier = (sponsors: Sponsor[], name: string) => (sponsors.length ? `
  <ul class="tier tier--${name}">
    ${sponsors.map((s) => {
      const i = all.indexOf(s);
      return `<li>${s.href
        ? `<a data-i="${i}" href="${esc(s.href)}" target="_blank" rel="noopener"${s.about ? ` aria-description="${esc(s.about)}"` : ''}>${picture(s)}</a>`
        : `<span data-i="${i}">${picture(s)}</span>`}</li>`;
    }).join('')}
  </ul>` : '');
  const donors = list.donors.map(esc);
  const last = donors.pop();
  return `
    <h1 id="lineup-title">Bruin Formula Racing is built with help from</h1>
    ${tier(list.first, 'first')}
    ${tier(list.second, 'second')}
    ${tier(list.third, 'third')}
    ${last ? `<p class="donors">and ${donors.length ? `${donors.join(', ')} and ` : ''}${last}</p>` : ''}
    <div class="about" aria-hidden="true"></div>`;
}
