import type { Breadcrumb, ErrorEvent } from '@sentry/react';
import { describe, expect, it } from 'vitest';
import { scrubCrumb, scrubEvent } from './monitoring';

describe('scrubEvent', () => {
  it('removes the share link, query, referrer and colors from an error report', () => {
    const event = scrubEvent({
      type: undefined,
      message: 'Color #1b1035 failed',
      request: { url: 'https://app.test/?ref=x#p=LOOK', headers: { Referer: 'https://other.test/#p=LOOK', 'User-Agent': 'UA' } },
      exception: { values: [{ type: 'Error', value: 'Bad stop #ABCDEF in #p=LOOK123' }] },
      breadcrumbs: [{ category: 'navigation', data: { from: '/#p=A', to: '/#p=B' } }, { category: 'console', message: 'set #fff' }],
    } as ErrorEvent);
    expect(JSON.stringify(event)).not.toMatch(/LOOK|#1b1035|#ABCDEF|#fff|ref=x|other\.test/);
    expect(event.request?.url).toBe('https://app.test/');
    expect(event.exception?.values?.[0].value).toBe('Bad stop #[color] in #p=[look]');
    expect(event.request?.headers?.['User-Agent']).toBe('UA');
  });
});

describe('scrubCrumb', () => {
  it('strips URLs from fetch and navigation crumbs', () => {
    const crumb = scrubCrumb({ category: 'fetch', data: { url: 'https://app.test/api?x=1#p=LOOK', method: 'GET' } } as Breadcrumb);
    expect(crumb.data).toEqual({ url: 'https://app.test/api', method: 'GET' });
  });
});
