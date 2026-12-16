import { safeProps, stripUrl, type EventProps } from './privacy';

/**
 * Product analytics with Umami: cookieless, no personal data, so no consent banner.
 * Off unless VITE_UMAMI_WEBSITE_ID is set at build time; in development events go to the console.
 *
 * Events are posted straight to Umami's /api/send rather than through Umami's tracker script,
 * so the page loads no third-party code and every field sent is listed here.
 */
const WEBSITE = import.meta.env.VITE_UMAMI_WEBSITE_ID as string | undefined;
/** Umami Cloud by default; set to your own instance's URL if you self-host. */
const HOST = ((import.meta.env.VITE_UMAMI_HOST as string | undefined) || 'https://gateway.umami.is').replace(/\/$/, '');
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
  'Brand start shown': undefined;
  'Brand start skipped': undefined;
  'Brand colors from image': { count: number };
  'Brand option used': { style: string; round: number; colors: number; mood: string };
};

/** Local and automated visits would skew the numbers, as Umami's own tracker also avoids. */
const ignored = () => /^localhost$|^127(\.\d+){0,2}\.\d+$|^\[::1?\]$/.test(location.hostname) || location.protocol === 'file:' || navigator.webdriver;

/** One request to Umami. Pageviews are events without a name. */
function send(name?: string, data?: EventProps) {
  const payload = {
    website: WEBSITE,
    hostname: location.hostname,
    language: navigator.language,
    screen: `${screen.width}x${screen.height}`,
    title: document.title,
    // Path only: the hash holds a share link's whole look, and the query is never needed
    url: stripUrl(location.pathname),
    referrer: document.referrer ? stripUrl(document.referrer) : '',
    ...(name ? { name, data } : {}),
  };
  // keepalive lets an event sent just before the tab closes still arrive
  fetch(`${HOST}/api/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'event', payload }),
    keepalive: true,
    credentials: 'omit',
  }).catch(() => {
    // Analytics must never break the app
  });
}

export function initAnalytics() {
  if (!WEBSITE || on || ignored()) return;
  on = true;
  send(); // the page view
}

export function track<E extends keyof Events>(event: E, ...[props]: Events[E] extends undefined ? [] : [Events[E]]) {
  const p = safeProps(props as EventProps | undefined);
  if (!on) {
    if (import.meta.env.DEV && import.meta.env.MODE !== 'test') console.debug('[analytics]', event, p ?? '');
    return;
  }
  send(event, p);
}

/** Track an event at most once per page load per key, for states that persist (like a failing check). */
const sent = new Set<string>();
export function trackOnce<E extends keyof Events>(key: string, event: E, ...rest: Events[E] extends undefined ? [] : [Events[E]]) {
  if (sent.has(key)) return;
  sent.add(key);
  track(event, ...rest);
}
