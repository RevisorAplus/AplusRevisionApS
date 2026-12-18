import { clarityProjectId } from './consentConfig';

let loaded = false;

/** Indlæser Microsofts snippet og giver samtykke via Clarity consent API v2. Tomt id er et no-op. */
export function loadClarity(id = clarityProjectId()) {
  if (!id || loaded || typeof document === 'undefined') return;
  loaded = true;
  window.clarity = window.clarity || function clarity(...args: unknown[]) {
    window.clarity!.q = window.clarity!.q || [];
    window.clarity!.q.push(args);
  };
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${encodeURIComponent(id)}`;
  const first = document.getElementsByTagName('script')[0];
  if (first?.parentNode) first.parentNode.insertBefore(script, first);
  else document.head.appendChild(script);
  window.clarity('consent');
}

export function stopClarity() {
  if (typeof window.clarity === 'function') window.clarity('consent', false);
}

export function resetClarityForTests() {
  loaded = false;
  delete window.clarity;
}
