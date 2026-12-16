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

Plausible sets no cookies and stores nothing on the device, so no consent banner is needed. Check
this against your own legal requirements.

## Analytics events (Plausible)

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

In Plausible, add each event name under **Site settings > Goals > Custom event**, and add the prop
names under **Custom properties**, or the dashboard won't show them.

## Error reports (Sentry)

- Every React render error, with its component stack (through React's root error hooks).
- Export failures, tagged `area: export` and `reason`.
- A WebGL context that isn't restored within 4 seconds, tagged `area: renderer`.
- Graphics resets are recorded as breadcrumbs, so they show up alongside any later error.
- Only errors from the app's own origin; errors from browser extensions are ignored.

### Source maps

CI uploads source maps on pushes to `main` when these are set in the GitHub repository
(**Settings > Secrets and variables > Actions**):

- Variables: `SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `PLAUSIBLE_DOMAIN`
- Secret: `SENTRY_AUTH_TOKEN` (an organization token with the release and source map scopes)

The maps are deleted from `dist` after upload, so they are never served. Your host must build with
the same `VITE_` variables if it builds the site itself rather than deploying CI's output.
