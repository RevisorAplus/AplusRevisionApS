import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnnualOrderRedirect } from './AnnualOrderRedirect';
import { SignupPage } from './SignupPage';

const norm = (s: string | null) => (s ?? '').replace(/\u00a0/g, ' ');

beforeEach(() => {
  vi.stubEnv('VITE_LEAD_DRY_RUN', '1');
  vi.spyOn(console, 'info').mockImplementation(() => {});
  window.scrollTo = vi.fn();
});
afterEach(() => vi.unstubAllEnvs());

const renderSignup = (url = '/tilmelding') =>
  render(<MemoryRouter initialEntries={[url]}><SignupPage /></MemoryRouter>);

describe('redirect', () => {
  it('sends /aarsregnskab/bestil?type=holding to the signup', () => {
    const Where = () => <p data-testid="loc">{useLocation().pathname + useLocation().search}</p>;
    render(
      <MemoryRouter initialEntries={['/aarsregnskab/bestil?type=holding']}>
        <Routes><Route path="aarsregnskab/bestil" element={<AnnualOrderRedirect />} /><Route path="tilmelding" element={<Where />} /></Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId('loc').textContent).toBe('/tilmelding?ydelse=aarsregnskab&type=holding');
  });
});

describe('signup with two companies', () => {
  it('runs through to Velkommen without sending anything', async () => {
    const u = userEvent.setup();
    renderSignup('/tilmelding?ydelse=komplet&bilag=60');
    expect(screen.getByRole('heading', { level: 1, name: 'Ydelser' })).toBeInTheDocument();
    expect(norm(screen.getByRole('status').textContent)).toContain('I alt 1.495 kr. pr. måned');

    await u.type(screen.getByLabelText(/Virksomhedens navn/), 'Fjordlys Demo ApS');
    await u.click(screen.getByRole('button', { name: 'Tilføj virksomhed' }));
    const names = screen.getAllByLabelText(/Virksomhedens navn/);
    await u.type(names[1], 'Fjordlys Holding ApS');
    await u.click(screen.getAllByRole('radio', { name: 'Årsregnskab' })[1]);
    await u.selectOptions(screen.getByLabelText('Virksomhedstype'), 'holding');
    expect(norm(screen.getByRole('status').textContent)).toBe('I alt 1.495 kr. pr. måned og 1.995 kr. i engangsbeløb for årsregnskab, ekskl. moms.');
    await u.click(screen.getByRole('button', { name: 'Fortsæt' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Virksomheder' })).toBeInTheDocument();
    await u.type(document.getElementById('co-0-cvr')!, '91827364');
    await u.type(document.getElementById('co-1-cvr')!, '91827364');
    for (const i of [0, 1]) {
      await u.type(document.getElementById(`co-${i}-address`)!, 'Fjordvej 1');
      await u.type(document.getElementById(`co-${i}-zip`)!, '2100');
      await u.type(document.getElementById(`co-${i}-city`)!, 'København Ø');
    }
    await u.type(document.getElementById('co-0-employees')!, '3');
    await u.type(document.getElementById('co-1-fiscal')!, '2025');
    await u.click(within(document.getElementById('co-1-existing')!.closest('fieldset')!).getByLabelText('Nej'));
    await u.type(document.getElementById('contact-name')!, 'Mette Fjord');
    await u.type(document.getElementById('contact-phone')!, '50295159');
    await u.type(document.getElementById('contact-email')!, 'mette@fjordlys.example');
    await u.click(screen.getByRole('button', { name: 'Fortsæt' }));
    expect(screen.getByText('CVR-nummeret er allerede tilføjet')).toBeInTheDocument();
    await u.clear(document.getElementById('co-1-cvr')!);
    await u.type(document.getElementById('co-1-cvr')!, '91827365');
    await u.click(screen.getByRole('button', { name: 'Fortsæt' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Regnskabsprogram' })).toBeInTheDocument();
    await u.click(screen.getByLabelText('Dinero'));
    await u.click(screen.getByRole('button', { name: 'Fortsæt' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Vilkår' })).toBeInTheDocument();
    expect(norm(document.body.textContent)).toContain('6 måneders binding');
    await u.click(screen.getByLabelText(/Jeg accepterer/));
    await u.click(screen.getByRole('button', { name: 'Accepter og fortsæt' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Ønsket tid til opstartsmøde' })).toBeInTheDocument();
    await u.click(screen.getAllByRole('button', { pressed: false }).find((b) => /^\d\d:\d\d$/.test(b.textContent ?? ''))!);
    await u.click(screen.getByRole('button', { name: 'Bekræft tilmelding' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Velkommen som kunde' })).toBeInTheDocument();
    const text = norm(document.body.textContent);
    expect(text).toContain('Fjordlys Demo ApS og Fjordlys Holding ApS er nu tilmeldt');
    expect(text).toContain('mette@fjordlys.example');
    expect(text).toContain('Du får en mail med link til din kundeside.');
    expect(text).not.toContain('Opret din kundeside');
    expect(text).not.toContain('Forslag');
    expect(screen.getByRole('button', { name: 'Føj foreslået tid til kalender' })).toBeInTheDocument();
    expect(console.info).toHaveBeenCalledTimes(1);
    const row = (console.info as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1] as { lead_data: { flags: { tooFast: boolean; honeypot: boolean } } };
    expect(row.lead_data.flags).toEqual({ honeypot: false, tooFast: true });
  });

  it('årsregnskab only: vilkår shows no monthly bullets, and a slow fill is not flagged', async () => {
    let t = 5_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => t);
    const u = userEvent.setup();
    renderSignup('/tilmelding?ydelse=aarsregnskab&type=aps');
    t += 60_000;
    await u.type(screen.getByLabelText(/Virksomhedens navn/), 'Fjordlys Holding ApS');
    await u.click(screen.getByRole('button', { name: 'Fortsæt' }));
    await u.type(document.getElementById('co-0-cvr')!, '91827365');
    await u.type(document.getElementById('co-0-address')!, 'Fjordvej 1');
    await u.type(document.getElementById('co-0-zip')!, '2100');
    await u.type(document.getElementById('co-0-city')!, 'København Ø');
    await u.type(document.getElementById('co-0-fiscal')!, '2025');
    await u.click(document.getElementById('co-0-existing')!);
    await u.type(document.getElementById('contact-name')!, 'Mette Fjord');
    await u.type(document.getElementById('contact-phone')!, '50295159');
    await u.type(document.getElementById('contact-email')!, 'mette@fjordlys.example');
    await u.click(screen.getByRole('button', { name: 'Fortsæt' }));
    const text = norm(document.body.textContent);
    expect(text).not.toMatch(/faktura den 1\.|flere bilag end valgt|skifte antal bilag/);
    expect(text).toContain('6 måneders binding');
    await u.click(screen.getByLabelText(/Jeg accepterer/));
    await u.click(screen.getByRole('button', { name: 'Accepter og bekræft tilmelding' }));
    await screen.findByRole('heading', { level: 1, name: 'Velkommen som kunde' });
    const row = (console.info as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1] as { lead_data: { flags: { tooFast: boolean } } };
    expect(row.lead_data.flags.tooFast).toBe(false);
    expect(norm(document.body.textContent)).toContain('Vi udarbejder årsregnskabet');
  });

  it('shows Kontakt os in the summary for over 1.000 bilag', async () => {
    const u = userEvent.setup();
    renderSignup();
    await u.selectOptions(screen.getByLabelText('Antal bilag pr. måned'), 'over');
    const box = screen.getByText('Dit valg').closest('.box') as HTMLElement;
    expect(norm(box.textContent)).toContain('I alt pr. månedKontakt os');
    expect(norm(box.textContent)).not.toContain('0 kr.');
  });

  it('mixed signup names the årsregnskab company on Velkommen', async () => {
    const u = userEvent.setup();
    renderSignup();
    await u.type(screen.getByLabelText(/Virksomhedens navn/), 'Fjordlys Demo ApS');
    await u.click(screen.getByRole('button', { name: 'Tilføj virksomhed' }));
    await u.type(screen.getAllByLabelText(/Virksomhedens navn/)[1], 'Fjordlys Holding ApS');
    await u.click(screen.getAllByRole('radio', { name: 'Årsregnskab' })[1]);
    await u.click(screen.getByRole('button', { name: 'Fortsæt' }));
    for (const i of [0, 1]) {
      await u.type(document.getElementById(`co-${i}-cvr`)!, `9182736${4 + i}`);
      await u.type(document.getElementById(`co-${i}-address`)!, 'Fjordvej 1');
      await u.type(document.getElementById(`co-${i}-zip`)!, '2100');
      await u.type(document.getElementById(`co-${i}-city`)!, 'København Ø');
    }
    await u.type(document.getElementById('co-0-employees')!, '1');
    await u.type(document.getElementById('co-1-fiscal')!, '2025');
    await u.click(document.getElementById('co-1-existing')!);
    await u.type(document.getElementById('contact-name')!, 'Mette Fjord');
    await u.type(document.getElementById('contact-phone')!, '50295159');
    await u.type(document.getElementById('contact-email')!, 'mette@fjordlys.example');
    await u.click(screen.getByRole('button', { name: 'Fortsæt' }));
    await u.click(screen.getByLabelText('Dinero'));
    await u.click(screen.getByRole('button', { name: 'Fortsæt' }));
    const t = norm(document.body.textContent);
    expect(t).toContain('faktura den 1.');
    expect(t).toContain('flere bilag end valgt');
    await u.click(screen.getByLabelText(/Jeg accepterer/));
    await u.click(screen.getByRole('button', { name: 'Accepter og fortsæt' }));
    await u.click(screen.getAllByRole('button', { pressed: false }).find((b) => /^\d\d:\d\d$/.test(b.textContent ?? ''))!);
    await u.click(screen.getByRole('button', { name: 'Bekræft tilmelding' }));
    await screen.findByRole('heading', { level: 1, name: 'Velkommen som kunde' });
    const v = norm(document.body.textContent);
    expect(v).toContain('For Fjordlys Holding ApS udarbejder vi årsregnskabet');
    expect(v).toMatch(/Ønsket tid[a-zæøå]+dag \d{2}-\d{2}-\d{4} kl\. \d{2}:\d{2}/);
  });

  it('a pure årsregnskab customer gets no meeting', async () => {
    const u = userEvent.setup();
    renderSignup('/tilmelding?ydelse=aarsregnskab&type=aps');
    await u.type(screen.getByLabelText(/Virksomhedens navn/), 'Fjordlys Demo ApS');
    await u.click(screen.getByRole('button', { name: 'Fortsæt' }));
    const steps = Array.from(document.querySelectorAll('ol li')).map((l) => l.textContent ?? '');
    expect(steps.join('|')).toMatch(/Ydelser.*Virksomheder.*Vilkår.*Velkommen/);
    expect(steps.join('|')).not.toMatch(/Opstartsmøde|Regnskabsprogram/);
  });

  it('over 1.000 bilag disables Fortsæt and points to kontakt', async () => {
    const u = userEvent.setup();
    renderSignup();
    await u.selectOptions(screen.getByLabelText('Antal bilag pr. måned'), 'over');
    expect(screen.getByRole('button', { name: 'Fortsæt' })).toBeDisabled();
    expect(screen.getAllByRole('link', { name: 'Kontakt os' })[0]).toHaveAttribute('href', '/kontakt');
  });
});
