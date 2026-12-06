import { LEADERSHIP, SUBTEAMS } from '../data/site';
import { MediaFrame } from './MediaFrame';
import { FooterSection } from './FooterSection';
import type { NavPage } from '../App';

interface TeamPageProps {
  onNavigate: (page: NavPage) => void;
}

export function TeamPage({ onNavigate }: TeamPageProps) {
  return (
    <main>
      <section className="studio-page">
        <div className="container-wide">
          <header className="page-header">
            <h1 className="page-title">The Team</h1>
            <p className="page-lead">
              Bruin Formula Racing is UCLA’s largest engineering student organization—entirely
              student-run across six technical and business subteams.
            </p>
          </header>

          <MediaFrame
            slotPath="/media/team-group.webp"
            alt="Bruin Formula Racing team with Mk. 11"
            aspect="16/9"
            caption="Team roster photo slot — Formula SAE Electric Michigan"
          />

          <div style={{ marginTop: '72px' }}>
            <h2 className="section-heading">Subteams</h2>
            <div className="subteam-list">
              {SUBTEAMS.map((st) => (
                <div key={st.name} className="subteam-row">
                  <span className="subteam-name">{st.name}</span>
                  <p className="subteam-scope">{st.scope}</p>
                  <span className="subteam-slot">{st.leadPlaceholder}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: '72px' }}>
            <h2 className="section-heading">Leadership</h2>
            <div className="roster-grid">
              {LEADERSHIP.map((person) => (
                <article key={person.role}>
                  <MediaFrame
                    src={person.src}
                    slotPath={person.photoSlot}
                    alt={person.role}
                    aspect="3/4"
                  />
                  <h3 className="roster-role">{person.role}</h3>
                  <p className="roster-name">{person.name}</p>
                  <p className="roster-major">{person.majorYear}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <FooterSection onNavigate={onNavigate} />
    </main>
  );
}
