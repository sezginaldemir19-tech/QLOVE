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
      message: error?.message || 'Beklenmeyen bir hata oluştu.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0F1115] text-[#F4F1EA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#181B22] border border-white/10 rounded-2xl p-6 text-center space-y-4">
            <h1 className="font-display text-xl font-bold text-[#F46036]">
              Bağlantı veya Veri Hatası
            </h1>
            <p className="text-sm text-slate-300">
              İşlem sırasında bir sorun oluştu. Lütfen sayfayı yenileyip tekrar dene.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#2EC4B6] text-[#0F1115] font-semibold text-sm cursor-pointer"
            >
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
