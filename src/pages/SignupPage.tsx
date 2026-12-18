import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ErrorSummary, Field, FlowShell, Honeypot, SlotPicker, Steps } from '../components/Ui';
import { icsFor, slotText, upcomingDays, wishText } from '../lib/dates';
import {
  ANNUAL_ONLY, COMPANY_TYPES, ECONOMIC_ADDON_PRICE, EX_MOMS, EXTRA_EMPLOYEE_PRICE, INCLUDED_EMPLOYEES, MAX_TIER, NBSP,
  NO_PROGRAM, OVER_LIMIT, PROGRAMS, SERVICES, TIERS, VAT_RATE, extraEmployees, kr, num, tierLabel, type CompanyType,
  type ServiceKey,
} from '../lib/pricing';
import { buildDetails, buildLeadData, quoteFor } from '../lib/signupPayload';
import { isTestMode, submitLead } from '../lib/submit';
import { trackSignupStep, trackSubmit } from '../lib/track';
import type { Errors } from '../lib/validate';
import { initialState, reducer } from '../signup/reducer';
import { MAX_COMPANIES, hasAarsregnskab, hasKomplet, isOver, type CompanyState } from '../signup/types';
import { STEP_LABELS, flowFor, stepsFor, validateStep, type StepKey } from '../signup/validation';

const MIN_FILL_MS = 10_000;
const longType = (t: CompanyType) => ANNUAL_ONLY[t].shortLabel;
const nameOf = (c: CompanyState, i: number) => c.name.trim() || `Virksomhed ${i + 1}`;

function sub(c: CompanyState) {
  return c.service === 'komplet'
    ? `${SERVICES.komplet.label}, ${isOver(c) ? `flere end ${num(MAX_TIER)} bilag` : tierLabel(Number(c.tier)).toLowerCase()}`
    : `${SERVICES.aarsregnskab.label}, ${longType(c.type).toLowerCase() === 'aps' ? 'ApS' : longType(c.type)}`;
}

function SummaryBox({ companies }: { companies: CompanyState[] }) {
  const q = quoteFor({ companies });
  const monthly = q.lines.filter((l) => l.service === 'komplet');
  const once = q.lines.filter((l) => l.service === 'aarsregnskab');
  return (
    <div className="box" style={{ padding: 18 }}>
      <h3 style={{ marginBottom: 8 }}>Dit valg</h3>
      {monthly.length > 0 && (
        <>
          <h4>Pr. måned</h4>
          <table className="sum"><tbody>
            {monthly.map((l) => {
              const c = companies[l.index];
              return (
                <tr key={c.id}>
                  <td>{nameOf(c, l.index)}<small>{sub(c)}</small>
                    {l.payroll > 0 && <small>Løn: {extraEmployees(Number(c.employees))} ekstra {extraEmployees(Number(c.employees)) === 1 ? 'ansat' : 'ansatte'}</small>}
                    {l.economic > 0 && <small><span className="nw">e-conomic</span>-bruger</small>}
                  </td>
                  <td className="pr">{l.contactOnly ? 'Kontakt os' : kr(l.monthly)}</td>
                </tr>
              );
            })}
            <tr className="tot"><td>I alt pr. måned</td><td className="pr">{q.hasContactOnly ? 'Kontakt os' : kr(q.monthlyTotal)}</td></tr>
          </tbody></table>
        </>
      )}
      {once.length > 0 && (
        <>
          <h4>Engangsbeløb</h4>
          <table className="sum"><tbody>
            {once.map((l) => {
              const c = companies[l.index];
              return <tr key={c.id}><td>{nameOf(c, l.index)}<small>{sub(c)}</small></td><td className="pr">{kr(l.oneTime)}</td></tr>;
            })}
            <tr className="tot"><td>I alt engangsbeløb</td><td className="pr">{kr(q.oneTimeTotal)}</td></tr>
          </tbody></table>
        </>
      )}
      <p className="small muted" style={{ margin: '8px 0 0' }}>Alle priser {EX_MOMS}.</p>
    </div>
  );
}

function TotalLine({ companies }: { companies: CompanyState[] }) {
  const q = quoteFor({ companies });
  if (q.hasContactOnly) return null;
  const parts: JSX.Element[] = [];
  if (q.monthlyTotal > 0) parts.push(<span key="m"><strong>{kr(q.monthlyTotal)}</strong> pr.{NBSP}måned</span>);
  if (q.oneTimeTotal > 0) parts.push(<span key="o"><strong>{kr(q.oneTimeTotal)}</strong> i engangsbeløb for årsregnskab</span>);
  if (!parts.length) return null;
  return (
    <div className="callout" role="status">
      I alt {parts.length === 2 ? <>{parts[0]} og {parts[1]}</> : parts[0]}, {EX_MOMS}.
    </div>
  );
}

export function SignupPage() {
  const [params] = useSearchParams();
  const [state, dispatch] = useReducer(reducer, params, initialState);
  const prefill = useRef(`${state.companies[0].service}:${state.companies[0].service === 'komplet' ? state.companies[0].tier : state.companies[0].type}`);
  const [stepKey, setStepKey] = useState<StepKey>('ydelser');
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);
  const days = useMemo(() => upcomingDays(), []);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  const startedAt = useRef(Date.now());
  const shownStep = useRef<{ step: StepKey; flow: string } | null>(null);

  const steps = stepsFor(state);
  const idx = steps.indexOf(stepKey);
  const flow = flowFor(state);
  const done = stepKey === 'velkommen';
  const isLast = steps[idx + 1] === 'velkommen';
  const komplet = hasKomplet(state.companies);
  const q = quoteFor(state);

  useEffect(() => {
    if (stepKey === 'velkommen') return;
    const stepIndex = steps.indexOf(stepKey);
    if (stepIndex < 0) return;
    const previous = shownStep.current;
    if (previous?.step === stepKey && (previous.flow === flow || stepKey !== 'ydelser')) return;
    shownStep.current = { step: stepKey, flow };
    trackSignupStep({ step: stepKey, stepIndex, flow });
  }, [stepKey, steps, flow]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [stepKey]);

  const clearErr = (...ids: string[]) => setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !ids.includes(k))));
  const upd = (i: number, patch: Partial<CompanyState>) => {
    dispatch({ type: 'company', id: state.companies[i].id, patch });
    clearErr(...Object.keys(patch).map((k) => `co-${i}-${k}`));
  };
  const fail = (errs: Errors) => {
    setErrors(errs);
    const firstId = Object.keys(errs)[0];
    if (firstId) requestAnimationFrame(() => document.getElementById(firstId)?.focus());
  };

  const [slot] = [state.slot];
  const [iso, time] = slot ? slot.split(' ') : ['', ''];
  const chosenDay = days.find((d) => d.iso === iso);

  const send = async () => {
    setSending(true);
    setFailure('');
    try {
      const meeting = komplet && chosenDay ? { wish: `${chosenDay.iso} ${time}`, wishText: slotText(chosenDay, time) } : undefined;
      const leadData = buildLeadData(state, { now: new Date(), test: isTestMode(), prefill: prefill.current, meeting, flags: { honeypot: !!state.trap, tooFast: Date.now() - startedAt.current < MIN_FILL_MS } });
      await submitLead({
        source: 'signup',
        name: leadData.contact.name,
        email: leadData.contact.email,
        phone: leadData.contact.phone,
        company: leadData.companies.map((c) => c.name).join(' + '),
        details: buildDetails(leadData),
        leadData,
        trap: state.trap,
      });
      if (!state.trap) trackSubmit('signup');
      setStepKey('velkommen');
    } catch (e) {
      setFailure((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (done) return;
    if (stepKey === 'ydelser' && q.hasContactOnly) return;
    const errs = validateStep(stepKey, state);
    if (Object.keys(errs).length) return fail(errs);
    setErrors({});
    if (isLast) void send();
    else setStepKey(steps[idx + 1]);
  };

  const back = () => {
    setErrors({});
    setFailure('');
    setStepKey(steps[idx - 1]);
  };

  const downloadIcs = () => {
    if (!chosenDay) return;
    const blob = new Blob([icsFor(chosenDay, time, 'Foreslået opstartsmøde. Tiden afventer bekræftelse.')], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'opstartsmoede.ics';
    a.click();
  };

  const aside = (
    <>
      <Steps steps={steps.map((s) => STEP_LABELS[s])} current={done ? steps.length : idx} />
      <SummaryBox companies={state.companies} />
    </>
  );

  const H1 = ({ children }: { children: string }) => <h1 ref={heading} tabIndex={-1}>{children}</h1>;

  if (done) {
    const names = state.companies.map((c, i) => nameOf(c, i)).join(' og ');
    const email = state.contact.email;
    return (
      <FlowShell aside={aside}>
        <div data-clarity-mask="true">
        <H1>Velkommen som kunde</H1>
        <p className="muted">
          {names} er nu tilmeldt. Vi har modtaget din tilmelding og {komplet ? `bekræfter tiden til opstartsmødet på ${email}` : `sender en bekræftelse til ${email}`}.
        </p>
        <div className="dl">
          {state.companies.map((c, i) => {
            const l = q.lines[i];
            return (
              <div key={c.id} style={{ display: 'contents' }}>
                <div className="k">{nameOf(c, i)}</div>
                <div>
                  {sub(c)}. {c.service === 'komplet' ? `${kr(l.monthly)} pr.${NBSP}måned ${EX_MOMS}` : `${kr(l.oneTime)} i engangsbeløb ${EX_MOMS}`}
                  <br /><span className="muted small">CVR {c.cvr.replace(/\s/g, '')}</span>
                </div>
              </div>
            );
          })}
          <div className="k">Fakturering</div>
          <div>{komplet ? `Månedsprisen den 1. i måneden for den forrige måned, 8${NBSP}dages betalingsfrist. ` : ''}{hasAarsregnskab(state.companies) ? `Årsregnskab faktureres bagefter, 8${NBSP}dages betalingsfrist.` : ''}</div>
          {komplet && chosenDay && (<><div className="k">Ønsket tid</div><div>{wishText(chosenDay, time)}. Vi bekræfter tiden på mail.</div></>)}
        </div>
        <h3 style={{ margin: '28px 0 8px' }}>Næste skridt</h3>
        <ol className="donelist">
          <li><strong>Du får en mail med link til din kundeside.</strong> Linket kommer i en separat mail, når din kundeside er klar.</li>
          {state.companies.some((c) => c.economic && c.program === NO_PROGRAM) && <li>Vi opretter din <span className="nw">e-conomic</span>-bruger og sender dig login på e-mail.</li>}
          {komplet && <li><strong>Mød din faste kontaktperson.</strong> Til opstartsmødet gennemgår vi bilag, bank og moms.</li>}
          {komplet && <li><strong>Vi overtager bogføringen.</strong> Efter opstartsmødet bogfører vi løbende for dig.</li>}
          {komplet
            ? state.companies.map((c, i) => c.service === 'aarsregnskab' && <li key={c.id}><strong>For {nameOf(c, i)} udarbejder vi årsregnskabet</strong>, når vi har modtaget materialet.</li>)
            : <li><strong>Vi udarbejder årsregnskabet.</strong> Vi kontakter dig, når vi har modtaget materialet.</li>}
        </ol>
        <div className="row" style={{ marginTop: 24 }}>
          {komplet && chosenDay && <button type="button" className="btn line" onClick={downloadIcs}>Føj foreslået tid til kalender</button>}
          <Link className="btn" to="/">Gå til forsiden</Link>
        </div>
        </div>
      </FlowShell>
    );
  }

  const Nav = ({ label, disabled }: { label: string; disabled?: boolean }) => (
    <div className="btns">
      {idx > 0 ? <a href="#tilbage" onClick={(e) => { e.preventDefault(); back(); }}>Tilbage</a> : <Link to="/priser">Tilbage</Link>}
      <button type="submit" className="btn" disabled={disabled || sending}>{sending ? 'Sender...' : label}</button>
    </div>
  );

  return (
    <FlowShell aside={aside}>
      <form onSubmit={onSubmit} noValidate data-clarity-mask="true">
        <Honeypot value={state.trap} onChange={(v) => dispatch({ type: 'trap', value: v })} />

        {stepKey === 'ydelser' && (
          <>
            <H1>Ydelser</H1>
            <p className="muted">Vælg ydelse for hver virksomhed. Har du flere virksomheder, for eksempel et driftsselskab og et holdingselskab, tilføjer du dem her.</p>
            <ErrorSummary errors={errors} />
            {state.companies.map((c, i) => {
              const l = q.lines[i];
              return (
                <div className="co" key={c.id}>
                  <div className="co-h">
                    <h3>Virksomhed {i + 1}</h3>
                    {i > 0 && <button type="button" className="lnk" onClick={() => dispatch({ type: 'remove', id: c.id })}>Fjern</button>}
                  </div>
                  <Field id={`co-${i}-name`} label="Virksomhedens navn" required value={c.name} onChange={(v) => upd(i, { name: v })} error={errors[`co-${i}-name`]} autoComplete="organization" />
                  <div className="co-g">
                    <fieldset className="fs">
                      <legend>Ydelse</legend>
                      <div className="seg" role="radiogroup">
                        {(['komplet', 'aarsregnskab'] as ServiceKey[]).map((s) => (
                          <label key={s} className={c.service === s ? 'on' : ''}>
                            <input type="radio" name={`service-${c.id}`} id={`co-${i}-service-${s}`} checked={c.service === s} onChange={() => upd(i, { service: s })} />
                            {SERVICES[s].label}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    {c.service === 'komplet' ? (
                      <div className="f">
                        <label htmlFor={`co-${i}-tier`}>Antal bilag pr. måned</label>
                        <select id={`co-${i}-tier`} className={`in${errors[`co-${i}-tier`] ? ' bad' : ''}`} value={c.tier} onChange={(e) => upd(i, { tier: e.target.value })}>
                          {TIERS.map((t) => <option key={t.max} value={t.max}>{tierLabel(t.max)}</option>)}
                          <option value={OVER_LIMIT}>Flere end {num(MAX_TIER)} bilag</option>
                        </select>
                      </div>
                    ) : (
                      <div className="f">
                        <label htmlFor={`co-${i}-type`}>Virksomhedstype</label>
                        <select id={`co-${i}-type`} className="in" value={c.type} onChange={(e) => upd(i, { type: e.target.value as CompanyType })}>
                          {COMPANY_TYPES.map((k) => <option key={k} value={k}>{ANNUAL_ONLY[k].shortLabel}</option>)}
                        </select>
                      </div>
                    )}
                  </div>
                  {errors[`co-${i}-tier`] && <p className="err" role="alert">{errors[`co-${i}-tier`]} <Link to="/kontakt">Kontakt os</Link></p>}
                  <div className="co-p">
                    <p>{c.service === 'komplet' ? `Bogføring, moms, løn til op til ${INCLUDED_EMPLOYEES} ansatte og årsregnskab er med.` : `Fast pris. Faktureres bagefter, 8${NBSP}dages betalingsfrist.`}</p>
                    <strong>{l.contactOnly ? 'Kontakt os' : c.service === 'komplet' ? `${kr(l.base)} pr.${NBSP}måned` : `${kr(l.oneTime)} én gang`}</strong>
                  </div>
                  {l.contactOnly && <p className="small" style={{ margin: '8px 0 0' }}>Over {num(MAX_TIER)} bilag aftaler vi prisen sammen med dig. <Link to="/kontakt">Kontakt os</Link></p>}
                </div>
              );
            })}
            <button type="button" className="btn line add" disabled={state.companies.length >= MAX_COMPANIES} onClick={() => dispatch({ type: 'add' })}>Tilføj virksomhed</button>
            <TotalLine companies={state.companies} />
            <Nav label="Fortsæt" disabled={q.hasContactOnly} />
          </>
        )}

        {stepKey === 'virksomheder' && (
          <>
            <H1>Virksomheder</H1>
            <p className="muted">Skriv oplysninger om hver virksomhed og om kontaktpersonen.</p>
            <ErrorSummary errors={errors} />
            {state.companies.map((c, i) => {
              const id = `co-${i}`;
              return (
                <div className="co" key={c.id}>
                  <div className="co-h"><h3>{nameOf(c, i)}</h3><span className="muted small">{sub(c)}</span></div>
                  <div className="co-g">
                    <Field id={`${id}-cvr`} label="CVR-nummer" required value={c.cvr} onChange={(v) => upd(i, { cvr: v })} error={errors[`${id}-cvr`]} inputMode="numeric" max={12} hint="8 cifre." />
                    <Field id={`${id}-form`} label="Virksomhedsform" value={c.form} onChange={(v) => upd(i, { form: v })} hint="For eksempel ApS, enkeltmandsvirksomhed." />
                    <div className="wide"><Field id={`${id}-address`} label="Adresse" required value={c.address} onChange={(v) => upd(i, { address: v })} error={errors[`${id}-address`]} autoComplete="street-address" /></div>
                    <Field id={`${id}-zip`} label="Postnummer" required value={c.zip} onChange={(v) => upd(i, { zip: v })} error={errors[`${id}-zip`]} inputMode="numeric" max={4} autoComplete="postal-code" />
                    <Field id={`${id}-city`} label="By" required value={c.city} onChange={(v) => upd(i, { city: v })} error={errors[`${id}-city`]} />
                    {c.service === 'komplet' ? (
                      <Field id={`${id}-employees`} label="Antal ansatte på løn" required value={c.employees} onChange={(v) => upd(i, { employees: v })} error={errors[`${id}-employees`]} inputMode="numeric" max={3} hint={`Op til ${INCLUDED_EMPLOYEES} ansatte er med i prisen. Hver ekstra ansat koster ${kr(EXTRA_EMPLOYEE_PRICE)} pr.${NBSP}måned ${EX_MOMS}.`} />
                    ) : (
                      <>
                        <Field id={`${id}-fiscal`} label="Regnskabsår" required value={c.fiscal} onChange={(v) => upd(i, { fiscal: v })} error={errors[`${id}-fiscal`]} hint="Skriv et årstal, for eksempel 2025, eller en periode, for eksempel 01-07-2025 – 30-06-2026." />
                        <fieldset className="fs">
                          <legend>Eksisterende kunde *</legend>
                          {(['Ja', 'Nej'] as const).map((o, k) => (
                            <label key={o} className="inl">
                              <input type="radio" id={k === 0 ? `${id}-existing` : undefined} name={`existing-${c.id}`} checked={c.existing === o} onChange={() => upd(i, { existing: o })} /> {o}
                            </label>
                          ))}
                          {errors[`${id}-existing`] && <p className="err" role="alert">{errors[`${id}-existing`]}</p>}
                        </fieldset>
                      </>
                    )}
                  </div>
                  {komplet && c.service === 'komplet' && extraEmployees(/^\d{1,3}$/.test(c.employees) ? Number(c.employees) : 0) > 0 && (
                    <div className="callout" role="status">
                      {extraEmployees(Number(c.employees))} ekstra {extraEmployees(Number(c.employees)) === 1 ? 'ansat' : 'ansatte'} × {kr(EXTRA_EMPLOYEE_PRICE)} pr.{NBSP}måned {EX_MOMS} = {kr(extraEmployees(Number(c.employees)) * EXTRA_EMPLOYEE_PRICE)}/md.
                    </div>
                  )}
                </div>
              );
            })}
            <h3 style={{ margin: '26px 0 10px' }}>Kontaktperson</h3>
            <div className="g2">
              <Field id="contact-name" label="Navn" required value={state.contact.name} onChange={(v) => { dispatch({ type: 'contact', patch: { name: v } }); clearErr('contact-name'); }} error={errors['contact-name']} autoComplete="name" />
              <Field id="contact-phone" label="Telefon" required type="tel" value={state.contact.phone} onChange={(v) => { dispatch({ type: 'contact', patch: { phone: v } }); clearErr('contact-phone'); }} error={errors['contact-phone']} autoComplete="tel" />
            </div>
            <Field id="contact-email" label="E-mail" required type="email" value={state.contact.email} onChange={(v) => { dispatch({ type: 'contact', patch: { email: v } }); clearErr('contact-email'); }} error={errors['contact-email']} autoComplete="email" />
            <Nav label="Fortsæt" />
          </>
        )}

        {stepKey === 'program' && (
          <>
            <H1>Regnskabsprogram</H1>
            <p className="muted">Vælg det program, du bruger i dag. Vi arbejder direkte i dit system.</p>
            <ErrorSummary errors={errors} />
            {state.companies.map((c, i) => c.service === 'komplet' && (
              <div className="co" key={c.id}>
                <div className="co-h"><h3>{nameOf(c, i)}</h3></div>
                <div role="radiogroup" aria-label={`Regnskabsprogram for ${nameOf(c, i)}`}>
                  {PROGRAMS.map((p, k) => (
                    <div key={p} className={`opt${c.program === p ? ' on' : ''}`}>
                      <input type="radio" name={`program-${c.id}`} id={k === 0 ? `co-${i}-program` : `co-${i}-program-${k}`} checked={c.program === p} onChange={() => upd(i, { program: p, economic: p === NO_PROGRAM ? c.economic : false })} />
                      <label htmlFor={k === 0 ? `co-${i}-program` : `co-${i}-program-${k}`}>{p}</label>
                    </div>
                  ))}
                </div>
                {errors[`co-${i}-program`] && <p className="err" role="alert">{errors[`co-${i}-program`]}</p>}
                {c.program === NO_PROGRAM && (
                  <div className={`opt${c.economic ? ' on' : ''}`} style={{ marginTop: 14 }}>
                    <input type="checkbox" id={`co-${i}-economic`} checked={c.economic} onChange={(e) => upd(i, { economic: e.target.checked })} />
                    <label htmlFor={`co-${i}-economic`} style={{ flex: 1 }}>
                      <strong><span className="nw">e-conomic</span>-bruger</strong><br />
                      <span className="muted small">Vi opretter din <span className="nw">e-conomic</span>-bruger, så du ikke skal købe den selv.</span>
                    </label>
                    <div style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>+{kr(ECONOMIC_ADDON_PRICE)}/md.<br /><span className="small muted" style={{ fontWeight: 400 }}>{EX_MOMS}</span></div>
                  </div>
                )}
              </div>
            ))}
            <Nav label="Fortsæt" />
          </>
        )}

        {stepKey === 'vilkaar' && (
          <>
            <H1>Vilkår</H1>
            <p className="muted">Gennemgå din aftale, og accepter vilkårene.</p>
            <table><tbody>
              {q.lines.map((l, i) => {
                const c = state.companies[i];
                return (
                  <tr key={c.id}>
                    <td>{nameOf(c, i)}, {sub(c)}{l.payroll > 0 && ` (løn: ${extraEmployees(Number(c.employees))} ekstra × ${kr(EXTRA_EMPLOYEE_PRICE)})`}{l.economic > 0 && ` (e-conomic-bruger ${kr(l.economic)})`}</td>
                    <td className="pr">{kr(l.monthly || l.oneTime, 2)}{c.service === 'komplet' ? '/md.' : ''}</td>
                  </tr>
                );
              })}
              {q.monthlyTotal > 0 && (<>
                <tr><td style={{ fontWeight: 600 }}>I alt pr. måned {EX_MOMS}</td><td className="pr">{kr(q.monthlyTotal, 2)}</td></tr>
                <tr><td>Moms ({VAT_RATE * 100}{NBSP}%)</td><td className="pr">{kr(q.monthlyVat, 2)}</td></tr>
                <tr><td style={{ fontWeight: 600 }}>Pris pr. måned inkl. moms</td><td className="pr">{kr(q.monthlyInclVat, 2)}</td></tr>
              </>)}
              {q.oneTimeTotal > 0 && (<>
                <tr><td style={{ fontWeight: 600 }}>I alt engangsbeløb {EX_MOMS}</td><td className="pr">{kr(q.oneTimeTotal, 2)}</td></tr>
                <tr><td>Moms ({VAT_RATE * 100}{NBSP}%)</td><td className="pr">{kr(q.oneTimeVat, 2)}</td></tr>
                <tr><td style={{ fontWeight: 600 }}>Engangsbeløb inkl. moms</td><td className="pr">{kr(q.oneTimeInclVat, 2)}</td></tr>
              </>)}
            </tbody></table>
            <h3 style={{ margin: '26px 0 6px' }}>Aftalen i korte træk</h3>
            <ul className="plain">
              {komplet && (<>
                <li>Du får en faktura den 1. i måneden for den forrige måned, med 8{NBSP}dages betalingsfrist.</li>
                <li>Har du flere bilag end valgt i en måned, betaler du prisen for næste trin den måned.</li>
                <li>Du kan skifte antal bilag fra næste måned.</li>
                <li>Ingen binding: Du kan opsige til udgangen af måneden. Når vi har lavet dit årsregnskab, er der 6 måneders binding fra den dag, medmindre du allerede har været kunde i over 6 måneder.</li>
                <li>Bilag: købsfakturaer, salgsfakturaer, kvitteringer og kreditnotaer. Bankposteringer og lønkørsler tæller ikke.</li>
              </>)}
              {hasAarsregnskab(state.companies) && (<>
                <li>Årsregnskab bestilt alene faktureres bagefter, med 8{NBSP}dages betalingsfrist.</li>
                {!komplet && <li>Der er 6 måneders binding efter udarbejdet årsregnskab, medmindre du allerede har været kunde i over 6 måneder.</li>}
              </>)}
            </ul>
            <div className={`opt${state.accepted ? ' on' : ''}`} style={{ marginTop: 18 }}>
              <input type="checkbox" id="accept" checked={state.accepted} onChange={(e) => { dispatch({ type: 'accepted', value: e.target.checked }); clearErr('accept'); }} aria-describedby={errors.accept ? 'accept-err' : undefined} />
              <label htmlFor="accept">
                Jeg accepterer <Link to="/vilkaar-og-betingelser" target="_blank">vilkår og betingelser</Link> og <Link to="/databehandleraftale" target="_blank">databehandleraftalen</Link>. Du betaler ikke nu. Fakturaen sendes efterfølgende.
              </label>
            </div>
            {errors.accept && <p className="err" id="accept-err" role="alert">{errors.accept}</p>}
            {failure && <div className="errbox" role="alert">{failure}</div>}
            <Nav label={isLast ? 'Accepter og bekræft tilmelding' : 'Accepter og fortsæt'} />
          </>
        )}

        {stepKey === 'moede' && (
          <>
            <H1>Ønsket tid til opstartsmøde</H1>
            <p className="muted">Videomøde på 30 minutter, hvor vi gennemgår din bogføring og kommer i gang. Vælg den tid, du ønsker. Vi bekræfter tiden på mail.</p>
            <SlotPicker days={days} selected={state.slot ? [state.slot] : []} onToggle={(k) => { dispatch({ type: 'slot', value: k }); clearErr('slot'); }} single />
            {errors.slot && <p className="err" id="slot" role="alert">{errors.slot}</p>}
            {chosenDay && <div className="callout" role="status">Ønsket tid: {wishText(chosenDay, time)}. Vi bekræfter tiden på mail.</div>}
            {failure && <div className="errbox" role="alert">{failure}</div>}
            <Nav label="Bekræft tilmelding" />
          </>
        )}
      </form>
    </FlowShell>
  );
}
