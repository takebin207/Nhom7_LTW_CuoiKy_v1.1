import { useState, type ChangeEvent, type FormEvent } from 'react';
import useAuth from '../hooks/useAuth';
import authApi from '../api/authApi';
import PageHeader from '../components/common/PageHeader';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { useAppDispatch } from '../store/hooks';
import { addToast } from '../store/toastSlice';
import { isPhone } from '../utils/validate';
import type { ApiError, FormErrors, User } from '../types';

const InfoForm = ({ user }: { user: User }) => {
  const { setUser } = useAuth();
  const dispatch = useAppDispatch();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs: FormErrors = {};
    if (!form.name.trim()) errs.name = 'Họ tên không được để trống';
    if (form.phone && !isPhone(form.phone)) errs.phone = 'Số điện thoại không hợp lệ';
    if (Object.keys(errs).length) return setErrors(errs);

    setSaving(true);
    try {
      const updated = await authApi.updateMe(form);
      setUser(updated);
      dispatch(addToast('Đã lưu thông tin'));
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.errors) setErrors(apiErr.errors);
      dispatch(addToast(apiErr.message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card space-y-4" noValidate>
      <h2 className="font-semibold">Thông tin cá nhân</h2>
      <Input label="Email" value={user.email} disabled />
      <Input label="Họ tên" name="name" value={form.name} onChange={handleChange} error={errors.name} />
      <Input label="Số điện thoại" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} />
      <Button type="submit" loading={saving}>
        Lưu thay đổi
      </Button>
    </form>
  );
};

const emptyPassword = { oldPassword: '', newPassword: '', confirm: '' };

const PasswordForm = () => {
  const dispatch = useAppDispatch();
  const [form, setForm] = useState(emptyPassword);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs: FormErrors = {};
    if (!form.oldPassword) errs.oldPassword = 'Nhập mật khẩu hiện tại';
    if (form.newPassword.length < 6) errs.newPassword = 'Mật khẩu mới tối thiểu 6 ký tự';
    if (form.confirm !== form.newPassword) errs.confirm = 'Không khớp với mật khẩu mới';
    if (Object.keys(errs).length) return setErrors(errs);

    setSaving(true);
    try {
      await authApi.changePassword({ oldPassword: form.oldPassword, newPassword: form.newPassword });
      setForm(emptyPassword);
      dispatch(addToast('Đổi mật khẩu thành công'));
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.errors) setErrors(apiErr.errors);
      else dispatch(addToast(apiErr.message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card space-y-4" noValidate>
      <h2 className="font-semibold">Đổi mật khẩu</h2>
      <Input label="Mật khẩu hiện tại" type="password" name="oldPassword" value={form.oldPassword} onChange={handleChange} error={errors.oldPassword} />
      <Input label="Mật khẩu mới" type="password" name="newPassword" value={form.newPassword} onChange={handleChange} error={errors.newPassword} />
      <Input label="Nhập lại mật khẩu mới" type="password" name="confirm" value={form.confirm} onChange={handleChange} error={errors.confirm} />
      <Button type="submit" loading={saving}>
        Đổi mật khẩu
      </Button>
    </form>
  );
};

const ProfilePage = () => {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <>
      <PageHeader title="Hồ sơ cá nhân" />
      <div className="grid gap-5 md:grid-cols-2">
        <InfoForm user={user} />
        <PasswordForm />
      </div>
    </>
  );
};

export default ProfilePage;
