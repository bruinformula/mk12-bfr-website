import { Suspense, lazy, useState } from 'react';
import { CHAPTERS } from '../data/chapters';
import type { InspectViewMode } from './PrismScene';

const PrismScene = lazy(() => import('./PrismScene'));

const VIEW_MODES: Array<{ key: InspectViewMode; label: string }> = [
  { key: 'solid', label: 'Solid' },
  { key: 'xray', label: 'X-Ray' },
  { key: 'wireframe', label: 'Wireframe' },
];

export function CarInspector() {
  const [viewMode, setViewMode] = useState<InspectViewMode>('solid');
  const [presetIndex, setPresetIndex] = useState<number>(0);

  const selectedChapter = CHAPTERS[presetIndex] ?? CHAPTERS[0];

  return (
    <section className="inspector-shell" aria-label="Interactive 3D vehicle inspector">
      <Suspense fallback={<div className="webgl-fallback" />}>
        <PrismScene mode="inspect" viewMode={viewMode} presetIndex={presetIndex} />
      </Suspense>

      <div className="inspector-overlay">
        <div className="inspector-top">
          <div className="segmented-modes" role="group" aria-label="Render mode">
            {VIEW_MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`segmented-btn ${viewMode === m.key ? 'is-active' : ''}`}
                onClick={() => setViewMode(m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <span className="orbit-hint">Drag to orbit, scroll to zoom</span>
        </div>

        <div className="inspector-bottom">
          <article className="inspector-caption">
            <h1 className="chapter-title" style={{ fontSize: 'clamp(1.6rem, 2.5vw, 2.1rem)' }}>
              {selectedChapter.title}
            </h1>
            <p className="chapter-description" style={{ marginBottom: '16px' }}>
              {selectedChapter.description}
            </p>
            <div className="chapter-specs">
              {selectedChapter.metrics.map((m) => (
                <div key={m.label}>
                  <span className="spec-label">{m.label}</span>
                  <span className="spec-value">{m.value}</span>
                </div>
              ))}
            </div>
          </article>

          <nav className="inspector-presets" aria-label="Camera presets">
            {CHAPTERS.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                className={`preset-link ${idx === presetIndex ? 'is-active' : ''}`}
                onClick={() => {
                  setPresetIndex(idx);
                  if (ch.id === 'powertrain' && viewMode === 'solid') {
                    setViewMode('xray');
                  }
                }}
              >
                {ch.tabLabel}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
