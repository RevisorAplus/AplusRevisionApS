import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FlowLayout } from './Layout';
import { LanguageProvider } from '../LanguageContext';

const view = () =>
  render(
    <MemoryRouter initialEntries={['/tilmelding']}>
      <LanguageProvider><Routes><Route element={<FlowLayout />}><Route path="tilmelding" element={<p>x</p>} /></Route></Routes></LanguageProvider>
    </MemoryRouter>,
  );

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
