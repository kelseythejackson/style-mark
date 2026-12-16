import * as Sentry from '@sentry/react';
import { scrubText, stripUrl } from './privacy';

/**
 * Error monitoring with Sentry. Off unless VITE_SENTRY_DSN is set at build time.
 * Errors only: no performance tracing and no session replay. Reports carry no colors, brand text
 * or share-link payloads (see privacy.ts), and no IP addresses or cookies.
 */
const DSN = import.meta.env.VITE_SENTRY_DSN as string | undefined;

export function initMonitoring() {
  if (!DSN) return;
  Sentry.init({
    dsn: DSN,
    release: import.meta.env.VITE_SENTRY_RELEASE as string | undefined,
    environment: (import.meta.env.VITE_SENTRY_ENVIRONMENT as string | undefined) ?? import.meta.env.MODE,
    // Sentry's defaults collect user info, cookies, headers and query strings; this app sends none of them
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false, stackFrameVariables: false },
    // Only report errors from the app's own code, not from browser extensions
    allowUrls: [location.origin],
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubCrumb,
  });
}

/** Removes share links, query strings and colors from an error report before it is sent. */
export function scrubEvent<E extends Sentry.ErrorEvent>(event: E): E {
  if (event.request?.url) event.request.url = stripUrl(event.request.url);
  if (event.request?.headers) delete event.request.headers.Referer;
  for (const ex of event.exception?.values ?? []) if (ex.value) ex.value = scrubText(ex.value);
  if (event.message) event.message = scrubText(event.message);
  for (const crumb of event.breadcrumbs ?? []) scrubCrumb(crumb);
  return event;
}

/** Same for breadcrumbs: navigation crumbs carry URLs (and so share links), console crumbs can carry anything. */
export function scrubCrumb(crumb: Sentry.Breadcrumb): Sentry.Breadcrumb {
  for (const key of ['from', 'to', 'url']) if (typeof crumb.data?.[key] === 'string') crumb.data[key] = stripUrl(crumb.data[key]);
  if (crumb.message) crumb.message = scrubText(crumb.message);
  return crumb;
}

/** For React's root error hooks, so every render error is reported once, with its component stack. */
export const reactErrorHandler = Sentry.reactErrorHandler;

/** Report an error the app handled but that we should know about. */
export function report(error: unknown, context: Record<string, string | number | boolean> = {}) {
  if (!DSN) return;
  Sentry.captureException(error, { tags: context });
}

/** A note that shows up alongside any later error, such as a graphics reset. */
export function note(message: string, data?: Record<string, string | number | boolean>) {
  if (!DSN) return;
  Sentry.addBreadcrumb({ category: 'app', message, data, level: 'info' });
}
