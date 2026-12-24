import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Unhandled UI error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBFBFD] flex flex-col items-center justify-center p-6 text-center">
          <BrandLogo size="lg" variant="dark" className="mb-8" />
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#E5E7EB] p-8 card-shadow">
            <div className="w-12 h-12 rounded-xl bg-[#FDE5E2] text-[#EC6856] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-[#1A1E36] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#64748B] mb-6">
              حدث خطأ غير متوقع. يرجى إعادة تحميل الصفحة للمتابعة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F49A38] text-white font-bold hover:bg-[#E58A28] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload / إعادة التحميل</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
