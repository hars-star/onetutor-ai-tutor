import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, Info, AlertTriangle, X, XCircle } from 'lucide-react';

export type ToastKind = 'success' | 'info' | 'warning' | 'error';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  kind: ToastKind;
  createdAt: string;
  read: boolean;
}

interface ToastContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  notify: (title: string, message?: string, kind?: ToastKind) => void;
  markAllRead: () => void;
  clearNotifications: () => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'welcome-1',
    title: 'Adaptive Study Plan Ready',
    message: 'Your personalized revision missions for Physics & Mathematics are synced.',
    kind: 'info',
    createdAt: new Date(Date.now() - 1800000).toISOString(),
    read: false,
  },
  {
    id: 'streak-1',
    title: '4-Day Learning Streak Active',
    message: 'Complete 5 more questions today to hit your daily mastery target (+50 XP).',
    kind: 'success',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    read: false,
  },
];

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Array<{ id: string; title: string; message: string; kind: ToastKind }>>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);

  const notify = useCallback((title: string, message = '', kind: ToastKind = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, message, kind }]);
    setNotifications((prev) => [
      { id, title, message, kind, createdAt: new Date().toISOString(), read: false },
      ...prev.slice(0, 19),
    ]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <ToastContext.Provider
      value={{ notifications, unreadCount, notify, markAllRead, clearNotifications }}
    >
      {children}

      {/* Floating Toast Container */}
      <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2">
        {toasts.map((t) => {
          const Icon =
            t.kind === 'success'
              ? CheckCircle2
              : t.kind === 'warning'
              ? AlertTriangle
              : t.kind === 'error'
              ? XCircle
              : Info;
          const borderClass =
            t.kind === 'success'
              ? 'border-emerald-200 dark:border-emerald-800/60'
              : t.kind === 'warning'
              ? 'border-amber-200 dark:border-amber-800/60'
              : t.kind === 'error'
              ? 'border-rose-200 dark:border-rose-800/60'
              : 'border-blue-200 dark:border-blue-800/60';
          const iconColor =
            t.kind === 'success'
              ? 'text-emerald-600'
              : t.kind === 'warning'
              ? 'text-amber-500'
              : t.kind === 'error'
              ? 'text-rose-600'
              : 'text-blue-600';

          return (
            <div
              key={t.id}
              className={`animate-fade-slide pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white/95 p-4 shadow-xl backdrop-blur-md dark:bg-slate-900/95 ${borderClass}`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 dark:text-white">{t.title}</div>
                {t.message && (
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{t.message}</p>
                )}
              </div>
              <button
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                className="rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
