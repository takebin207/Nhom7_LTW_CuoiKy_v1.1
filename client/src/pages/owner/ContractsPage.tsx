import { useState } from 'react';
import { Link } from 'react-router-dom';
import contractApi from '../../api/contractApi';
import buildingApi from '../../api/buildingApi';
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
import { formatDate, formatMoney } from '../../utils/format';
import type { ApiError, Contract } from '../../types';

const STATUS_OPTIONS: Option[] = [
  { value: 'active', label: 'Đang hiệu lực' },
  { value: 'ended', label: 'Đã kết thúc' },
];

const ContractsPage = () => {
  const dispatch = useAppDispatch();
  const [keyword, setKeyword] = useState('');
  const [building, setBuilding] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [ending, setEnding] = useState<Contract | null>(null);
  const [saving, setSaving] = useState(false);

  const q = useDebounce(keyword, 400);

  const { data: buildings } = useFetch(() => buildingApi.getAll(), []);
  const buildingOptions: Option[] = (buildings || []).map((b) => ({
    value: b._id,
    label: b.name,
  }));

  const { data, loading, error, refetch, setData } = useFetch(
    () => contractApi.getAll({ q, building, status, page, limit: 10 }),
    [q, building, status, page]
  );

  const handleEndContract = async () => {
    if (!ending) return;
    setSaving(true);
    try {
      const updated = await contractApi.end(ending._id);
      setData((prev) =>
        prev
          ? { ...prev, items: prev.items.map((c) => (c._id === updated._id ? updated : c)) }
          : prev
      );
      dispatch(addToast('Đã kết thúc hợp đồng và trả phòng về trạng thái trống'));
      setEnding(null);
    } catch (err) {
      dispatch(addToast((err as ApiError).message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Hợp đồng thuê" subtitle={data ? `${data.total} hợp đồng` : ''}>
        <Link
          to="/owner/contracts/new"
          className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700"
        >
          + Tạo hợp đồng
        </Link>
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        <Input
          className="sm:col-span-2"
          label="Tìm người thuê"
          placeholder="Tên, email hoặc số điện thoại"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <Select
          label="Dãy trọ"
          placeholder="Tất cả dãy"
          options={buildingOptions}
          value={building}
          onChange={(e) => {
            setBuilding(e.target.value);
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

      {!loading && data && data.items.length === 0 && (
        <EmptyState title="Chưa có hợp đồng nào" />
      )}

      {!loading && data && data.items.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Phòng</th>
                  <th>Người thuê</th>
                  <th className="hidden md:table-cell">Thời hạn</th>
                  <th>Giá thuê / Cọc</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <div className="font-medium">{c.room?.code || '—'}</div>
                      <div className="text-xs text-slate-500">{c.room?.building?.name}</div>
                    </td>
                    <td>
                      <div className="font-medium">{c.tenant?.name || '—'}</div>
                      <div className="text-xs text-slate-500">{c.tenant?.phone || c.tenant?.email}</div>
                    </td>
                    <td className="hidden md:table-cell text-sm">
                      <div>{formatDate(c.startDate)} → {formatDate(c.endDate)}</div>
                      {c.endedAt && (
                        <div className="text-xs text-slate-500">Kết thúc: {formatDate(c.endedAt)}</div>
                      )}
                    </td>
                    <td className="text-sm">
                      <div className="font-medium">{formatMoney(c.rentPrice)}</div>
                      <div className="text-xs text-slate-500">Cọc: {formatMoney(c.deposit)}</div>
                    </td>
                    <td>
                      {c.status === 'active' ? (
                        <Badge color="green">Đang hiệu lực</Badge>
                      ) : (
                        <Badge color="gray">Đã kết thúc</Badge>
                      )}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      {c.status === 'active' && (
                        <Button
                          variant="danger"
                          className="px-2.5 py-1 text-sm"
                          onClick={() => setEnding(c)}
                        >
                          Kết thúc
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
        open={Boolean(ending)}
        title="Kết thúc hợp đồng?"
        message={
          ending
            ? `Xác nhận kết thúc hợp đồng phòng ${ending.room?.code} của ${ending.tenant?.name}? Phòng sẽ chuyển về trạng thái trống.`
            : ''
        }
        confirmText="Kết thúc hợp đồng"
        danger
        loading={saving}
        onClose={() => setEnding(null)}
        onConfirm={handleEndContract}
      />
    </>
  );
};

export default ContractsPage;
