import {CheckCircle2, AlertCircle, Info, X} from 'lucide-react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';

export interface ToastMessage {
  id: string;
  title: string;
  tone?: 'success' | 'info' | 'error';
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({toasts, onDismiss}: ToastContainerProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const tone = toast.tone ?? 'info';
          return (
            <motion.div
              key={toast.id}
              initial={shouldReduceMotion ? false : {opacity: 0, y: 12, scale: 0.98}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={shouldReduceMotion ? undefined : {opacity: 0, y: 8, scale: 0.98}}
              transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
              className="pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-white/95 dark:bg-[#111114]/95 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 shadow-xl"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {tone === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                ) : tone === 'error' ? (
                  <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
                ) : (
                  <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                )}
                <span className="text-xs font-medium text-zinc-950 dark:text-zinc-100 truncate">
                  {toast.title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded transition-colors shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
