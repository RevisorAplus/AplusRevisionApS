type Listener = () => void;

const listeners = new Set<Listener>();

/** Genåbner cookie-banneret i Tilpas-tilstand. */
export function openCookieSettings() {
  listeners.forEach((fn) => fn());
}

export function subscribeCookieSettings(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
