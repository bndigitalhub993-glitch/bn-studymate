import React, { Component, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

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
    let message = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(message);
      if (parsed?.error) message = parsed.error;
    } catch {
      // plain string
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error) {
    console.error('Uncaught application error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F0FF] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E9E1F2] rounded-2xl p-8 text-center">
            <div className="flex justify-center mb-5">
              <BrandLogo variant="compact" />
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#F5F0FF] text-[#6D28D9] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#241B35]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#756B82] break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#4C1D95] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reload BN StudyMate
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
