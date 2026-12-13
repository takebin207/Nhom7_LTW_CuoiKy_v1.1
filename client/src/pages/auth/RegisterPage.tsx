import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useAppDispatch } from '../../store/hooks';
import { addToast } from '../../store/toastSlice';
import { isEmail, isPhone } from '../../utils/validate';
import type { ApiError, FormErrors } from '../../types';

const emptyForm = { name: '', email: '', phone: '', password: '', confirm: '' };

const RegisterPage = () => {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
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
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const { confirm: _confirm, ...data } = form;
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
          <h1 className="text-2xl font-bold">Đăng ký người thuê</h1>
          <p className="text-sm text-slate-500">Tạo tài khoản để xem hợp đồng, hóa đơn và gửi yêu cầu sửa chữa.</p>
        </div>

        <Input label="Họ tên" name="name" value={form.name} onChange={handleChange} error={errors.name} />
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
