import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { EASE_OUT, SPRING_UI } from '@/utils/animations';

const ToastContext = createContext(null);

let toastIdCounter = 0;

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const TONES = {
  success: 'text-ok',
  error: 'text-danger',
  warning: 'text-warn',
  info: 'text-brand',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const clearTimer = useCallback((id) => {
    const entry = timersRef.current.get(id);
    if (entry) {
      clearTimeout(entry.timerId);
      timersRef.current.delete(id);
    }
  }, []);

  const removeToast = useCallback(
    (id) => {
      clearTimer(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    },
    [clearTimer]
  );

  const scheduleRemoval = useCallback(
    (id, ms) => {
      const existing = timersRef.current.get(id);
      if (existing?.timerId) clearTimeout(existing.timerId);
      if (ms <= 0) return;
      const timerId = setTimeout(() => removeToast(id), ms);
      timersRef.current.set(id, {
        timerId,
        remaining: ms,
        startedAt: Date.now(),
        hovered: existing?.hovered || false,
        focused: existing?.focused || false,
      });
    },
    [removeToast]
  );

  const pauseToast = useCallback((id, source) => {
    const entry = timersRef.current.get(id);
    if (!entry) return;
    entry[source] = true;
    if (entry.timerId === null) return;
    clearTimeout(entry.timerId);
    const elapsed = entry.startedAt ? Date.now() - entry.startedAt : 0;
    entry.timerId = null;
    entry.remaining = Math.max(800, entry.remaining - elapsed);
    entry.startedAt = null;
  }, []);

  const resumeToast = useCallback(
    (id, source) => {
      const entry = timersRef.current.get(id);
      if (!entry) return;
      entry[source] = false;
      if (entry.hovered || entry.focused || entry.timerId !== null) return;
      scheduleRemoval(id, entry.remaining);
    },
    [scheduleRemoval]
  );

  const showToast = useCallback(
    (message, type = 'info', durationOrOptions = 3800) => {
      const opts =
        typeof durationOrOptions === 'object' && durationOrOptions !== null
          ? durationOrOptions
          : { duration: durationOrOptions };
      const duration = opts.duration ?? (opts.action ? 5500 : 3800);
      const id = ++toastIdCounter;

      setToasts((prev) => [...prev.slice(-3), { id, message, type, action: opts.action || null }]);
      if (duration > 0) {
        scheduleRemoval(id, duration);
      }
      return id;
    },
    [scheduleRemoval]
  );

  useEffect(() => {
    const map = timersRef.current;
    return () => {
      map.forEach((entry) => {
        if (entry.timerId) clearTimeout(entry.timerId);
      });
      map.clear();
    };
  }, []);

  const value = useMemo(() => ({ showToast, removeToast }), [showToast, removeToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="no-print pointer-events-none fixed inset-x-4 top-[max(1rem,env(safe-area-inset-top))] z-1000 flex flex-col gap-2 sm:left-auto sm:right-5 sm:top-20 sm:w-full sm:max-w-95"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const Icon = ICONS[toast.type] || Info;
            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12, transition: { duration: 0.16, ease: EASE_OUT } }}
                transition={SPRING_UI}
                onPointerEnter={() => pauseToast(toast.id, 'hovered')}
                onPointerLeave={() => resumeToast(toast.id, 'hovered')}
                onFocus={() => pauseToast(toast.id, 'focused')}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) {
                    resumeToast(toast.id, 'focused');
                  }
                }}
                className="pointer-events-auto flex items-center gap-2.5 rounded-[14px] border border-line bg-surface pl-3.5 pr-1 py-1.5 text-[14px] font-medium text-ink shadow-(--shadow-float)"
              >
                <Icon className={`h-4.5 w-4.5 shrink-0 ${TONES[toast.type] || TONES.info}`} />
                <span className="min-w-0 flex-1 py-1.5 leading-snug">{toast.message}</span>
                {toast.action && (
                  <button
                    type="button"
                    onClick={() => {
                      const fn = toast.action.onClick;
                      removeToast(toast.id);
                      fn?.();
                    }}
                    className="btn-press inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-[13px] font-semibold text-brand hover:bg-brand-soft"
                  >
                    {toast.action.label}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
