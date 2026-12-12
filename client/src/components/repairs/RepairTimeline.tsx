import Badge, { type BadgeColor } from '../common/Badge';
import { formatDateTime } from '../../utils/format';
import type { RepairHistoryItem, RepairStatus } from '../../types';

export const REPAIR_STATUS_LABEL: Record<RepairStatus, string> = {
  new: 'Mới gửi',
  processing: 'Đang xử lý',
  done: 'Đã xong',
};

export const REPAIR_STATUS_COLOR: Record<RepairStatus, BadgeColor> = {
  new: 'yellow',
  processing: 'blue',
  done: 'green',
};

interface RepairTimelineProps {
  history: RepairHistoryItem[];
}

const RepairTimeline = ({ history }: RepairTimelineProps) => {
  if (!history || history.length === 0) {
    return <p className="text-sm text-slate-500">Chưa có lịch sử xử lý.</p>;
  }

  return (
    <ol className="space-y-3 border-l-2 border-slate-200 pl-4 dark:border-slate-700">
      {history.map((item, idx) => (
        <li key={`${item.status}-${item.at}-${idx}`} className="relative">
          <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-600" />
          <div className="flex flex-wrap items-center gap-2">
            <Badge color={REPAIR_STATUS_COLOR[item.status]}>
              {REPAIR_STATUS_LABEL[item.status]}
            </Badge>
            <span className="text-xs text-slate-500">{formatDateTime(item.at)}</span>
          </div>
          {item.note && (
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{item.note}</p>
          )}
        </li>
      ))}
    </ol>
  );
};

export default RepairTimeline;
