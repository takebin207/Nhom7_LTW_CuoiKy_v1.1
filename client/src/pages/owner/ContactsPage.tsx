import { useState } from 'react';
import contactApi from '../../api/contactApi';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/common/PageHeader';
import Select, { type Option } from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import { useAppDispatch } from '../../store/hooks';
import { addToast } from '../../store/toastSlice';
import { formatDate } from '../../utils/format';
import type { ApiError } from '../../types';

const STATUS_OPTIONS: Option[] = [{ value: 'new', label: 'Chưa liên hệ' }, { value: 'done', label: 'Đã liên hệ' }];

const ContactsPage = () => {
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [marking, setMarking] = useState('');
  const { data, loading, error, refetch, setData } = useFetch(
    () => contactApi.getAll({ status: status || undefined, page, limit: 10 }),
    [status, page]
  );

  const markDone = async (id: string) => {
    setMarking(id);
    try {
      const updated = await contactApi.markDone(id);
      setData((prev) => prev ? { ...prev, items: prev.items.map((item) => item._id === updated._id ? updated : item) } : prev);
      dispatch(addToast('Đã đánh dấu đã liên hệ'));
    } catch (err) {
      dispatch(addToast((err as ApiError).message, 'error'));
    } finally {
      setMarking('');
    }
  };

  return (
    <>
      <PageHeader title="Khách liên hệ" subtitle={data ? `${data.total} liên hệ` : ''} />
      <div className="mb-4 max-w-xs">
        <Select label="Trạng thái" placeholder="Tất cả" options={STATUS_OPTIONS} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} />
      </div>
      {loading && <Spinner />}
      {error && <ErrorMessage error={error} onRetry={refetch} />}
      {!loading && data?.items.length === 0 && <EmptyState title="Chưa có liên hệ" />}
      {data && data.items.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Khách hàng</th><th>Phòng</th><th className="hidden md:table-cell">Nội dung</th><th>Trạng thái</th><th className="text-right">Thao tác</th></tr></thead>
              <tbody>
                {data.items.map((contact) => (
                  <tr key={contact._id}>
                    <td><b>{contact.name}</b><p className="text-xs text-slate-500"><a href={`tel:${contact.phone}`}>{contact.phone}</a></p></td>
                    <td>{contact.room.code}<p className="text-xs text-slate-500">{contact.room.building?.name}</p></td>
                    <td className="hidden max-w-xs md:table-cell"><p className="line-clamp-2">{contact.message}</p><p className="mt-1 text-xs text-slate-400">{formatDate(contact.createdAt)}</p></td>
                    <td><Badge color={contact.status === 'new' ? 'yellow' : 'green'}>{contact.status === 'new' ? 'Chưa liên hệ' : 'Đã liên hệ'}</Badge></td>
                    <td className="text-right">
                      {contact.status === 'new' ? <Button size="sm" loading={marking === contact._id} onClick={() => markDone(contact._id)}>Đã liên hệ</Button> : <span className="text-sm text-slate-400">Hoàn tất</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
};

export default ContactsPage;
