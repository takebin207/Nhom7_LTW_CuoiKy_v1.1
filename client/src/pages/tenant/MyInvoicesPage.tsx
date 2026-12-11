import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Select, { type Option } from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchInvoices } from '../../store/invoiceSlice';
import { formatDate, formatMoney, formatMonth } from '../../utils/format';

const STATUS_OPTIONS: Option[] = [
  { value: 'unpaid', label: 'Chưa thanh toán' },
  { value: 'paid', label: 'Đã thanh toán' },
];

const MyInvoicesPage = () => {
  const dispatch = useAppDispatch();
  const { items, total, page: currentPage, totalPages, loading, error } = useAppSelector(
    (state) => state.invoice
  );

  const [month, setMonth] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    dispatch(
      fetchInvoices({
        month: month || undefined,
        status: status || undefined,
        page,
        limit: 10,
      })
    );
  }, [dispatch, month, status, page]);

  const reload = () => {
    dispatch(
      fetchInvoices({
        month: month || undefined,
        status: status || undefined,
        page,
        limit: 10,
      })
    );
  };

  return (
    <>
      <PageHeader title="Hóa đơn của tôi" subtitle={`${total} hóa đơn`} />

      <div className="mb-4 grid max-w-lg gap-3 sm:grid-cols-2">
        <Input
          label="Lọc theo tháng"
          type="month"
          value={month}
          onChange={(e) => {
            setMonth(e.target.value);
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
          description="Hóa đơn tiền phòng hàng tháng sẽ hiển thị tại đây sau khi chủ trọ phát hành."
        />
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tháng</th>
                  <th>Phòng</th>
                  <th className="hidden md:table-cell">Điện / Nước</th>
                  <th className="text-right">Tổng tiền</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {items.map((inv) => (
                  <tr key={inv._id}>
                    <td className="font-medium whitespace-nowrap">{formatMonth(inv.month)}</td>
                    <td>
                      <div className="font-medium">{inv.room?.code || '—'}</div>
                      <div className="text-xs text-slate-500">{inv.room?.building?.name}</div>
                    </td>
                    <td className="hidden md:table-cell text-xs text-slate-600 dark:text-slate-300">
                      <div>Điện: {inv.elec.used} kWh ({formatMoney(inv.elec.amount)})</div>
                      <div>Nước: {inv.water.used} m³ ({formatMoney(inv.water.amount)})</div>
                    </td>
                    <td className="text-right font-semibold">{formatMoney(inv.total)}</td>
                    <td>
                      {inv.status === 'paid' ? (
                        <div>
                          <Badge color="green">Đã thanh toán</Badge>
                          {inv.paidAt && (
                            <div className="mt-0.5 text-xs text-slate-500">{formatDate(inv.paidAt)}</div>
                          )}
                        </div>
                      ) : (
                        <Badge color="red">Chưa thanh toán</Badge>
                      )}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <Link
                        to={`/tenant/invoices/${inv._id}`}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-sm font-medium hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-700"
                      >
                        Xem &amp; PDF
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
};

export default MyInvoicesPage;
