import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

const control =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

interface Wrap {
  label?: string;
  hint?: ReactNode;
}

function Label({ label, hint, children }: Wrap & { children: ReactNode }) {
  return (
    <label className="block space-y-1">
      {label && <span className="text-sm font-medium text-slate-700">{label}</span>}
      {children}
      {hint && <span className="block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Input({ label, hint, className = '', ...props }: Wrap & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Label label={label} hint={hint}>
      <input className={`${control} ${className}`} {...props} />
    </Label>
  );
}

export function TextArea({ label, hint, className = '', ...props }: Wrap & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Label label={label} hint={hint}>
      <textarea className={`${control} min-h-24 ${className}`} {...props} />
    </Label>
  );
}

export function Select({ label, hint, className = '', children, ...props }: Wrap & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Label label={label} hint={hint}>
      <select className={`${control} ${className}`} {...props}>
        {children}
      </select>
    </Label>
  );
}
