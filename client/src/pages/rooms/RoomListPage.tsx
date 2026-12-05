import { useState } from 'react';
import roomApi from '../../api/roomApi';
import useFetch from '../../hooks/useFetch';
import useDebounce from '../../hooks/useDebounce';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import RoomCard from '../../components/rooms/RoomCard';

const RoomListPage = () => {
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minArea, setMinArea] = useState('');
  const [maxArea, setMaxArea] = useState('');
  const [page, setPage] = useState(1);
  const dMinPrice = useDebounce(minPrice, 400);
  const dMaxPrice = useDebounce(maxPrice, 400);
  const dMinArea = useDebounce(minArea, 400);
  const dMaxArea = useDebounce(maxArea, 400);

  const { data, loading, error, refetch } = useFetch(
    () => roomApi.getAll({
      page,
      limit: 9,
      minPrice: dMinPrice ? Number(dMinPrice) : undefined,
      maxPrice: dMaxPrice ? Number(dMaxPrice) : undefined,
      minArea: dMinArea ? Number(dMinArea) : undefined,
      maxArea: dMaxArea ? Number(dMaxArea) : undefined,
    }),
    [dMinPrice, dMaxPrice, dMinArea, dMaxArea, page]
  );

  const onFilter = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Phòng trống" subtitle="Tìm phòng trọ phù hợp với nhu cầu của bạn" />
      <div className="card mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input label="Giá tối thiểu" type="number" min="0" value={minPrice} onChange={(e) => onFilter(setMinPrice)(e.target.value)} />
        <Input label="Giá tối đa" type="number" min="0" value={maxPrice} onChange={(e) => onFilter(setMaxPrice)(e.target.value)} />
        <Input label="Diện tích tối thiểu (m²)" type="number" min="0" value={minArea} onChange={(e) => onFilter(setMinArea)(e.target.value)} />
        <Input label="Diện tích tối đa (m²)" type="number" min="0" value={maxArea} onChange={(e) => onFilter(setMaxArea)(e.target.value)} />
      </div>
      {loading && <Spinner />}
      {error && <ErrorMessage error={error} onRetry={refetch} />}
      {!loading && data && data.items.length === 0 && <EmptyState title="Không tìm thấy phòng phù hợp" />}
      {!loading && data && data.items.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((room) => <RoomCard key={room._id} room={room} />)}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
};

export default RoomListPage;
