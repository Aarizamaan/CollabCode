import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--pc-bg)] flex items-center justify-center px-4 pc-grid-bg">
          <div className="max-w-md w-full pc-panel rounded-2xl p-6 text-center space-y-4">
            <h1 className="font-display text-lg font-semibold text-[var(--pc-text)]">Something went wrong</h1>
            <p className="text-sm text-[var(--pc-text-secondary)]">{this.state.message}</p>
            <button
              onClick={() => window.location.assign('/dashboard')}
              className="px-4 py-2 rounded-xl bg-[var(--pc-amber)] hover:bg-[var(--pc-amber-hover)] text-[var(--pc-amber-ink)] text-xs font-semibold transition-colors"
            >
              Return to Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
