import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import userApi from '../../api/userApi';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { useAppDispatch } from '../../store/hooks';
import { addToast } from '../../store/toastSlice';
import { isEmail, isIdCard, isPhone } from '../../utils/validate';
import { maskIdCard } from '../../utils/format';
import type { ApiError, FormErrors } from '../../types';

const emptyForm = { name: '', email: '', phone: '', idCard: '', password: '' };

// dung chung cho /owner/tenants/new va /owner/tenants/:id
const TenantFormPage = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<ApiError | null>(null);
  const [saving, setSaving] = useState(false);
  // CCCD da luu chi hien 4 so cuoi; bam 'Nhap lai' moi sua duoc
  const [idCardLocked, setIdCardLocked] = useState(false);

  useEffect(() => {
    if (!id) return;
    let ignore = false;

    userApi
      .getById(id)
      .then((u) => {
        if (ignore) return;
        setForm({ ...emptyForm, name: u.name, email: u.email, phone: u.phone || '', idCard: u.idCard || '' });
        setIdCardLocked(Boolean(u.idCard));
      })
      .catch((err: ApiError) => {
        if (!ignore) setLoadError(err);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs: FormErrors = {};
    if (!form.name.trim()) errs.name = 'Vui lòng nhập họ tên';
    if (!isEdit && !isEmail(form.email)) errs.email = 'Email không hợp lệ';
    if (!isEdit && form.password.length < 6) errs.password = 'Mật khẩu tối thiểu 6 ký tự';
    if (form.phone && !isPhone(form.phone)) errs.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0';
    if (!idCardLocked && form.idCard && !isIdCard(form.idCard)) errs.idCard = 'CCCD gồm 12 chữ số';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (id) {
        const { name, phone, idCard } = form;
        await userApi.update(id, idCardLocked ? { name, phone } : { name, phone, idCard });
        dispatch(addToast('Đã cập nhật người thuê'));
      } else {
        await userApi.create(form);
        dispatch(addToast('Đã tạo tài khoản người thuê'));
      }
      navigate('/owner/tenants');
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.errors) setErrors(apiErr.errors);
      dispatch(addToast(apiErr.message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;
  if (loadError) return <ErrorMessage error={loadError} />;

  return (
    <>
      <PageHeader title={isEdit ? 'Sửa người thuê' : 'Thêm người thuê'} />

      <form onSubmit={handleSubmit} className="card grid max-w-2xl gap-4 sm:grid-cols-2" noValidate>
        <Input label="Họ tên *" name="name" value={form.name} onChange={handleChange} error={errors.name} />
        <Input label="Email *" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} disabled={isEdit} />
        <Input label="Số điện thoại" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} />
        {idCardLocked ? (
          <div>
            <Input label="Số CCCD" value={maskIdCard(form.idCard)} disabled />
            <button
              type="button"
              className="mt-1 text-sm text-brand-600 hover:underline"
              onClick={() => {
                setIdCardLocked(false);
                setForm((prev) => ({ ...prev, idCard: '' }));
              }}
            >
              Nhập lại CCCD
            </button>
          </div>
        ) : (
          <Input label="Số CCCD" name="idCard" value={form.idCard} onChange={handleChange} error={errors.idCard} />
        )}
        {!isEdit && (
          <Input label="Mật khẩu *" name="password" type="password" value={form.password} onChange={handleChange} error={errors.password} />
        )}

        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" loading={saving}>
            {isEdit ? 'Lưu' : 'Tạo tài khoản'}
          </Button>
          <Link to="/owner/tenants" className="rounded-lg border border-slate-300 px-4 py-2 dark:border-slate-600">
            Hủy
          </Link>
        </div>
      </form>
    </>
  );
};

export default TenantFormPage;
