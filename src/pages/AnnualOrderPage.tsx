import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ErrorSummary, Field, FlowShell, Honeypot, Nav, Steps } from '../components/Ui';
import { ANNUAL_ONLY, kr, vatOn, type CompanyType } from '../lib/pricing';
import { submitLead } from '../lib/submit';
import { checkCvr, checkEmail, checkFiscal, checkPhone, checkPostcode, clean, required, type Errors } from '../lib/validate';

const STEPS = ['Selskabstype', 'Virksomhed', 'Oversigt', 'Bekræftelse'];

export function AnnualOrderPage() {
  const [params] = useSearchParams();
  const t = params.get('type');
  const [type, setType] = useState<CompanyType>(t && t in ANNUAL_ONLY ? (t as CompanyType) : 'aps');
  const [step, setStep] = useState(0);
  const [v, setV] = useState({ cvr: '', company: '', address: '', zip: '', city: '', contact: '', phone: '', email: '', fiscal: '', existing: '', accepted: false, trap: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [step]);
  const clearErr = (k: string) => setErrors((e) => Object.fromEntries(Object.entries(e).filter(([key]) => key !== k)));
  const set = (k: keyof typeof v) => (val: string) => {
    clearErr(k);
    setV((p) => ({ ...p, [k]: val }));
  };
  const price = ANNUAL_ONLY[type].price;
  const { vat, inclVat } = vatOn(price);

  const toDetails = () => setStep(1);
  const toSummary = () => {
    const errs = clean({
      cvr: checkCvr(v.cvr),
      company: required(v.company, 'Skriv virksomhedens navn.'),
      address: required(v.address, 'Skriv virksomhedens adresse.'),
      zip: checkPostcode(v.zip),
      city: required(v.city, 'Skriv by.'),
      contact: required(v.contact, 'Skriv navnet på kontaktpersonen.'),
      phone: checkPhone(v.phone, true),
      email: checkEmail(v.email),
      fiscal: checkFiscal(v.fiscal),
      existing: v.existing ? '' : 'Vælg Ja eller Nej.',
    });
    setErrors(errs);
    if (!Object.keys(errs).length) setStep(2);
  };
  const order = async () => {
    if (!v.accepted) return setErrors({ accepted: 'Du skal acceptere vilkårene for at bestille.' });
    setErrors({});
    setSending(true);
    setFailure('');
    try {
      await submitLead({
        source: 'annual_accounts',
        trap: v.trap,
        name: v.contact.trim(),
        email: v.email.trim(),
        phone: v.phone.trim(),
        company: v.company.trim(),
        details: [
          ['Type', 'Bestilling af årsregnskab'],
          ['Selskabstype', ANNUAL_ONLY[type].label],
          ['CVR', v.cvr.replace(/\s/g, '')],
          ['Adresse', `${v.address.trim()}, ${v.zip.trim()} ${v.city.trim()}`],
          ['Regnskabsår', v.fiscal.trim()],
          ['Eksisterende kunde', v.existing],
          ['Pris ekskl. moms', kr(price, 2)],
          ['Pris inkl. moms', kr(inclVat, 2)],
          ['Vilkår accepteret', 'Ja, inkl. 6 måneders binding efter udarbejdet årsregnskab'],
        ],
      });
      setStep(3);
    } catch (e) {
      setFailure((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 0) toDetails();
    else if (step === 1) toSummary();
    else if (step === 2) void order();
  };

  const aside = (
    <>
      <Steps steps={STEPS} current={step === 3 ? 4 : step} />
      <div className="box" style={{ padding: 18 }}>
        <h3 style={{ marginBottom: 8 }}>Dit valg</h3>
        <table className="sum"><tbody>
          <tr><td>Årsregnskab, {ANNUAL_ONLY[type].label}</td><td className="pr">{kr(price)}</td></tr>
        </tbody></table>
        <p className="small muted" style={{ margin: '8px 0 0' }}>Pris ekskl. moms.</p>
      </div>
    </>
  );

  return (
    <FlowShell aside={aside}>
      <form onSubmit={onSubmit} noValidate>
      <Honeypot value={v.trap} onChange={set('trap')} />
      {step === 0 && (
        <>
          <h1 ref={heading} tabIndex={-1}>Selskabstype</h1>
          <p className="muted">Vælg den type virksomhed, årsregnskabet skal laves til.</p>
          <div role="radiogroup" aria-label="Selskabstype">
            {(Object.keys(ANNUAL_ONLY) as CompanyType[]).map((k) => (
              <div key={k} className={`opt${type === k ? ' on' : ''}`}>
                <input type="radio" name="type" id={`t-${k}`} checked={type === k} onChange={() => setType(k)} />
                <label htmlFor={`t-${k}`}>{ANNUAL_ONLY[k].label}</label>
                <strong style={{ whiteSpace: 'nowrap' }}>{kr(ANNUAL_ONLY[k].price)}</strong>
              </div>
            ))}
          </div>
          <p className="small muted">Priserne er ekskl. moms og gælder pr. årsregnskab.</p>
          <div className="btns"><Link to="/aarsregnskab">Tilbage</Link><button type="submit" className="btn">Fortsæt</button></div>
        </>
      )}
      {step === 1 && (
        <>
          <h1 ref={heading} tabIndex={-1}>Virksomhed</h1>
          <p className="muted">Skriv oplysninger om virksomheden og kontaktpersonen.</p>
          <ErrorSummary errors={errors} />
          <Field id="cvr" label="CVR-nummer" value={v.cvr} onChange={set('cvr')} error={errors.cvr} inputMode="numeric" max={12} hint="8 cifre." />
          <Field id="company" label="Virksomhedsnavn" value={v.company} onChange={set('company')} error={errors.company} autoComplete="organization" />
          <Field id="address" label="Adresse" value={v.address} onChange={set('address')} error={errors.address} autoComplete="street-address" />
          <div className="g2">
            <Field id="zip" label="Postnummer" value={v.zip} onChange={set('zip')} error={errors.zip} inputMode="numeric" max={4} autoComplete="postal-code" />
            <Field id="city" label="By" value={v.city} onChange={set('city')} error={errors.city} />
          </div>
          <h3 style={{ margin: '22px 0 10px' }}>Kontaktperson</h3>
          <div className="g2">
            <Field id="contact" label="Navn" value={v.contact} onChange={set('contact')} error={errors.contact} autoComplete="name" />
            <Field id="phone" label="Telefon" type="tel" value={v.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" />
          </div>
          <Field id="email" label="E-mail" type="email" value={v.email} onChange={set('email')} error={errors.email} autoComplete="email" />
          <h3 style={{ margin: '22px 0 10px' }}>Årsregnskab</h3>
          <Field id="fiscal" label="Regnskabsår" required value={v.fiscal} onChange={set('fiscal')} error={errors.fiscal} hint="Skriv et årstal, for eksempel 2025, eller en periode, for eksempel 01-07-2025 – 30-06-2026." />
          <fieldset className="fs" aria-describedby={errors.existing ? 'existing-err' : undefined}>
            <legend>Eksisterende kunde *</legend>
            {['Ja', 'Nej'].map((o) => (
              <label key={o} className="inl">
                <input type="radio" name="existing" value={o} checked={v.existing === o} onChange={() => set('existing')(o)} /> {o}
              </label>
            ))}
            {errors.existing && <p className="err" id="existing-err" role="alert">{errors.existing}</p>}
          </fieldset>
          <Nav onBack={() => { setErrors({}); setStep(0); }} nextLabel="Fortsæt" />
        </>
      )}
      {step === 2 && (
        <>
          <h1 ref={heading} tabIndex={-1}>Oversigt</h1>
          <p className="muted">Gennemgå din bestilling, og accepter vilkårene.</p>
          <table><tbody>
            <tr><td>Årsregnskab, {ANNUAL_ONLY[type].label}</td><td className="pr">{kr(price, 2)}</td></tr>
            <tr><td>Moms (25 %)</td><td className="pr">{kr(vat, 2)}</td></tr>
            <tr><td style={{ fontWeight: 600 }}>Pris inkl. moms</td><td className="pr">{kr(inclVat, 2)}</td></tr>
          </tbody></table>
          <p style={{ marginTop: 14 }}><strong>{v.company}</strong>, CVR {v.cvr.replace(/\s/g, '')}. Regnskabsår: {v.fiscal}. Eksisterende kunde: {v.existing}.</p>
          <h3 style={{ margin: '22px 0 6px' }}>Aftalen i korte træk</h3>
          <ul className="plain">
            <li>Du betaler ikke nu. Fakturaen sendes efterfølgende, med 8 dages betalingsfrist.</li>
            <li>6 måneders binding: Når vi har lavet dit årsregnskab, er der 6 måneders binding fra den dag, medmindre du allerede har været kunde i over 6 måneder.</li>
            <li>Uden binding kan du ellers opsige til udgangen af måneden.</li>
          </ul>
          <div className={`opt${v.accepted ? ' on' : ''}`} style={{ marginTop: 18 }}>
            <input type="checkbox" id="accept" checked={v.accepted} onChange={(e) => { clearErr('accepted'); setV((p) => ({ ...p, accepted: e.target.checked })); }} />
            <label htmlFor="accept">Jeg accepterer <Link to="/vilkaar-og-betingelser" target="_blank">vilkår og betingelser</Link> og <Link to="/databehandleraftale" target="_blank">databehandleraftalen</Link>, herunder de 6 måneders binding.</label>
          </div>
          {errors.accepted && <p className="err" role="alert">{errors.accepted}</p>}
          {failure && <div className="errbox" role="alert">{failure}</div>}
          <Nav onBack={() => { setErrors({}); setStep(1); }} nextLabel={sending ? 'Sender...' : 'Bestil årsregnskab'} disabled={sending} />
        </>
      )}
      {step === 3 && (
        <>
          <h1 ref={heading} tabIndex={-1}>Tak for din bestilling</h1>
          <p className="muted">Vi har modtaget bestillingen af årsregnskab til {v.company}. Vi vender tilbage på {v.email}.</p>
          <div className="dl">
            <div className="k">Virksomhed</div><div>{v.company}, CVR {v.cvr.replace(/\s/g, '')}</div>
            <div className="k">Regnskabsår</div><div>{v.fiscal}</div>
            <div className="k">Selskabstype</div><div>{ANNUAL_ONLY[type].label}</div>
            <div className="k">Pris</div><div>{kr(price)} ekskl. moms, {kr(inclVat, 2)} inkl. moms</div>
            <div className="k">Fakturering</div><div>Efterfølgende, 8 dages betalingsfrist</div>
            <div className="k">Binding</div><div>6 måneder fra den dag, årsregnskabet er lavet, medmindre du har været kunde i over 6 måneder</div>
          </div>
          <div className="row" style={{ marginTop: 24 }}><Link className="btn" to="/">Gå til forsiden</Link></div>
        </>
      )}
      </form>
    </FlowShell>
  );
}
