import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { kr } from '../lib/pricing';

export function PageHead({ title, lead, img, alt }: { title: string; lead: string; img?: string; alt?: string }) {
  return (
    <section className={`pagehead${img ? '' : ' nophoto'}`}>
      <div className="wrap">
        <div>
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
        </div>
        {img && <img src={img} alt={alt ?? ''} />}
      </div>
    </section>
  );
}

export function Field({
  id, label, value, onChange, error, type = 'text', required, hint, inputMode, autoComplete, max, textarea, short,
}: {
  id: string; label: string; value: string; onChange: (v: string) => void; error?: string; type?: string;
  required?: boolean; hint?: string; inputMode?: 'numeric' | 'tel' | 'email' | 'text'; autoComplete?: string;
  max?: number; textarea?: boolean; short?: boolean;
}) {
  const common = {
    id,
    className: `in${error ? ' bad' : ''}`,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange(e.target.value),
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-err` : undefined,
    autoComplete,
    maxLength: max,
  };
  return (
    <div className="f" style={short ? { maxWidth: 220 } : undefined}>
      <label htmlFor={id}>{label}{required ? ' *' : ''}</label>
      {textarea ? <textarea {...common} /> : <input {...common} type={type} inputMode={inputMode} />}
      {hint && !error && <p className="small muted" style={{ margin: '4px 0 0' }}>{hint}</p>}
      {error && <p className="err" id={`${id}-err`} role="alert">{error}</p>}
    </div>
  );
}

export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="steps2" aria-label="Trin">
      {steps.map((s, i) => (
        <li key={s} className={i < current ? 'done' : i === current ? 'now' : ''} aria-current={i === current ? 'step' : undefined}>
          <b>{i < current ? '✓' : i + 1}</b>
          {s}
        </li>
      ))}
    </ol>
  );
}

export function Summary({ rows, total, totalLabel = 'I alt pr. måned' }: { rows: Array<[string, number]>; total: number; totalLabel?: string }) {
  return (
    <div className="box" style={{ padding: 18 }}>
      <h3 style={{ marginBottom: 8 }}>Dit valg</h3>
      <table className="sum">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}><td>{k}</td><td className="pr">{kr(v)}</td></tr>
          ))}
          <tr className="tot"><td>{totalLabel}</td><td className="pr">{kr(total)}</td></tr>
        </tbody>
      </table>
      <p className="small muted" style={{ margin: '8px 0 0' }}>Alle priser ekskl. moms.</p>
    </div>
  );
}

export function FlowShell({ aside, children }: { aside: ReactNode; children: ReactNode }) {
  return (
    <div className="wrap su">
      <aside>{aside}</aside>
      <div className="card">{children}</div>
    </div>
  );
}

export function Nav({ onBack, backTo, nextLabel, disabled }: {
  onBack?: () => void; backTo?: string; nextLabel: string; disabled?: boolean;
}) {
  return (
    <div className="btns">
      {backTo ? <Link to={backTo}>Tilbage</Link> : onBack ? <a href="#tilbage" onClick={(e) => { e.preventDefault(); onBack(); }}>Tilbage</a> : <span />}
      <button type="submit" className="btn" disabled={disabled}>{nextLabel}</button>
    </div>
  );
}

export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="hp" aria-hidden="true">
      <label htmlFor="hp_field_x7">Lad dette felt stå tomt</label>
      <input id="hp_field_x7" name="hp_field_x7" type="text" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function ErrorSummary({ errors }: { errors: Record<string, string> }) {
  const n = Object.keys(errors).length;
  if (!n) return null;
  return (
    <div className="errbox" role="alert">
      {n === 1 ? 'Der er ét felt, du skal rette.' : `Der er ${n} felter, du skal rette.`}
    </div>
  );
}

export function SlotPicker({ days, selected, onToggle, single }: {
  days: Array<{ iso: string; name: string; date: string; times: string[] }>;
  selected: string[]; onToggle: (key: string) => void; single?: boolean;
}) {
  return (
    <div className="slots3">
      {days.map((d) => (
        <div key={d.iso} className="slotcol">
          <p style={{ margin: '0 0 8px' }}><strong>{d.name}</strong><br /><span className="muted small">{d.date}</span></p>
          {d.times.map((t) => {
            const key = `${d.iso} ${t}`;
            const on = selected.includes(key);
            return (
              <button key={key} type="button" className={`slotbtn${on ? ' on' : ''}`} aria-pressed={on} onClick={() => onToggle(key)} data-single={single ? '1' : undefined}>
                {t}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
