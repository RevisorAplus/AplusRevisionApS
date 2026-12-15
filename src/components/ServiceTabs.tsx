import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ADVISORY_HOURLY, ANNUAL_ONLY, COMPANY_TYPES, ECONOMIC_ADDON_PRICE, EX_MOMS, EXTRA_EMPLOYEE_PRICE, FEATURED_TIERS,
  INCLUDED_EMPLOYEES, MAX_TIER, NBSP, OVER_LIMIT, SERVICES, TIERS, annualFromPrice, fromPrice, kr, num, tierLabel,
  tierPrice, type ServiceKey,
} from '../lib/pricing';

function IncludedList() {
  return (
    <ul className="tick">
      <li>Bogføring og bankafstemning</li>
      <li>Moms opgjort og indberettet</li>
      <li>Løn til op til {INCLUDED_EMPLOYEES} ansatte, derefter {kr(EXTRA_EMPLOYEE_PRICE)} pr.{NBSP}ansat pr.{NBSP}md.</li>
      <li>Årsregnskab ved årets udgang</li>
    </ul>
  );
}

function Price({ amount, unit }: { amount: number; unit: string }) {
  return (
    <div className="pr">
      <p className="k">Pr.{NBSP}måned</p>
      <div className="v">{kr(amount)}<small>{unit}</small></div>
      <p className="u">{EX_MOMS}</p>
    </div>
  );
}

function FullCard({ max, band, fav, desc }: { max: number; band: string; fav?: boolean; desc: string }) {
  return (
    <div className={`pc${fav ? ' fav' : ''}`} data-testid={`card-${max}`}>
      <div className="band">{band}</div>
      <h4>{tierLabel(max)}</h4>
      <p className="d">{desc}</p>
      <Price amount={tierPrice(max)} unit="/md." />
      <IncludedList />
      <div className="cta">
        <Link className={`btn${fav ? '' : ' line'}`} to={`/tilmelding?ydelse=komplet&bilag=${max}`}>Vælg {num(max)} bilag</Link>
      </div>
    </div>
  );
}

export function TierPickCard() {
  const [sel, setSel] = useState<string>(String(FEATURED_TIERS.selector));
  const id = useId();
  const over = sel === OVER_LIMIT;
  const max = Number(sel);
  return (
    <div className="pc" id="pick" data-testid="card-pick">
      <div className="band">Til flere bilag</div>
      <h4>{over ? `Flere end ${num(MAX_TIER)} bilag` : tierLabel(max)}</h4>
      <p className="d">
        <label htmlFor={id}>Antal bilag pr. måned</label>
        <select id={id} className="in" value={sel} onChange={(e) => setSel(e.target.value)}>
          {TIERS.map((t) => <option key={t.max} value={t.max}>{tierLabel(t.max)}</option>)}
          <option value={OVER_LIMIT}>Flere end {num(MAX_TIER)} bilag</option>
        </select>
      </p>
      {over ? (
        <div className="pr">
          <p className="k">Pris</p>
          <div className="v">Kontakt os</div>
          <p className="u">Vi aftaler prisen sammen med dig.</p>
        </div>
      ) : (
        <Price amount={tierPrice(max)} unit="/md." />
      )}
      <IncludedList />
      <div className="cta">
        {over ? (
          <Link className="btn line" to="/kontakt">Kontakt os</Link>
        ) : (
          <Link className="btn line" to={`/tilmelding?ydelse=komplet&bilag=${max}`}>Vælg {num(max)} bilag</Link>
        )}
      </div>
    </div>
  );
}

function AnnualCard({ type, desc }: { type: keyof typeof ANNUAL_ONLY; desc: string }) {
  const a = ANNUAL_ONLY[type];
  return (
    <div className="pc" data-testid={`card-${type}`}>
      <div className="band">{SERVICES.aarsregnskab.label}</div>
      <h4>{a.shortLabel}</h4>
      <p className="d">{desc}</p>
      <div className="pr">
        <p className="k">Fast pris</p>
        <div className="v">{kr(a.price)}</div>
        <p className="u">{EX_MOMS} pr.{NBSP}årsregnskab</p>
      </div>
      <ul className="tick">
        <li>Udarbejdet af os</li>
        <li>Klar til indsendelse</li>
        <li>Faktureres bagefter, 8{NBSP}dages betalingsfrist</li>
      </ul>
      <div className="cta">
        <Link className="btn line" to={`/tilmelding?ydelse=aarsregnskab&type=${type}`}>Bestil årsregnskab</Link>
      </div>
    </div>
  );
}

const DESC: Record<keyof typeof ANNUAL_ONLY, string> = {
  enkeltmand: 'Årsregnskab for din enkeltmandsvirksomhed.',
  aps: 'Årsregnskab for dit selskab.',
  holding: 'Årsregnskab for dit holdingselskab.',
};

const TABS: Array<{ key: ServiceKey; sub: () => string }> = [
  { key: 'komplet', sub: () => `Fra ${kr(fromPrice())} pr.${NBSP}måned` },
  { key: 'aarsregnskab', sub: () => `Fra ${kr(annualFromPrice())} pr.${NBSP}årsregnskab` },
];

export function ServiceTabs({ heading = 'Ydelser og priser', headingLevel = 2 }: { heading?: string; headingLevel?: 2 | 3 }) {
  const [params] = useSearchParams();
  const [active, setActive] = useState<ServiceKey>(params.get('fane') === 'aarsregnskab' ? 'aarsregnskab' : 'komplet');
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const base = useId();
  const H = headingLevel === 2 ? 'h2' : 'h3';

  const onKey = (e: KeyboardEvent, i: number) => {
    let n = i;
    if (e.key === 'ArrowRight') n = (i + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = TABS.length - 1;
    else return;
    e.preventDefault();
    setActive(TABS[n].key);
    refs.current[n]?.focus();
  };

  return (
    <div className="tabs-wrap">
      <H>{heading}</H>
      <p className="muted pc-lead">
        Vælg {SERVICES.komplet.label}, hvor vi tager os af det hele, eller kun {SERVICES.aarsregnskab.label}. Alle priser er {EX_MOMS}.
      </p>
      <div className="tabs" role="tablist" aria-label="Ydelser">
        {TABS.map((t, i) => (
          <button
            key={t.key}
            ref={(el) => { refs.current[i] = el; }}
            role="tab"
            type="button"
            id={`${base}-tab-${t.key}`}
            aria-selected={active === t.key}
            aria-controls={`${base}-panel-${t.key}`}
            tabIndex={active === t.key ? 0 : -1}
            className={`tab${active === t.key ? ' on' : ''}`}
            onClick={() => setActive(t.key)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <span className="t">{SERVICES[t.key].label}</span>
            <span className="s">{t.sub()}</span>
          </button>
        ))}
      </div>
      {TABS.map((t) => (
        <div
          key={t.key}
          role="tabpanel"
          id={`${base}-panel-${t.key}`}
          aria-labelledby={`${base}-tab-${t.key}`}
          className="panel"
          hidden={active !== t.key}
        >
          {t.key === 'komplet' ? (
            <div className="grp">
              <div className="grp-h"><p>Vi tager os af det hele til én fast pris pr.{NBSP}måned.</p></div>
              <div className="pcards">
                <FullCard max={FEATURED_TIERS.small} band="Mindste pakke" desc="Til få bilag om måneden." />
                <FullCard max={FEATURED_TIERS.popular} band="Mest populære" fav desc="Til en virksomhed med jævn drift." />
                <TierPickCard />
              </div>
            </div>
          ) : (
            <div className="grp">
              <div className="grp-h"><p>Én fast pris pr.{NBSP}årsregnskab, efter virksomhedstype.</p></div>
              <div className="pcards">
                {COMPANY_TYPES.map((k) => <AnnualCard key={k} type={k} desc={DESC[k]} />)}
              </div>
            </div>
          )}
        </div>
      ))}
      <div className="pc-foot">
        <div>
          <p>Rådgivning faktureres særskilt: {kr(ADVISORY_HOURLY)} pr.{NBSP}time {EX_MOMS}. <Link to="/raadgivning/book">Book en tid</Link></p>
          <p className="small">Har du intet regnskabsprogram, opretter vi en <span className="nw">e-conomic</span>-bruger til {kr(ECONOMIC_ADDON_PRICE)} pr.{NBSP}md. {EX_MOMS}.</p>
        </div>
        <p><Link to="/ydelser">Se alle ydelser</Link></p>
      </div>
    </div>
  );
}
