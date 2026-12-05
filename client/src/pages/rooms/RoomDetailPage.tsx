import { Link, useParams } from 'react-router-dom';
import roomApi from '../../api/roomApi';
import useFetch from '../../hooks/useFetch';
import Spinner from '../../components/common/Spinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import PageHeader from '../../components/common/PageHeader';
import ContactForm from '../../components/rooms/ContactForm';
import RoomStatusBadge from '../../components/rooms/RoomStatusBadge';
import { formatMoney } from '../../utils/format';
import { getRoomImage } from '../../utils/roomImages';

const RoomDetailPage = () => {
  const { id } = useParams();
  const { data: room, loading, error, refetch } = useFetch(() => roomApi.getById(id || ''), [id]);

  if (loading) return <Spinner />;
  if (error) return <ErrorMessage error={error} onRetry={refetch} />;
  if (!room) return null;

  return (
    <>
      <Link to="/rooms" className="mb-3 inline-block text-sm text-brand-700">&larr; Quay lại danh sách</Link>
      <PageHeader title={`Phòng ${room.code}`} subtitle={room.building.address} />
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="card">
          <img
            src={getRoomImage(room.images, `${room.building._id}${room.code}`)}
            alt={`Phòng ${room.code}`}
            className="mb-5 h-64 w-full rounded-xl object-cover"
          />
          <h2 className="text-xl font-semibold">{room.building.name}</h2>
          <div className="mt-2"><RoomStatusBadge status={room.status} /></div>
          <p className="mt-2 leading-7 text-slate-600 dark:text-slate-300">{room.description || 'Phòng trọ thuận tiện, khu vực an ninh.'}</p>
          <dl className="mt-5 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4 text-sm dark:bg-slate-900 sm:grid-cols-4">
            <div><dt className="text-slate-500">Giá thuê</dt><dd className="font-bold text-brand-700">{formatMoney(room.price)}</dd></div>
            <div><dt className="text-slate-500">Diện tích</dt><dd className="font-semibold">{room.area} m²</dd></div>
            <div><dt className="text-slate-500">Tầng</dt><dd className="font-semibold">{room.floor}</dd></div>
            <div><dt className="text-slate-500">Tối đa</dt><dd className="font-semibold">{room.maxPeople} người</dd></div>
          </dl>
        </div>

        <ContactForm roomId={room._id} roomCode={room.code} />
      </div>
    </>
  );
};

export default RoomDetailPage;
