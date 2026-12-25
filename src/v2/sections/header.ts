import './header.css';

export function mountHeader(el: HTMLElement) {
  el.className = 'site-header';
  // "BFR" set in type is a stand-in until the team supplies its real logo as an SVG.
  el.innerHTML = `
    <a class="site-header__logo" href="#hero" aria-label="Bruin Formula Racing, back to top">BFR</a>
    <nav class="label" aria-label="Main">
      <a href="#join">Join</a>
      <a href="#sponsor">Sponsor</a>
    </nav>`;
}
