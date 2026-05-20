"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { reportCrash } from "@/lib/error-reporter";

interface Props {
  children: ReactNode;
  /** Custom fallback. If omitted the built-in panel is shown. */
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Catches React render errors anywhere in the subtree.
 * Reports them to the backend via reportCrash() (fire-and-forget).
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    reportCrash(error, {
      componentStack: info.componentStack ?? undefined,
      digest: (info as { digest?: string }).digest,
    });
  }

  private reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    if (this.props.fallback) return this.props.fallback;

    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/20 bg-rose-500/10">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            className="h-7 w-7 text-rose-400"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-rose-200">Something went wrong</p>
          <p className="max-w-xs text-xs text-[var(--es-text-muted)]">
            This part of the page crashed. The error has been reported automatically.
          </p>
          {this.state.error?.message ? (
            <p className="mt-1 rounded-lg bg-white/5 px-3 py-1.5 font-mono text-[11px] text-rose-300/80">
              {this.state.error.message.slice(0, 120)}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={this.reset}
          className="rounded-full border border-white/15 px-4 py-2 text-xs text-[var(--es-text-soft)] transition hover:border-rose-400/30 hover:bg-white/5"
        >
          Try again
        </button>
      </div>
    );
  }
}
