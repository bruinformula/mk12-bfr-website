import { useCallback, useEffect, useRef, useState } from 'react';

interface VideoHeroProps {
  onExploreClick: () => void;
}

type IntroPhase = 'cube' | 'expanding' | 'revealed';

export function VideoHero({ onExploreClick }: VideoHeroProps) {
  const [phase, setPhase] = useState<IntroPhase>(() => {
    if (typeof window === 'undefined') return 'revealed';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || window.scrollY > 40) return 'revealed';
    return 'cube';
  });

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const runSequence = useCallback(() => {
    clearTimers();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setPhase('revealed');
      return;
    }

    setPhase('cube');
    const expandTimer = window.setTimeout(() => setPhase('expanding'), 480);
    const revealTimer = window.setTimeout(() => setPhase('revealed'), 960);
    timersRef.current = [expandTimer, revealTimer];
  }, [clearTimers]);

  useEffect(() => {
    if (phase === 'cube') {
      const expandTimer = window.setTimeout(() => setPhase('expanding'), 480);
      const revealTimer = window.setTimeout(() => setPhase('revealed'), 960);
      timersRef.current = [expandTimer, revealTimer];
    }
    return clearTimers;
    // Intentionally run once on mount; Replay triggers runSequence() directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleReplay = () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    runSequence();
  };

  const isExpanded = phase === 'expanding' || phase === 'revealed';
  const isRevealed = phase === 'revealed';

  return (
    <section id="hero-section" className="hero-section">
      {/* Centered "Welcome to" framing text during the cube phase */}
      <div className={`hero-intro-framing ${isExpanded ? 'is-hidden' : ''}`} aria-hidden={isExpanded}>
        <span className="hero-intro-top">Welcome to</span>
        <div className="hero-intro-spacer" />
        <span className="hero-intro-bottom">Bruin Formula</span>
      </div>

      {/* Expanding cube -> full-bleed hero media stage */}
      <div className={`hero-media-stage ${isExpanded ? 'is-expanded' : ''}`}>
        {/*
          Drop-in slot for compressed looping track footage (< 4 MB):
          <video
            className="hero-video-slot"
            autoPlay
            muted
            loop
            playsInline
            poster="/media/hero-poster.webp"
            style={{ objectFit: 'cover' }}
          >
            <source src="/media/track-loop.webm" type="video/webm" />
            <source src="/media/track-loop.mp4" type="video/mp4" />
          </video>
        */}
        <div className="hero-video-slot" aria-hidden="true">
          <div className="hero-sweep hero-sweep-blue" />
          <div className="hero-sweep hero-sweep-gold" />
          <div className="hero-cube-mark">MK. XII</div>
        </div>
        <div className="hero-vignette" aria-hidden="true" />
      </div>

      <div className={`hero-top-meta ${isRevealed ? 'is-visible' : ''}`}>
        <span className="hero-placeholder-note">Track footage placeholder (/media/track-loop.mp4)</span>
        <button type="button" className="hero-replay-btn" onClick={handleReplay}>
          Replay intro
        </button>
      </div>

      <div className={`hero-bottom ${isRevealed ? 'is-visible' : ''}`}>
        <div className="hero-headline-group">
          <h1 className="hero-title">Building Better Engineers</h1>
          <p className="hero-subline">
            Bruin Formula Racing — UCLA electric Formula SAE team.
          </p>
        </div>

        <button type="button" className="hero-explore-btn" onClick={onExploreClick}>
          <span>Explore Mk. XII</span>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M8 3v10m0 0l-4-4m4 4l4-4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </section>
  );
}
