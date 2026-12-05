import Badge from '../common/Badge';
import type { RoomStatus } from '../../types';

const STATUS_DISPLAY: Record<RoomStatus, { label: string; color: 'green' | 'blue' | 'yellow' }> = {
  empty: { label: 'Còn trống', color: 'green' },
  rented: { label: 'Đang thuê', color: 'blue' },
  repairing: { label: 'Bảo trì', color: 'yellow' },
};

const RoomStatusBadge = ({ status }: { status: RoomStatus }) => {
  const { label, color } = STATUS_DISPLAY[status];
  return <Badge color={color}>{label}</Badge>;
};

export default RoomStatusBadge;
