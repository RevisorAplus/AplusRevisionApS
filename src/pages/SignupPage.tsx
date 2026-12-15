import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ErrorSummary, Field, FlowShell, Honeypot, Nav, SlotPicker, Steps, Summary } from '../components/Ui';
import { icsFor, upcomingDays, wishText } from '../lib/dates';
import {
  ECONOMIC_ADDON_PRICE, EXTRA_EMPLOYEE_PRICE, INCLUDED_EMPLOYEES, NO_PROGRAM, OVER_LIMIT, PROGRAMS, TIERS,
  extraEmployees, kr, quote, tierLabel,
} from '../lib/pricing';
import { submitLead } from '../lib/submit';
import {
  checkCvr, checkEmail, checkEmployees, checkPhone, checkPostcode, clean, required, type Errors,
} from '../lib/validate';

const STEPS = ['Pakke', 'Virksomhed', 'Regnskabsprogram', 'Vilkår', 'Opstartsmøde', 'Velkommen'];

interface Data {
  tier: string;
  cvr: string; company: string; form: string; address: string; zip: string; city: string;
  contact: string; phone: string; email: string; employees: string;
  program: string; economic: boolean;
  accepted: boolean;
  slot: string;
  trap: string;
}

export function SignupPage() {
  const [params] = useSearchParams();
  const initial = TIERS.some((t) => String(t.max) === params.get('bilag')) ? params.get('bilag')! : '60';
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Data>({
    tier: initial, cvr: '', company: '', form: '', address: '', zip: '', city: '', contact: '', phone: '', email: '',
    employees: '', program: '', economic: false, accepted: false, slot: '', trap: '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);
  const days = useMemo(() => upcomingDays(), []);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [step, done]);

  const clearErr = (k: string) => setErrors((e) => Object.fromEntries(Object.entries(e).filter(([key]) => key !== k)));
  const set = <K extends keyof Data>(k: K) => (v: Data[K]) => {
    clearErr(k);
    setD((p) => ({ ...p, [k]: v }));
  };
  const over = d.tier === OVER_LIMIT;
  const emp = /^\d{1,3}$/.test(d.employees.trim()) ? Number(d.employees) : 0;
  const economic = d.program === NO_PROGRAM && d.economic;
  const q = quote(Number(d.tier), emp, economic);
  const rows: Array<[string, number]> = [];
  if (!over) {
    rows.push([`${tierLabel(Number(d.tier))} pr. måned`, q.base]);
    if (step >= 1 && q.payroll) rows.push([`Løn: ${extraEmployees(emp)} ekstra ${extraEmployees(emp) === 1 ? 'ansat' : 'ansatte'}`, q.payroll]);
    if (step >= 2 && economic) rows.push(['e-conomic-bruger', q.economic]);
  }

  const go = (to: number, errs: Errors = {}) => {
    setErrors(errs);
    setFailure('');
    if (!Object.keys(errs).length) setStep(to);
  };

  const next = () => {
    if (step === 0) return go(1);
    if (step === 1) {
      return go(2, clean({
        cvr: checkCvr(d.cvr),
        company: required(d.company, 'Skriv virksomhedens navn.'),
        address: required(d.address, 'Skriv virksomhedens adresse.'),
        zip: checkPostcode(d.zip),
        city: required(d.city, 'Skriv by.'),
        contact: required(d.contact, 'Skriv navnet på kontaktpersonen.'),
        phone: checkPhone(d.phone, true),
        email: checkEmail(d.email),
        employees: checkEmployees(d.employees),
      }));
    }
    if (step === 2) return go(3, clean({ program: d.program ? '' : 'Vælg dit regnskabsprogram.' }));
    if (step === 3) return go(4, clean({ accepted: d.accepted ? '' : 'Du skal acceptere vilkårene for at fortsætte.' }));
  };

  const confirm = async () => {
    if (!d.slot) return setErrors({ slot: 'Vælg en tid til opstartsmødet.' });
    setErrors({});
    setSending(true);
    setFailure('');
    const [iso, time] = d.slot.split(' ');
    const day = days.find((x) => x.iso === iso)!;
    try {
      await submitLead({
        source: 'signup',
        trap: d.trap,
        name: d.contact.trim(),
        email: d.email.trim(),
        phone: d.phone.trim(),
        company: d.company.trim(),
        details: [
          ['Type', 'Tilmelding bogføring'],
          ['CVR', d.cvr.replace(/\s/g, '')],
          ['Virksomhedsform', d.form.trim() || 'Ikke angivet'],
          ['Adresse', `${d.address.trim()}, ${d.zip.trim()} ${d.city.trim()}`],
          ['Antal bilag', tierLabel(Number(d.tier))],
          ['Antal ansatte på løn', `${emp} (${extraEmployees(emp)} ekstra x ${EXTRA_EMPLOYEE_PRICE} kr.)`],
          ['Regnskabsprogram', d.program],
          ['e-conomic-bruger', economic ? `Ja, +${ECONOMIC_ADDON_PRICE} kr./md.` : 'Nej'],
          ['Pris pr. måned ekskl. moms', kr(q.total, 2)],
          ['Pris pr. måned inkl. moms', kr(q.totalInclVat, 2)],
          ['Vilkår accepteret', 'Ja'],
          ['Ønsket tid til opstartsmøde', `${wishText(day, time)} (afventer bekræftelse)`],
        ],
      });
      setDone(true);
      setStep(5);
    } catch (e) {
      setFailure((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 0 && over) return;
    if (step === 4) void confirm();
    else next();
  };

  const chosenDay = d.slot ? days.find((x) => x.iso === d.slot.split(' ')[0]) : undefined;
  const chosenTime = d.slot.split(' ')[1];

  const downloadIcs = () => {
    if (!chosenDay) return;
    const blob = new Blob([icsFor(chosenDay, chosenTime, 'Foreslået opstartsmøde – afventer bekræftelse')], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'opstartsmoede.ics';
    a.click();
  };

  const aside = (
    <>
      <Steps steps={STEPS} current={done ? 6 : step} />
      {!over && <Summary rows={rows} total={q.total} />}
    </>
  );

  if (done) {
    return (
      <FlowShell aside={aside}>
        <h1 ref={heading} tabIndex={-1}>Velkommen som kunde</h1>
        <p className="muted">{d.company} er nu tilmeldt bogføring for {tierLabel(Number(d.tier)).toLowerCase()} pr. måned. Vi har modtaget din tilmelding og bekræfter tiden til opstartsmødet på {d.email}.</p>
        <div className="dl">
          <div className="k">Virksomhed</div><div>{d.company}, CVR {d.cvr.replace(/\s/g, '')}</div>
          <div className="k">Antal bilag</div><div>{tierLabel(Number(d.tier))} pr. måned</div>
          <div className="k">Regnskabsprogram</div><div>{d.program === NO_PROGRAM ? 'Intet regnskabsprogram' : d.program}</div>
          <div className="k">Antal ansatte på løn</div>
          <div>{emp}{extraEmployees(emp) ? ` (${extraEmployees(emp)} ekstra × ${EXTRA_EMPLOYEE_PRICE} kr. = ${kr(q.payroll)}/md. ekskl. moms)` : ` (op til ${INCLUDED_EMPLOYEES} er med i prisen)`}</div>
          {economic && (<><div className="k">Tilvalg</div><div>e-conomic-bruger, +{ECONOMIC_ADDON_PRICE} kr./md. ekskl. moms</div></>)}
          <div className="k">Pris pr. måned</div><div>{kr(q.total)} ekskl. moms, {kr(q.totalInclVat, 2)} inkl. moms</div>
          <div className="k">Fakturering</div><div>Den 1. i måneden for den forrige måned, 8 dages betalingsfrist</div>
          <div className="k">Ønsket tid</div><div>Ønsket tid: {chosenDay && wishText(chosenDay, chosenTime)} – vi bekræfter tiden på mail</div>
        </div>
        <h3 style={{ margin: '28px 0 8px' }}>Næste skridt</h3>
        <ol style={{ margin: 0, paddingLeft: 22 }}>
          {economic && <li style={{ marginBottom: 8 }}><strong>Din e-conomic-bruger.</strong> Vi opretter din e-conomic-bruger og sender dig login på e-mail.</li>}
          <li style={{ marginBottom: 8 }}><strong>Mød din faste kontaktperson.</strong> Til opstartsmødet gennemgår vi bilag, bank og moms.</li>
          <li><strong>Vi overtager bogføringen.</strong> Efter opstartsmødet bogfører vi løbende for dig.</li>
        </ol>
        <div className="row" style={{ marginTop: 24 }}>
          <button type="button" className="btn line" onClick={downloadIcs}>Føj foreslået tid til kalender</button>
          <Link className="btn" to="/">Gå til forsiden</Link>
        </div>
      </FlowShell>
    );
  }

  return (
    <FlowShell aside={aside}>
      <form onSubmit={onSubmit} noValidate>
      <Honeypot value={d.trap} onChange={set('trap')} />
      {step === 0 && (
        <>
          <h1 ref={heading} tabIndex={-1}>Pakke</h1>
          <p className="muted">Vælg, hvor mange bilag du har om måneden.</p>
          <div className="f" style={{ maxWidth: 360 }}>
            <label htmlFor="tier">Antal bilag pr. måned</label>
            <select id="tier" className="in" value={d.tier} onChange={(e) => set('tier')(e.target.value)}>
              {TIERS.map((t) => <option key={t.max} value={t.max}>{tierLabel(t.max)}</option>)}
              <option value={OVER_LIMIT}>Flere end 1.000 bilag</option>
            </select>
          </div>
          <p className="small muted">Købsfakturaer, salgsfakturaer, kvitteringer og kreditnotaer tæller hver som ét bilag. Bankposteringer og lønkørsler tæller ikke.</p>
          {over ? (
            <div className="callout" role="status">Over 1.000 bilag pr. måned aftaler vi prisen sammen med dig. <Link to="/kontakt">Kontakt os</Link>.</div>
          ) : (
            <div className="callout" role="status">Pris: <strong>{kr(q.base)}</strong> pr. måned ekskl. moms. Løn til op til 5 ansatte og årsregnskab er med.</div>
          )}
          <div className="btns">
            <Link to="/priser">Tilbage</Link>
            {over ? <Link className="btn" to="/kontakt">Kontakt os</Link> : <button type="submit" className="btn">Fortsæt</button>}
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <h1 ref={heading} tabIndex={-1}>Virksomhed</h1>
          <p className="muted">Skriv oplysninger om din virksomhed og kontaktperson.</p>
          <ErrorSummary errors={errors} />
          <Field id="cvr" label="CVR-nummer" value={d.cvr} onChange={set('cvr')} error={errors.cvr} inputMode="numeric" max={12} hint="8 cifre." />
          <div className="g2">
            <Field id="company" label="Virksomhedsnavn" value={d.company} onChange={set('company')} error={errors.company} autoComplete="organization" />
            <Field id="form" label="Virksomhedsform" value={d.form} onChange={set('form')} hint="For eksempel ApS, enkeltmandsvirksomhed." />
          </div>
          <Field id="address" label="Adresse" value={d.address} onChange={set('address')} error={errors.address} autoComplete="street-address" />
          <div className="g2">
            <Field id="zip" label="Postnummer" value={d.zip} onChange={set('zip')} error={errors.zip} inputMode="numeric" max={4} autoComplete="postal-code" />
            <Field id="city" label="By" value={d.city} onChange={set('city')} error={errors.city} />
          </div>
          <h3 style={{ margin: '22px 0 10px' }}>Kontaktperson</h3>
          <div className="g2">
            <Field id="contact" label="Navn" value={d.contact} onChange={set('contact')} error={errors.contact} autoComplete="name" />
            <Field id="phone" label="Telefon" type="tel" value={d.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" />
          </div>
          <Field id="email" label="E-mail" type="email" value={d.email} onChange={set('email')} error={errors.email} autoComplete="email" />
          <h3 style={{ margin: '22px 0 10px' }}>Løn</h3>
          <Field id="employees" label="Antal ansatte på løn" short value={d.employees} onChange={set('employees')} error={errors.employees} inputMode="numeric" max={3} />
          <div className="callout" role="status">
            Op til {INCLUDED_EMPLOYEES} ansatte er med i prisen.
            {extraEmployees(emp) > 0 && <> {extraEmployees(emp)} ekstra {extraEmployees(emp) === 1 ? 'ansat' : 'ansatte'} × {EXTRA_EMPLOYEE_PRICE} kr. pr. måned ekskl. moms = {kr(q.payroll)}/md.</>}
          </div>
          <Nav onBack={() => go(0)} nextLabel="Fortsæt" />
        </>
      )}

      {step === 2 && (
        <>
          <h1 ref={heading} tabIndex={-1}>Regnskabsprogram</h1>
          <p className="muted">Vælg det program, du bruger i dag. Vi arbejder direkte i dit system.</p>
          <ErrorSummary errors={errors} />
          <div role="radiogroup" aria-label="Regnskabsprogram">
            {PROGRAMS.map((p) => (
              <div key={p} className={`opt${d.program === p ? ' on' : ''}`}>
                <input type="radio" name="program" id={`p-${p}`} checked={d.program === p} onChange={() => { clearErr('program'); setD((s) => ({ ...s, program: p, economic: p === NO_PROGRAM ? s.economic : false })); }} />
                <label htmlFor={`p-${p}`}>{p}</label>
              </div>
            ))}
          </div>
          {errors.program && <p className="err" role="alert">{errors.program}</p>}
          {d.program === NO_PROGRAM && (
            <div className={`opt${d.economic ? ' on' : ''}`} style={{ marginTop: 22 }}>
              <input type="checkbox" id="economic" checked={d.economic} onChange={(e) => set('economic')(e.target.checked)} />
              <label htmlFor="economic" style={{ flex: 1 }}>
                <strong>Få en e-conomic-bruger med</strong><br />
                <span className="muted small">Vi opretter din e-conomic-bruger, så du ikke skal købe den selv.</span>
              </label>
              <div style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>+{ECONOMIC_ADDON_PRICE} kr./md.<br /><span className="small muted" style={{ fontWeight: 400 }}>ekskl. moms</span></div>
            </div>
          )}
          {economic && <p className="small muted">Vi opretter din e-conomic-bruger og sender dig login, når du er tilmeldt.</p>}
          <Nav onBack={() => go(1)} nextLabel="Fortsæt" />
        </>
      )}

      {step === 3 && (
        <>
          <h1 ref={heading} tabIndex={-1}>Vilkår</h1>
          <p className="muted">Gennemgå din aftale, og accepter vilkårene.</p>
          <table><tbody>
            <tr><td>{tierLabel(Number(d.tier))} pr. måned</td><td className="pr">{kr(q.base, 2)}</td></tr>
            {q.payroll > 0 && <tr><td>Løn: {extraEmployees(emp)} ekstra {extraEmployees(emp) === 1 ? 'ansat' : 'ansatte'} ({emp} ansatte, {INCLUDED_EMPLOYEES} er med) × {EXTRA_EMPLOYEE_PRICE} kr.</td><td className="pr">{kr(q.payroll, 2)}</td></tr>}
            {economic && <tr><td>e-conomic-bruger</td><td className="pr">{kr(q.economic, 2)}</td></tr>}
            <tr><td style={{ fontWeight: 600 }}>I alt pr. måned ekskl. moms</td><td className="pr">{kr(q.total, 2)}</td></tr>
            <tr><td>Moms (25 %)</td><td className="pr">{kr(q.vat, 2)}</td></tr>
            <tr><td style={{ fontWeight: 600 }}>Pris pr. måned inkl. moms</td><td className="pr">{kr(q.totalInclVat, 2)}</td></tr>
          </tbody></table>
          <h3 style={{ margin: '26px 0 6px' }}>Aftalen i korte træk</h3>
          <ul className="plain">
            <li>Du får en faktura den 1. i måneden for den forrige måned, med 8 dages betalingsfrist.</li>
            <li>Har du flere bilag end valgt i en måned, betaler du prisen for næste trin den måned.</li>
            <li>Du kan skifte antal bilag fra næste måned.</li>
            <li>Ingen binding: Du kan opsige til udgangen af måneden. Når vi har lavet dit årsregnskab, er der 6 måneders binding fra den dag, medmindre du allerede har været kunde i over 6 måneder.</li>
            <li>Bilag: købsfakturaer, salgsfakturaer, kvitteringer og kreditnotaer. Bankposteringer og lønkørsler tæller ikke.</li>
          </ul>
          <div className={`opt${d.accepted ? ' on' : ''}`} style={{ marginTop: 18 }}>
            <input type="checkbox" id="accept" checked={d.accepted} onChange={(e) => set('accepted')(e.target.checked)} aria-describedby={errors.accepted ? 'accept-err' : undefined} />
            <label htmlFor="accept">
              Jeg accepterer <Link to="/vilkaar-og-betingelser" target="_blank">vilkår og betingelser</Link> og <Link to="/databehandleraftale" target="_blank">databehandleraftalen</Link>. Du betaler ikke nu. Fakturaen sendes efterfølgende.
            </label>
          </div>
          {errors.accepted && <p className="err" id="accept-err" role="alert">{errors.accepted}</p>}
          <Nav onBack={() => go(2)} nextLabel="Accepter og fortsæt" />
        </>
      )}

      {step === 4 && (
        <>
          <h1 ref={heading} tabIndex={-1}>Ønsket tid til opstartsmøde</h1>
          <p className="muted">Videomøde på 30 minutter, hvor vi gennemgår din bogføring og kommer i gang. Vælg den tid, du ønsker. Vi bekræfter tiden på mail.</p>
          <SlotPicker days={days} selected={d.slot ? [d.slot] : []} onToggle={(k) => set('slot')(k)} single />
          {errors.slot && <p className="err" role="alert">{errors.slot}</p>}
          {chosenDay && <div className="callout" role="status">Ønsket tid: {wishText(chosenDay, chosenTime)} – vi bekræfter tiden på mail</div>}
          {failure && <div className="errbox" role="alert">{failure}</div>}
          <Nav onBack={() => go(3)} nextLabel={sending ? 'Sender...' : 'Bekræft tilmelding'} disabled={sending} />
        </>
      )}
      </form>
    </FlowShell>
  );
}
