import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Button, IconButton } from './Button';

export interface TabItem {
  id: string;
  label: string;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
}

export const Tabs: React.FC<TabsProps> = ({ items, value, onChange }) => (
  <div
    role="tablist"
    className="inline-flex max-w-full p-1 rounded-2xl bg-surface-subtle border border-border gap-1 overflow-x-auto"
  >
    {items.map((item) => {
      const active = item.id === value;
      return (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(item.id)}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-150 ${
            active
              ? 'bg-surface text-text shadow-soft border border-border'
              : 'text-muted hover:text-text border border-transparent'
          }`}
        >
          {item.label}
        </button>
      );
    })}
  </div>
);

export const SegmentedControl: React.FC<TabsProps> = ({ items, value, onChange }) => (
  <div role="radiogroup" className="inline-flex p-1 rounded-2xl bg-surface-subtle border border-border gap-1">
    {items.map((item) => {
      const active = item.id === value;
      return (
        <button
          key={item.id}
          type="button"
          role="radio"
          aria-checked={active}
          onClick={() => onChange(item.id)}
          className={`min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
            active
              ? 'bg-primary-400 text-on-accent shadow-soft border border-primary-500/40'
              : 'text-muted hover:text-text hover:bg-surface/60'
          }`}
        >
          {item.label}
        </button>
      );
    })}
  </div>
);

export interface OverlayProps {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel?: string;
  children: React.ReactNode;
}

function useOverlayFocusTrap(open: boolean, onClose: () => void, containerRef: React.RefObject<HTMLDivElement>) {
  useEffect(() => {
    if (!open) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const container = containerRef.current;
    const getFocusable = () =>
      container
        ? Array.from(
            container.querySelectorAll<HTMLElement>(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          )
        : [];

    const first = getFocusable()[0];
    if (first) first.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        const items = getFocusable();
        if (items.length === 0) return;
        const firstEl = items[0];
        const lastEl = items[items.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      if (prevFocused && typeof prevFocused.focus === 'function') {
        prevFocused.focus();
      }
    };
  }, [open, onClose, containerRef]);
}

export const Modal: React.FC<OverlayProps> = ({ open, onClose, title, closeLabel = 'Close', children }) => {
  const ref = useRef<HTMLDivElement>(null);
  useOverlayFocusTrap(open, onClose, ref);
  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div
      className="fixed inset-0 h-[100dvh] w-screen z-50 flex items-center justify-center p-4 bg-ink/55 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={ref} className="w-full max-w-md bg-surface text-text border border-border rounded-3xl shadow-glass p-6 space-y-4 animate-slide-up">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-text">{title}</h2>
          <IconButton label={closeLabel} onClick={onClose}>
            <X size={20} strokeWidth={1.75} />
          </IconButton>
        </div>
        <div>{children}</div>
      </div>
    </div>,
    document.body
  );
};

export const BottomSheet: React.FC<OverlayProps> = ({ open, onClose, title, closeLabel = 'Close', children }) => {
  const ref = useRef<HTMLDivElement>(null);
  useOverlayFocusTrap(open, onClose, ref);
  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div
      className="fixed inset-0 h-[100dvh] w-screen z-50 flex items-end sm:items-center justify-center bg-ink/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={ref} className="w-full sm:max-w-md bg-surface text-text border border-border rounded-t-card sm:rounded-card p-6 space-y-4 animate-slide-up">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-text">{title}</h2>
          <IconButton label={closeLabel} onClick={onClose}>
            <X size={20} strokeWidth={1.75} />
          </IconButton>
        </div>
        <div>{children}</div>
      </div>
    </div>,
    document.body
  );
};

export interface EmptyStateProps {
  icon: React.ReactNode;
  message: string;
  actionLabel: string;
  onAction: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, message, actionLabel, onAction }) => (
  <div className="p-8 text-center bg-surface border border-border rounded-card space-y-4">
    <div className="inline-flex items-center justify-center text-text">{icon}</div>
    <p className="text-sm text-muted">{message}</p>
    <Button variant="primary" onClick={onAction}>
      {actionLabel}
    </Button>
  </div>
);

export interface ToastBannerProps {
  message: string;
  tone?: 'info' | 'danger';
  onDismiss?: () => void;
}

export const Toast: React.FC<ToastBannerProps> = ({ message, tone = 'info', onDismiss }) => (
  <div
    role="status"
    aria-live="polite"
    className={`inline-flex items-center gap-3 px-4 py-2 rounded-card border text-sm font-semibold ${
      tone === 'danger'
        ? 'bg-danger text-white border-danger'
        : 'bg-surface text-text border-border'
    }`}
  >
    <span>{message}</span>
    {onDismiss && (
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center opacity-80 hover:opacity-100">
        <X size={16} strokeWidth={1.75} />
      </button>
    )}
  </div>
);

export interface TooltipProps {
  content: string;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ content, children }) => (
  <span className="relative inline-flex group">
    {children}
    <span
      role="tooltip"
      className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 rounded-card bg-ink text-white text-[11px] font-medium whitespace-nowrap z-40"
    >
      {content}
    </span>
  </span>
);

export interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
    <div className="min-w-0">
      <h1 className="text-xl sm:text-2xl font-semibold text-text tracking-tight">{title}</h1>
      {description && <p className="text-sm text-muted mt-1">{description}</p>}
    </div>
    {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
  </div>
);
