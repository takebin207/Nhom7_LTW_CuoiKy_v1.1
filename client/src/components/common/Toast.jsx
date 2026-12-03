import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { removeToast } from '../../store/toastSlice';

const ToastItem = ({ toast }) => {
  const dispatch = useDispatch();

  // tu tat sau 3 giay
  useEffect(() => {
    const timer = setTimeout(() => dispatch(removeToast(toast.id)), 3000);
    return () => clearTimeout(timer);
  }, [dispatch, toast.id]);

  const color = toast.type === 'error' ? 'bg-red-600' : 'bg-brand-700';

  return (
    <div className={`${color} flex items-start gap-3 rounded-lg px-4 py-3 text-white shadow-lg`} role="status">
      <span className="flex-1">{toast.message}</span>
      <button onClick={() => dispatch(removeToast(toast.id))} aria-label="Đóng thông báo">
        &times;
      </button>
    </div>
  );
};

const ToastContainer = () => {
  const toasts = useSelector((state) => state.toast);

  return (
    <div className="fixed right-4 bottom-4 z-[60] flex w-72 flex-col gap-2">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
};

export default ToastContainer;
