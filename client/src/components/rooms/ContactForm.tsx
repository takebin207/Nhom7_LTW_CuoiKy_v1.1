import { useState, type ChangeEvent, type FormEvent } from 'react';
import contactApi from '../../api/contactApi';
import Button from '../common/Button';
import Input from '../common/Input';
import Textarea from '../common/Textarea';
import { useAppDispatch } from '../../store/hooks';
import { addToast } from '../../store/toastSlice';
import { isPhone } from '../../utils/validate';
import type { ApiError, FormErrors } from '../../types';

interface ContactFormProps {
  roomId: string;
  roomCode?: string;
  onSuccess?: () => void;
}

const ContactForm = ({ roomId, roomCode, onSuccess }: ContactFormProps) => {
  const dispatch = useAppDispatch();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name: field, value } = event.target;
    if (field === 'name') setName(value);
    if (field === 'phone') setPhone(value);
    if (field === 'message') setMessage(value);
    setErrors((previous) => ({ ...previous, [field]: '' }));
  };

  const validate = () => {
    const nextErrors: FormErrors = {};
    if (!name.trim()) nextErrors.name = 'Vui lòng nhập họ tên';
    if (!isPhone(phone)) nextErrors.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await contactApi.create({ room: roomId, name: name.trim(), phone, message });
    } catch (err) {
      const apiError = err as ApiError;
      setErrors(apiError.errors || {});
      dispatch(addToast(apiError.message, 'error'));
      return;
    } finally {
      setSaving(false);
    }

    dispatch(addToast('Đã gửi liên hệ. Chủ trọ sẽ sớm phản hồi.'));
    setName('');
    setPhone('');
    setMessage('');
    setErrors({});
    onSuccess?.();
  };

  return (
    <form className="card h-fit" onSubmit={handleSubmit}>
      <h2 className="mb-4 text-lg font-semibold">
        Liên hệ xem phòng{roomCode ? ` ${roomCode}` : ''}
      </h2>
      <div className="space-y-3">
        <Input label="Họ tên" name="name" value={name} error={errors.name} onChange={handleChange} />
        <Input label="Số điện thoại" name="phone" value={phone} error={errors.phone} onChange={handleChange} />
        <Textarea label="Nội dung" name="message" value={message} error={errors.message} onChange={handleChange} placeholder="Tôi muốn xem phòng..." />
        {errors.room && <p className="text-sm text-red-600">{errors.room}</p>}
        <Button type="submit" loading={saving} className="w-full">Gửi liên hệ</Button>
      </div>
    </form>
  );
};

export default ContactForm;
