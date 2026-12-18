import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView } from '../lib/track';

/**
 * Sidevisning sendes i useLayoutEffect, så den ligger før tilmeldingens useEffect
 * og UTM læses på den første sidevisning i besøget.
 */
export function PageTracker() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    trackPageView(pathname);
  }, [pathname]);
  return null;
}
