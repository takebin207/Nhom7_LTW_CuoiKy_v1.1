import { useState } from 'react';
import repairApi from '../../api/repairApi';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/common/PageHeader';
import Select, { type Option } from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Textarea from '../../components/common/Textarea';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import RepairDetailModal from '../../components/repairs/RepairDetailModal';
import {
  REPAIR_STATUS_COLOR,
  REPAIR_STATUS_LABEL,
} from '../../components/repairs/RepairTimeline';
import { useAppDispatch } from '../../store/hooks';
import { addToast } from '../../store/toastSlice';
import { formatDate } from '../../utils/format';
import type { ApiError, RepairRequest, RepairStatus } from '../../types';

const STATUS_OPTIONS: Option[] = [
  { value: 'new', label: 'Mới gửi' },
  { value: 'processing', label: 'Đang xử lý' },
  { value: 'done', label: 'Đã xong' },
];

const NEXT_ACTION: Partial<Record<RepairStatus, { status: RepairStatus; label: string }>> = {
  new: { status: 'processing', label: 'Tiếp nhận' },
  processing: { status: 'done', label: 'Hoàn thành' },
};

const OwnerRepairsPage = () => {
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const [detail, setDetail] = useState<RepairRequest | null>(null);
  const [updating, setUpdating] = useState<{ item: RepairRequest; nextStatus: RepairStatus } | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const { data, loading, error, refetch, setData } = useFetch(
    () => repairApi.getAll({ status: status || undefined, page, limit: 10 }),
    [status, page]
  );

  const openStatusModal = (item: RepairRequest, nextStatus: RepairStatus) => {
    setUpdating({ item, nextStatus });
    setNote('');
  };

  const handleConfirmStatus = async () => {
    if (!updating) return;
    setSaving(true);
    try {
      const updated = await repairApi.updateStatus(updating.item._id, {
        status: updating.nextStatus,
        note: note.trim() || undefined,
      });

      setData((prev) =>
        prev
          ? { ...prev, items: prev.items.map((r) => (r._id === updated._id ? updated : r)) }
          : prev
      );
      if (detail?._id === updated._id) setDetail(updated);

      dispatch(addToast(`Đã chuyển sang trạng thái "${REPAIR_STATUS_LABEL[updated.status]}"`));
      setUpdating(null);
    } catch (err) {
      dispatch(addToast((err as ApiError).message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Yêu cầu sửa chữa" subtitle={data ? `${data.total} yêu cầu` : ''} />

      <div className="mb-4 max-w-xs">
        <Select
          label="Lọc trạng thái"
          placeholder="Tất cả"
          options={STATUS_OPTIONS}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {loading && <Spinner />}
      {error && <ErrorMessage error={error} onRetry={refetch} />}

      {!loading && data && data.items.length === 0 && (
        <EmptyState title="Chưa có yêu cầu sửa chữa nào" />
      )}

      {!loading && data && data.items.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Phòng</th>
                  <th>Người thuê</th>
                  <th>Sự cố</th>
                  <th className="hidden md:table-cell">Ngày gửi</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => {
                  const action = NEXT_ACTION[item.status];
                  return (
                    <tr key={item._id}>
                      <td>
                        <div className="font-medium">{item.room?.code || '—'}</div>
                        <div className="text-xs text-slate-500">{item.room?.building?.name}</div>
                      </td>
                      <td>
                        <div className="font-medium">{item.tenant?.name || '—'}</div>
                        <div className="text-xs text-slate-500">{item.tenant?.phone}</div>
                      </td>
                      <td className="max-w-xs">
                        <div className="font-medium">{item.title}</div>
                        <p className="line-clamp-1 text-xs text-slate-500">{item.description}</p>
                        {item.images.length > 0 && (
                          <span className="text-xs text-brand-600">{item.images.length} ảnh</span>
                        )}
                      </td>
                      <td className="hidden text-sm md:table-cell">{formatDate(item.createdAt)}</td>
                      <td>
                        <Badge color={REPAIR_STATUS_COLOR[item.status]}>
                          {REPAIR_STATUS_LABEL[item.status]}
                        </Badge>
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="secondary" onClick={() => setDetail(item)}>
                            Chi tiết
                          </Button>
                          {action && (
                            <Button
                              size="sm"
                              onClick={() => openStatusModal(item, action.status)}
                            >
                              {action.label}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}

      <RepairDetailModal repair={detail} onClose={() => setDetail(null)} showTenant />

      <Modal
        open={Boolean(updating)}
        title="Cập nhật trạng thái sửa chữa"
        onClose={() => setUpdating(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setUpdating(null)}>
              Hủy
            </Button>
            <Button loading={saving} onClick={handleConfirmStatus}>
              Xác nhận
            </Button>
          </>
        }
      >
        {updating && (
          <div className="space-y-3">
            <p className="text-sm">
              Chuyển yêu cầu <b>{updating.item.title}</b> (Phòng {updating.item.room?.code}) sang
              trạng thái <b>{REPAIR_STATUS_LABEL[updating.nextStatus]}</b>?
            </p>
            <Textarea
              label="Ghi chú xử lý (không bắt buộc)"
              placeholder="Ví dụ: Đã gọi thợ kiểm tra, hẹn chiều sửa xong..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        )}
      </Modal>
    </>
  );
};

export default OwnerRepairsPage;
