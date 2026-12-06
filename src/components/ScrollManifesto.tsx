import { useEffect, useRef } from 'react';
import { MANIFESTO_LINES } from '../data/site';

export function ScrollManifesto() {
  const runwayRef = useRef<HTMLElement | null>(null);
  const lineRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const boundsRef = useRef<{ top: number; scrollable: number }>({ top: 0, scrollable: 1 });

  useEffect(() => {
    const runway = runwayRef.current;
    if (!runway) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      lineRefs.current.forEach((el) => el?.style.setProperty('--unrevealed', '0%'));
      return;
    }

    const measure = () => {
      const top = runway.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
      boundsRef.current = { top, scrollable };
    };

    let currentProgress = 0;
    let targetProgress = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const applyToDOM = (progress: number) => {
      const count = MANIFESTO_LINES.length;
      const span = 1 / count;
      for (let i = 0; i < count; i++) {
        const el = lineRefs.current[i];
        if (!el) continue;
        const start = i * span * 0.88;
        const end = Math.min(1, start + span * 1.12);
        const lineProgress = Math.max(0, Math.min(1, (progress - start) / (end - start)));
        const unrevealedPct = ((1 - lineProgress) * 100).toFixed(2);
        el.style.setProperty('--unrevealed', `${unrevealedPct}%`);
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const diff = targetProgress - currentProgress;
      if (Math.abs(diff) < 0.0004) {
        currentProgress = targetProgress;
      } else {
        const factor = 1 - Math.exp(-8.5 * dt);
        currentProgress += diff * factor;
        rafId = requestAnimationFrame(tick);
      }

      applyToDOM(currentProgress);
    };

    const updateTarget = () => {
      const { top, scrollable } = boundsRef.current;
      const raw = (window.scrollY - top) / scrollable;
      targetProgress = Math.max(0, Math.min(1, raw));
      if (rafId === 0) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    measure();
    const { top, scrollable } = boundsRef.current;
    currentProgress = Math.max(0, Math.min(1, (window.scrollY - top) / scrollable));
    targetProgress = currentProgress;
    applyToDOM(currentProgress);

    const resizeObserver = new ResizeObserver(() => {
      measure();
      updateTarget();
    });
    resizeObserver.observe(runway);

    window.addEventListener('scroll', updateTarget, { passive: true });
    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('scroll', updateTarget);
    };
  }, []);

  return (
    <section ref={runwayRef} id="manifesto-runway" className="manifesto-runway" aria-label="About Bruin Formula">
      <div className="manifesto-sticky">
        <div className="manifesto-inner">
          {MANIFESTO_LINES.map((line, index) => (
            <p
              key={line.text}
              className={`manifesto-line ${line.accent ? 'is-accent' : ''}`}
            >
              <span className="manifesto-line-muted" aria-hidden="true">
                {line.text}
              </span>
              <span
                ref={(el) => {
                  lineRefs.current[index] = el;
                }}
                className="manifesto-line-lit"
              >
                {line.text}
              </span>
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
