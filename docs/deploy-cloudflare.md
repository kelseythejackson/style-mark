# Deploying on Cloudflare Workers

The app is a static site, served by a Worker with static assets and no Worker script. Cloudflare
builds it from GitHub (Workers Builds). `wrangler.jsonc` tells it to serve `dist/` and load the app
for any unknown path.

## First setup

1. In the Cloudflare dashboard, go to **Workers & Pages > Create** and import this GitHub
   repository.
2. The Worker is named `style-mark` (live at `https://style-mark.kelseythej.workers.dev`). The name
   must match `name` in `wrangler.jsonc`, or the build fails; rename both together.
3. Build settings (**Settings > Build**):
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy` (the default)
   - Production branch: `main`
4. Under **Settings > Build > Build variables and secrets**, add the variables below. **Not** under
   **Settings > Variables and Secrets**: those are given to a running Worker script, and this app
   only reads its settings while it is built.

   | Name | Secret? | Value |
   | --- | --- | --- |
   | `VITE_UMAMI_WEBSITE_ID` | No | The website's ID from Umami (**Settings > Websites > Edit**) |
   | `VITE_UMAMI_HOST` | No | Only if you self-host Umami: your instance's URL |
   | `VITE_SENTRY_DSN` | No | Sentry project's DSN |
   | `SENTRY_ORG` | No | Sentry organization slug |
   | `SENTRY_PROJECT` | No | Sentry project slug |
   | `SENTRY_AUTH_TOKEN` | **Yes** | Sentry organization token (release and source map scopes) |

   None of the `VITE_` values are secret: they end up in the app's public JavaScript. With none of
   them set, the site works and sends nothing.
5. Redeploy (**Deployments**, then retry the latest build) so the build picks up the variables.

If the first deploy ran before `wrangler.jsonc` existed, Cloudflare may have opened a pull request
with a config it generated. Close it; this repository's file replaces it.

## What the build gives Cloudflare

- `dist/_headers`: security headers and asset caching, generated to match the page's policy
  ([security-headers.md](security-headers.md)). Cloudflare applies it and doesn't serve the file.
- Sentry release and environment from Workers Builds' `WORKERS_CI_COMMIT_SHA` and
  `WORKERS_CI_BRANCH`: `main` is `production`, everything else is `preview`. (Pages' `CF_PAGES_*`
  variables work too.)

## Preview builds

Pushes to other branches build a preview with its own URL, listed under the Worker's **Previews**.
Preview URLs on `workers.dev` are kept out of search engines, but they are public. Build variables
apply to previews too, so a preview build also sends analytics; Umami can filter those visits out by
hostname.

## Custom domain

Add it under the Worker's **Settings > Domains & Routes**. Then update the website's domain in Umami,
and check the headers with the `curl` command in [security-headers.md](security-headers.md).

GitHub Actions CI still runs lint, tests, typecheck and the build on every push and pull request.
It doesn't deploy. Turn on **Require status checks** in the repository's branch protection if
failing checks should block merging.
