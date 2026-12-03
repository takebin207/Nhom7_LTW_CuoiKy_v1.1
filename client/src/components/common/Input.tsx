import { useId, type ComponentProps } from 'react';

// React 19 cho truyen ref nhu prop thuong nen khong can forwardRef
type InputProps = ComponentProps<'input'> & {
  label?: string;
  error?: string;
};

const Input = ({ label, error, className = '', ref, ...rest }: InputProps) => {
  const id = useId();

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1 block text-sm font-medium">
          {label}
        </label>
      )}
      <input
        id={id}
        ref={ref}
        className={`w-full rounded-lg border bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-brand-500 dark:bg-slate-900 ${
          error ? 'border-red-500' : 'border-slate-300 dark:border-slate-600'
        }`}
        aria-invalid={Boolean(error)}
        {...rest}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
};

export default Input;
