import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import buildingApi from '../../api/buildingApi';
import useFetch from '../../hooks/useFetch';
import { useAppDispatch } from '../../store/hooks';
import { addToast } from '../../store/toastSlice';
import { isEmail, isPhone } from '../../utils/validate';
import type { ApiError, FormErrors } from '../../types';

type RegisterRole = 'tenant' | 'owner';

const emptyForm = { name: '', email: '', phone: '', password: '', confirm: '', building: '' };

const ROLE_CHOICES: { value: RegisterRole; label: string; hint: string }[] = [
  { value: 'tenant', label: 'Tôi là người thuê', hint: 'Chủ trọ của nhà bạn chọn sẽ duyệt tài khoản.' },
  { value: 'owner', label: 'Tôi là chủ trọ', hint: 'Quản trị viên sẽ duyệt tài khoản trước khi bạn quản lý nhà trọ.' },
];

const RegisterPage = () => {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [role, setRole] = useState<RegisterRole>('tenant');
  const [form, setForm] = useState(emptyForm);
  // danh sach nha tro de nguoi thue chon
  const { data: buildings, loading: loadingBuildings } = useFetch(() => buildingApi.getPublic(), []);
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs: FormErrors = {};
    if (!form.name.trim()) errs.name = 'Vui lòng nhập họ tên';
    if (!isEmail(form.email)) errs.email = 'Email không hợp lệ';
    if (form.phone && !isPhone(form.phone)) errs.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0';
    if (form.password.length < 6) errs.password = 'Mật khẩu tối thiểu 6 ký tự';
    if (form.confirm !== form.password) errs.confirm = 'Mật khẩu nhập lại không khớp';
    if (role === 'tenant' && !form.building) errs.building = 'Vui lòng chọn nhà trọ bạn muốn thuê';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const { confirm: _confirm, building, ...rest } = form;
      const data = role === 'tenant' ? { ...rest, role, building } : { ...rest, role };
      const message = await register(data);
      dispatch(addToast(message));
      navigate('/login', { state: { registeredEmail: data.email } });
    } catch (err) {
      const apiErr = err as ApiError;
      // loi tung truong tu server (vd email trung)
      if (apiErr.errors) setErrors(apiErr.errors);
      else dispatch(addToast(apiErr.message, 'error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto mt-6 max-w-md">
      <form onSubmit={handleSubmit} className="card space-y-4 p-6" noValidate>
        <div>
          <h1 className="text-2xl font-bold">Đăng ký tài khoản</h1>
          <p className="text-sm text-slate-500">{ROLE_CHOICES.find((c) => c.value === role)?.hint}</p>
        </div>

        <div role="radiogroup" aria-label="Loại tài khoản" className="grid grid-cols-2 gap-2">
          {ROLE_CHOICES.map((c) => (
            <button
              key={c.value}
              type="button"
              role="radio"
              aria-checked={role === c.value}
              onClick={() => {
                setRole(c.value);
                setErrors((prev) => ({ ...prev, building: '' }));
              }}
              className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                role === c.value
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-slate-300 hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-700'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <Input label="Họ tên" name="name" value={form.name} onChange={handleChange} error={errors.name} />
        {role === 'tenant' && (
          <Select
            label="Nhà trọ"
            name="building"
            placeholder={loadingBuildings ? 'Đang tải...' : 'Chọn nhà trọ bạn đang / sắp thuê'}
            options={(buildings || []).map((b) => ({ value: b._id, label: `${b.name} – ${b.address}` }))}
            value={form.building}
            onChange={handleChange}
            error={errors.building}
          />
        )}
        <Input label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
        <Input label="Số điện thoại" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} />
        <Input label="Mật khẩu" name="password" type="password" value={form.password} onChange={handleChange} error={errors.password} />
        <Input label="Nhập lại mật khẩu" name="confirm" type="password" value={form.confirm} onChange={handleChange} error={errors.confirm} />

        <Button type="submit" loading={loading} className="w-full">
          Đăng ký
        </Button>

        <p className="text-center text-sm">
          Đã có tài khoản?{' '}
          <Link to="/login" className="text-brand-600 hover:underline">
            Đăng nhập
          </Link>
        </p>
      </form>
    </section>
  );
};

export default RegisterPage;
