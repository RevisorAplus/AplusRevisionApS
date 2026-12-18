import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { marketingActive, statistikActive } from '../lib/consentConfig';
import { applyStoredConsent, commitConsent, readConsent } from '../lib/consent';
import { subscribeCookieSettings } from '../lib/cookieSettings';
import { reloadPage } from '../lib/reload';

function choiceText(stats: boolean, ads: boolean) {
  const tools = [
    stats ? 'Microsoft Clarity til at forbedre siden' : '',
    ads ? 'Google Ads til at måle vores annoncer' : '',
  ].filter(Boolean);
  const extra = tools.length
    ? ` Med dit samtykke bruger vi også ${tools.join(' og ')}.`
    : '';
  return `Vi bruger nødvendige funktioner for at siden virker.${extra} Du kan altid ændre dit valg under Cookieindstillinger nederst på siden.`;
}

export function CookieBanner() {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const statsOn = statistikActive();
  const adsOn = marketingActive();
  const [open, setOpen] = useState(() => readConsent() === null);
  const [custom, setCustom] = useState(false);
  const [statistik, setStatistik] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    applyStoredConsent();
  }, []);

  useEffect(() => subscribeCookieSettings(() => {
    const current = readConsent();
    setStatistik(!!current?.statistik);
    setMarketing(!!current?.marketing);
    setCustom(true);
    setOpen(true);
  }), []);

  useEffect(() => {
    const root = document.documentElement;
    if (!open) {
      root.classList.remove('cookie-open');
      root.style.removeProperty('--cookie-pad');
      return;
    }
    const el = ref.current;
    const apply = () => {
      root.classList.add('cookie-open');
      root.style.setProperty('--cookie-pad', `${el?.offsetHeight ?? 0}px`);
    };
    apply();
    if (!el || typeof ResizeObserver === 'undefined') {
      return () => {
        root.classList.remove('cookie-open');
        root.style.removeProperty('--cookie-pad');
      };
    }
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.classList.remove('cookie-open');
      root.style.removeProperty('--cookie-pad');
    };
  }, [open, custom]);

  if (!open) return null;

  const finish = (next: { statistik: boolean; marketing: boolean }) => {
    const result = commitConsent(next);
    if (result.reload) {
      reloadPage();
      return;
    }
    setOpen(false);
    setCustom(false);
  };

  return (
    <div className="cookiebar" role="dialog" aria-label="Cookies" aria-labelledby={titleId} ref={ref}>
      <div className="wrap">
        <h2 id={titleId}>Cookies</h2>
        <p>{choiceText(statsOn, adsOn)}</p>
        <p><Link to="/privatlivspolitik">Læs privatlivspolitikken</Link></p>
        {custom ? (
          <>
            <div className="cookie-necessary">
              <span>Nødvendige</span>
              <span className="muted">Altid aktiv</span>
            </div>
            {statsOn && (
              <label className="cookie-switch">
                <span>Statistik (Microsoft Clarity)</span>
                <input type="checkbox" role="switch" checked={statistik} onChange={(e) => setStatistik(e.target.checked)} />
              </label>
            )}
            {adsOn && (
              <label className="cookie-switch">
                <span>Marketing (Google Ads)</span>
                <input type="checkbox" role="switch" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
              </label>
            )}
            <div className="cookie-actions single">
              <button type="button" className="btn line" onClick={() => finish({ statistik, marketing })}>Gem valg</button>
            </div>
          </>
        ) : (
          <>
            <div className="cookie-actions">
              <button type="button" className="btn line" onClick={() => finish({ statistik: statsOn, marketing: adsOn })}>Accepter alle</button>
              <button type="button" className="btn line" onClick={() => finish({ statistik: false, marketing: false })}>Afvis alle</button>
            </div>
            <button
              type="button"
              className="lnk"
              onClick={() => {
                setStatistik(false);
                setMarketing(false);
                setCustom(true);
              }}
            >
              Tilpas
            </button>
          </>
        )}
      </div>
    </div>
  );
}
