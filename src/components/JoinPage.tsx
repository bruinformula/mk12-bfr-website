import { useState, type FormEvent } from 'react';
import { RECRUITMENT, SUBTEAMS } from '../data/site';
import { FooterSection } from './FooterSection';
import type { NavPage } from '../App';

interface JoinPageProps {
  onNavigate: (page: NavPage) => void;
}

export function JoinPage({ onNavigate }: JoinPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [majorYear, setMajorYear] = useState('');
  const [selectedSubteams, setSelectedSubteams] = useState<string[]>(['Aerodynamics']);
  const [submitted, setSubmitted] = useState(false);

  const toggleSubteam = (subteamName: string) => {
    setSelectedSubteams((prev) =>
      prev.includes(subteamName)
        ? prev.filter((item) => item !== subteamName)
        : [...prev, subteamName]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    // Connect to Google Forms endpoint or Cloudflare Pages Function (/api/interest)
    setSubmitted(true);
  };

  return (
    <main>
      <section className="studio-page">
        <div className="container-wide">
          <header className="page-header">
            <h1 className="page-title">Join the Team</h1>
            <p className="page-lead">{RECRUITMENT.policy}</p>
          </header>

          <div className="join-grid">
            <div>
              <h2 className="section-heading" style={{ fontSize: '1.45rem' }}>
                Annual Build Cycle
              </h2>
              <div className="subteam-list" style={{ marginTop: '20px' }}>
                {RECRUITMENT.timeline.map((item) => (
                  <div
                    key={item.quarter}
                    className="subteam-row"
                    style={{ gridTemplateColumns: '90px 1fr' }}
                  >
                    <span className="subteam-name">{item.quarter}</span>
                    <div>
                      <strong style={{ display: 'block', marginBottom: '4px' }}>
                        {item.phase}
                      </strong>
                      <p className="subteam-scope">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '32px' }}>
                <span className="spec-label">Shop &amp; Contact</span>
                <p className="subteam-scope" style={{ marginTop: '6px' }}>
                  {RECRUITMENT.location}
                  <br />
                  Instagram {RECRUITMENT.instagram} · {RECRUITMENT.email}
                </p>
              </div>
            </div>

            <div>
              <h2 className="section-heading" style={{ fontSize: '1.45rem' }}>
                Interest Form
              </h2>

              {submitted ? (
                <div className="form-confirmation">
                  <strong style={{ display: 'block', marginBottom: '8px' }}>
                    Interest logged for {name}
                  </strong>
                  <p className="subteam-scope" style={{ color: 'var(--ink-dark)' }}>
                    Subteams: {selectedSubteams.join(', ') || 'General'}. Watch {email} for Boelter
                    Hall info session dates, or message {RECRUITMENT.instagram}.
                  </p>
                  <button
                    type="button"
                    className="inline-action"
                    style={{ marginTop: '14px' }}
                    onClick={() => {
                      setSubmitted(false);
                      setName('');
                      setEmail('');
                      setMajorYear('');
                    }}
                  >
                    Submit another response
                  </button>
                </div>
              ) : (
                <form className="join-form" onSubmit={handleSubmit}>
                  <div className="field-group">
                    <label className="field-label" htmlFor="join-name">
                      Full Name
                    </label>
                    <input
                      id="join-name"
                      className="field-input"
                      type="text"
                      required
                      placeholder="Josie Bruin"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="join-email">
                      UCLA Email
                    </label>
                    <input
                      id="join-email"
                      className="field-input"
                      type="email"
                      required
                      placeholder="jbruin@g.ucla.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="join-major">
                      Major &amp; Expected Grad Year
                    </label>
                    <input
                      id="join-major"
                      className="field-input"
                      type="text"
                      placeholder="Mechanical Engineering, 2028"
                      value={majorYear}
                      onChange={(e) => setMajorYear(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <span className="field-label">Subteam Interests</span>
                    <div className="checkbox-grid">
                      {SUBTEAMS.map((st) => (
                        <label key={st.name} className="checkbox-item">
                          <input
                            type="checkbox"
                            checked={selectedSubteams.includes(st.name)}
                            onChange={() => toggleSubteam(st.name)}
                          />
                          <span>{st.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <button type="submit" className="submit-btn">
                    Submit Interest
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      <FooterSection onNavigate={onNavigate} />
    </main>
  );
}
