import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PUBLIC_PATHS, seoFor } from '../seo';
import { PrivacyPage } from './PrivacyPage';

const HEADINGS = [
  'Privatlivspolitik',
  'Dataansvarlig',
  'Tilmelding og kontaktformularer',
  'Anonym besøgsstatistik',
  'Cookies og samtykke',
  'Microsoft Clarity',
  'Google Ads',
  'Opbevaring og sletning',
  'Modtagere og databehandlere',
  'Overførsel uden for EU',
  'Dine rettigheder',
  'Klage til Datatilsynet',
  'Ændringer',
];

describe('privacy policy', () => {
  it('renders every heading, no question headings, and a Danish date', () => {
    render(<MemoryRouter><PrivacyPage /></MemoryRouter>);
    for (const title of HEADINGS) expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    for (const heading of screen.getAllByRole('heading')) expect(heading.textContent?.trim().endsWith('?')).toBe(false);
    expect(screen.getByText('Senest opdateret: 18-12-2026')).toBeInTheDocument();
    expect(screen.getAllByText(/EU \(Irland, eu-west-1\)/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain('REGION BEKRÆFTES AF EJER');
    expect(document.body.textContent).not.toContain('bekræftes af ejeren');
    expect(PUBLIC_PATHS).toContain('/privatlivspolitik');
    expect(seoFor('/privatlivspolitik', 'da').robots).toBe('index,follow');
  });
});
