import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import buildingApi from '../../api/buildingApi';
import useFetch from '../../hooks/useFetch';
import useDebounce from '../../hooks/useDebounce';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Select, { type Option } from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchInvoices, generateInvoicesThunk, payInvoice } from '../../store/invoiceSlice';
import { addToast } from '../../store/toastSlice';
import { formatMoney, formatMonth } from '../../utils/format';
import type { ApiError, GenerateInvoicesResult, Invoice } from '../../types';

const STATUS_OPTIONS: Option[] = [
  { value: 'unpaid', label: 'Chưa thu' },
  { value: 'paid', label: 'Đã thu' },
];

const getCurrentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const InvoicesPage = () => {
  const dispatch = useAppDispatch();
  const { items, total, page: currentPage, totalPages, loading, error, payingId, generating } =
    useAppSelector((state) => state.invoice);

  const [month, setMonth] = useState('');
  const [building, setBuilding] = useState('');
  const [status, setStatus] = useState('');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);

  const [payingTarget, setPayingTarget] = useState<Invoice | null>(null);
  const [genOpen, setGenOpen] = useState(false);
  const [genMonth, setGenMonth] = useState(getCurrentMonth);
  const [genBuilding, setGenBuilding] = useState('');
  const [genResult, setGenResult] = useState<GenerateInvoicesResult | null>(null);

  const q = useDebounce(keyword, 400);
  const { data: buildings } = useFetch(() => buildingApi.getAll(), []);
  const buildingOptions: Option[] = (buildings || []).map((b) => ({
    value: b._id,
    label: b.name,
  }));

  useEffect(() => {
    dispatch(
      fetchInvoices({
        month: month || undefined,
        building: building || undefined,
        status: status || undefined,
        q: q || undefined,
        page,
        limit: 10,
      })
    );
  }, [dispatch, month, building, status, q, page]);

  const reload = () => {
    dispatch(
      fetchInvoices({
        month: month || undefined,
        building: building || undefined,
        status: status || undefined,
        q: q || undefined,
        page,
        limit: 10,
      })
    );
  };

  const handleMarkPaid = async () => {
    if (!payingTarget) return;
    try {
      await dispatch(payInvoice(payingTarget._id)).unwrap();
      dispatch(addToast(`Đã đánh dấu thu tiền phòng ${payingTarget.room?.code}`));
      setPayingTarget(null);
    } catch (err) {
      dispatch(addToast((err as ApiError).message || 'Không thể cập nhật trạng thái', 'error'));
    }
  };

  const handleGenerate = async () => {
    if (!genMonth) {
      dispatch(addToast('Vui lòng chọn tháng phát hành', 'error'));
      return;
    }
    try {
      const res = await dispatch(
        generateInvoicesThunk({
          month: genMonth,
          building: genBuilding || undefined,
        })
      ).unwrap();
      setGenResult(res);
      dispatch(addToast(res.message));
      reload();
    } catch (err) {
      dispatch(addToast((err as ApiError).message || 'Phát hành hóa đơn thất bại', 'error'));
    }
  };

  return (
    <>
      <PageHeader title="Quản lý hóa đơn" subtitle={`${total} hóa đơn`}>
        <Button
          onClick={() => {
            setGenResult(null);
            setGenOpen(true);
          }}
        >
          + Phát hành hóa đơn tháng
        </Button>
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label="Tìm kiếm"
          placeholder="Mã phòng hoặc tên người thuê"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <Input
          label="Tháng"
          type="month"
          value={month}
          onChange={(e) => {
            setMonth(e.target.value);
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
      {error && <ErrorMessage error={error} onRetry={reload} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="Chưa có hóa đơn nào"
          description="Hãy nhập chỉ số điện nước rồi bấm 'Phát hành hóa đơn tháng' để tạo hóa đơn tự động."
        />
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Phòng</th>
                  <th>Người thuê</th>
                  <th>Tháng</th>
                  <th className="hidden md:table-cell">Điện / Nước</th>
                  <th className="text-right">Tổng tiền</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {items.map((inv) => (
                  <tr key={inv._id}>
                    <td>
                      <div className="font-medium">{inv.room?.code || '—'}</div>
                      <div className="text-xs text-slate-500">{inv.room?.building?.name}</div>
                    </td>
                    <td>
                      <div className="font-medium">{inv.tenant?.name || '—'}</div>
                      <div className="text-xs text-slate-500">{inv.tenant?.phone || inv.tenant?.email}</div>
                    </td>
                    <td className="whitespace-nowrap">{formatMonth(inv.month)}</td>
                    <td className="hidden md:table-cell text-xs text-slate-600 dark:text-slate-300">
                      <div>Điện: {inv.elec.used} kWh ({formatMoney(inv.elec.amount)})</div>
                      <div>Nước: {inv.water.used} m³ ({formatMoney(inv.water.amount)})</div>
                    </td>
                    <td className="text-right font-semibold">{formatMoney(inv.total)}</td>
                    <td>
                      {inv.status === 'paid' ? (
                        <Badge color="green">Đã thu</Badge>
                      ) : (
                        <Badge color="red">Chưa thu</Badge>
                      )}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/owner/invoices/${inv._id}`}
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-sm font-medium hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-700"
                        >
                          Chi tiết
                        </Link>
                        {inv.status === 'unpaid' && (
                          <Button
                            size="sm"
                            loading={payingId === inv._id}
                            onClick={() => setPayingTarget(inv)}
                          >
                            Đã thu
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
        </>
      )}

      {/* Modal phat hanh hoa don thang */}
      <Modal
        open={genOpen}
        title="Phát hành hóa đơn tháng"
        onClose={() => setGenOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setGenOpen(false)}>
              Đóng
            </Button>
            <Button loading={generating} onClick={handleGenerate}>
              Phát hành
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Hệ thống sẽ tự động tính tiền phòng, tiền điện (theo bậc thang nếu có), tiền nước và phí dịch vụ
            cho các phòng đã nhập chỉ số của tháng được chọn.
          </p>

          <Input
            label="Chọn tháng"
            type="month"
            value={genMonth}
            onChange={(e) => setGenMonth(e.target.value)}
          />

          <Select
            label="Dãy trọ (tùy chọn)"
            placeholder="Tất cả dãy trọ"
            options={buildingOptions}
            value={genBuilding}
            onChange={(e) => setGenBuilding(e.target.value)}
          />

          {genResult && (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-900/50">
              <p className="font-semibold text-brand-700 dark:text-brand-100">{genResult.message}</p>
              {genResult.skipped.length > 0 && (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  Bỏ qua ({genResult.skipped.length} phòng đã có hóa đơn):{' '}
                  {genResult.skipped.map((s) => s.roomCode).join(', ')}
                </p>
              )}
              {genResult.missingReadings.length > 0 && (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Chưa có chỉ số ({genResult.missingReadings.length} phòng):{' '}
                  {genResult.missingReadings.map((m) => m.roomCode).join(', ')}
                </p>
              )}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(payingTarget)}
        title="Xác nhận đã thu tiền?"
        message={
          payingTarget
            ? `Đánh dấu đã thu ${formatMoney(payingTarget.total)} cho phòng ${payingTarget.room?.code} (${formatMonth(payingTarget.month)})?`
            : ''
        }
        confirmText="Xác nhận đã thu"
        loading={Boolean(payingId)}
        onClose={() => setPayingTarget(null)}
        onConfirm={handleMarkPaid}
      />
    </>
  );
};

export default InvoicesPage;
