# Security headers

Production builds already carry a Content Security Policy in a `<meta>` tag (see `csp()` in
`vite.config.ts`). A `<meta>` policy can't do everything, so the host should also send these
response headers on every page. They are written for any host; the exact config file depends on
where the app is deployed (`_headers` on Netlify and Cloudflare Pages, `vercel.json` on Vercel,
`add_header` in nginx).

| Header | Value | Why |
| --- | --- | --- |
| `Content-Security-Policy` | The policy in the built `index.html`'s `<meta>` tag, plus `; frame-ancestors 'none'` | `frame-ancestors` stops other sites from framing the app (clickjacking). It only works as a header. |
| `X-Content-Type-Options` | `nosniff` | Browsers use the declared file type, never guess one. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Share links carry the look in the URL hash, which is never sent; this also keeps paths private on outbound links. |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` | The app uses none of these, so nothing embedded can ask for them. |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | HTTPS only, after the first visit. Add it once the domain serves HTTPS everywhere. |
| `Cross-Origin-Opener-Policy` | `same-origin` | Isolates the app's window from pages it opens and pages that open it. |

Cache hashed files under `/assets/` for a year (`Cache-Control: public, max-age=31536000, immutable`)
and `index.html` for no time at all (`Cache-Control: no-cache`), so a deploy reaches people on their
next visit and the .zip chunk never goes missing mid-session.

When analytics or error monitoring is configured, the build adds its origin to `connect-src`
(`https://plausible.io`, and the Sentry ingest host from the DSN). Copy the policy from the built
page so the header and the tag match.

## Checking

After deploying, check the headers with `curl -sI https://<your-domain>/` or a scanner such as
securityheaders.com. Open the app, use every view and an export, and look for `Content-Security-Policy`
errors in the browser console.
