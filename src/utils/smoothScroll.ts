// Lightweight, zero-dependency, demand-driven smooth wheel scroll controller.
// Runs at 0% CPU when idle and preserves native OrbitControls zoom and scrollbar drags.

let currentY = 0;
let targetY = 0;
let rafId = 0;
let lastTime = 0;
let suppressSyncUntil = 0;

function getMaxScroll(): number {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

function shouldIgnoreWheelTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('.inspector-shell')) return true;

  let el: Element | null = target;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    if (
      (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
      el.scrollHeight > el.clientHeight
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

function step(now: number) {
  rafId = 0;
  const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
  lastTime = now;

  const maxScroll = getMaxScroll();
  targetY = Math.max(0, Math.min(maxScroll, targetY));

  const diff = targetY - currentY;
  if (Math.abs(diff) < 0.5) {
    currentY = targetY;
  } else {
    const factor = 1 - Math.exp(-9.5 * dt);
    currentY += diff * factor;
    rafId = requestAnimationFrame(step);
  }

  suppressSyncUntil = performance.now() + 80;
  window.scrollTo(0, Math.round(currentY));
}

function wake() {
  if (rafId === 0) {
    lastTime = performance.now();
    rafId = requestAnimationFrame(step);
  }
}

export function smoothScrollTo(y: number) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamped = Math.max(0, Math.min(getMaxScroll(), y));
  if (prefersReduced) {
    currentY = clamped;
    targetY = clamped;
    window.scrollTo(0, clamped);
    return;
  }
  currentY = window.scrollY;
  targetY = clamped;
  suppressSyncUntil = performance.now() + 120;
  wake();
}

export function syncSmoothScrollPosition(y = 0) {
  if (rafId !== 0) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  currentY = y;
  targetY = y;
  suppressSyncUntil = 0;
}

export function initSmoothScroll(): () => void {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  currentY = window.scrollY;
  targetY = window.scrollY;

  if (prefersReduced || !finePointer) {
    return () => {};
  }

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.defaultPrevented) return;
    if (shouldIgnoreWheelTarget(e.target)) return;

    e.preventDefault();

    let delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 40;
    else if (e.deltaMode === 2) delta *= window.innerHeight;

    if (rafId === 0) {
      currentY = window.scrollY;
      targetY = window.scrollY;
    }

    targetY = Math.max(0, Math.min(getMaxScroll(), targetY + delta));
    wake();
  };

  const onNativeScroll = () => {
    if (performance.now() < suppressSyncUntil) return;
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    currentY = window.scrollY;
    targetY = window.scrollY;
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('scroll', onNativeScroll, { passive: true });

  return () => {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('scroll', onNativeScroll);
  };
}
