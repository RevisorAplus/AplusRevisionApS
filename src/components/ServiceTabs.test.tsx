import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ServiceTabs } from './ServiceTabs';

const setup = (url = '/') => render(<MemoryRouter initialEntries={[url]}><ServiceTabs /></MemoryRouter>);
const text = (el: HTMLElement) => el.textContent?.replace(/\u00a0/g, ' ') ?? '';

describe('ServiceTabs', () => {
  it('renders two tabs, komplet selected by default', () => {
    setup();
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false']);
    expect(text(tabs[0])).toContain('Komplet regnskabspakke');
    expect(text(tabs[0])).toContain('Fra 795 kr. pr. måned');
    expect(text(tabs[1])).toContain('Årsregnskab');
    expect(text(tabs[1])).toContain('Fra 1.995 kr. pr. årsregnskab');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');
  });
  it('has 30, 60 (most popular) and the selector in the first panel', () => {
    setup();
    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveAttribute('aria-labelledby', screen.getAllByRole('tab')[0].id);
    expect(within(screen.getByTestId('card-60')).getByText('Mest populære')).toBeInTheDocument();
    expect(within(screen.getByTestId('card-30')).getByText('Mindste pakke')).toBeInTheDocument();
    const order = Array.from(panel.querySelectorAll('.pc')).map((e) => e.getAttribute('data-testid'));
    expect(order).toEqual(['card-30', 'card-60', 'card-pick']);
  });
  it('the selector defaults to 100 and follows the selection', async () => {
    setup();
    const card = screen.getByTestId('card-pick');
    const select = within(card).getByLabelText('Antal bilag pr. måned') as HTMLSelectElement;
    expect(select.options).toHaveLength(14);
    expect(text(card)).toContain('2.495 kr.');
    expect(within(card).getByRole('link', { name: 'Vælg 100 bilag' })).toBeInTheDocument();
    await userEvent.selectOptions(select, '150');
    expect(text(card)).toContain('Op til 150 bilag');
    expect(text(card)).toContain('3.595 kr.');
    expect(within(card).getByRole('link')).toHaveAttribute('href', '/tilmelding?ydelse=komplet&bilag=150');
    await userEvent.selectOptions(select, 'over');
    expect(text(card.querySelector('.pr') as HTMLElement)).not.toMatch(/\d kr\./);
    expect(text(card)).toContain('Kontakt os');
    expect(within(card).getByRole('link', { name: 'Kontakt os' })).toHaveAttribute('href', '/kontakt');
  });
  it('arrow keys switch tabs and the second panel has three annual cards', async () => {
    setup();
    screen.getAllByRole('tab')[0].focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true');
    const panel = screen.getByRole('tabpanel');
    const cards = Array.from(panel.querySelectorAll('.pc')) as HTMLElement[];
    expect(cards).toHaveLength(3);
    expect(cards.map((c) => text(c).match(/\d\.\d{3} kr\./)?.[0])).toEqual(['3.995 kr.', '5.995 kr.', '1.995 kr.']);
    expect(cards.map((c) => within(c).getByRole('link').getAttribute('href'))).toEqual([
      '/tilmelding?ydelse=aarsregnskab&type=enkeltmand', '/tilmelding?ydelse=aarsregnskab&type=aps', '/tilmelding?ydelse=aarsregnskab&type=holding',
    ]);
    expect(panel.querySelector('.fav')).toBeNull();
    await userEvent.keyboard('{Home}');
    expect(screen.getAllByRole('tab')[0]).toHaveAttribute('aria-selected', 'true');
  });
  it('?fane=aarsregnskab preselects the second tab', () => {
    setup('/?fane=aarsregnskab');
    expect(screen.getAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true');
  });
});
