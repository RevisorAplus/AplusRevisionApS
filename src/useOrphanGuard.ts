import { useEffect } from 'react';

const SELECTOR = [
  'main p', 'main li', 'main dd', 'main dt', 'main td', 'main label', 'main h1', 'main h2', 'main h3', 'main h4',
  'main small', 'main .callout', 'main .errbox', '.ft p', '.flowfoot span',
].join(',');
const LAST_TWO = /(\S+)[ ](\S+)(\s*)$/;
const MAX_JOINED = 30;

/** Binds the last two words of the final text node with a no-break space, for browsers without text-wrap: pretty. */
export function bindLastWords(root: ParentNode) {
  root.querySelectorAll(SELECTOR).forEach((el) => {
    if (el.closest('.seg')) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let last: Text | null = null;
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if ((n.nodeValue ?? '').trim()) last = n as Text;
    if (!last) return;
    const m = LAST_TWO.exec(last.nodeValue ?? '');
    if (!m || m[1].length + m[2].length + 1 > MAX_JOINED) return;
    last.nodeValue = (last.nodeValue ?? '').replace(LAST_TWO, '$1\u00a0$2$3');
  });
}

export function useOrphanGuard() {
  useEffect(() => {
    let frame = 0;
    const run = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => bindLastWords(document));
    };
    run();
    const observer = new MutationObserver(run);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);
}
