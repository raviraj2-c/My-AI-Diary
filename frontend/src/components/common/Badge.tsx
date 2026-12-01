import React, { HTMLAttributes, ReactNode } from 'react';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
 children: ReactNode;
 variant?: 'default' | 'primary' | 'calm' | 'warm' | 'danger';
 size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
 children,
 variant = 'default',
 size = 'md',
 className = '',
 ...props
}) => {
 const sizeStyles = {
 sm: 'text-[11px] px-2 py-0.5',
 md: 'text-xs px-2.5 py-1',
 };

 const variantStyles = {
 default: 'bg-surface text-muted ',
 primary: 'bg-accent-tint text-text border border-border ',
 calm: 'bg-accent-tint text-text border border-border ',
 warm: 'bg-accent-tint text-text border border-border ',
 danger: 'bg-accent-tint text-danger border border-danger ',
 };

 return (
 <span
 className={`inline-flex items-center font-medium rounded-full transition-colors ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
 {...props}
 >
 {children}
 </span>
 );
};
