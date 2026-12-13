import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { isEmail } from '../../utils/validate';
import { isOwnerRole } from '../../utils/roles';
import type { ApiError, FormErrors } from '../../types';

interface LoginForm {
  email: string;
  password: string;
}

const LoginPage = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const emailRef = useRef<HTMLInputElement>(null);

  // vua dang ky xong -> dien san email va bao cho duyet
  const registeredEmail = (location.state as { registeredEmail?: string } | null)?.registeredEmail;
  const [form, setForm] = useState<LoginForm>({ email: registeredEmail || '', password: '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  if (user) return <Navigate to={isOwnerRole(user.role) ? '/owner' : '/tenant'} replace />;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs: FormErrors = {};
    if (!isEmail(form.email)) errs.email = 'Email không hợp lệ';
    if (!form.password) errs.password = 'Vui lòng nhập mật khẩu';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setServerError('');
    try {
      const me = await login(form.email, form.password);
      const home = isOwnerRole(me.role) ? '/owner' : '/tenant';
      // quay lai trang dang muon vao truoc khi bi bat dang nhap
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from || home, { replace: true });
    } catch (err) {
      setServerError((err as ApiError).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto mt-6 max-w-md">
      <form onSubmit={handleSubmit} className="card space-y-4 p-6" noValidate>
        <h1 className="text-2xl font-bold">Đăng nhập</h1>

        {registeredEmail && !serverError && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
            Đăng ký thành công. Bạn đăng nhập được sau khi chủ trọ duyệt tài khoản.
          </p>
        )}
        {serverError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30">{serverError}</p>}

        <Input ref={emailRef} label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
        <Input label="Mật khẩu" name="password" type="password" value={form.password} onChange={handleChange} error={errors.password} />

        <Button type="submit" loading={loading} className="w-full">
          Đăng nhập
        </Button>

        <p className="text-center text-sm">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="text-brand-600 hover:underline">
            Đăng ký
          </Link>
        </p>

      </form>
    </section>
  );
};

export default LoginPage;
