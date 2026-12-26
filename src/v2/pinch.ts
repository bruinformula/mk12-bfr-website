/** Two fingers on a 3D view belong to the view, never to the page. */

/** The visitor has zoomed the page itself, so two fingers must be able to zoom it back out. */
const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;

interface Pinch {
  start(): void;
  /** `by`: how much further apart the fingers are. `x`, `y`: the point between them. `dx`, `dy`: how far that point moved. */
  move(by: number, x: number, y: number, dx: number, dy: number): void;
  /** `left`: whether a finger is still down. */
  end(left: boolean): void;
}

const between = ([a, b]: TouchList | Touch[]) => ({
  far: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
  x: (a.clientX + b.clientX) / 2,
  y: (a.clientY + b.clientY) / 2,
});

/* Touch events, not pointer events. Once a phone starts scrolling it cancels the pointers, but the touches keep coming. */
export function watchPinch(el: HTMLElement, on: Pinch) {
  let was: ReturnType<typeof between> | null = null;
  const stop = (e: Event) => { if (e.cancelable) e.preventDefault(); };
  el.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 2 || zoomed() || ![...e.touches].every((t) => el.contains(t.target as Node))) return;
    stop(e);
    was = between(e.touches);
    on.start();
  }, { passive: false });
  el.addEventListener('touchmove', (e) => {
    if (!was || e.touches.length < 2) return;
    stop(e);
    const is = between(e.touches);
    on.move(is.far / Math.max(1, was.far), is.x, is.y, is.x - was.x, is.y - was.y);
    was = is;
  }, { passive: false });
  const end = (e: TouchEvent) => {
    if (!was || e.touches.length > 1) return;
    was = null;
    on.end(e.touches.length > 0);
  };
  el.addEventListener('touchend', end);
  el.addEventListener('touchcancel', end);
  // Safari zooms the page through these, whatever `touch-action` says.
  ['gesturestart', 'gesturechange'].forEach((type) => el.addEventListener(type, (e) => { if (!zoomed()) stop(e); }, { passive: false }));
  const note = () => document.documentElement.classList.toggle('is-zoomed', zoomed());
  window.visualViewport?.addEventListener('resize', note);
  note();
}
