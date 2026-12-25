import './progress.css';
import { range } from '../contract';

interface Stop {
  id: string;
  name: string;
}

/** A bar down the right margin with one segment per section. Each fills as you scroll through it, and links to it. */
export function mountProgress(after: HTMLElement, stops: Stop[]) {
  const nav = document.createElement('nav');
  nav.className = 'progress';
  nav.setAttribute('aria-label', 'Page sections');
  nav.innerHTML = stops.map((s) => `<a href="#${s.id}" aria-label="${s.name}"><i></i></a>`).join('');
  // Outside the bar, because the bar's blend would make a solid label see-through.
  const tip = document.createElement('div');
  tip.className = 'progress-tip label';
  tip.setAttribute('aria-hidden', 'true');
  tip.hidden = true;
  after.after(nav, tip);

  const links = [...nav.querySelectorAll('a')];
  const fills = links.map((a) => a.querySelector('i')!);
  const show = (a: HTMLElement) => {
    const r = a.getBoundingClientRect();
    tip.textContent = a.getAttribute('aria-label');
    tip.style.top = `${r.top + r.height / 2}px`;
    tip.hidden = false;
  };
  const hide = () => (tip.hidden = true);
  links.forEach((a) => {
    a.addEventListener('pointerenter', () => show(a));
    a.addEventListener('focus', () => a.matches(':focus-visible') && show(a));
    a.addEventListener('blur', hide);
  });
  nav.addEventListener('pointerleave', hide);

  let current = -1;
  return {
    /** `edges`: the scroll position where each section starts, then where the page ends. */
    layout(edges: number[]) {
      links.forEach((a, i) => (a.style.flexGrow = String(Math.max(1, edges[i + 1] - edges[i]))));
    },
    update(y: number, edges: number[]) {
      fills.forEach((fill, i) => fill.style.setProperty('--fill', String(range(y, edges[i], edges[i + 1]))));
      const now = Math.max(0, edges.slice(0, -1).filter((top) => y >= top - 1).length - 1);
      if (now === current) return;
      links[current]?.removeAttribute('aria-current');
      links[now].setAttribute('aria-current', 'true');
      current = now;
    },
  };
}
