import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import contractApi from '../../api/contractApi';
import roomApi from '../../api/roomApi';
import userApi from '../../api/userApi';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Select, { type Option } from '../../components/common/Select';
import Textarea from '../../components/common/Textarea';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { useAppDispatch } from '../../store/hooks';
import { addToast } from '../../store/toastSlice';
import { formatMoney } from '../../utils/format';
import type { ApiError, FormErrors } from '../../types';

const todayStr = () => new Date().toISOString().slice(0, 10);
const nextYearStr = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
};

const ContractFormPage = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const {
    data: roomsData,
    loading: loadingRooms,
    error: roomsError,
  } = useFetch(() => roomApi.getAll({ status: 'empty', limit: 100 }), []);

  const {
    data: tenantsData,
    loading: loadingTenants,
    error: tenantsError,
  } = useFetch(() => userApi.getAll({ status: 'active', limit: 100 }), []);

  const [form, setForm] = useState({
    room: '',
    tenant: '',
    startDate: todayStr(),
    endDate: nextYearStr(),
    rentPrice: '',
    deposit: '',
    note: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const emptyRooms = roomsData?.items || [];
  const activeTenants = tenantsData?.items || [];

  const roomOptions: Option[] = emptyRooms.map((r) => ({
    value: r._id,
    label: `${r.code} - ${r.building?.name || ''} (${formatMoney(r.price)})`,
  }));

  const tenantOptions: Option[] = activeTenants.map((t) => ({
    value: t._id,
    label: `${t.name}${t.phone ? ` (${t.phone})` : ''}`,
  }));

  const handleRoomChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const roomId = e.target.value;
    const selected = emptyRooms.find((r) => r._id === roomId);
    setForm((prev) => ({
      ...prev,
      room: roomId,
      rentPrice: selected ? String(selected.price) : prev.rentPrice,
      deposit: selected && !prev.deposit ? String(selected.price) : prev.deposit,
    }));
    setErrors((prev) => ({ ...prev, room: '', rentPrice: '', deposit: '' }));
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs: FormErrors = {};
    if (!form.room) errs.room = 'Vui lòng chọn phòng trống';
    if (!form.tenant) errs.tenant = 'Vui lòng chọn người thuê';
    if (!form.startDate) errs.startDate = 'Vui lòng chọn ngày bắt đầu';
    if (!form.endDate) errs.endDate = 'Vui lòng chọn ngày kết thúc';
    if (form.startDate && form.endDate && new Date(form.endDate) <= new Date(form.startDate)) {
      errs.endDate = 'Ngày kết thúc phải sau ngày bắt đầu';
    }
    if (form.rentPrice === '' || Number(form.rentPrice) < 0) {
      errs.rentPrice = 'Giá thuê không hợp lệ';
    }
    if (form.deposit === '' || Number(form.deposit) < 0) {
      errs.deposit = 'Tiền cọc không được âm';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await contractApi.create({
        room: form.room,
        tenant: form.tenant,
        startDate: form.startDate,
        endDate: form.endDate,
        rentPrice: Number(form.rentPrice),
        deposit: Number(form.deposit),
        note: form.note.trim(),
      });
      dispatch(addToast('Đã tạo hợp đồng mới'));
      navigate('/owner/contracts');
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.errors) setErrors(apiErr.errors);
      dispatch(addToast(apiErr.message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  if (loadingRooms || loadingTenants) return <Spinner />;
  if (roomsError) return <ErrorMessage error={roomsError} />;
  if (tenantsError) return <ErrorMessage error={tenantsError} />;

  return (
    <>
      <PageHeader title="Tạo hợp đồng mới" />

      <form onSubmit={handleSubmit} className="card grid max-w-2xl gap-4 sm:grid-cols-2" noValidate>
        <Select
          label="Phòng trống *"
          name="room"
          placeholder="-- Chọn phòng --"
          options={roomOptions}
          value={form.room}
          onChange={handleRoomChange}
          error={errors.room}
        />

        <Select
          label="Người thuê *"
          name="tenant"
          placeholder="-- Chọn người thuê --"
          options={tenantOptions}
          value={form.tenant}
          onChange={handleChange}
          error={errors.tenant}
        />

        <Input
          label="Ngày bắt đầu *"
          name="startDate"
          type="date"
          value={form.startDate}
          onChange={handleChange}
          error={errors.startDate}
        />

        <Input
          label="Ngày kết thúc *"
          name="endDate"
          type="date"
          value={form.endDate}
          onChange={handleChange}
          error={errors.endDate}
        />

        <Input
          label="Giá thuê / tháng (VNĐ) *"
          name="rentPrice"
          type="number"
          min={0}
          value={form.rentPrice}
          onChange={handleChange}
          error={errors.rentPrice}
        />

        <Input
          label="Tiền cọc (VNĐ) *"
          name="deposit"
          type="number"
          min={0}
          value={form.deposit}
          onChange={handleChange}
          error={errors.deposit}
        />

        <Textarea
          className="sm:col-span-2"
          label="Ghi chú"
          name="note"
          rows={3}
          placeholder="Điều khoản thêm hoặc ghi chú thanh toán..."
          value={form.note}
          onChange={handleChange}
        />

        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" loading={saving}>
            Tạo hợp đồng
          </Button>
          <Link
            to="/owner/contracts"
            className="rounded-lg border border-slate-300 px-4 py-2 dark:border-slate-600"
          >
            Hủy
          </Link>
        </div>
      </form>
    </>
  );
};

export default ContractFormPage;
