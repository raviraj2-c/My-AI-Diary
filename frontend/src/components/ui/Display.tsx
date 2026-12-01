import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
}

export const Card: React.FC<CardProps> = ({
  padding = 'md',
  hover = false,
  className = '',
  children,
  ...props
}) => {
  const paddings = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };

  return (
    <div
      className={`bg-surface text-text border border-border rounded-card shadow-soft transition-all duration-200 ${
        hover ? 'hover:-translate-y-0.5 hover:shadow-card' : ''
      } ${paddings[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: 'default' | 'sky' | 'lavender' | 'sage' | 'peach' | 'danger';
  selected?: boolean;
}

export const Chip: React.FC<ChipProps> = ({
  tone = 'default',
  selected = false,
  className = '',
  children,
  ...props
}) => {
  const styles = selected
    ? 'bg-primary-400 text-on-accent border-primary-500 shadow-soft'
    : tone === 'danger'
    ? 'bg-danger text-white border-danger'
    : tone === 'sky'
    ? 'bg-accent-tint text-text border-primary-400/30'
    : tone === 'lavender'
    ? 'bg-lavender-tint text-text border-lavender/30'
    : tone === 'sage'
    ? 'bg-sage-tint text-text border-sage/30'
    : tone === 'peach'
    ? 'bg-peach-tint text-text border-peach/30'
    : 'bg-surface-subtle text-text border-border';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-chip border text-xs font-semibold transition-colors ${styles} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};

export interface StatProps {
  value: string | number;
  label: string;
  className?: string;
}

export const Stat: React.FC<StatProps> = ({ value, label, className = '' }) => (
  <div className={`p-4 bg-surface border border-border rounded-card shadow-soft ${className}`}>
    <div className="text-xl font-semibold text-text">{value}</div>
    <div className="text-xs text-muted mt-1">{label}</div>
  </div>
);

export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-6 w-full' }) => (
  <div
    aria-hidden="true"
    className={`rounded-lg bg-surface-subtle animate-pulse ${className}`}
  />
);

export const SkeletonCard: React.FC<{ lines?: number; className?: string }> = ({ lines = 3, className = '' }) => (
  <div aria-hidden="true" className={`p-5 bg-surface border border-border rounded-card shadow-soft space-y-3 ${className}`}>
    <Skeleton className="h-5 w-1/3" />
    {Array.from({ length: lines }).map((_, idx) => (
      <Skeleton key={idx} className={`h-4 ${idx === lines - 1 ? 'w-2/3' : 'w-full'}`} />
    ))}
  </div>
);

export interface ProgressRingProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  value,
  max = 100,
  size = 56,
  strokeWidth = 4,
  label,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const offset = circumference * (1 - pct);

  return (
    <div
      className="inline-flex items-center gap-2"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-border"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-primary-500 transition-all duration-300"
        />
      </svg>
      {label && <span className="text-xs text-muted">{label}</span>}
    </div>
  );
};
