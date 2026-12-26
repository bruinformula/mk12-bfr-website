/**
 * Every link and button answers a click the same way, on every page: it presses in, then lets go. A quick tap ends before
 * CSS `:active` can be seen, so each press is held for at least a moment. The look is `.is-pressed` in base.css.
 */
const HOLD = 140;

export function watchPresses() {
  let pressed: Element | null = null;
  let since = 0;
  const down = (target: EventTarget | null) => {
    const el = (target as Element | null)?.closest?.('a, button, label.go');
    if (!el || (el as HTMLButtonElement).disabled) return;
    pressed?.classList.remove('is-pressed');
    pressed = el;
    since = performance.now();
    el.classList.add('is-pressed');
  };
  const up = () => {
    const el = pressed;
    if (!el) return;
    pressed = null;
    window.setTimeout(() => { if (pressed !== el) el.classList.remove('is-pressed'); }, Math.max(0, HOLD - (performance.now() - since)));
  };
  document.addEventListener('pointerdown', (e) => { if (e.button === 0) down(e.target); });
  // Dragging or scrolling away is not a click.
  ['pointerup', 'pointercancel', 'dragstart'].forEach((type) => document.addEventListener(type, up));
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.repeat) down(e.target); });
  document.addEventListener('keyup', up);
  window.addEventListener('blur', up);
  window.addEventListener('pageshow', up);
}
