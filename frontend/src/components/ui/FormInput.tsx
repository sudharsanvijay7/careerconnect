import { useId, type InputHTMLAttributes, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../utils/format';

const fieldBase =
  'block w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:bg-slate-50 disabled:text-slate-500';

interface FieldWrapProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  id: string;
  children: React.ReactNode;
  className?: string;
}

function FieldWrap({ label, error, hint, required, id, children, className }: FieldWrapProps) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

interface BaseProps {
  label?: string;
  error?: string;
  hint?: string;
  wrapperClassName?: string;
}

export function FormInput({
  label,
  error,
  hint,
  wrapperClassName,
  className,
  ref,
  ...rest
}: BaseProps & InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  const id = useId();
  return (
    <FieldWrap id={id} label={label} error={error} hint={hint} required={rest.required} className={wrapperClassName}>
      <input
        id={id}
        ref={ref}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(fieldBase, 'h-10', error ? 'border-red-400' : 'border-slate-300', className)}
        {...rest}
      />
    </FieldWrap>
  );
}

export function FormTextarea({
  label,
  error,
  hint,
  wrapperClassName,
  className,
  ref,
  ...rest
}: BaseProps & TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) {
  const id = useId();
  return (
    <FieldWrap id={id} label={label} error={error} hint={hint} required={rest.required} className={wrapperClassName}>
      <textarea
        id={id}
        ref={ref}
        rows={rest.rows ?? 4}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(fieldBase, 'py-2.5', error ? 'border-red-400' : 'border-slate-300', className)}
        {...rest}
      />
    </FieldWrap>
  );
}

export function FormSelect({
  label,
  error,
  hint,
  wrapperClassName,
  className,
  children,
  ref,
  ...rest
}: BaseProps & SelectHTMLAttributes<HTMLSelectElement> & { ref?: Ref<HTMLSelectElement> }) {
  const id = useId();
  return (
    <FieldWrap id={id} label={label} error={error} hint={hint} required={rest.required} className={wrapperClassName}>
      <select
        id={id}
        ref={ref}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(fieldBase, 'h-10 pr-8', error ? 'border-red-400' : 'border-slate-300', className)}
        {...rest}
      >
        {children}
      </select>
    </FieldWrap>
  );
}
