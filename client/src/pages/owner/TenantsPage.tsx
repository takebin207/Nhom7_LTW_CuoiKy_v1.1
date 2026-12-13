import { useState } from 'react';
import { Link } from 'react-router-dom';
import userApi from '../../api/userApi';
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

const TenantsPage = () => {
  const dispatch = useAppDispatch();
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [toggling, setToggling] = useState<User | null>(null); // nguoi dang chon khoa/mo khoa
  const [saving, setSaving] = useState(false);
  const [rejecting, setRejecting] = useState<User | null>(null); // tai khoan cho duyet dang chon tu choi

  // chi goi API sau khi ngung go 400ms
  const q = useDebounce(keyword, 400);

  const { data, loading, error, refetch, setData } = useFetch(
    () => userApi.getAll({ q, status, page, limit: 10 }),
    [q, status, page]
  );

  // dem so tai khoan dang cho duyet de nhac chu tro
  const { data: pendingData, refetch: refetchPending } = useFetch(
    () => userApi.getAll({ status: 'pending', limit: 1 }),
    []
  );
  const pendingCount = pendingData?.total || 0;

  const handleApprove = async (target: User) => {
    try {
      const updated = await userApi.approve(target._id);
      setData((prev) =>
        prev ? { ...prev, items: prev.items.map((u) => (u._id === updated._id ? updated : u)) } : prev
      );
      dispatch(addToast(`Đã duyệt tài khoản ${updated.email}`));
      refetchPending();
    } catch (err) {
      dispatch(addToast((err as ApiError).message, 'error'));
    }
  };

  const handleReject = async () => {
    if (!rejecting) return;
    setSaving(true);
    try {
      const res = await userApi.reject(rejecting._id);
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
      const updated = await userApi.update(toggling._id, { isActive: !toggling.isActive });
      // cap nhat lai dong trong danh sach, khong sua truc tiep state
      setData((prev) =>
        prev ? { ...prev, items: prev.items.map((u) => (u._id === updated._id ? updated : u)) } : prev
      );
      dispatch(addToast(updated.isActive ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản'));
      setToggling(null);
    } catch (err) {
      dispatch(addToast((err as ApiError).message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Người thuê" subtitle={data ? `${data.total} tài khoản` : ''}>
        <Link to="/owner/tenants/new" className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700">
          + Thêm người thuê
        </Link>
      </PageHeader>

      {pendingCount > 0 && status !== 'pending' && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
          <span>Có {pendingCount} tài khoản người thuê tự đăng ký đang chờ duyệt.</span>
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

      {!loading && data && data.items.length === 0 && <EmptyState title="Không có người thuê nào" />}

      {!loading && data && data.items.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Họ tên</th>
                  <th className="hidden md:table-cell">Email</th>
                  <th>Điện thoại</th>
                  <th className="hidden md:table-cell">Ngày tạo</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u._id}>
                    <td className="font-medium">{u.name}</td>
                    <td className="hidden md:table-cell">{u.email}</td>
                    <td>{u.phone}</td>
                    <td className="hidden md:table-cell">{formatDate(u.createdAt)}</td>
                    <td>
                      {u.isApproved === false ? (
                        <Badge color="yellow">Chờ duyệt</Badge>
                      ) : u.isActive ? (
                        <Badge color="green">Hoạt động</Badge>
                      ) : (
                        <Badge color="red">Đã khóa</Badge>
                      )}
                    </td>
                    <td className="space-x-1 text-right whitespace-nowrap">
                      {u.isApproved === false ? (
                        <>
                          <Button size="sm" onClick={() => handleApprove(u)}>
                            Duyệt
                          </Button>
                          <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setRejecting(u)}>
                            Từ chối
                          </Button>
                        </>
                      ) : (
                        <>
                          <Link to={`/owner/tenants/${u._id}`} className="rounded-lg px-2.5 py-1 text-sm text-brand-700 hover:bg-brand-50 dark:text-brand-500 dark:hover:bg-slate-700">
                            Sửa
                          </Link>
                          <Button size="sm" variant="ghost" onClick={() => setToggling(u)}>
                            {u.isActive ? 'Khóa' : 'Mở khóa'}
                          </Button>
                        </>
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
            ? `Khóa tài khoản "${toggling?.name}"? Người này sẽ không đăng nhập được nữa.`
            : `Mở khóa tài khoản "${toggling?.name}"?`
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

export default TenantsPage;
