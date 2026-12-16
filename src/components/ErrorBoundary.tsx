import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { children: ReactNode };
type State = { error: Error | null };

/**
 * Last line of defense: a render error anywhere shows this screen instead of a blank page.
 * Deliberately free of the store and the renderer, since either could be what broke.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Sentry gets this through React's root error hooks (main.tsx), with the component stack
    console.error('[brand-gradient] render error:', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <main className="grid min-h-dvh place-items-center bg-bench p-6">
        <section aria-labelledby="crash-h" className="w-full max-w-md rounded-2xl bg-plate p-6 ring-1 ring-hair">
          <h1 id="crash-h" className="text-[20px] font-semibold">
            Something went wrong
          </h1>
          <p className="mt-2 text-[14px] text-mid">
            Brand Gradient hit an error it couldn't recover from. Your current look and saved looks are kept in this browser, so reloading
            picks up where you left off.
          </p>
          <div className="mt-5 flex items-center gap-4">
            <button
              type="button"
              autoFocus
              onClick={() => location.reload()}
              className="rounded-lg bg-graphite px-4 py-2 text-[13px] font-medium text-white hover:bg-black"
            >
              Reload
            </button>
          </div>
          <details className="mt-5 text-[12px] text-mid">
            <summary className="cursor-pointer">Error details</summary>
            <pre className="mt-2 overflow-auto whitespace-pre-wrap rounded-md bg-bench p-2 font-mono">{error.message}</pre>
          </details>
        </section>
      </main>
    );
  }
}
