import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetAdsForTests } from '../lib/ads';
import { resetClarityForTests } from '../lib/clarity';
import { CONSENT_KEY } from '../lib/consent';
import { openCookieSettings } from '../lib/cookieSettings';
import { reloadPage } from '../lib/reload';
import { CookieBanner } from './CookieBanner';

vi.mock('../lib/reload', () => ({ reloadPage: vi.fn() }));

function view() {
  return render(<MemoryRouter><CookieBanner /></MemoryRouter>);
}

function thirdParty() {
  return {
    clarity: document.querySelector('script[src*="clarity.ms"]'),
    ads: document.querySelector('script[src*="googletagmanager"]'),
  };
}

beforeEach(() => {
  localStorage.clear();
  document.cookie.split(';').forEach((part) => {
    const name = part.split('=')[0]?.trim();
    if (name) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  });
  document.head.querySelectorAll('script').forEach((script) => {
    if (/clarity\.ms|googletagmanager/.test(script.src)) script.remove();
  });
  resetAdsForTests();
  resetClarityForTests();
  vi.mocked(reloadPage).mockClear();
});

afterEach(() => vi.unstubAllEnvs());

describe('cookie banner', () => {
  it('shows on the first visit and gives accept and reject the same class', () => {
    vi.stubEnv('VITE_CLARITY_PROJECT_ID', 'demo123');
    view();
    expect(screen.getByRole('dialog', { name: 'Cookies' })).toBeInTheDocument();
    const accept = screen.getByRole('button', { name: 'Accepter alle' });
    const reject = screen.getByRole('button', { name: 'Afvis alle' });
    expect(accept.className).toBe(reject.className);
    expect(accept.className).toContain('btn');
    expect(accept.className).toContain('line');
  });

  it('loads nothing when rejected', async () => {
    vi.stubEnv('VITE_CLARITY_PROJECT_ID', 'demo123');
    const u = userEvent.setup();
    view();
    await u.click(screen.getByRole('button', { name: 'Afvis alle' }));
    expect(thirdParty().clarity).toBeNull();
    expect(thirdParty().ads).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('loads Clarity and Google Ads only after accept, and skips Clarity when the id is empty', async () => {
    vi.stubEnv('VITE_CLARITY_PROJECT_ID', 'demo123');
    const u = userEvent.setup();
    const first = view();
    await u.click(screen.getByRole('button', { name: 'Accepter alle' }));
    expect(thirdParty().clarity?.getAttribute('src')).toContain('https://www.clarity.ms/tag/demo123');
    expect(thirdParty().ads?.getAttribute('src')).toContain('googletagmanager.com/gtag/js');
    expect(typeof window.clarity).toBe('function');
    expect(typeof window.gtag_report_conversion).toBe('function');
    first.unmount();

    localStorage.clear();
    document.head.querySelectorAll('script').forEach((script) => {
      if (/clarity\.ms|googletagmanager/.test(script.src)) script.remove();
    });
    resetAdsForTests();
    resetClarityForTests();
    vi.stubEnv('VITE_CLARITY_PROJECT_ID', '');
    const second = view();
    expect(screen.getByRole('dialog').textContent).not.toContain('Microsoft Clarity');
    await u.click(screen.getByRole('button', { name: 'Tilpas' }));
    expect(screen.queryByRole('switch', { name: /Clarity/ })).toBeNull();
    expect(screen.getByRole('switch', { name: 'Marketing (Google Ads)' })).not.toBeChecked();
    second.unmount();
    view();
    await u.click(screen.getByRole('button', { name: 'Accepter alle' }));
    expect(document.querySelector('script[src*="clarity.ms"]')).toBeNull();
    expect(document.querySelector('script[src*="googletagmanager"]')).not.toBeNull();
  });

  it('starts customize with both switches off, remembers the choice, and reopens from cookie settings', async () => {
    vi.stubEnv('VITE_CLARITY_PROJECT_ID', 'demo123');
    const u = userEvent.setup();
    const first = view();
    await u.click(screen.getByRole('button', { name: 'Tilpas' }));
    expect(screen.getByRole('switch', { name: 'Statistik (Microsoft Clarity)' })).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Marketing (Google Ads)' })).not.toBeChecked();
    expect(screen.getByText('Altid aktiv')).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /Nødvendige/ })).toBeNull();
    first.unmount();
    const rejected = view();
    await u.click(screen.getByRole('button', { name: 'Afvis alle' }));
    rejected.unmount();
    view();
    expect(screen.queryByRole('dialog')).toBeNull();
    const saved = JSON.parse(localStorage.getItem(CONSENT_KEY) ?? '{}') as { statistik: boolean; marketing: boolean; v: number };
    expect(saved).toMatchObject({ v: 1, statistik: false, marketing: false });
    openCookieSettings();
    expect(await screen.findByRole('button', { name: 'Gem valg' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Statistik (Microsoft Clarity)' })).not.toBeChecked();
  });

  it('withdrawal deletes tracking cookies and the previous grant', async () => {
    vi.stubEnv('VITE_CLARITY_PROJECT_ID', 'demo123');
    const u = userEvent.setup();
    view();
    await u.click(screen.getByRole('button', { name: 'Accepter alle' }));
    document.cookie = '_clck=abc';
    document.cookie = '_clsk=def';
    document.cookie = 'CLID=ghi';
    document.cookie = '_gcl_aw=jkl';
    openCookieSettings();
    await u.click(await screen.findByRole('switch', { name: 'Statistik (Microsoft Clarity)' }));
    await u.click(screen.getByRole('switch', { name: 'Marketing (Google Ads)' }));
    await u.click(screen.getByRole('button', { name: 'Gem valg' }));
    expect(document.cookie).not.toMatch(/_clck|_clsk|CLID|_gcl_/);
    const saved = JSON.parse(localStorage.getItem(CONSENT_KEY) ?? '{}') as { statistik: boolean; marketing: boolean };
    expect(saved.statistik).toBe(false);
    expect(saved.marketing).toBe(false);
    expect(reloadPage).toHaveBeenCalled();
  });

  it('asks again when the stored choice is older than 12 months or has another version', () => {
    vi.stubEnv('VITE_CLARITY_PROJECT_ID', 'demo123');
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: 1, statistik: true, marketing: true, dato: '2020-01-01' }));
    const first = view();
    expect(screen.getByRole('dialog', { name: 'Cookies' })).toBeInTheDocument();
    expect(thirdParty().clarity).toBeNull();
    expect(thirdParty().ads).toBeNull();
    first.unmount();
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: 2, statistik: true, marketing: true, dato: '2026-12-01' }));
    view();
    expect(screen.getByRole('dialog', { name: 'Cookies' })).toBeInTheDocument();
  });
});
