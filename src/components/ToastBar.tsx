import { RotateCcw, X } from 'lucide-react';
import type { ToastNotice } from '../types';

interface ToastBarProps {
  toast: ToastNotice | null;
  onDismiss: () => void;
}

export function ToastBar({ toast, onDismiss }: ToastBarProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-4 right-4 lg:left-auto lg:right-6 lg:w-[390px] z-50 pointer-events-none flex justify-center lg:justify-end"
    >
      <div className="pointer-events-auto w-full rounded-2xl bg-[#18223A] border border-[var(--border-strong)] shadow-2xl px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--text-primary)] truncate">
            {toast.message}
          </p>
          {toast.detail && (
            <p className="text-xs text-[var(--text-secondary)] truncate">{toast.detail}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {toast.onUndo && (
            <button
              type="button"
              onClick={toast.onUndo}
              className="min-h-[38px] px-3 rounded-xl bg-[var(--accent-gold)]/15 border border-[var(--accent-gold)]/45 text-[var(--accent-gold)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--accent-gold)]/25 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {toast.undoLabel ?? 'Desfazer'}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar aviso"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
