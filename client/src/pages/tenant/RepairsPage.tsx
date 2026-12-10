import { useState } from 'react';
import { Link } from 'react-router-dom';
import repairApi from '../../api/repairApi';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/common/PageHeader';
import Select, { type Option } from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import RepairDetailModal from '../../components/repairs/RepairDetailModal';
import {
  REPAIR_STATUS_COLOR,
  REPAIR_STATUS_LABEL,
} from '../../components/repairs/RepairTimeline';
import { formatDate } from '../../utils/format';
import type { RepairRequest } from '../../types';

const STATUS_OPTIONS: Option[] = [
  { value: 'new', label: 'Mới gửi' },
  { value: 'processing', label: 'Đang xử lý' },
  { value: 'done', label: 'Đã xong' },
];

const TenantRepairsPage = () => {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<RepairRequest | null>(null);

  const { data, loading, error, refetch } = useFetch(
    () => repairApi.getAll({ status: status || undefined, page, limit: 10 }),
    [status, page]
  );

  return (
    <>
      <PageHeader title="Yêu cầu sửa chữa" subtitle={data ? `${data.total} yêu cầu` : ''}>
        <Link
          to="/tenant/repairs/new"
          className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700"
        >
          + Gửi yêu cầu
        </Link>
      </PageHeader>

      <div className="mb-4 max-w-xs">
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
        <EmptyState
          title="Bạn chưa gửi yêu cầu sửa chữa nào"
          description="Khi phòng có sự cố hư hỏng, hãy gửi yêu cầu kèm hình ảnh để chủ trọ hỗ trợ."
        />
      )}

      {!loading && data && data.items.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sự cố</th>
                  <th className="hidden md:table-cell">Phòng</th>
                  <th>Ngày gửi</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <div className="font-medium">{item.title}</div>
                      <p className="line-clamp-1 text-xs text-slate-500">{item.description}</p>
                      {item.images.length > 0 && (
                        <span className="text-xs text-brand-600">{item.images.length} ảnh đính kèm</span>
                      )}
                    </td>
                    <td className="hidden md:table-cell">
                      <div>Phòng {item.room?.code}</div>
                      <div className="text-xs text-slate-500">{item.room?.building?.name}</div>
                    </td>
                    <td className="text-sm">{formatDate(item.createdAt)}</td>
                    <td>
                      <Badge color={REPAIR_STATUS_COLOR[item.status]}>
                        {REPAIR_STATUS_LABEL[item.status]}
                      </Badge>
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <Button size="sm" variant="secondary" onClick={() => setDetail(item)}>
                        Xem tiến độ
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}

      <RepairDetailModal repair={detail} onClose={() => setDetail(null)} />
    </>
  );
};

export default TenantRepairsPage;
