import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
 id: string;
 message: string;
 type: ToastType;
}

interface ToastContextValue {
 showToast: (message: string, type?: ToastType) => void;
 success: (message: string) => void;
 error: (message: string) => void;
 info: (message: string) => void;
 warning: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
 const [toasts, setToasts] = useState<ToastItem[]>([]);

 const removeToast = useCallback((id: string) => {
 setToasts((prev) => prev.filter((t) => t.id !== id));
 }, []);

 const showToast = useCallback((message: string, type: ToastType = 'info') => {
 const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
 setToasts((prev) => [...prev, { id, message, type }]);

 setTimeout(() => {
 removeToast(id);
 }, 4000);
 }, [removeToast]);

 const success = useCallback((msg: string) => showToast(msg, 'success'), [showToast]);
 const error = useCallback((msg: string) => showToast(msg, 'error'), [showToast]);
 const info = useCallback((msg: string) => showToast(msg, 'info'), [showToast]);
 const warning = useCallback((msg: string) => showToast(msg, 'warning'), [showToast]);

 React.useEffect(() => {
 const handleCustomToast = (e: Event) => {
 const customEvent = e as CustomEvent<{ message: string; type?: ToastType }>;
 if (customEvent.detail?.message) {
 showToast(customEvent.detail.message, customEvent.detail.type || 'info');
 }
 };
 window.addEventListener('minddiary_toast', handleCustomToast);
 return () => window.removeEventListener('minddiary_toast', handleCustomToast);
 }, [showToast]);

 const icons = {
 success: <CheckCircle2 className="h-5 w-5 text-muted shrink-0" />,
 error: <AlertCircle className="h-5 w-5 text-danger shrink-0" />,
 warning: <AlertTriangle className="h-5 w-5 text-text shrink-0" />,
 info: <Info className="h-5 w-5 text-text shrink-0" />
 };

 const bgStyles = {
 success: 'bg-accent-tint border-border text-text ',
 error: 'bg-accent-tint border-danger text-danger ',
 warning: 'bg-accent-tint border-border text-text ',
 info: 'bg-accent-tint border-border text-text '
 };

 return (
 <ToastContext.Provider value={{ showToast, success, error, info, warning }}>
 {children}
 {/* Toast viewport */}
 <div 
 aria-live="polite" 
 className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:w-96 z-50 flex flex-col gap-2 pointer-events-none"
 >
 {toasts.map((toast) => (
 <div
 key={toast.id}
 role="status"
 className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border animate-slide-up transition-all ${bgStyles[toast.type]}`}
 >
 {icons[toast.type]}
 <p className="text-sm font-medium flex-1 pt-0.5 leading-snug">{toast.message}</p>
 <button
 onClick={() => removeToast(toast.id)}
 aria-label="Close notification"
 className="text-muted hover:text-muted p-1 rounded-lg transition-colors"
 >
 <X className="h-4 w-4" />
 </button>
 </div>
 ))}
 </div>
 </ToastContext.Provider>
 );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = (): ToastContextValue => {
 const context = useContext(ToastContext);
 if (!context) {
 throw new Error('useToast must be used within a ToastProvider');
 }
 return context;
};
