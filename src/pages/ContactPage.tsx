import { NBSP } from '../lib/pricing';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ADDRESS } from '../components/Layout';
import { ErrorSummary, Field, Honeypot, PageHead } from '../components/Ui';
import { submitLead } from '../lib/submit';
import { trackSubmit } from '../lib/track';
import { checkEmail, checkPhone, clean, required, type Errors } from '../lib/validate';

function ContactForm() {
  const [v, setV] = useState({ name: '', email: '', phone: '', message: '', trap: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [failure, setFailure] = useState('');
  const set = (k: keyof typeof v) => (val: string) => {
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([key]) => key !== k)));
    setV((p) => ({ ...p, [k]: val }));
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = clean({
      name: required(v.name, 'Skriv dit navn.'),
      email: checkEmail(v.email),
      phone: checkPhone(v.phone, false),
      message: required(v.message, 'Skriv en besked.'),
    });
    setErrors(errs);
    setFailure('');
    if (Object.keys(errs).length) return;
    setStatus('sending');
    try {
      await submitLead({
        source: 'contact_form',
        trap: v.trap,
        name: v.name.trim(),
        email: v.email.trim(),
        phone: v.phone.trim(),
        details: [['Besked', v.message.trim()]],
      });
      if (!v.trap) trackSubmit('contact');
      setStatus('done');
    } catch (err) {
      setFailure((err as Error).message);
      setStatus('idle');
    }
  };

  if (status === 'done') {
    return (
      <div className="callout" role="status">
        Tak for din besked. Vi har modtaget den og vender tilbage på e-mail eller telefon.
      </div>
    );
  }
  return (
    <form onSubmit={send} noValidate data-clarity-mask="true">
      <ErrorSummary errors={errors} />
      <Honeypot value={v.trap} onChange={set('trap')} />
      <Field id="c-name" label="Navn" required value={v.name} onChange={set('name')} error={errors.name} autoComplete="name" />
      <Field id="c-email" label="E-mail" required type="email" value={v.email} onChange={set('email')} error={errors.email} autoComplete="email" />
      <Field id="c-phone" label="Telefon" type="tel" value={v.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" />
      <Field id="c-msg" label="Besked" required textarea value={v.message} onChange={set('message')} error={errors.message} />
      {failure && <div className="errbox" role="alert">{failure}</div>}
      <button className="btn" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Sender...' : 'Send besked'}</button>
    </form>
  );
}

export function ContactPage() {
  return (
    <>
      <PageHead title="Kontakt" lead="Du tilmelder dig selv online. Her finder du vores kontaktoplysninger." img="/img/mode-ved-bord.jpg" alt="To personer sidder ved et bord udendørs og taler sammen over en kop kaffe." />
      <section className="sec">
        <div className="wrap two">
          <div>
            <h2>Kontaktoplysninger</h2>
            <table className="kv"><tbody>
              <tr><td className="muted">Adresse</td><td>A+ Revision ApS, {ADDRESS}</td></tr>
              <tr><td className="muted">Telefon</td><td><a href="tel:+4550295159">+45{NBSP}50{NBSP}29{NBSP}51{NBSP}59</a></td></tr>
              <tr><td className="muted">E-mail</td><td><a href="mailto:revisor@aplusrevision.dk">revisor@aplusrevision.dk</a></td></tr>
              <tr><td className="muted">Åbningstider</td><td>Man–fre 09:00–16:00</td></tr>
            </tbody></table>
            <h3 style={{ marginTop: 30 }}>Når du bliver kunde</h3>
            <ul className="plain">
              <li>Du betaler en fast månedspris efter antal bilag.</li>
              <li>Du betaler ikke på forhånd. Fakturaen kommer bagefter.</li>
              <li>Du får én fast kontaktperson.</li>
            </ul>
            <div className="box" style={{ marginTop: 28, background: '#f5f4f0' }}>
              <h3>Bliv kunde</h3>
              <p>Vælg antal bilag, se din faste månedspris og tilmeld dig.</p>
              <Link className="btn" to="/tilmelding">Bliv kunde</Link>
            </div>
          </div>
          <div>
            <h2>Send en besked</h2>
            <p className="muted">Send os en besked, så vender vi tilbage.</p>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
