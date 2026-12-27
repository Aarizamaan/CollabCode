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
        <div className="min-h-screen bg-[#090A0D] flex items-center justify-center px-4 pc-grid-bg">
          <div className="max-w-md w-full pc-panel rounded-2xl p-6 text-center space-y-4">
            <h1 className="font-display text-lg font-semibold text-[#F2EFE9]">Something went wrong</h1>
            <p className="text-sm text-[#9499A6]">{this.state.message}</p>
            <button
              onClick={() => window.location.assign('/dashboard')}
              className="px-4 py-2 rounded-xl bg-[#E8A23B] hover:bg-[#f0b152] text-[#090A0D] text-xs font-semibold transition-colors"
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

