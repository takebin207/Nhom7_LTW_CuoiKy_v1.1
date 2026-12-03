import type { ReactNode } from 'react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  action?: ReactNode;
}

const EmptyState = ({ title = 'Chưa có dữ liệu', description, action }: EmptyStateProps) => (
  <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center dark:border-slate-600">
    <p className="font-medium">{title}</p>
    {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export default EmptyState;
