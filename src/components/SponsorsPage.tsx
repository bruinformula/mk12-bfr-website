import { SPONSOR_TIERS } from '../data/site';
import { FooterSection } from './FooterSection';
import type { NavPage } from '../App';

interface SponsorsPageProps {
  onNavigate: (page: NavPage) => void;
}

export function SponsorsPage({ onNavigate }: SponsorsPageProps) {
  return (
    <main>
      <section className="studio-page">
        <div className="container-wide">
          <header className="page-header">
            <h1 className="page-title">Partners &amp; Sponsors</h1>
            <p className="page-lead">
              Bruin Formula Racing relies on industry partners, machine shops, and UCLA engineering
              funds to turn student CAD into a competitive electric race car.
            </p>

            <div className="action-links-row">
              <a className="inline-action" href="mailto:bfr@bruinracing.org?subject=Sponsorship%20Inquiry">
                <span>Request sponsorship packet — bfr@bruinracing.org</span>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3.5 8h9m0 0L8.5 4M12.5 8l-4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </div>
          </header>

          <div>
            {SPONSOR_TIERS.map((tier) => (
              <section key={tier.tier} className="sponsor-tier">
                <h2 className="section-heading" style={{ fontSize: '1.5rem' }}>
                  {tier.tier}
                </h2>
                <p className="page-lead" style={{ fontSize: '0.96rem' }}>
                  {tier.description}
                </p>

                <div className="partner-matrix">
                  {tier.partners.map((partner) => (
                    <div key={partner.name} className="partner-cell">
                      {partner.src ? (
                        <img src={partner.src} alt={partner.name} style={{ maxHeight: '42px', objectFit: 'contain' }} />
                      ) : (
                        <span className="sponsor-cell-name">{partner.name}</span>
                      )}
                      <span className="sponsor-cell-slot">{partner.logoSlot}</span>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>

      <FooterSection onNavigate={onNavigate} />
    </main>
  );
}
