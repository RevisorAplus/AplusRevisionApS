import { GOOGLE_ADS_CONVERSION, GOOGLE_ADS_ID } from './consentConfig';

let loaded = false;

/** Indlæser gtag og konverteringskaldet. Kaldes kun efter samtykke til marketing. */
export function loadAds() {
  if (loaded || typeof document === 'undefined' || !GOOGLE_ADS_ID) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', GOOGLE_ADS_ID);
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GOOGLE_ADS_ID)}`;
  document.head.appendChild(script);
  window.gtag_report_conversion = (url?: string) => {
    const callback = () => {
      if (typeof url !== 'undefined') window.location.assign(url);
    };
    window.gtag?.('event', 'conversion', {
      send_to: GOOGLE_ADS_CONVERSION,
      event_callback: callback,
    });
    return false;
  };
}

export function resetAdsForTests() {
  loaded = false;
  delete window.gtag;
  delete window.gtag_report_conversion;
  delete window.dataLayer;
}
