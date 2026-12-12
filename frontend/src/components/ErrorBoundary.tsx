import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message?: string;
}

/**
 * Prevents a single render error from turning the whole app into a blank page.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Unhandled UI error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6 font-['Inter',sans-serif]">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3 shadow-sm">
            <div className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto text-lg font-bold">
              !
            </div>
            <h1 className="text-base font-bold text-slate-900">Terjadi kesalahan pada antarmuka</h1>
            <p className="text-xs text-slate-500 leading-relaxed">
              Halaman gagal dirender. Silakan muat ulang. Jika masalah berulang, hubungi administrator.
            </p>
            {this.state.message && (
              <p className="text-[10px] text-slate-400 font-mono break-words">{this.state.message}</p>
            )}
            <button
              onClick={() => window.location.reload()}
              className="mt-2 inline-flex items-center justify-center px-4 py-2 rounded bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
