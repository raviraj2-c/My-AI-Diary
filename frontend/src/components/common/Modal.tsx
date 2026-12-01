import React, { useEffect, ReactNode } from 'react';
import { X } from 'lucide-react';

export interface ModalProps {
 isOpen: boolean;
 onClose: () => void;
 title?: string;
 description?: string;
 children: ReactNode;
 maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
}

export const Modal: React.FC<ModalProps> = ({
 isOpen,
 onClose,
 title,
 description,
 children,
 maxWidth = 'md'
}) => {
 useEffect(() => {
 const handleKeyDown = (e: KeyboardEvent) => {
 if (e.key === 'Escape' && isOpen) {
 onClose();
 }
 };
 if (isOpen) {
 document.body.style.overflow = 'hidden';
 window.addEventListener('keydown', handleKeyDown);
 }
 return () => {
 document.body.style.overflow = 'unset';
 window.removeEventListener('keydown', handleKeyDown);
 };
 }, [isOpen, onClose]);

 if (!isOpen) return null;

 const maxWidthClasses = {
 sm: 'max-w-sm',
 md: 'max-w-md',
 lg: 'max-w-lg',
 xl: 'max-w-xl',
 };

 return (
 <div
 role="dialog"
 aria-modal="true"
 className="fixed inset-0 z-50 flex items-center justify-center p-4"
 >
 {/* Backdrop */}
 <div
 className="fixed inset-0 bg-surface transition-opacity"
 onClick={onClose}
 aria-hidden="true"
 />

 {/* Dialog card */}
 <div
 className={`relative w-full ${maxWidthClasses[maxWidth]} bg-surface border border-border rounded-2xl p-6 z-10 animate-slide-up text-left`}
 >
 <div className="flex items-start justify-between mb-4">
 <div>
 {title && (
 <h3 className="text-lg font-semibold text-muted ">
 {title}
 </h3>
 )}
 {description && (
 <p className="text-sm text-muted mt-1">
 {description}
 </p>
 )}
 </div>
 <button
 onClick={onClose}
 aria-label="Close dialog"
 className="text-muted hover:text-muted p-1 rounded-lg transition-colors"
 >
 <X className="h-5 w-5" />
 </button>
 </div>

 <div>{children}</div>
 </div>
 </div>
 );
};
