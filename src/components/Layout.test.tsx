import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FlowLayout, Layout } from './Layout';
import { LanguageProvider } from '../LanguageContext';

const view = () =>
  render(
    <MemoryRouter initialEntries={['/tilmelding']}>
      <LanguageProvider><Routes><Route element={<FlowLayout />}><Route path="tilmelding" element={<p>x</p>} /></Route></Routes></LanguageProvider>
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => vi.unstubAllEnvs());

describe('test banner', () => {
  it('is absent in a normal build', () => {
    view();
    expect(screen.queryByText(/Testtilstand/)).toBeNull();
  });
  it('shows in dry-run and test mode', () => {
    vi.stubEnv('VITE_LEAD_DRY_RUN', '1');
    view();
    expect(screen.getByText('Testtilstand: der sendes ingen tilmelding')).toBeInTheDocument();
  });
});

describe('footer', () => {
  it('links to the privacy policy and cookie settings', async () => {
    const u = userEvent.setup();
    render(
      <MemoryRouter>
        <LanguageProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<p>forside</p>} />
            </Route>
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: (name) => name === 'Privatlivspolitik' })).toHaveAttribute('href', '/privatlivspolitik');
    await u.click(screen.getByRole('button', { name: 'Cookieindstillinger' }));
    expect(screen.getByRole('button', { name: 'Gem valg' })).toBeInTheDocument();
  });

  it('shows the same links in the signup flow', () => {
    view();
    expect(screen.getByRole('link', { name: (name) => name === 'Privatlivspolitik' })).toHaveAttribute('href', '/privatlivspolitik');
    expect(screen.getByRole('button', { name: 'Cookieindstillinger' })).toBeInTheDocument();
  });
});
