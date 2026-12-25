import './header.css';

/** `home` is the main page's address, for pages other than it. */
export function mountHeader(el: HTMLElement, home = '') {
  el.className = 'site-header';
  // "BFR" set in type is a stand-in until the team supplies its real logo as an SVG.
  el.innerHTML = `
    <a class="site-header__logo" href="${home || '#hero'}" aria-label="Bruin Formula Racing, ${home ? 'home' : 'back to top'}">BFR</a>
    <nav class="label" aria-label="Main">
      <a href="sponsors.html"${home ? ' aria-current="page"' : ''}>Sponsors</a>
      <a href="${home}#join">Join</a>
      <a href="${home}#sponsor">Sponsor us</a>
    </nav>`;
}
