/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_LEAD_DRY_RUN?: string;
  readonly VITE_LEAD_TEST_MODE?: string;
  readonly VITE_CLARITY_PROJECT_ID?: string;
}

interface ClarityFn {
  (...args: unknown[]): void;
  q?: unknown[][];
}

interface Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  gtag_report_conversion?: (url?: string) => boolean;
  clarity?: ClarityFn;
}
