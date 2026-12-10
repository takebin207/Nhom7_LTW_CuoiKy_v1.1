import Modal from '../common/Modal';
import Badge from '../common/Badge';
import RepairTimeline, { REPAIR_STATUS_COLOR, REPAIR_STATUS_LABEL } from './RepairTimeline';
import { getUploadUrl } from '../../utils/format';
import type { RepairRequest } from '../../types';

interface RepairDetailModalProps {
  repair: RepairRequest | null;
  onClose: () => void;
  showTenant?: boolean;
}

const RepairDetailModal = ({ repair, onClose, showTenant = false }: RepairDetailModalProps) => (
  <Modal
    open={Boolean(repair)}
    title={repair?.title || 'Chi tiết yêu cầu sửa chữa'}
    onClose={onClose}
  >
    {repair && (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500">
            Phòng {repair.room?.code} ·{' '}
            {showTenant ? repair.tenant?.name : repair.room?.building?.name}
          </span>
          <Badge color={REPAIR_STATUS_COLOR[repair.status]}>
            {REPAIR_STATUS_LABEL[repair.status]}
          </Badge>
        </div>

        <p className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-900">
          {repair.description}
        </p>

        {repair.images.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-medium">Ảnh đính kèm</h3>
            <div className="grid grid-cols-3 gap-2">
              {repair.images.map((img) => {
                const url = getUploadUrl(img);
                return (
                  <a key={img} href={url} target="_blank" rel="noreferrer">
                    <img
                      src={url}
                      alt="Ảnh sự cố"
                      className="h-24 w-full rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                    />
                  </a>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <h3 className="mb-2 text-sm font-medium">Lịch sử xử lý</h3>
          <RepairTimeline history={repair.history} />
        </div>
      </div>
    )}
  </Modal>
);

export default RepairDetailModal;
