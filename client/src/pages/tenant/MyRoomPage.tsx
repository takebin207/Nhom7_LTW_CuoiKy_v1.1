import { useMemo } from 'react';
import contractApi from '../../api/contractApi';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import { formatDate, formatMoney } from '../../utils/format';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const MyRoomPage = () => {
  const { data: contract, loading, error, refetch } = useFetch(() => contractApi.getMy(), []);

  const daysLeft = useMemo(() => {
    if (!contract?.endDate) return 0;
    return Math.ceil((new Date(contract.endDate).getTime() - Date.now()) / MS_PER_DAY);
  }, [contract]);

  if (loading) return <Spinner />;
  if (error) return <ErrorMessage error={error} onRetry={refetch} />;

  return (
    <>
      <PageHeader title="Phòng của tôi" subtitle="Thông tin phòng và hợp đồng thuê hiện tại" />

      {!contract ? (
        <EmptyState
          title="Bạn chưa có phòng đang thuê"
          description="Hiện tại tài khoản của bạn chưa gắn với hợp đồng nào đang hiệu lực."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-700">
              <div>
                <h2 className="text-lg font-semibold">Phòng {contract.room?.code}</h2>
                <p className="text-sm text-slate-500">{contract.room?.building?.name}</p>
              </div>
              <Badge color="green">Đang thuê</Badge>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-slate-500">Địa chỉ</dt>
                <dd className="font-medium">{contract.room?.building?.address || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Tầng / Diện tích</dt>
                <dd className="font-medium">
                  Tầng {contract.room?.floor} · {contract.room?.area} m²
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Số người tối đa</dt>
                <dd className="font-medium">{contract.room?.maxPeople} người</dd>
              </div>
              <div>
                <dt className="text-slate-500">Giá phòng niêm yết</dt>
                <dd className="font-medium">{formatMoney(contract.room?.price)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Đơn giá điện</dt>
                <dd className="font-medium">{formatMoney(contract.room?.building?.elecPrice)}/kWh</dd>
              </div>
              <div>
                <dt className="text-slate-500">Nước / Dịch vụ</dt>
                <dd className="font-medium">
                  {formatMoney(contract.room?.building?.waterPrice)} · {formatMoney(contract.room?.building?.serviceFee)}
                </dd>
              </div>
            </dl>

            {contract.room?.description && (
              <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                {contract.room.description}
              </p>
            )}
          </section>

          <section className="card space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-700">
              <h2 className="text-lg font-semibold">Chi tiết hợp đồng</h2>
              <Badge color={daysLeft <= 30 ? 'yellow' : 'blue'}>
                {daysLeft > 0 ? `Còn ${daysLeft} ngày` : 'Đã hết hạn'}
              </Badge>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-slate-500">Ngày bắt đầu</dt>
                <dd className="font-medium">{formatDate(contract.startDate)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Ngày kết thúc</dt>
                <dd className="font-medium">{formatDate(contract.endDate)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Tiền thuê theo hợp đồng</dt>
                <dd className="font-semibold text-brand-600">{formatMoney(contract.rentPrice)}/tháng</dd>
              </div>
              <div>
                <dt className="text-slate-500">Tiền đặt cọc</dt>
                <dd className="font-medium">{formatMoney(contract.deposit)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Người đứng tên</dt>
                <dd className="font-medium">{contract.tenant?.name}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Số điện thoại</dt>
                <dd className="font-medium">{contract.tenant?.phone || '—'}</dd>
              </div>
            </dl>

            {contract.note && (
              <div className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
                <span className="font-medium">Ghi chú: </span>
                <span className="text-slate-600 dark:text-slate-300">{contract.note}</span>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
};

export default MyRoomPage;
