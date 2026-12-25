"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

export interface SectionBoundaryProps {
  id?: string;
  name?: string;
  minHeight?: string;
  className?: string;
  fallback?: ReactNode;
  onError?: (error: Error, info: ErrorInfo) => void;
  children: ReactNode;
}

interface SectionBoundaryState {
  hasError: boolean;
  retryKey: number;
}

export class SectionBoundary extends Component<
  SectionBoundaryProps,
  SectionBoundaryState
> {
  state: SectionBoundaryState = {
    hasError: false,
    retryKey: 0,
  };

  static getDerivedStateFromError(): Partial<SectionBoundaryState> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
    if (process.env.NODE_ENV !== "production") {
      console.error(
        `[SectionBoundary${this.props.name ? `: ${this.props.name}` : ""}]`,
        error,
        info,
      );
    }
  }

  handleRetry = (): void => {
    this.setState((prev) => ({
      hasError: false,
      retryKey: prev.retryKey + 1,
    }));
  };

  render(): ReactNode {
    const { id, name, minHeight, className, fallback, children } = this.props;

    if (this.state.hasError) {
      if (fallback) {
        return fallback;
      }

      return (
        <section
          id={id}
          role="alert"
          aria-live="polite"
          className={
            className
              ? `relative flex w-full flex-col items-center justify-center gap-3 px-6 py-12 text-center ${className}`
              : "relative flex w-full flex-col items-center justify-center gap-3 px-6 py-12 text-center bg-[var(--bg)] text-[var(--ink)]"
          }
          style={minHeight ? { minHeight } : undefined}
        >
          <p className="font-mono text-xs uppercase tracking-widest opacity-60">
            {name ? `${name} unavailable` : "Section unavailable"}
          </p>
          <p className="max-w-md text-sm opacity-75">
            Something went wrong while rendering this section.
          </p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="mt-1 rounded-full border border-current/25 px-4 py-1.5 font-mono text-xs uppercase tracking-wider transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
          >
            Retry
          </button>
        </section>
      );
    }

    return <div key={this.state.retryKey}>{children}</div>;
  }
}

export default SectionBoundary;
