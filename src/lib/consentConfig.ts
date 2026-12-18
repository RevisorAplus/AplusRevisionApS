/**
 * Samtykkekrævende tredjepart samles her.
 * Tom Clarity-id betyder, at Clarity aldrig indlæses.
 * Runtime læser id'et via clarityProjectId(), så en manglende build-variabel forbliver et no-op.
 */
export const GOOGLE_ADS_ID = 'AW-18068750519';
export const GOOGLE_ADS_CONVERSION = 'AW-18068750519/69UJCISJhJgcELeB7adD';

export const CLARITY_PROJECT_ID = import.meta.env.VITE_CLARITY_PROJECT_ID ?? '';

export function clarityProjectId(): string {
  return (import.meta.env.VITE_CLARITY_PROJECT_ID ?? '').trim();
}

export function marketingActive(): boolean {
  const id: string = GOOGLE_ADS_ID;
  return id.length > 0;
}

export function statistikActive(): boolean {
  return clarityProjectId() !== '';
}
