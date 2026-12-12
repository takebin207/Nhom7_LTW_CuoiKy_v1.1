import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import invoiceApi from '../../api/invoiceApi';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Spinner from '../../components/common/Spinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import InvoiceDetail from '../../components/invoices/InvoiceDetail';
import { useAppDispatch } from '../../store/hooks';
import { payInvoice } from '../../store/invoiceSlice';
import { addToast } from '../../store/toastSlice';
import { formatMoney, formatMonth } from '../../utils/format';
import type { ApiError } from '../../types';

const InvoiceDetailPage = () => {
  const { id = '' } = useParams();
  const dispatch = useAppDispatch();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paying, setPaying] = useState(false);

  const { data: invoice, loading, error, refetch, setData } = useFetch(
    () => invoiceApi.getById(id),
    [id]
  );

  const handlePay = async () => {
    if (!invoice) return;
    setPaying(true);
    try {
      const updated = await dispatch(payInvoice(invoice._id)).unwrap();
      setData(updated);
      dispatch(addToast('Đã đánh dấu hóa đơn đã thanh toán'));
      setConfirmOpen(false);
    } catch (err) {
      dispatch(addToast((err as ApiError).message || 'Không thể cập nhật hóa đơn', 'error'));
    } finally {
      setPaying(false);
    }
  };

  return (
    <>
      <PageHeader title="Chi tiết hóa đơn">
        <Link
          to="/owner/invoices"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-700"
        >
          &larr; Danh sách hóa đơn
        </Link>
      </PageHeader>

      {loading && <Spinner />}
      {error && <ErrorMessage error={error} onRetry={refetch} />}
      {!loading && invoice && (
        <InvoiceDetail
          invoice={invoice}
          extraActions={
            invoice.status === 'unpaid' ? (
              <Button onClick={() => setConfirmOpen(true)}>Đánh dấu đã thu</Button>
            ) : undefined
          }
        />
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận đã thu tiền?"
        message={
          invoice
            ? `Xác nhận phòng ${invoice.room?.code} đã thanh toán ${formatMoney(invoice.total)} cho ${formatMonth(invoice.month)}?`
            : ''
        }
        confirmText="Đã thu tiền"
        loading={paying}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handlePay}
      />
    </>
  );
};

export default InvoiceDetailPage;
