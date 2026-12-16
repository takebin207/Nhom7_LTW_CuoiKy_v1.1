import { useState } from 'react';
import adminApi, { type OwnerAccount } from '../../api/adminApi';
import useFetch from '../../hooks/useFetch';
import useDebounce from '../../hooks/useDebounce';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Select, { type Option } from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import Pagination from '../../components/common/Pagination';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useAppDispatch } from '../../store/hooks';
import { addToast } from '../../store/toastSlice';
import { formatDate } from '../../utils/format';
import type { ApiError, User } from '../../types';

const STATUS_OPTIONS: Option[] = [
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'active', label: 'Đang hoạt động' },
  { value: 'locked', label: 'Đã khóa' },
];

// Quan tri vien duyet tai khoan chu tro tu dang ky, khoa / mo khoa chu tro
const OwnersPage = () => {
  const dispatch = useAppDispatch();
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [toggling, setToggling] = useState<OwnerAccount | null>(null);
  const [rejecting, setRejecting] = useState<OwnerAccount | null>(null);
  const [saving, setSaving] = useState(false);

  const q = useDebounce(keyword, 400);

  const { data, loading, error, refetch, setData } = useFetch(
    () => adminApi.getOwners({ q, status, page, limit: 10 }),
    [q, status, page]
  );

  const { data: pendingData, refetch: refetchPending } = useFetch(
    () => adminApi.getOwners({ status: 'pending', limit: 1 }),
    []
  );
  const pendingCount = pendingData?.total || 0;

  // giu lai so day tro, so nguoi thue khi cap nhat 1 dong
  const replaceRow = (updated: User) =>
    setData((prev) =>
      prev ? { ...prev, items: prev.items.map((o) => (o._id === updated._id ? { ...o, ...updated } : o)) } : prev
    );

  const handleApprove = async (target: OwnerAccount) => {
    try {
      const updated = await adminApi.approve(target._id);
      replaceRow(updated);
      dispatch(addToast(`Đã duyệt chủ trọ ${updated.email}`));
      refetchPending();
    } catch (err) {
      dispatch(addToast((err as ApiError).message, 'error'));
    }
  };

  const handleReject = async () => {
    if (!rejecting) return;
    setSaving(true);
    try {
      const res = await adminApi.reject(rejecting._id);
      dispatch(addToast(res.message));
      setRejecting(null);
      refetch();
      refetchPending();
    } catch (err) {
      dispatch(addToast((err as ApiError).message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async () => {
    if (!toggling) return;
    setSaving(true);
    try {
      const updated = await adminApi.setActive(toggling._id, !toggling.isActive);
      replaceRow(updated);
      dispatch(addToast(updated.isActive ? 'Đã mở khóa chủ trọ' : 'Đã khóa chủ trọ'));
      setToggling(null);
    } catch (err) {
      dispatch(addToast((err as ApiError).message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Chủ trọ" subtitle={data ? `${data.total} tài khoản` : ''} />

      {pendingCount > 0 && status !== 'pending' && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
          <span>Có {pendingCount} chủ trọ mới đăng ký đang chờ duyệt.</span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setStatus('pending');
              setPage(1);
            }}
          >
            Xem và duyệt
          </Button>
        </div>
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Input
          className="sm:col-span-2"
          label="Tìm kiếm"
          placeholder="Tên, email hoặc số điện thoại"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <Select
          label="Trạng thái"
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

      {!loading && data && data.items.length === 0 && <EmptyState title="Không có chủ trọ nào" />}

      {!loading && data && data.items.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Họ tên</th>
                  <th className="hidden md:table-cell">Email</th>
                  <th>Điện thoại</th>
                  <th className="hidden md:table-cell">Dãy trọ</th>
                  <th className="hidden md:table-cell">Người thuê</th>
                  <th className="hidden md:table-cell">Ngày đăng ký</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((o) => (
                  <tr key={o._id}>
                    <td className="font-medium">{o.name}</td>
                    <td className="hidden md:table-cell">{o.email}</td>
                    <td>{o.phone}</td>
                    <td className="hidden md:table-cell">{o.buildingCount}</td>
                    <td className="hidden md:table-cell">{o.tenantCount}</td>
                    <td className="hidden md:table-cell">{formatDate(o.createdAt)}</td>
                    <td>
                      {o.isApproved === false ? (
                        <Badge color="yellow">Chờ duyệt</Badge>
                      ) : o.isActive ? (
                        <Badge color="green">Hoạt động</Badge>
                      ) : (
                        <Badge color="red">Đã khóa</Badge>
                      )}
                    </td>
                    <td className="space-x-1 text-right whitespace-nowrap">
                      {o.isApproved === false ? (
                        <>
                          <Button size="sm" onClick={() => handleApprove(o)}>
                            Duyệt
                          </Button>
                          <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setRejecting(o)}>
                            Từ chối
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" variant="ghost" onClick={() => setToggling(o)}>
                          {o.isActive ? 'Khóa' : 'Mở khóa'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(toggling)}
        danger={toggling?.isActive}
        loading={saving}
        message={
          toggling?.isActive
            ? `Khóa chủ trọ "${toggling?.name}"? Chủ trọ này sẽ không đăng nhập được nữa (người thuê của họ vẫn đăng nhập bình thường).`
            : `Mở khóa chủ trọ "${toggling?.name}"?`
        }
        confirmText={toggling?.isActive ? 'Khóa' : 'Mở khóa'}
        onConfirm={handleToggle}
        onClose={() => setToggling(null)}
      />

      <ConfirmDialog
        open={Boolean(rejecting)}
        danger
        loading={saving}
        message={`Từ chối và xóa tài khoản "${rejecting?.email}"? Người này có thể đăng ký lại.`}
        confirmText="Từ chối"
        onConfirm={handleReject}
        onClose={() => setRejecting(null)}
      />
    </>
  );
};

export default OwnersPage;
