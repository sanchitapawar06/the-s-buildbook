import React from 'react';
import { SignatureLogo } from './SignatureLogo';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Workspace ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendly = `Database access error (${parsed.operationType}): ${parsed.error}`;
        }
      } catch {
        // plain error message
      }
      return (
        <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3ED] flex items-center justify-center p-6">
          <div className="max-w-lg w-full surface-card rounded-lg p-8 text-center">
            <div className="flex justify-center mb-5">
              <SignatureLogo size={52} />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#F0D98A] mb-2">
              Unable to complete that action
            </h2>
            <p className="text-sm text-[#A5A5A5] mb-6 leading-relaxed break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-gold px-5 py-2.5 text-sm cursor-pointer"
            >
              Reload workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
