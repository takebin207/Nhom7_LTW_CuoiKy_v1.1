import { useId, type ComponentProps } from 'react';

export interface Option {
  value: string;
  label: string;
}

type SelectProps = ComponentProps<'select'> & {
  label?: string;
  error?: string;
  options: Option[];
  placeholder?: string;
};

const Select = ({ label, error, options, placeholder, className = '', ...rest }: SelectProps) => {
  const id = useId();

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1 block text-sm font-medium">
          {label}
        </label>
      )}
      <select
        id={id}
        className={`w-full rounded-lg border bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-brand-500 dark:bg-slate-900 ${
          error ? 'border-red-500' : 'border-slate-300 dark:border-slate-600'
        }`}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
};

export default Select;
