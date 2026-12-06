import { SPONSOR_TIERS } from '../data/site';
import { MediaFrame } from './MediaFrame';
import type { NavPage } from '../App';

interface AboutBandProps {
  onNavigate: (page: NavPage) => void;
}

export function AboutBand({ onNavigate }: AboutBandProps) {
  const featuredPartners = SPONSOR_TIERS.flatMap((t) => t.partners).slice(0, 6);

  return (
    <section id="about-band" className="studio-section">
      <div className="container-wide">
        <div className="split-grid">
          <div>
            <h2 className="section-heading">Inside the shop.</h2>
            <p className="page-lead">
              Composite layups, CNC machining, high-voltage accumulator testing, and trackside
              telemetry all happen in-house with UCLA students leading every subsystem.
            </p>
            <div className="action-links-row">
              <button
                type="button"
                className="inline-action"
                onClick={() => onNavigate('cars')}
              >
                <span>Inspect Mk. XII &amp; Past Cars</span>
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

              <button
                type="button"
                className="inline-action"
                onClick={() => onNavigate('sponsors')}
              >
                <span>Partners &amp; Sponsors</span>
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
          </div>

          <MediaFrame
            slotPath="/media/boelter-shop.webp"
            alt="Boelter Hall machine shop and composite layup bay"
            aspect="16/9"
            caption="Boelter Hall Racing Shop — UCLA"
          />
        </div>

        <div className="sponsor-tier" style={{ marginTop: '64px', borderBottom: 'none', paddingBottom: 0 }}>
          <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>Supported by industry &amp; UCLA</h3>

          <div className="partner-matrix">
            {featuredPartners.map((partner) => (
              <div key={partner.name} className="partner-cell">
                <span className="sponsor-cell-name">{partner.name}</span>
                <span className="sponsor-cell-slot">{partner.logoSlot}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
