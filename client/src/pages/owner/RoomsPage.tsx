import { useState } from 'react';
import buildingApi from '../../api/buildingApi';
import roomApi, { type RoomInput } from '../../api/roomApi';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Textarea from '../../components/common/Textarea';
import Select, { type Option } from '../../components/common/Select';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import EmptyState from '../../components/common/EmptyState';
import RoomStatusBadge from '../../components/rooms/RoomStatusBadge';
import { useAppDispatch } from '../../store/hooks';
import { addToast } from '../../store/toastSlice';
import { formatMoney } from '../../utils/format';
import type { ApiError, FormErrors, Room } from '../../types';

const EMPTY: RoomInput = { building: '', code: '', price: 0, area: 0, floor: 1, maxPeople: 2, description: '', images: [] };

const RoomsPage = () => {
  const dispatch = useAppDispatch();
  const [buildingId, setBuildingId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data: buildings } = useFetch(() => buildingApi.getAll());
  const { data, loading, error, refetch, setData } = useFetch(
    () => roomApi.getAll({ building: buildingId || undefined, status: status || undefined, page, limit: 10 }),
    [buildingId, status, page]
  );
  const [editing, setEditing] = useState<Room | 'new' | null>(null);
  const [form, setForm] = useState<RoomInput>(EMPTY);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Room | null>(null);

  const buildingOptions: Option[] = (buildings || []).map((b) => ({ value: b._id, label: b.name }));
  const statusOptions: Option[] = [
    { value: 'empty', label: 'Trống' },
    { value: 'rented', label: 'Đang thuê' },
    { value: 'repairing', label: 'Đang sửa' },
  ];

  const openNew = () => {
    setForm({ ...EMPTY, building: buildings?.[0]?._id || '' });
    setErrors({});
    setEditing('new');
  };
  const openEdit = (room: Room) => {
    setForm({ building: room.building._id, code: room.code, price: room.price, area: room.area, floor: room.floor, maxPeople: room.maxPeople, description: room.description, images: room.images || [], status: room.status });
    setErrors({});
    setEditing(room);
  };

  const save = async () => {
    setSaving(true);
    setErrors({});
    try {
      if (editing === 'new') {
        await roomApi.create(form);
        refetch();
        dispatch(addToast('Đã thêm phòng'));
      } else if (editing) {
        const updated = await roomApi.update(editing._id, form);
        setData((prev) => prev ? { ...prev, items: prev.items.map((item) => item._id === updated._id ? updated : item) } : prev);
        dispatch(addToast('Đã cập nhật phòng'));
      }
      setEditing(null);
    } catch (err) {
      const apiError = err as ApiError;
      setErrors(apiError.errors || {});
      dispatch(addToast(apiError.message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await roomApi.remove(deleting._id);
      setData((prev) => prev ? { ...prev, items: prev.items.filter((item) => item._id !== deleting._id), total: prev.total - 1 } : prev);
      dispatch(addToast('Đã xóa phòng'));
      setDeleting(null);
    } catch (err) {
      dispatch(addToast((err as ApiError).message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Quản lý phòng" subtitle={data ? `${data.total} phòng` : ''}>
        <Button onClick={openNew} disabled={!buildings?.length}>+ Thêm phòng</Button>
      </PageHeader>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Select label="Dãy trọ" placeholder="Tất cả dãy" options={buildingOptions} value={buildingId} onChange={(e) => { setBuildingId(e.target.value); setPage(1); }} />
        <Select label="Trạng thái" placeholder="Tất cả trạng thái" options={statusOptions} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} />
      </div>
      {loading && <Spinner />}
      {error && <ErrorMessage error={error} onRetry={refetch} />}
      {!loading && data?.items.length === 0 && <EmptyState title="Không có phòng phù hợp" />}
      {data && data.items.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Mã phòng</th><th>Dãy trọ</th><th>Giá/tháng</th><th className="hidden md:table-cell">Diện tích</th><th>Trạng thái</th><th className="text-right">Thao tác</th></tr></thead>
              <tbody>
                {data.items.map((room) => (
                  <tr key={room._id}>
                    <td className="font-semibold">{room.code}</td>
                    <td>{room.building.name}</td>
                    <td>{formatMoney(room.price)}</td>
                    <td className="hidden md:table-cell">{room.area} m²</td>
                    <td><RoomStatusBadge status={room.status} /></td>
                    <td className="space-x-1 text-right whitespace-nowrap">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(room)}>Sửa</Button>
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setDeleting(room)}>Xóa</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}

      <Modal open={editing !== null} title={editing === 'new' ? 'Thêm phòng' : 'Sửa phòng'} onClose={() => setEditing(null)}>
        <div className="space-y-3">
          <Select label="Dãy trọ" placeholder="Chọn dãy trọ" options={buildingOptions} value={form.building} error={errors.building} onChange={(e) => setForm((p) => ({ ...p, building: e.target.value }))} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Mã phòng" value={form.code} error={errors.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} />
            <Input label="Giá thuê/tháng" type="number" min="0" value={form.price} error={errors.price} onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) }))} />
            <Input label="Diện tích (m²)" type="number" min="0" value={form.area} error={errors.area} onChange={(e) => setForm((p) => ({ ...p, area: Number(e.target.value) }))} />
            <Input label="Tầng" type="number" min="0" value={form.floor} error={errors.floor} onChange={(e) => setForm((p) => ({ ...p, floor: Number(e.target.value) }))} />
            <Input label="Số người tối đa" type="number" min="1" value={form.maxPeople} error={errors.maxPeople} onChange={(e) => setForm((p) => ({ ...p, maxPeople: Number(e.target.value) }))} />
          </div>
          <Textarea label="Mô tả" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          {editing && editing !== 'new' && <p className="flex items-center gap-2 text-sm text-slate-500">Trạng thái hiện tại: <RoomStatusBadge status={editing.status} />. Trạng thái chỉ thay đổi qua hợp đồng/sửa chữa.</p>}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setEditing(null)}>Hủy</Button><Button loading={saving} onClick={save}>Lưu</Button></div>
        </div>
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} danger loading={saving} title="Xóa phòng" message={`Xóa phòng "${deleting?.code}"? Phòng đang thuê không thể xóa.`} confirmText="Xóa" onConfirm={remove} onClose={() => setDeleting(null)} />
    </>
  );
};

export default RoomsPage;
