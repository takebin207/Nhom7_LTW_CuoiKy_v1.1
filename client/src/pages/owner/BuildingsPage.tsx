import { useState } from 'react';
import buildingApi, { type BuildingInput } from '../../api/buildingApi';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Spinner from '../../components/common/Spinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import EmptyState from '../../components/common/EmptyState';
import { useAppDispatch } from '../../store/hooks';
import { addToast } from '../../store/toastSlice';
import { formatMoney } from '../../utils/format';
import { BANKS, getBankName, toPlainText } from '../../utils/vietqr';
import type { ApiError, BankAccount, Building, ElecTier, FormErrors } from '../../types';

const EMPTY: BuildingInput = { name: '', address: '', elecPrice: 3500, waterPrice: 100000, serviceFee: 50000, elecTiers: [], bank: null };
const EMPTY_BANK: BankAccount = { bin: '', accountNo: '', accountName: '' };
const BANK_OPTIONS = BANKS.map((b) => ({ value: b.bin, label: `${b.name} (${b.bin})` }));

// De trong ca 3 o = khong dung QR; ten chu tai khoan doi ve chu in hoa khong dau giong tren the ngan hang
const normalizeBank = (bank: BankAccount | null): BankAccount | null => {
  if (!bank) return null;
  const result = {
    bin: bank.bin,
    accountNo: bank.accountNo.replace(/\s/g, ''),
    accountName: toPlainText(bank.accountName).toUpperCase(),
  };
  return result.bin || result.accountNo || result.accountName ? result : null;
};

const validateBank = (bank: BankAccount | null): FormErrors => {
  const errors: FormErrors = {};
  if (!bank) return errors;
  if (!bank.bin) errors['bank.bin'] = 'Vui lòng chọn ngân hàng';
  if (!/^\d{6,19}$/.test(bank.accountNo)) errors['bank.accountNo'] = 'Số tài khoản chỉ gồm 6–19 chữ số';
  if (!bank.accountName) errors['bank.accountName'] = 'Vui lòng nhập tên chủ tài khoản';
  return errors;
};

const BuildingsPage = () => {
  const dispatch = useAppDispatch();
  const { data: buildings, loading, error, refetch, setData } = useFetch(() => buildingApi.getAll());
  const [editing, setEditing] = useState<Building | 'new' | null>(null);
  const [form, setForm] = useState<BuildingInput>(EMPTY);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Building | null>(null);

  const openNew = () => {
    setForm(EMPTY);
    setErrors({});
    setEditing('new');
  };
  const openEdit = (building: Building) => {
    setForm({
      name: building.name,
      address: building.address,
      elecPrice: building.elecPrice,
      waterPrice: building.waterPrice,
      serviceFee: building.serviceFee,
      elecTiers: building.elecTiers || [],
      bank: building.bank || null,
    });
    setErrors({});
    setEditing(building);
  };

  const save = async () => {
    const data: BuildingInput = { ...form, bank: normalizeBank(form.bank) };
    const bankErrors = validateBank(data.bank);
    if (Object.keys(bankErrors).length > 0) {
      setErrors(bankErrors);
      return;
    }

    setSaving(true);
    setErrors({});
    try {
      if (editing === 'new') {
        const created = await buildingApi.create(data);
        setData((prev) => prev ? [...prev, created].sort((a, b) => a.name.localeCompare(b.name)) : [created]);
        dispatch(addToast('Đã thêm dãy trọ'));
      } else if (editing) {
        const updated = await buildingApi.update(editing._id, data);
        setData((prev) => prev?.map((item) => item._id === updated._id ? updated : item) || null);
        dispatch(addToast('Đã cập nhật dãy trọ'));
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
      await buildingApi.remove(deleting._id);
      setData((prev) => prev?.filter((item) => item._id !== deleting._id) || null);
      dispatch(addToast('Đã xóa dãy trọ'));
      setDeleting(null);
    } catch (err) {
      dispatch(addToast((err as ApiError).message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  const updateTier = (index: number, field: keyof ElecTier, value: number) => {
    setForm((prev) => ({ ...prev, elecTiers: prev.elecTiers.map((tier, i) => i === index ? { ...tier, [field]: value } : tier) }));
  };

  const bank = form.bank || EMPTY_BANK;
  const updateBank = (patch: Partial<BankAccount>) => {
    setForm((prev) => ({ ...prev, bank: { ...(prev.bank || EMPTY_BANK), ...patch } }));
  };

  return (
    <>
      <PageHeader title="Dãy trọ" subtitle={buildings ? `${buildings.length} dãy trọ` : ''}>
        <Button onClick={openNew}>+ Thêm dãy trọ</Button>
      </PageHeader>
      {loading && <Spinner />}
      {error && <ErrorMessage error={error} onRetry={refetch} />}
      {!loading && buildings?.length === 0 && <EmptyState title="Chưa có dãy trọ" />}
      {buildings && buildings.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {buildings.map((building) => (
            <div className="card" key={building._id}>
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-semibold">{building.name}</h2>
                  <p className="mt-1 text-sm text-slate-500">{building.address}</p>
                </div>
                <div className="space-x-1">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(building)}>Sửa</Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleting(building)} className="text-red-600">Xóa</Button>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-900">
                <div><p className="text-slate-500">Điện</p><b>{formatMoney(building.elecPrice)}</b></div>
                <div><p className="text-slate-500">Nước</p><b>{formatMoney(building.waterPrice)}</b></div>
                <div><p className="text-slate-500">Dịch vụ</p><b>{formatMoney(building.serviceFee)}</b></div>
              </div>
              {building.elecTiers?.length > 0 && (
                <p className="mt-3 text-xs text-slate-500">Giá bậc: {building.elecTiers.map((tier) => `≤${tier.upTo}kWh: ${formatMoney(tier.price)}`).join(' · ')}</p>
              )}
              <p className="mt-2 text-xs text-slate-500">
                {building.bank
                  ? `Nhận tiền QR: ${getBankName(building.bank.bin)} · ${building.bank.accountNo} · ${building.bank.accountName}`
                  : 'Chưa có tài khoản nhận tiền qua mã QR'}
              </p>
            </div>
          ))}
        </div>
      )}

      <Modal open={editing !== null} title={editing === 'new' ? 'Thêm dãy trọ' : 'Sửa dãy trọ'} onClose={() => setEditing(null)}>
        <div className="space-y-3">
          <Input label="Tên dãy trọ" value={form.name} error={errors.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          <Input label="Địa chỉ" value={form.address} error={errors.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input label="Giá điện/kWh" type="number" min="0" value={form.elecPrice} onChange={(e) => setForm((p) => ({ ...p, elecPrice: Number(e.target.value) }))} />
            <Input label="Giá nước/tháng" type="number" min="0" value={form.waterPrice} onChange={(e) => setForm((p) => ({ ...p, waterPrice: Number(e.target.value) }))} />
            <Input label="Phí dịch vụ" type="number" min="0" value={form.serviceFee} onChange={(e) => setForm((p) => ({ ...p, serviceFee: Number(e.target.value) }))} />
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium">Bậc giá điện</span>
              <Button type="button" size="sm" variant="secondary" onClick={() => setForm((p) => ({ ...p, elecTiers: [...p.elecTiers, { upTo: 50, price: 1800 }] }))}>+ Thêm dòng</Button>
            </div>
            {form.elecTiers.map((tier, index) => (
              <div key={index} className="mb-2 grid grid-cols-[1fr_1fr_auto] gap-2">
                <Input label="Đến kWh" type="number" min="0" value={tier.upTo} onChange={(e) => updateTier(index, 'upTo', Number(e.target.value))} />
                <Input label="Giá/kWh" type="number" min="0" value={tier.price} onChange={(e) => updateTier(index, 'price', Number(e.target.value))} />
                <button type="button" className="mt-6 text-xl text-red-500" onClick={() => setForm((p) => ({ ...p, elecTiers: p.elecTiers.filter((_, i) => i !== index) }))} aria-label="Xóa bậc giá">&times;</button>
              </div>
            ))}
          </div>
          <fieldset className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <legend className="px-1 text-sm font-medium">Tài khoản nhận tiền (mã QR trên hóa đơn)</legend>
            <p className="mb-2 text-xs text-slate-500">Bỏ trống cả 3 ô nếu không nhận chuyển khoản qua mã QR.</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select label="Ngân hàng" placeholder="Chọn ngân hàng" options={BANK_OPTIONS} value={bank.bin} error={errors['bank.bin']} onChange={(e) => updateBank({ bin: e.target.value })} />
              <Input label="Số tài khoản" inputMode="numeric" value={bank.accountNo} error={errors['bank.accountNo']} onChange={(e) => updateBank({ accountNo: e.target.value })} />
              <Input label="Tên chủ tài khoản" className="sm:col-span-2" placeholder="VD: NGUYEN VAN CHU" value={bank.accountName} error={errors['bank.accountName']} onChange={(e) => updateBank({ accountName: e.target.value })} />
            </div>
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setEditing(null)}>Hủy</Button>
            <Button type="button" loading={saving} onClick={save}>Lưu</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} danger loading={saving} title="Xóa dãy trọ" message={`Xóa dãy "${deleting?.name}"? Dãy còn phòng sẽ không thể xóa.`} confirmText="Xóa" onConfirm={remove} onClose={() => setDeleting(null)} />
    </>
  );
};

export default BuildingsPage;
