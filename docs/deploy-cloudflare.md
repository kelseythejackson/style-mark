# Deploying on Cloudflare Pages

## First setup

1. In the Cloudflare dashboard, go to **Workers & Pages > Create > Pages > Connect to Git** and pick
   this repository.
2. Build settings:
   - Framework preset: **None** (or Vite)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Production branch: `main`

   Cloudflare reads the Node version from `.nvmrc`.
3. Under **Settings > Variables and Secrets**, add these for **Production** (and for **Preview** if
   you want preview deploys reported too):

   | Name | Type | Value |
   | --- | --- | --- |
   | `VITE_UMAMI_WEBSITE_ID` | Text | The website's ID from Umami (**Settings > Websites > Edit**) |
   | `VITE_UMAMI_HOST` | Text | Only if you self-host Umami: your instance's URL |
   | `VITE_SENTRY_DSN` | Text | Sentry project's DSN |
   | `SENTRY_ORG` | Text | Sentry organization slug |
   | `SENTRY_PROJECT` | Text | Sentry project slug |
   | `SENTRY_AUTH_TOKEN` | **Secret** | Sentry organization token (release and source map scopes) |

   With none of them set, the site works and sends nothing.
4. Deploy. Every push to `main` deploys to production; every other branch and pull request gets a
   preview URL, which Cloudflare keeps out of search engines.

## What the build gives Cloudflare

- `dist/_headers`: security headers and asset caching, generated to match the page's policy
  ([security-headers.md](security-headers.md)).
- Sentry release and environment from Cloudflare's own `CF_PAGES_COMMIT_SHA` and `CF_PAGES_BRANCH`:
  `main` is `production`, everything else is `preview`.

## Custom domain

Add it under **Custom domains**. Then update the website's domain in Umami, and check the headers with the `curl` command in
[security-headers.md](security-headers.md).

GitHub Actions CI still runs lint, tests, typecheck and the build on every push and pull request.
It doesn't deploy. Turn on **Require status checks** in the repository's branch protection if
failing checks should block merging.
