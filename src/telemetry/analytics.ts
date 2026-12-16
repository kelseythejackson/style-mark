import { init, track as send } from '@plausible-analytics/tracker';
import { safeProps, stripUrl, type EventProps } from './privacy';

/**
 * Product analytics with Plausible: cookieless, no personal data, so no consent banner.
 * Off unless VITE_PLAUSIBLE_DOMAIN is set at build time; in development events go to the console.
 */
const DOMAIN = import.meta.env.VITE_PLAUSIBLE_DOMAIN as string | undefined;
const ENDPOINT = import.meta.env.VITE_PLAUSIBLE_ENDPOINT as string | undefined;
let on = false;

/** Every event the app sends, with its props. Props are labels and counts only, never colors or text. */
export type Events = {
  'Style chosen': { style: string };
  'Look loaded': { look: string };
  'Look saved': undefined;
  'Exact colors used': { count: number };
  'View opened': { view: string };
  'Contrast failed': { placement: string; layers: string };
  Exported: { format: 'png' | 'zip' | 'code'; size?: string; target?: string };
  'Export failed': { reason: string };
  'Share link copied': undefined;
  'Share link opened': undefined;
  Undo: undefined;
  'Help opened': undefined;
  'Preview stalled': undefined;
};

export function initAnalytics() {
  if (!DOMAIN || on) return;
  init({
    domain: DOMAIN,
    ...(ENDPOINT ? { endpoint: ENDPOINT } : {}),
    // The hash can hold a share link's whole look; the query is never needed
    transformRequest: (p) => ({ ...p, u: stripUrl(p.u), r: p.r ? stripUrl(p.r) : p.r }),
    bindToWindow: false,
  });
  on = true;
}

export function track<E extends keyof Events>(event: E, ...[props]: Events[E] extends undefined ? [] : [Events[E]]) {
  const p = safeProps(props as EventProps | undefined);
  if (!on) {
    if (import.meta.env.DEV && import.meta.env.MODE !== 'test') console.debug('[analytics]', event, p ?? '');
    return;
  }
  try {
    send(event, { props: p });
  } catch {
    // Analytics must never break the app
  }
}

/** Track an event at most once per page load per key, for states that persist (like a failing check). */
const sent = new Set<string>();
export function trackOnce<E extends keyof Events>(key: string, event: E, ...rest: Events[E] extends undefined ? [] : [Events[E]]) {
  if (sent.has(key)) return;
  sent.add(key);
  track(event, ...rest);
}
