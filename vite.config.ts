import { sentryVitePlugin } from '@sentry/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/** The origin of a URL, or nothing if it isn't one. */
const origin = (url: string | undefined) => {
  try {
    return url ? new URL(url).origin : undefined
  } catch {
    return undefined
  }
}

/**
 * Content Security Policy for production builds. Everything the app loads is its own:
 * scripts, styles, fonts. Images are the art's own blob: and data: URLs (previews,
 * thumbnails, adaptive text fills). Inline styles stay allowed for React's style props and
 * the <noscript> page. Not in dev: Vite's dev server injects inline scripts.
 *
 * The only outside connections are analytics and error reports, and only when they are
 * configured: `extraConnect` adds their origins.
 *
 * A <meta> policy can't set frame-ancestors (clickjacking) or reporting. Send this same policy
 * as a response header from the host, with those added; see docs/security-headers.md.
 */
export function csp(extraConnect: string[] = []) {
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    ['connect-src', "'self'", ...extraConnect].join(' '),
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ')
}

const contentSecurityPolicy = (policy: string): Plugin => ({
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' }],
})

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const plausible = env.VITE_PLAUSIBLE_DOMAIN ? origin(env.VITE_PLAUSIBLE_ENDPOINT) ?? 'https://plausible.io' : undefined
  const sentry = origin(env.VITE_SENTRY_DSN)
  // Source maps go to Sentry from CI only (needs SENTRY_AUTH_TOKEN), then are deleted so they're never served
  const uploadMaps = Boolean(sentry && env.SENTRY_AUTH_TOKEN && env.SENTRY_ORG && env.SENTRY_PROJECT)

  return {
    plugins: [
      react(),
      tailwindcss(),
      contentSecurityPolicy(csp([...new Set([plausible, sentry].filter((o): o is string => Boolean(o)))])),
      uploadMaps &&
        sentryVitePlugin({
          org: env.SENTRY_ORG,
          project: env.SENTRY_PROJECT,
          authToken: env.SENTRY_AUTH_TOKEN,
          release: env.VITE_SENTRY_RELEASE ? { name: env.VITE_SENTRY_RELEASE } : undefined,
          sourcemaps: { filesToDeleteAfterUpload: ['./dist/**/*.map'] },
          telemetry: false,
        }),
    ],
    build: { sourcemap: uploadMaps ? 'hidden' : false },
    server: { port: 5180, strictPort: true },
    preview: { port: 5181, strictPort: true },
  }
})
