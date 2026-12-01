import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({ label, hint, error, id, className = '', ...props }) => {
  const inputId = id || (label ? `ui-input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  const msgId = inputId ? `${inputId}-msg` : undefined;
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-text">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={msgId && (error || hint) ? msgId : undefined}
        className={`w-full min-h-[44px] px-3 py-2 rounded-card bg-surface text-text border ${error ? 'border-danger' : 'border-border'} text-sm placeholder:text-muted ${className}`}
        {...props}
      />
      {error && <p id={msgId} className="text-xs text-danger">{error}</p>}
      {!error && hint && <p id={msgId} className="text-xs text-muted">{hint}</p>}
    </div>
  );
};

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea: React.FC<TextareaProps> = ({ label, hint, error, id, className = '', ...props }) => {
  const areaId = id || (label ? `ui-textarea-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  const msgId = areaId ? `${areaId}-msg` : undefined;
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={areaId} className="block text-xs font-semibold text-text">
          {label}
        </label>
      )}
      <textarea
        id={areaId}
        aria-invalid={error ? true : undefined}
        aria-describedby={msgId && (error || hint) ? msgId : undefined}
        className={`w-full px-3 py-2 rounded-card bg-surface text-text border ${error ? 'border-danger' : 'border-border'} text-sm placeholder:text-muted ${className}`}
        {...props}
      />
      {error && <p id={msgId} className="text-xs text-danger">{error}</p>}
      {!error && hint && <p id={msgId} className="text-xs text-muted">{hint}</p>}
    </div>
  );
};

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Select: React.FC<SelectProps> = ({ label, hint, error, id, className = '', children, ...props }) => {
  const selectId = id || (label ? `ui-select-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  const msgId = selectId ? `${selectId}-msg` : undefined;
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-semibold text-text">
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={msgId && (error || hint) ? msgId : undefined}
        className={`w-full min-h-[44px] px-3 py-2 rounded-card bg-surface text-text border ${error ? 'border-danger' : 'border-border'} text-sm ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p id={msgId} className="text-xs text-danger">{error}</p>}
      {!error && hint && <p id={msgId} className="text-xs text-muted">{hint}</p>}
    </div>
  );
};

export type DateFieldProps = Omit<InputProps, 'type'>;

export const DateField: React.FC<DateFieldProps> = ({ className = '', ...props }) => (
  <Input
    type="date"
    className={className}
    {...props}
  />
);

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

export const Toggle: React.FC<ToggleProps> = ({ checked, onChange, label, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`inline-flex items-center w-11 h-6 rounded-chip border transition-colors p-0.5 ${
      checked ? 'bg-accent border-ink' : 'bg-surface border-border'
    } disabled:opacity-50`}
  >
    <span
      className={`w-4 h-4 rounded-chip transition-transform ${
        checked ? 'translate-x-5 bg-ink' : 'translate-x-0 bg-text'
      }`}
    />
  </button>
);

export interface SliderProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Slider: React.FC<SliderProps> = ({ label, id, className = '', ...props }) => {
  const sliderId = id || (label ? `ui-slider-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={sliderId} className="block text-xs font-semibold text-text">
          {label}
        </label>
      )}
      <input
        id={sliderId}
        type="range"
        className={`w-full accent-text cursor-pointer ${className}`}
        {...props}
      />
    </div>
  );
};
