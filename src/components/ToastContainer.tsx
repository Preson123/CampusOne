import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useCampus();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styles = {
          success:
            'border-emerald-200 bg-white text-slate-900 shadow-lg shadow-emerald-950/5',
          info: 'border-cyan-200 bg-white text-slate-900 shadow-lg shadow-cyan-950/5',
          warning:
            'border-amber-200 bg-white text-slate-900 shadow-lg shadow-amber-950/5',
          error:
            'border-rose-200 bg-white text-slate-900 shadow-lg shadow-rose-950/5',
        }[toast.variant];

        const Icon = {
          success: CheckCircle2,
          info: Info,
          warning: AlertTriangle,
          error: XCircle,
        }[toast.variant];

        const iconColor = {
          success: 'text-emerald-500',
          info: 'text-cyan-500',
          warning: 'text-amber-500',
          error: 'text-rose-500',
        }[toast.variant];

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-xl border p-3.5 transition-all ${styles}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-600">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
