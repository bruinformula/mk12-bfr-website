import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { CHAPTERS } from '../data/chapters';

const PrismScene = lazy(() => import('./PrismScene'));

interface ScrollShowcaseProps {
  onScrollToY: (y: number) => void;
}

export function ScrollShowcase({ onScrollToY }: ScrollShowcaseProps) {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const targetProgressRef = useRef<number>(0);
  const hairlineRef = useRef<HTMLDivElement | null>(null);
  const wakeRef = useRef<(() => void) | null>(null);
  const boundsRef = useRef<{ top: number; scrollable: number }>({ top: 0, scrollable: 1 });

  const [activeIndex, setActiveIndex] = useState<number>(0);

  const registerWakeup = useCallback((wake: () => void) => {
    wakeRef.current = wake;
    return () => {
      if (wakeRef.current === wake) {
        wakeRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const runway = runwayRef.current;
    if (!runway) return;

    const measure = () => {
      const top = runway.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
      boundsRef.current = { top, scrollable };
    };

    const updateProgressFromScroll = () => {
      const { top, scrollable } = boundsRef.current;
      const raw = (window.scrollY - top) / scrollable;
      const clamped = Math.max(0, Math.min(1, raw));
      targetProgressRef.current = clamped;
      wakeRef.current?.();
    };

    measure();
    updateProgressFromScroll();

    const resizeObserver = new ResizeObserver(() => {
      measure();
      updateProgressFromScroll();
    });
    resizeObserver.observe(runway);

    window.addEventListener('scroll', updateProgressFromScroll, { passive: true });
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('scroll', updateProgressFromScroll);
    };
  }, []);

  const handleRenderedProgress = useCallback((progress: number) => {
    if (hairlineRef.current) {
      hairlineRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
  }, []);

  const jumpToChapter = (index: number) => {
    const { top, scrollable } = boundsRef.current;
    const ratio = index / (CHAPTERS.length - 1);
    onScrollToY(top + scrollable * ratio);
  };

  const chapter = CHAPTERS[activeIndex] ?? CHAPTERS[0];

  return (
    <section ref={runwayRef} id="showcase-runway" className="showcase-runway">
      <div className="showcase-sticky">
        <Suspense fallback={<div className="webgl-fallback" />}>
          <PrismScene
            mode="scroll"
            targetProgressRef={targetProgressRef}
            registerWakeup={registerWakeup}
            onActiveChapterChange={setActiveIndex}
            onRenderedProgress={handleRenderedProgress}
          />
        </Suspense>

        <div className="showcase-overlay">
          <div className="showcase-content-row">
            <article key={chapter.id} className="chapter-editorial chapter-swap" aria-live="polite">
              <h2 className="chapter-title">{chapter.title}</h2>
              <p className="chapter-description">{chapter.description}</p>

              <div className="chapter-specs">
                {chapter.metrics.map((m) => (
                  <div key={m.label}>
                    <span className="spec-label">{m.label}</span>
                    <span className="spec-value">{m.value}</span>
                  </div>
                ))}
              </div>
            </article>

            <nav className="chapter-rail" aria-label="Vehicle subsystems">
              {CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  className={`rail-link ${idx === activeIndex ? 'is-active' : ''}`}
                  onClick={() => jumpToChapter(idx)}
                >
                  {ch.tabLabel}
                </button>
              ))}
            </nav>
          </div>
        </div>

        <div className="scroll-hairline-track" aria-hidden="true">
          <div ref={hairlineRef} className="scroll-hairline-fill" />
        </div>
      </div>
    </section>
  );
}
