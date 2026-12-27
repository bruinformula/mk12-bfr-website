import { coverEdges } from '../edges';
import './header.css';
import { motionOff } from '../contract';
import { slider } from '../marker';
import { watchPresses } from '../press';
import { snapping } from '../scroll';
import { watchSecret } from '../secret';
import logo from '../bfr-logo.svg?raw';

/** `home` is the main page's address, for pages other than it. `current` is the header link for the page you're on. */
export function mountHeader(el: HTMLElement, home = '', current = home ? 'sponsors.html' : '') {
  watchPresses();
  watchSecret();
  document.documentElement.classList.toggle('is-still', motionOff());
  // For the keyboard: past the links, straight to the page. It shows only when tabbed to.
  const skip = document.createElement('a');
  skip.className = 'skip go';
  skip.href = '#main';
  skip.textContent = 'Skip to content';
  skip.addEventListener('click', (e) => {
    // The address is left alone, because some pages keep a choice in it.
    e.preventDefault();
    const main = document.querySelector('main')!;
    main.tabIndex = -1;
    main.focus();
    main.addEventListener('blur', () => main.removeAttribute('tabindex'), { once: true });
  });
  el.before(skip);
  el.className = 'site-header';
  const top = home || '#hero';
  // What we are first, then what you can do.
  const look = [
    ['Home', top],
    ['Car', 'car.html'],
    ['Subteams', 'subteams.html'],
    ['History', 'history.html'],
    ['Gallery', 'gallery.html'],
    ['Sponsors', 'sponsors.html'],
  ];
  const act = [
    ['Join', 'join.html'],
    // Reloading Sponsor us would throw away the visitor's logo, so there the link jumps to the contact part.
    current === 'sponsor.html' ? ['Contact us', '#contact'] : ['Sponsor us', 'sponsor.html'],
  ];
  const here = home ? current : top;
  const link = ([name, href]: string[], n: number, all: string[][]) =>
    `<a href="${href}"${href === here ? ' aria-current="page"' : ''}${all === act && n === 1 ? ' class="site-header__block"' : ''}><span>${name}</span></a>`;
  el.innerHTML = `
    <a class="site-header__logo" href="${top}" aria-label="Bruin Formula Racing, ${home ? 'home' : 'back to top'}">${logo}</a>
    <button class="site-header__menu label" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav class="label" id="site-nav" aria-label="Main">
      <i class="marker" aria-hidden="true"></i>
      <div>${look.map(link).join('')}</div>
      <div>${act.map(link).join('')}</div>

    </nav>`;
  const nav = el.querySelector('nav')!;

  /* A line marks the page you're on. Point at a link and the line slides there and rises into a block. */
  const marker = nav.querySelector<HTMLElement>('.marker')!;
  const slide = slider(nav, marker);
  const mark = (to: Element | null, up: boolean) => {
    const link = to?.closest<HTMLElement>('a:not(.site-header__block)') ?? null;
    marker.classList.toggle('is-up', up && !!link);
    slide(link);
  };
  const rest = () => mark(nav.querySelector('[aria-current]'), false);
  nav.addEventListener('pointerover', (e) => {
    const link = (e.target as Element).closest('a');
    if (e.pointerType !== 'mouse' || !link) return;
    if (link.matches('.site-header__block')) rest();
    else mark(link, true);
  });
  nav.addEventListener('pointerleave', rest);
  nav.addEventListener('focusin', (e) => { if ((e.target as Element).matches(':focus-visible')) mark(e.target as Element, true); });
  nav.addEventListener('focusout', rest);
  nav.addEventListener('pointerdown', () => marker.classList.add('is-down'));
  ['pointerup', 'pointercancel', 'pointerleave', 'dragstart'].forEach((type) => nav.addEventListener(type, () => marker.classList.remove('is-down')));
  rest();

  // Tabbed back to while it was away: it returns on its own black, as it does when you scroll back.
  el.addEventListener('focusin', () => {
    if (!el.classList.contains('is-away')) return;
    el.classList.remove('is-away');
    el.classList.toggle('is-solid', window.scrollY >= 80);
  });

  /* Scrolling on gives the screen to the page. Scrolling back brings the links back. */
  let last = window.scrollY;
  let run = 0;
  window.addEventListener('scroll', () => {
    // iPhones bounce past both ends of the page. The bounce back is not the visitor scrolling back.
    const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
    const step = y - last;
    last = y;
    // Nor is the page settling onto a screen by itself.
    run = snapping() ? 0 : Math.sign(step) === Math.sign(run) ? run + step : step;
    const wasAway = el.classList.contains('is-away');
    if (y < 80 || run < -40) el.classList.remove('is-away');
    else if (run > 80) el.classList.add('is-away');
    // It turns solid as it comes back, never on its way out. At the top there's nothing under it to clash with.
    const back = wasAway && !el.classList.contains('is-away');
    el.classList.toggle('is-solid', y >= 80 && (back || el.classList.contains('is-solid')));
  }, { passive: true });

  // Where the links don't fit, they open as a full screen. Keep this width the same as in header.css.
  const menu = el.querySelector<HTMLButtonElement>('.site-header__menu')!;
  const narrow = window.matchMedia('(max-width: 900px)');
  const open = (on: boolean) => {
    el.classList.toggle('is-open', on);
    document.documentElement.classList.toggle('has-menu', on);
    coverEdges(on);
    menu.setAttribute('aria-expanded', String(on));
    menu.textContent = on ? 'Close' : 'Menu';
    // Nothing behind the menu can be tabbed to.
    document.body.querySelectorAll<HTMLElement>(':scope > :not(header, script)').forEach((node) => (node.inert = on));
  };
  menu.addEventListener('click', () => open(!el.classList.contains('is-open')));
  el.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a')) open(false);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !el.classList.contains('is-open')) return;
    open(false);
    menu.focus();
  });
  narrow.addEventListener('change', () => open(false));
  // Coming back with the browser's Back button can restore the page with the menu still open.
  window.addEventListener('pageshow', () => open(false));
}
