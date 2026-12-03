import type { ApiError } from '../../types';

interface ErrorMessageProps {
  error: ApiError | null;
  onRetry?: () => void;
}

const ErrorMessage = ({ error, onRetry }: ErrorMessageProps) => (
  <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300">
    {error?.message || 'Đã có lỗi xảy ra'}
    {onRetry && (
      <button onClick={onRetry} className="ml-3 underline">
        Thử lại
      </button>
    )}
  </div>
);

export default ErrorMessage;
