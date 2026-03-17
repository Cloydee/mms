import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#121212] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1E1E1E] border border-google-red/30 p-8 rounded-2xl space-y-4">
            <h1 className="text-xl font-bold text-google-red">Something went wrong</h1>
            <p className="text-[#9AA0A6] text-sm">
              The application encountered an unexpected error. This might be due to a configuration issue or a network problem.
            </p>
            <div className="bg-black/20 p-4 rounded-md overflow-auto max-h-40">
              <code className="text-xs text-google-red/80 whitespace-pre-wrap">
                {this.state.error?.message}
              </code>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-2 bg-google-blue text-white rounded-md font-medium"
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
