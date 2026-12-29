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
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application error caught by ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-stone-950 text-stone-200 flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full bg-stone-900 border border-stone-800 rounded-lg p-6 text-center space-y-4">
            <h1 className="text-xl font-bold font-serif text-red-500 uppercase tracking-wider">
              Delve Interrupted
            </h1>
            <p className="text-xs text-stone-400 leading-relaxed">
              Something went wrong while running Infernal Delver. Reload to resume your expedition.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2 bg-red-600 hover:bg-red-500 text-stone-100 font-mono text-xs font-bold uppercase tracking-wider rounded-md cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
