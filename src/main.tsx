import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { initAnalytics } from './telemetry/analytics.ts'
import { initMonitoring, reactErrorHandler } from './telemetry/monitoring.ts'

// Both are off unless their IDs are set at build time (see .env.example)
initMonitoring()
initAnalytics()

const reporting = import.meta.env.VITE_SENTRY_DSN
  ? { onUncaughtError: reactErrorHandler(), onCaughtError: reactErrorHandler(), onRecoverableError: reactErrorHandler() }
  : {}

createRoot(document.getElementById('root')!, reporting).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
