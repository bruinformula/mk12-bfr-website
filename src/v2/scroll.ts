import { reducedMotion } from './contract';

/** Soften wheel steps, but never leave the camera far behind the moving page. */
export function scrollCamera() {
  let y = window.scrollY;
  let last = 0;
  return (now: number, height: number) => {
    const goal = window.scrollY;
    const dt = last ? now - last : 16;
    const distance = goal - y;
    const lag = Math.min(height * 0.05, Math.abs(distance) * Math.exp(-dt / 40));
    y = reducedMotion() || lag < 0.5 || Math.abs(distance) > height / 2 ? goal : goal - Math.sign(distance) * lag;
    last = y === goal ? 0 : now;
    return y;
  };
}

let settling = false;
/** Whether the page is moving by itself, onto the nearest screen. */
export const snapping = () => settling;

/** Only the gaps between screens snap. Leave each screen's own animation free. An `onward` gap is only ever finished, never undone. `tip` is how far across a gesture must get to carry on, from whichever side it came. */
export function assistScroll(transitions: () => [start: number, end: number, onward?: boolean, tip?: number][]) {
  // A passive wheel event may arrive after the compositor has already moved.
  let settled = window.scrollY;
  let gesture = false;
  let pending: number | undefined;
  const begin = () => {
    window.clearTimeout(pending);
    settling = false;
    gesture = true;
  };
  const cancel = () => {
    window.clearTimeout(pending);
    gesture = false;
  };
  window.addEventListener('scroll', () => window.clearTimeout(pending), { passive: true });
  window.addEventListener('wheel', (event) => {
    if (!event.ctrlKey && Math.abs(event.deltaY) > Math.abs(event.deltaX)) begin();
  }, { passive: true });
  window.addEventListener('touchmove', begin, { passive: true });
  window.addEventListener('pointerdown', cancel);
  window.addEventListener('keydown', cancel);
  // On phones the address bar shrinks mid-swipe, which also counts as a resize. Only a new width is a new layout.
  let width = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth !== width) cancel();
    width = window.innerWidth;
  });
  document.addEventListener('scrollend', () => {
    settling = false;
    const moved = window.scrollY - settled;
    settled = window.scrollY;
    if (!gesture) return;
    cancel();
    // A phone moves the page to show the field being typed in. That isn't a swipe.
    if (document.activeElement?.matches('input[type=text]')) return;
    if (!moved || reducedMotion() || (window.visualViewport?.scale ?? 1) !== 1) return;
    const bottom = document.documentElement.scrollHeight - window.innerHeight;
    for (const [start, next, onward, tip = 0.5] of transitions()) {
      const end = Math.min(next, bottom);
      if (settled <= start || settled >= end) continue;
      if (onward && moved < 0) break;
      const turn = start + (end - start) * (moved > 0 ? tip : 1 - tip);
      const forward = onward || (settled === turn ? moved > 0 : settled > turn);
      const snap = () => {
        settling = true;
        window.scrollTo({ top: forward ? end : start, behavior: 'smooth' });
      };
      // Give successive wheel ticks time to add up before reversing direction.
      if (forward === (moved > 0)) snap();
      else pending = window.setTimeout(snap, 200);
      break;
    }
  });
}
