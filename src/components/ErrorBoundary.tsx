import { Component, type ErrorInfo, type ReactNode } from 'react';
import { PORTFOLIO_STORAGE_KEY } from '../utils/portfolioLogic';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Portfolio render error:', error, info);
  }

  handleResetAndReload = () => {
    try {
      window.localStorage.removeItem(PORTFOLIO_STORAGE_KEY);
    } catch {
      // Ignore storage restriction
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF9E8] text-[#202020] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#202020]/15 rounded-2xl p-6 space-y-4 text-center shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-[#FFD43B] mx-auto flex items-center justify-center font-display font-extrabold text-lg">
              NZ
            </div>
            <h1 className="font-display text-xl font-bold">Something went wrong</h1>
            <p className="text-sm text-[#202020]/75 leading-relaxed">
              Saved browser data may be outdated or incomplete. Click below to restore default
              portfolio settings and reload cleanly.
            </p>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="px-5 py-2.5 rounded-xl bg-[#FFD43B] border border-[#202020]/15 text-sm font-semibold text-[#202020] cursor-pointer"
            >
              Restore & Reload Portfolio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
