import { VEHICLES } from '../data/site';
import { CarInspector } from './CarInspector';
import { MediaFrame } from './MediaFrame';
import { FooterSection } from './FooterSection';
import type { NavPage } from '../App';

interface CarsPageProps {
  onNavigate: (page: NavPage) => void;
}

export function CarsPage({ onNavigate }: CarsPageProps) {
  return (
    <main>
      <CarInspector />

      <section className="studio-section">
        <div className="container-wide">
          <div className="page-header">
            <h2 className="page-title">Vehicle Archive</h2>
            <p className="page-lead">
              A decade of UCLA Formula SAE cars—from our final internal-combustion chassis through
              three generations of electric open-wheel development.
            </p>
          </div>

          <div className="archive-list">
            {VEHICLES.map((car) => (
              <article key={car.id} className="archive-row">
                <MediaFrame
                  src={car.src}
                  slotPath={car.photoSlot}
                  alt={`${car.name} (${car.season})`}
                  aspect="16/9"
                />

                <div>
                  <span className="archive-meta">
                    {car.season} — {car.drivetrain}
                  </span>
                  <h3 className="archive-name">{car.name}</h3>
                  <p className="chapter-description">{car.milestone}</p>
                  <div className="chapter-specs">
                    {car.specs.map((s) => (
                      <div key={s.label}>
                        <span className="spec-label">{s.label}</span>
                        <span className="spec-value">{s.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <FooterSection onNavigate={onNavigate} />
    </main>
  );
}
