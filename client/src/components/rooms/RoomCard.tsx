import { Link } from 'react-router-dom';
import type { Room } from '../../types';
import { formatMoney } from '../../utils/format';
import { getRoomImage } from '../../utils/roomImages';
import RoomStatusBadge from './RoomStatusBadge';

const RoomCard = ({ room }: { room: Room }) => (
  <Link to={`/rooms/${room._id}`} className="card block overflow-hidden p-0 transition hover:-translate-y-0.5 hover:shadow-lg">
    <div className="h-40 overflow-hidden bg-slate-100 dark:bg-slate-700">
      <img src={getRoomImage(room.images, `${room.building._id}${room.code}`)} alt={`Phòng ${room.code}`} className="h-full w-full object-cover" loading="lazy" />
    </div>
    <div className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">Phòng {room.code}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{room.building.name}</p>
        </div>
        <RoomStatusBadge status={room.status} />
      </div>
      <p className="mt-3 text-lg font-bold text-brand-700 dark:text-brand-500">{formatMoney(room.price)}<span className="text-xs font-normal text-slate-500"> / tháng</span></p>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{room.area} m² · Tầng {room.floor} · {room.maxPeople} người</p>
    </div>
  </Link>
);

export default RoomCard;
