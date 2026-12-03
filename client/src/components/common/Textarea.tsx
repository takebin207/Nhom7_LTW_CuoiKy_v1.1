import { useId, type ComponentProps } from 'react';

type TextareaProps = ComponentProps<'textarea'> & {
  label?: string;
  error?: string;
};

const Textarea = ({ label, error, className = '', rows = 3, ...rest }: TextareaProps) => {
  const id = useId();

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1 block text-sm font-medium">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        className={`w-full rounded-lg border bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-brand-500 dark:bg-slate-900 ${
          error ? 'border-red-500' : 'border-slate-300 dark:border-slate-600'
        }`}
        {...rest}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
};

export default Textarea;
