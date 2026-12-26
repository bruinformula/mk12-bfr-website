/**
 * iPhone Safari draws two strips of its own, behind the clock and behind its address bar. It colors them after whatever
 * is pinned to that edge of the page, and keeps the color it first saw there. So a thin line of the page's color is
 * pinned to each edge, and swapped for a new one when the color changes, which makes Safari look again.
 */
const TOUCH = window.matchMedia('(pointer: coarse)').matches;
const strips: Record<string, { color: string; el: HTMLElement } | undefined> = {};

function strip(side: 'is-top' | 'is-bottom', color: string) {
  const old = strips[side];
  if (old?.color === color) return;
  old?.el.remove();
  const el = document.createElement('div');
  el.className = `edge ${side}`;
  el.style.backgroundColor = color;
  document.body.append(el);
  strips[side] = { color, el };
}

let wanted = ['#000', '#000'];
let covered = false;
const paint = () => {
  strip('is-top', covered ? '#000' : wanted[0]);
  strip('is-bottom', covered ? '#000' : wanted[1]);
};

export function colorEdges(top: string, bottom = top) {
  if (!TOUCH) return;
  wanted = [top, bottom];
  paint();
}

/** The open menu is black over everything, including white screens. */
export function coverEdges(on: boolean) {
  covered = on;
  if (strips['is-top']) paint();
}

/** For pages made of plain sections: white wherever a white one reaches the edge. */
export function followEdges() {
  if (!TOUCH) return;
  const papers = [...document.querySelectorAll('.on-paper')];
  const footer = document.querySelector('footer');
  const reaches = (line: number) => (el: Element | null) => {
    const { top, bottom } = el?.getBoundingClientRect() ?? { top: 0, bottom: 0 };
    return top < line && bottom > line;
  };
  const at = (line: number) => (papers.some(reaches(line)) && !reaches(line)(footer) ? '#fff' : '#000');
  const update = () => colorEdges(at(1), at(window.innerHeight - 1));
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}
