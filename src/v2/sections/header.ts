import './header.css';

/** `home` is the main page's address, for pages other than it. `current` is the header link for the page you're on. */
export function mountHeader(el: HTMLElement, home = '', current = home ? 'sponsors.html' : '') {
  el.className = 'site-header';
  const top = home || '#hero';
  const links = [
    ['Home', top],
    // These two point at the current live site until the new pages exist, like the footer.
    ['Car', 'https://www.bruinformula.com/our-cars'],
    ['Subteams', 'https://www.bruinformula.com/subteams'],
    ['Sponsors', 'sponsors.html'],
    ['Join', `${home}#join`],
    // Reloading Sponsor us would throw away the visitor's logo, so there the link jumps to the contact part.
    current === 'sponsor.html' ? ['Contact us', '#contact'] : ['Sponsor us', 'sponsor.html'],
  ];
  const here = home ? current : top;
  // "BFR" set in type is a stand-in until the team supplies its real logo as an SVG.
  el.innerHTML = `
    <a class="site-header__logo" href="${top}" aria-label="Bruin Formula Racing, ${home ? 'home' : 'back to top'}">BFR</a>
    <button class="site-header__menu label" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav class="label" id="site-nav" aria-label="Main">
      ${links.map(([name, href]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ''}>${name}</a>`).join('')}
    </nav>`;

  // On phones the links open as a full screen.
  const menu = el.querySelector<HTMLButtonElement>('.site-header__menu')!;
  const phone = window.matchMedia('(max-width: 700px)');
  const open = (on: boolean) => {
    el.classList.toggle('is-open', on);
    document.documentElement.classList.toggle('has-menu', on);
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
  phone.addEventListener('change', () => open(false));
  // Coming back with the browser's Back button can restore the page with the menu still open.
  window.addEventListener('pageshow', () => open(false));
}
