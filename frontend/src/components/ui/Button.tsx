import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'calm' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode | React.ComponentType<{ className?: string }>;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  disabled,
  className = '',
  children,
  ...props
}) => {
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-gradient-to-r from-primary-400 to-primary-500 text-on-accent border border-primary-500/40 shadow-soft hover:from-primary-500 hover:to-primary-600 hover:text-white',
    secondary:
      'bg-surface text-text border border-border shadow-soft hover:bg-surface-subtle',
    outline:
      'bg-surface text-text border border-border hover:bg-accent-tint hover:border-primary-400/50',
    calm:
      'bg-accent-tint text-text border border-primary-400/30 hover:bg-primary-200/70 dark:hover:bg-primary-800/40',
    ghost:
      'bg-transparent text-text border border-transparent hover:bg-accent-tint',
    danger:
      'bg-danger text-white border border-danger shadow-soft hover:bg-danger/90',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'min-h-[44px] px-3.5 py-2 text-xs',
    md: 'min-h-[44px] px-4 py-2.5 text-sm',
    lg: 'min-h-[48px] px-6 py-3 text-base',
  };

  const renderIcon = () => {
    if (loading) {
      return <Loader2 className="h-4 w-4 animate-spin shrink-0" />;
    }
    if (!icon) return null;
    if (React.isValidElement(icon)) return icon;
    const IconComp = icon as React.ComponentType<{ className?: string }>;
    return <IconComp className="h-4 w-4 shrink-0" />;
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-card font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {renderIcon()}
      {children}
    </button>
  );
};

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: 'ghost' | 'secondary' | 'danger';
}

export const IconButton: React.FC<IconButtonProps> = ({
  label,
  variant = 'ghost',
  className = '',
  children,
  ...props
}) => {
  const variants: Record<NonNullable<IconButtonProps['variant']>, string> = {
    ghost: 'bg-transparent text-text hover:bg-accent-tint border border-transparent',
    secondary: 'bg-surface text-text border border-border shadow-soft hover:bg-surface-subtle',
    danger: 'bg-danger text-white border border-danger hover:bg-danger/90',
  };

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-card transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
