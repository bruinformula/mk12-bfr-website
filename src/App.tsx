import { useCallback, useEffect, useState } from 'react';
import { VideoHero } from './components/VideoHero';
import { ScrollManifesto } from './components/ScrollManifesto';
import { PhotoFlybySection } from './components/PhotoFlybySection';
import { ScrollShowcase } from './components/ScrollShowcase';
import { SystemsViz } from './components/SystemsViz';
import { AboutBand } from './components/AboutBand';
import { CarsPage } from './components/CarsPage';
import { TeamPage } from './components/TeamPage';
import { SponsorsPage } from './components/SponsorsPage';
import { JoinPage } from './components/JoinPage';
import { FooterSection } from './components/FooterSection';
import {
  initSmoothScroll,
  smoothScrollTo,
  syncSmoothScrollPosition,
} from './utils/smoothScroll';

export type NavPage = 'story' | 'cars' | 'team' | 'sponsors' | 'join';

const NAV_ITEMS: Array<{ key: NavPage; label: string }> = [
  { key: 'story', label: 'Story' },
  { key: 'cars', label: 'Cars' },
  { key: 'team', label: 'Team' },
  { key: 'sponsors', label: 'Sponsors' },
  { key: 'join', label: 'Join' },
];

function parseHashPage(): NavPage {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'cars' || hash === 'team' || hash === 'sponsors' || hash === 'join') {
    return hash;
  }
  return 'story';
}

export function App() {
  const [page, setPage] = useState<NavPage>(() => parseHashPage());
  const [headerTheme, setHeaderTheme] = useState<'dark' | 'light' | 'midnight'>(() =>
    parseHashPage() === 'story' ? 'dark' : 'light'
  );
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const cleanup = initSmoothScroll();
    return cleanup;
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setPage(parseHashPage());
      setMenuOpen(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let heroVisible = page === 'story';
    let footerVisible = false;

    const syncTheme = () => {
      if (footerVisible) {
        setHeaderTheme('midnight');
      } else if (heroVisible && page === 'story') {
        setHeaderTheme('dark');
      } else {
        setHeaderTheme('light');
      }
    };

    const heroEl = document.getElementById('hero-section');
    const footerEl = document.getElementById('closing-band');

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target.id === 'hero-section') {
            heroVisible = entry.isIntersecting;
          } else if (entry.target.id === 'closing-band') {
            footerVisible = entry.isIntersecting;
          }
        }
        syncTheme();
      },
      { rootMargin: '0px 0px -92% 0px', threshold: 0 }
    );

    if (heroEl) observer.observe(heroEl);
    if (footerEl) observer.observe(footerEl);
    syncTheme();

    return () => observer.disconnect();
  }, [page]);

  const navigate = useCallback((nextPage: NavPage) => {
    setPage(nextPage);
    setMenuOpen(false);
    const nextHash = `#${nextPage}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    syncSmoothScrollPosition(0);
    window.scrollTo(0, 0);
  }, []);

  const scrollToY = useCallback((y: number) => {
    smoothScrollTo(y);
  }, []);

  const handleExploreClick = useCallback(() => {
    const el = document.getElementById('manifesto-runway');
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToY(top + 8);
  }, [scrollToY]);

  const headerClass =
    headerTheme === 'light'
      ? 'top-nav is-light'
      : headerTheme === 'midnight'
        ? 'top-nav is-midnight'
        : 'top-nav';

  return (
    <>
      <header className={headerClass}>
        <button type="button" className="brand-mark" onClick={() => navigate('story')}>
          <span className="brand-dot" aria-hidden="true" />
          <span>Bruin Formula</span>
        </button>

        <nav className="nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`nav-link ${page === item.key ? 'is-active' : ''}`}
              onClick={() => navigate(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          className="nav-menu-toggle"
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span>{menuOpen ? 'Close' : 'Menu'}</span>
        </button>
      </header>

      {menuOpen ? (
        <div
          className={`mobile-drawer ${headerTheme !== 'light' ? 'is-dark' : ''}`}
          role="dialog"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`mobile-drawer-link ${page === item.key ? 'is-active' : ''}`}
              onClick={() => navigate(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      <div key={page} className="view-transition">
        {page === 'story' && (
          <main>
            <VideoHero onExploreClick={handleExploreClick} />
            <ScrollManifesto />
            <PhotoFlybySection onNavigate={navigate} />
            <ScrollShowcase onScrollToY={scrollToY} />
            <SystemsViz />
            <AboutBand onNavigate={navigate} />
            <FooterSection onNavigate={navigate} />
          </main>
        )}

        {page === 'cars' && <CarsPage onNavigate={navigate} />}
        {page === 'team' && <TeamPage onNavigate={navigate} />}
        {page === 'sponsors' && <SponsorsPage onNavigate={navigate} />}
        {page === 'join' && <JoinPage onNavigate={navigate} />}
      </div>
    </>
  );
}

export default App;
