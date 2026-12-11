import { Link, useParams } from 'react-router-dom';
import invoiceApi from '../../api/invoiceApi';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import InvoiceDetail from '../../components/invoices/InvoiceDetail';

const MyInvoiceDetailPage = () => {
  const { id = '' } = useParams();
  const { data: invoice, loading, error, refetch } = useFetch(
    () => invoiceApi.getById(id),
    [id]
  );

  return (
    <>
      <PageHeader title="Chi tiết hóa đơn của tôi">
        <Link
          to="/tenant/invoices"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-700"
        >
          &larr; Danh sách hóa đơn
        </Link>
      </PageHeader>

      {loading && <Spinner />}
      {error && <ErrorMessage error={error} onRetry={refetch} />}
      {!loading && invoice && <InvoiceDetail invoice={invoice} />}
    </>
  );
};

export default MyInvoiceDetailPage;
