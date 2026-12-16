# Analytics and error monitoring

Both are **off** unless their variables are set at build time (see `.env.example`). Local
development and pull-request builds send nothing; in development, analytics events are logged to
the console instead (`[analytics]`).

## What is never sent

A look's colors, its headline and button text, saved-look names and share links are a brand's
unreleased work, so none of them leave the browser:

- URLs are reported without their hash or query (share links keep the whole look in the hash).
- Event props are short labels and numbers only. Anything that looks like a color or an encoded
  look, or is longer than 40 characters, is dropped (`src/telemetry/privacy.ts`, with tests).
- Error messages have hex colors and share-link payloads replaced before sending.
- Sentry collects no user info, IP-derived identity, cookies, headers, query strings or local
  variables. No session replay and no performance tracing.

Umami sets no cookies and stores nothing on the device, so no consent banner is needed. Check
this against your own legal requirements. The app posts events straight to Umami's `/api/send`
instead of loading Umami's script, so no third-party code runs on the page; the full request is in
`src/telemetry/analytics.ts`. Visits from `localhost` and automated browsers aren't counted.

## Analytics events (Umami)

Each visit also sends one page view (path only).

| Event | Props | Question it answers |
| --- | --- | --- |
| Style chosen | style | Which styles do people use? |
| Look loaded | look (starter name, or `saved`) | Which starting points work? |
| Look saved | | Do people come back to their looks? |
| Exact colors used | count | How often does the text-safe lightening get turned off? |
| View opened | view | Do people reach In context and Outputs? |
| Contrast failed | placement, layers | Where does the art fail readability? Once per combination per visit. |
| Exported | format, size or target | What do people take away? |
| Export failed | reason | How often, and why (context, memory, zip-load)? |
| Share link copied / opened | | Is sharing used? |
| Undo | | Is undo found? |
| Help opened | | Is Help needed, and how often? |
| Preview stalled | | How often does WebGL fail to recover? |

Umami shows custom events and their properties under **Events** with no setup.

### Free plan limits

Umami Cloud's free Hobby plan covers one website, 100K events a month and six months of data
(checked December 2026). Each stored event property also counts as an event, so an export with
`format` and `size` costs three. Collection pauses for the rest of the month at the limit; the app
itself is unaffected. If that gets close, drop props you don't use from `Events` in
`analytics.ts`, or self-host Umami and set `VITE_UMAMI_HOST`.

## Error reports (Sentry)

- Every React render error, with its component stack (through React's root error hooks).
- Export failures, tagged `area: export` and `reason`.
- A WebGL context that isn't restored within 4 seconds, tagged `area: renderer`.
- Graphics resets are recorded as breadcrumbs, so they show up alongside any later error.
- Only errors from the app's own origin; errors from browser extensions are ignored.

### Source maps

The Cloudflare Pages build uploads source maps to Sentry when `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`
and `SENTRY_PROJECT` are set there (see [deploy-cloudflare.md](deploy-cloudflare.md)), then deletes
them from `dist` so they are never served. The release is the deployed commit, so each error points
at the code that was live. CI builds without any of these and uploads nothing.
