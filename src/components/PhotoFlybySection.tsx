import { useEffect, useRef } from 'react';
import { FLYBY_PHOTOS } from '../data/site';
import type { NavPage } from '../App';

interface PhotoFlybySectionProps {
  onNavigate: (page: NavPage) => void;
}

export function PhotoFlybySection({ onNavigate }: PhotoFlybySectionProps) {
  const runwayRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const boundsRef = useRef<{ top: number; scrollable: number; vh: number }>({
    top: 0,
    scrollable: 1,
    vh: 900,
  });

  useEffect(() => {
    const runway = runwayRef.current;
    if (!runway) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const measure = () => {
      const top = runway.getBoundingClientRect().top + window.scrollY;
      const vh = window.innerHeight;
      const scrollable = Math.max(1, runway.offsetHeight - vh);
      boundsRef.current = { top, scrollable, vh };
    };

    let currentProgress = -0.1;
    let targetProgress = -0.1;
    let rafId = 0;
    let lastTime = performance.now();

    const applyTransforms = (progress: number, velocity: number) => {
      const { vh } = boundsRef.current;
      const momentumScale = 1 + Math.min(0.032, Math.abs(velocity) * 0.28);

      for (let i = 0; i < FLYBY_PHOTOS.length; i++) {
        const el = cardRefs.current[i];
        const photo = FLYBY_PHOTOS[i];
        if (!el) continue;

        const startY = vh * (0.95 + (photo.offsetPercent / 100) * 1.45);
        const travel = vh * (2.35 * photo.speed);
        const y = startY - progress * travel;
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${momentumScale.toFixed(4)})`;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const diff = targetProgress - currentProgress;
      let velocity = 0;

      if (Math.abs(diff) < 0.00035) {
        currentProgress = targetProgress;
      } else {
        const factor = 1 - Math.exp(-8 * dt);
        const stepDelta = diff * factor;
        currentProgress += stepDelta;
        velocity = stepDelta;
        rafId = requestAnimationFrame(tick);
      }

      applyTransforms(currentProgress, velocity);
    };

    const updateTarget = () => {
      const { top, scrollable } = boundsRef.current;
      const raw = (window.scrollY - top) / scrollable;
      targetProgress = Math.max(-0.1, Math.min(1.1, raw));
      if (rafId === 0) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    measure();
    const { top, scrollable } = boundsRef.current;
    currentProgress = Math.max(-0.1, Math.min(1.1, (window.scrollY - top) / scrollable));
    targetProgress = currentProgress;
    applyTransforms(currentProgress, 0);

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
    <section ref={runwayRef} id="flyby-runway" className="flyby-runway" aria-label="Team build gallery">
      <div className="flyby-sticky">
        <div className="flyby-stack">
          <h2 className="flyby-headline">
            <span>DESIGN.</span>
            <span>BUILD.</span>
            <span className="flyby-accent">RACE.</span>
          </h2>
          <p className="flyby-caption">Boelter Hall to Formula SAE Michigan</p>
          <button
            type="button"
            className="inline-action"
            onClick={() => onNavigate('team')}
          >
            <span>Meet the subteams</span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3.5 8h9m0 0L8.5 4M12.5 8l-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="flyby-stage">
          {FLYBY_PHOTOS.map((photo, idx) => (
            <figure
              key={photo.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className={`flyby-card is-${photo.lane}`}
              style={{ aspectRatio: photo.aspect, backgroundColor: photo.tone }}
            >
              {photo.src ? (
                <img src={photo.src} alt={photo.title} loading="lazy" />
              ) : (
                <div className="flyby-placeholder">
                  <span className="flyby-placeholder-title">{photo.title}</span>
                  <span className="flyby-placeholder-path">{photo.slotPath}</span>
                </div>
              )}
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
