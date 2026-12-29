import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected application error' };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0A0B0D] p-6 text-zinc-100">
          <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-[#121418] p-6 space-y-4">
            <h1 className="font-display text-2xl font-bold tracking-wide text-white">
              PUSH-UP DUEL
            </h1>
            <p className="text-sm text-zinc-300">
              Something went wrong while synchronizing data. Reload the application to continue.
            </p>
            <p className="rounded-lg border border-zinc-800 bg-black/40 p-3 font-mono text-xs text-zinc-400 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] w-full rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-semibold text-black hover:bg-[#16A34A]"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
