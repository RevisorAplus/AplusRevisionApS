import { useEffect, useState } from 'react';
import { useOrphanGuard } from '../useOrphanGuard';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useLanguage } from '../useLanguage';
import { openCookieSettings } from '../lib/cookieSettings';
import { CookieBanner } from './CookieBanner';
import { PageTracker } from './PageTracker';
import { Seo } from './Seo';
import { EnglishPage } from '../pages/EnglishPage';

const NAV = [
  ['/', 'Forside'],
  ['/ydelser', 'Ydelser'],
  ['/priser', 'Priser'],
  ['/skat-frister', 'SKAT Frister'],
  ['/om-os', 'Om os'],
  ['/kontakt', 'Kontakt'],
] as const;

export const ADDRESS = 'Lyngbyvej 83A, 2100 København Ø';

function Header() {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  return (
    <header className="hd">
      <div className="wrap">
        <Link to="/">
          <img className="logo" src="/img/logo.png" alt="A+ Revision" />
        </Link>
        <nav className={`nav${open ? ' open' : ''}`} aria-label="Hovedmenu">
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={to} end className={({ isActive }) => (isActive ? 'on' : '')}>
              {label}
            </NavLink>
          ))}
          <div className="menu-extra">
            <Link className="btn" to="/tilmelding">Bliv kunde</Link>
            <span className="lang">
              <button className={language === 'da' ? 'on' : ''} onClick={() => setLanguage('da')} aria-label="Dansk">DA</button>
              {' | '}
              <button className={language === 'en' ? 'on' : ''} onClick={() => setLanguage('en')} aria-label="English">EN</button>
            </span>
          </div>
        </nav>
        <div className="right">
          <span className="lang">
            <button className={language === 'da' ? 'on' : ''} onClick={() => setLanguage('da')} aria-label="Dansk">DA</button>
            {' | '}
            <button className={language === 'en' ? 'on' : ''} onClick={() => setLanguage('en')} aria-label="English">EN</button>
          </span>
          <Link className="btn sm" to="/tilmelding">Bliv kunde</Link>
          <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><span className="bars" /></button>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="ft">
      <div className="wrap">
        <div>
          <img className="fl" src="/img/logo.png" alt="A+ Revision" />
          <p>A+ Revision ApS</p>
          <p>{ADDRESS}</p>
          <p>CVR 46292170</p>
        </div>
        <div>
          <h4>Ydelser</h4>
          <Link to="/bogforing">Løbende bogføring</Link>
          <Link to="/aarsregnskab">Årsregnskab</Link>
          <Link to="/moms">Moms</Link>
          <Link to="/loen">Løn</Link>
          <Link to="/raadgivning">Rådgivning</Link>
        </div>
        <div>
          <h4>Virksomhed</h4>
          <Link to="/om-os">Om os</Link>
          <Link to="/priser">Priser</Link>
          <Link to="/skat-frister">SKAT Frister</Link>
          <Link to="/kontakt">Kontakt</Link>
          <Link to="/vilkaar-og-betingelser">Vilkår og betingelser</Link>
          <Link to="/databehandleraftale">Databehandleraftale</Link>
          <Link to="/privatlivspolitik">Privatlivspolitik</Link>
          <button type="button" className="ftlink" onClick={openCookieSettings}>Cookieindstillinger</button>
        </div>
        <div>
          <h4>Kontakt</h4>
          <a href="tel:+4550295159">+45 50 29 51 59</a>
          <a href="mailto:revisor@aplusrevision.dk">revisor@aplusrevision.dk</a>
          <p>Man–fre 09:00–16:00</p>
        </div>
        <div className="bot">© 2026 A+ Revision ApS. Alle rettigheder forbeholdes.</div>
      </div>
    </footer>
  );
}

function TestBanner() {
  if (import.meta.env.VITE_LEAD_DRY_RUN !== '1' && import.meta.env.VITE_LEAD_TEST_MODE !== '1') return null;
  return <div className="testbanner" role="note">Testtilstand: der sendes ingen tilmelding</div>;
}

export function Layout() {
  useOrphanGuard();
  const { language } = useLanguage();
  return (
    <>
      <Seo />
      <TestBanner />
      <Header />
      <main>{language === 'en' ? <EnglishPage /> : <Outlet />}</main>
      <Footer />
      <PageTracker />
      <CookieBanner />
    </>
  );
}

const FLOW_LABELS: Record<string, string> = {
  '/tilmelding': 'Tilmelding',
  '/raadgivning/book': 'Book rådgivning',
};

export function FlowLayout() {
  useOrphanGuard();
  const { pathname } = useLocation();
  const label = FLOW_LABELS[pathname.replace(/\/$/, '')] ?? 'Tilmelding';
  return (
    <>
      <Seo />
      <TestBanner />
      <header className="hd">
        <div className="wrap">
          <Link to="/">
            <img className="logo" src="/img/logo.png" alt="A+ Revision" />
          </Link>
          <div className="right"><span>{label}</span></div>
        </div>
      </header>
      <main><Outlet /></main>
      <div className="wrap small muted flowfoot">
        <span>A+ Revision ApS</span>
        <a href="tel:+4550295159">Telefon +45 50 29 51 59</a>
        <a href="mailto:revisor@aplusrevision.dk">revisor@aplusrevision.dk</a>
        <Link to="/privatlivspolitik">Privatlivspolitik</Link>
        <button type="button" className="ftlink" onClick={openCookieSettings}>Cookieindstillinger</button>
      </div>
      <PageTracker />
      <CookieBanner />
    </>
  );
}
