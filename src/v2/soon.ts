import './base.css';
import './soon.css';
import { mountFooter } from './sections/footer';
import { mountHeader } from './sections/header';

// History, until it is built. `data-page` on the body says which one this is.

const PAGES: Record<string, { title: string; href: string; link: string }> = {
  history: { title: 'History', href: 'https://www.bruinformula.com/our-cars', link: 'See our past cars on the current site' },
};
const page = document.body.dataset.page!;
const { title, href, link } = PAGES[page];

mountHeader(document.querySelector('header')!, '/', `${page}.html`);
const main = document.querySelector('main')!;
main.innerHTML = `
  <section class="soon">
    <h1 class="huge">${title}</h1>
    <div><p>We haven’t built this page yet.</p><p><a class="plain" href="${href}">${link}</a></p></div>
  </section>
  <footer class="footer"></footer>`;
mountFooter(main.querySelector<HTMLElement>('footer')!, '/');
