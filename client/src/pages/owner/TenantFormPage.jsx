import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import userApi from '../../api/userApi';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { addToast } from '../../store/toastSlice';
import { isEmail, isPhone } from '../../utils/validate';

const emptyForm = { name: '', email: '', phone: '', idCard: '', password: '' };

// dung chung cho /owner/tenants/new va /owner/tenants/:id
const TenantFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    let ignore = false;

    userApi
      .getById(id)
      .then((u) => {
        if (!ignore) setForm({ ...emptyForm, name: u.name, email: u.email, phone: u.phone || '', idCard: u.idCard || '' });
      })
      .catch((err) => !ignore && setLoadError(err))
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
    };
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Vui lòng nhập họ tên';
    if (!isEdit && !isEmail(form.email)) errs.email = 'Email không hợp lệ';
    if (!isEdit && form.password.length < 6) errs.password = 'Mật khẩu tối thiểu 6 ký tự';
    if (form.phone && !isPhone(form.phone)) errs.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0';
    if (form.idCard && !/^\d{12}$/.test(form.idCard)) errs.idCard = 'CCCD gồm 12 chữ số';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (isEdit) {
        const { name, phone, idCard } = form;
        await userApi.update(id, { name, phone, idCard });
        dispatch(addToast('Đã cập nhật người thuê'));
      } else {
        await userApi.create(form);
        dispatch(addToast('Đã tạo tài khoản người thuê'));
      }
      navigate('/owner/tenants');
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      dispatch(addToast(err.message, 'error'));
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
        <Input label="Số CCCD" name="idCard" value={form.idCard} onChange={handleChange} error={errors.idCard} />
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
