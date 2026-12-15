import { describe, expect, it } from 'vitest';
import { bindLastWords } from './useOrphanGuard';

describe('bindLastWords', () => {
  it('joins the last two words of the final text node and is idempotent', () => {
    document.body.innerHTML = '<main><p>Du betaler ikke nu. Faktureres efterfølgende.</p><h3>Fjordlys Holding ApS</h3><p>Ord</p><li>Lang tekst <a href="/x">link</a> her slut</li></main>';
    bindLastWords(document);
    bindLastWords(document);
    const t = Array.from(document.querySelectorAll('main > *')).map((e) => e.textContent);
    expect(t[0]).toBe('Du betaler ikke nu. Faktureres\u00a0efterfølgende.');
    expect(t[1]).toBe('Fjordlys Holding\u00a0ApS');
    expect(t[2]).toBe('Ord');
    expect(t[3]).toBe('Lang tekst link her\u00a0slut');
  });
  it('leaves very long pairs alone', () => {
    document.body.innerHTML = '<main><p>aaaaaaaaaaaaaaaaaaaa bbbbbbbbbbbbbbbbbbbb</p></main>';
    bindLastWords(document);
    expect(document.querySelector('p')?.textContent).toBe('aaaaaaaaaaaaaaaaaaaa bbbbbbbbbbbbbbbbbbbb');
  });
});
