import React from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  scope?: 'app' | 'admin' | 'section';
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message ? String(error.message).slice(0, 180) : 'Unexpected rendering error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Log sanitized diagnostic without exposing tokens, storage, or customer PII
    console.error(`[ErrorBoundary:${this.props.scope || 'app'}]`, {
      name: error?.name,
      message: error?.message,
      componentStack: info?.componentStack?.slice(0, 500),
    });
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isSection = this.props.scope === 'section';
    const isAdmin = this.props.scope === 'admin';

    return (
      <div
        role="alert"
        className={
          isSection
            ? 'my-4 rounded-md border border-[#5C4142]/20 bg-[#F3EFE6]/60 p-6 text-center'
            : 'flex min-h-[60vh] flex-col items-center justify-center bg-[#FFFFFF] px-6 py-16 text-center'
        }
      >
        <div className="mx-auto max-w-md space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F3EFE6] text-[#5C4142]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="font-display text-2xl font-normal text-[#5C4142]">
            {this.props.fallbackTitle ||
              (isAdmin ? 'Admin panel encountered an issue' : 'Something went wrong')}
          </h2>
          <p className="font-sans text-sm leading-relaxed text-[#5C4142]/75">
            {this.props.fallbackMessage ||
              'We could not display this section right now. You can try reloading it or return home.'}
          </p>
          {import.meta.env.DEV && this.state.errorMessage && (
            <p className="rounded bg-[#F3EFE6] px-3 py-2 font-mono text-xs text-[#5C4142]">
              {this.state.errorMessage}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex cursor-pointer items-center gap-2 border border-[#5C4142] bg-[#5C4142] px-5 py-2.5 font-sans text-xs font-medium uppercase tracking-[0.1em] text-white transition-opacity hover:opacity-90"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Try Again
            </button>
            {!isSection && (
              <a
                href={isAdmin ? '/admin' : '/'}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#5C4142] bg-white px-5 py-2.5 font-sans text-xs font-medium uppercase tracking-[0.1em] text-[#5C4142] transition-colors hover:bg-[#F3EFE6]"
              >
                <Home className="h-3.5 w-3.5" />
                {isAdmin ? 'Back to Admin' : 'Go Home'}
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }
}
