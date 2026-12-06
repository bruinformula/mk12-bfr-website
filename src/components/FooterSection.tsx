import type { NavPage } from '../App';

interface FooterSectionProps {
  onNavigate: (page: NavPage) => void;
}

export function FooterSection({ onNavigate }: FooterSectionProps) {
  return (
    <footer id="closing-band" className="closing-band">
      <div className="closing-grid">
        <div>
          <h2 className="closing-heading">Build with us.</h2>
          <p className="closing-copy">
            Open to all UCLA undergraduates—no prior motorsport experience or dues required. Meet
            us at the Boelter Hall racing shop or partner with Mk. XII.
          </p>
        </div>

        <div className="closing-actions">
          <button type="button" className="action-row" onClick={() => onNavigate('join')}>
            <span>Join Bruin Formula</span>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path
                d="M3.75 9h10.5m0 0L9.75 4.5M14.25 9l-4.5 4.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <button type="button" className="action-row" onClick={() => onNavigate('cars')}>
            <span>Inspect Mk. XII &amp; Past Cars</span>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path
                d="M3.75 9h10.5m0 0L9.75 4.5M14.25 9l-4.5 4.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <a className="action-row" href="mailto:bfr@bruinracing.org">
            <span>Sponsor — bfr@bruinracing.org</span>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path
                d="M3.75 9h10.5m0 0L9.75 4.5M14.25 9l-4.5 4.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
        </div>
      </div>

      <div className="closing-meta">
        <span>Bruin Formula Racing — UCLA Samueli School of Engineering</span>
        <span>@bruinformula · Boelter Hall</span>
      </div>
    </footer>
  );
}
