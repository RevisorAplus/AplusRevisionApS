import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorSummary, Field, FlowShell, SlotPicker } from '../components/Ui';
import { slotText, upcomingDays } from '../lib/dates';
import { ADVISORY_HOURLY, kr } from '../lib/pricing';
import { submitLead } from '../lib/submit';
import { checkEmail, checkPhone, clean, required, type Errors } from '../lib/validate';

const TOPICS = ['Økonomi og budget', 'Moms', 'Løn', 'Årsregnskab', 'Skift af regnskabsprogram', 'Andet'];

export function AdvisoryBookPage() {
  const days = useMemo(() => upcomingDays(5), []);
  const [v, setV] = useState({ topic: '', note: '', name: '', company: '', phone: '', email: '' });
  const [slots, setSlots] = useState<string[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof v) => (val: string) => setV({ ...v, [k]: val });
  const toggle = (k: string) => setSlots((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));
  const slotLabels = () => slots.sort().map((k) => { const [iso, t] = k.split(' '); return slotText(days.find((d) => d.iso === iso)!, t); });

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = clean({
      topic: v.topic ? '' : 'Vælg et emne.',
      slots: slots.length ? '' : 'Vælg mindst én tid, der passer dig.',
      name: required(v.name, 'Skriv dit navn.'),
      phone: checkPhone(v.phone, true),
      email: checkEmail(v.email),
    });
    setErrors(errs);
    setFailure('');
    if (Object.keys(errs).length) return;
    setSending(true);
    try {
      await submitLead({
        source: 'advisory',
        name: v.name.trim(),
        email: v.email.trim(),
        phone: v.phone.trim(),
        company: v.company.trim(),
        details: [
          ['Type', 'Booking af rådgivning'],
          ['Emne', v.topic],
          ['Ønskede tider', slotLabels().join('; ')],
          ['Pris', `${kr(ADVISORY_HOURLY)} pr. time ekskl. moms`],
          ['Note', v.note.trim() || 'Ingen'],
        ],
      });
      setDone(true);
    } catch (err) {
      setFailure((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const aside = (
    <div className="box" style={{ padding: 18 }}>
      <h3 style={{ marginBottom: 8 }}>Pris</h3>
      <p className="price" style={{ fontSize: 28 }}>{kr(ADVISORY_HOURLY)}</p>
      <p className="small muted" style={{ margin: '4px 0 0' }}>pr. time ekskl. moms. Faktureres efterfølgende.</p>
    </div>
  );

  if (done) {
    return (
      <FlowShell aside={aside}>
        <h2>Tak for din booking</h2>
        <p className="muted">Vi har modtaget dit ønske om rådgivning. Vi bekræfter en tid på {v.email}.</p>
        <div className="dl">
          <div className="k">Emne</div><div>{v.topic}</div>
          <div className="k">Ønskede tider</div><div>{slotLabels().join(', ')}</div>
          <div className="k">Pris</div><div>{kr(ADVISORY_HOURLY)} pr. time ekskl. moms, faktureret efterfølgende</div>
        </div>
        <div className="row" style={{ marginTop: 24 }}><Link className="btn" to="/">Gå til forsiden</Link></div>
      </FlowShell>
    );
  }

  return (
    <FlowShell aside={aside}>
      <h2>Book rådgivning</h2>
      <p className="muted">Videomøde. Rådgivning koster {kr(ADVISORY_HOURLY)} pr. time ekskl. moms. Vælg emne og de tider, der passer dig, så bekræfter vi en tid.</p>
      <form onSubmit={send} noValidate>
        <ErrorSummary errors={errors} />
        <div className="f">
          <label htmlFor="topic">Emne *</label>
          <select id="topic" className={`in${errors.topic ? ' bad' : ''}`} value={v.topic} onChange={(e) => set('topic')(e.target.value)} aria-invalid={errors.topic ? true : undefined}>
            <option value="">Vælg emne</option>
            {TOPICS.map((t) => <option key={t}>{t}</option>)}
          </select>
          {errors.topic && <p className="err" role="alert">{errors.topic}</p>}
        </div>
        <Field id="note" label="Kort beskrivelse" textarea value={v.note} onChange={set('note')} />
        <h3 style={{ margin: '22px 0 0' }}>Ønskede tider *</h3>
        <p className="small muted" style={{ margin: 0 }}>Vælg en eller flere.</p>
        <SlotPicker days={days.slice(0, 3)} selected={slots} onToggle={toggle} />
        <SlotPicker days={days.slice(3)} selected={slots} onToggle={toggle} />
        {errors.slots && <p className="err" role="alert">{errors.slots}</p>}
        <h3 style={{ margin: '22px 0 10px' }}>Kontaktoplysninger</h3>
        <div className="g2">
          <Field id="a-name" label="Navn" required value={v.name} onChange={set('name')} error={errors.name} autoComplete="name" />
          <Field id="a-company" label="Virksomhed" value={v.company} onChange={set('company')} autoComplete="organization" />
        </div>
        <div className="g2">
          <Field id="a-phone" label="Telefon" required type="tel" value={v.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" />
          <Field id="a-email" label="E-mail" required type="email" value={v.email} onChange={set('email')} error={errors.email} autoComplete="email" />
        </div>
        {failure && <div className="errbox" role="alert">{failure}</div>}
        <p className="small muted">Du betaler ikke på forhånd. Fakturaen kommer bagefter.</p>
        <div className="btns"><Link to="/raadgivning">Tilbage</Link><button type="submit" className="btn" disabled={sending}>{sending ? 'Sender...' : 'Book rådgivning'}</button></div>
      </form>
    </FlowShell>
  );
}
