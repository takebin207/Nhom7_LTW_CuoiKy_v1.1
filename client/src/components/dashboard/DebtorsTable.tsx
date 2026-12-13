import { useState } from 'react';
import { statsApi } from '../../api/statsApi';
import { useCountdown } from '../../hooks/useCountdown';
import type { ApiError, DebtorItem } from '../../types';

interface Props {
  debtors: DebtorItem[];
  loading: boolean;
}

export function DebtorsTable({ debtors, loading }: Props) {
  const [selected, setSelected] = useState<DebtorItem | null>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string; previewUrl?: string } | null>(null);
  const { secondsLeft, isRunning, start } = useCountdown(30);

  const handleSendMail = async () => {
    if (!selected) return;
    setSending(true);
    setNotice(null);
    try {
      const res = await statsApi.remindDebtor(selected._id);
      setNotice({ type: 'ok', text: res.message, previewUrl: res.previewUrl });
      start(30);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setNotice({
        type: 'err',
        text: apiErr.message || 'Gửi email nhắc nợ thất bại',
      });
    } finally {
      setSending(false);
      setSelected(null);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
          Danh sách phòng đang nợ ({debtors.length})
        </h2>
        {isRunning && (
          <span className="text-xs font-medium text-amber-600">
            Vui lòng chờ {secondsLeft}s để gửi tiếp
          </span>
        )}
      </div>

      {notice && (
        <div
          className={`mb-4 rounded-lg px-4 py-2.5 text-sm ${
            notice.type === 'ok'
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
              : 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'
          }`}
        >
          {notice.text}
          {/* khi chua cau hinh SMTP, mail vao hop thu thu Ethereal: hien link de xem noi dung */}
          {notice.previewUrl && (
            <a href={notice.previewUrl} target="_blank" rel="noreferrer" className="ml-2 font-medium underline">
              Xem email thử
            </a>
          )}
        </div>
      )}

      {loading ? (
        <div className="py-8 text-center text-sm text-gray-500">Đang tải danh sách nợ...</div>
      ) : debtors.length === 0 ? (
        <div className="py-8 text-center text-sm text-gray-500">
          Không có phòng nào đang nợ tiền trọ.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
            <thead>
              <tr className="text-left text-gray-600 dark:text-gray-300">
                <th className="px-4 py-3">Phòng</th>
                <th className="px-4 py-3">Người thuê</th>
                <th className="px-4 py-3">Tháng</th>
                <th className="px-4 py-3">Số tiền nợ</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {debtors.map((item) => (
                <tr key={item._id}>
                  <td className="px-4 py-3 font-medium">{item.roomCode}</td>
                  <td className="px-4 py-3">
                    <div>{item.tenantName}</div>
                    <div className="text-xs text-gray-400">{item.tenantEmail || 'Chưa có email'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                      {item.month}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-red-600">
                    {item.total.toLocaleString('vi-VN')} đ
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={isRunning || !item.tenantEmail}
                      onClick={() => setSelected(item)}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Gửi mail nhắc nợ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-lg dark:bg-gray-800">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              Xác nhận gửi email nhắc nợ
            </h3>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              Gửi thông báo nhắc thanh toán hóa đơn tháng <b>{selected.month}</b> cho{' '}
              <b>{selected.tenantEmail}</b>?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={sending}
                onClick={() => setSelected(null)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-700"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={handleSendMail}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {sending ? 'Đang gửi...' : 'Xác nhận gửi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}