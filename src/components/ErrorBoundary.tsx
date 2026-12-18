import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyDetail =
        'Something went wrong while loading this section. Please refresh and try again.';
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed.error) {
          friendlyDetail = `${parsed.operationType ?? 'Operation'} (${parsed.path ?? 'data'}): ${parsed.error}`;
        }
      } catch {
        // Non-JSON runtime error message
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0B090A] px-6 text-[#F6F1E7]">
          <div className="w-full max-w-lg border border-[#D9B668]/35 bg-[#140C0E] p-8">
            <p className="text-xs tracking-[0.22em] text-[#D9B668] uppercase">
              Our Story · Archive Notice
            </p>
            <h1 className="font-display mt-3 text-3xl text-[#F6F1E7]">
              Unable to Complete Request
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#DFD5C3]">
              {friendlyDetail}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 min-h-[44px] bg-[#D9B668] px-5 py-2.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E6CB8E]"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
