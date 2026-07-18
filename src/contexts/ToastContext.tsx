import { createContext, useState, ReactNode, useCallback } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  title?: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastMessage[];
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  addToast: (options: { title?: string; message: string; type?: ToastType; duration?: number }) => void;
  removeToast: (id: string) => void;
}

export const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  const addToast = useCallback((options: { title?: string; message: string; type?: ToastType; duration?: number }) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: ToastMessage = {
      id,
      title: options.title,
      message: options.message,
      type: options.type || 'success',
      duration: options.duration || 4000
    };
    
    setToasts(prev => [...prev, newToast]);

    setTimeout(() => {
      removeToast(id);
    }, options.duration || 4000);
  }, [removeToast]);

  const showToast = useCallback((message: string, type: ToastType = 'success', duration = 4000) => {
    addToast({ message, type, duration });
  }, [addToast]);

  return (
    <ToastContext.Provider value={{ toasts, showToast, addToast, removeToast }}>
      {children}
      
      {/* Toast Render portal */}
      <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        {toasts.map(toast => {
          const bgColor = 
            toast.type === 'success' ? 'bg-success-glow/15 text-success-glow border-success-glow/30' :
            toast.type === 'error' ? 'bg-red-500/15 text-red-400 border-red-500/30' :
            toast.type === 'warning' ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' :
            'bg-primary/15 text-primary border-primary/30';

          return (
            <div
              key={toast.id}
              className={`p-4 rounded-lg border backdrop-blur-md shadow-2xl flex items-start justify-between gap-3 pointer-events-auto animate-slide-in ${bgColor}`}
            >
              <div className="flex flex-col gap-0.5">
                {toast.title && <span className="text-xs font-sans font-bold tracking-tight">{toast.title}</span>}
                <span className="text-[11px] font-mono leading-relaxed">{toast.message}</span>
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-[10px] uppercase font-bold tracking-widest opacity-60 hover:opacity-100 font-mono pt-0.5"
              >
                fechar
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
