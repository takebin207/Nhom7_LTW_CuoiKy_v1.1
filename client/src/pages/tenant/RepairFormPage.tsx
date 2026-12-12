import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import repairApi from '../../api/repairApi';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Textarea from '../../components/common/Textarea';
import Button from '../../components/common/Button';
import { useAppDispatch } from '../../store/hooks';
import { addToast } from '../../store/toastSlice';
import type { ApiError, FormErrors } from '../../types';

interface SelectedImage {
  file: File;
  previewUrl: string;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 2 * 1024 * 1024; // 2MB
const MAX_FILES = 3;

const RepairFormPage = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<SelectedImage[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  // Giu danh sach URL xem truoc de thu hoi (revoke) dung khi component unmount
  const previewUrlsRef = useRef<string[]>([]);
  previewUrlsRef.current = images.map((item) => item.previewUrl);

  useEffect(() => {
    return () => {
      for (const url of previewUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const handleSelectFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    if (images.length + picked.length > MAX_FILES) {
      setErrors((prev) => ({ ...prev, images: 'Chỉ được đính kèm tối đa 3 ảnh' }));
      return;
    }

    // Kiem tra tat ca file truoc khi tao URL xem truoc de tranh ro ri bo nho neu co anh loi
    for (const file of picked) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setErrors((prev) => ({ ...prev, images: 'Chỉ nhận ảnh định dạng jpg, png hoặc webp' }));
        return;
      }
      if (file.size > MAX_SIZE) {
        setErrors((prev) => ({ ...prev, images: `Ảnh "${file.name}" vượt quá 2MB` }));
        return;
      }
    }

    const nextItems: SelectedImage[] = picked.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setImages((prev) => [...prev, ...nextItems]);
    setErrors((prev) => ({ ...prev, images: '' }));
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const validate = () => {
    const nextErrors: FormErrors = {};
    if (!title.trim()) nextErrors.title = 'Vui lòng nhập tiêu đề sự cố';
    if (!description.trim()) nextErrors.description = 'Vui lòng mô tả chi tiết sự cố';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    for (const item of images) {
      formData.append('images', item.file);
    }

    setSaving(true);
    try {
      await repairApi.create(formData);
      dispatch(addToast('Đã gửi yêu cầu sửa chữa'));
      navigate('/tenant/repairs');
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.errors) setErrors(apiErr.errors);
      dispatch(addToast(apiErr.message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Gửi yêu cầu sửa chữa"
        subtitle="Yêu cầu sẽ tự động gắn với phòng bạn đang thuê"
      />

      <form onSubmit={handleSubmit} className="card max-w-2xl space-y-4" noValidate>
        <Input
          label="Tiêu đề sự cố *"
          name="title"
          placeholder="Ví dụ: Vòi nước bị rỉ, bóng đèn hỏng..."
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setErrors((prev) => ({ ...prev, title: '' }));
          }}
          error={errors.title}
        />

        <Textarea
          label="Mô tả chi tiết *"
          name="description"
          rows={4}
          placeholder="Mô tả vị trí, tình trạng hư hỏng để chủ trọ dễ kiểm tra..."
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            setErrors((prev) => ({ ...prev, description: '' }));
          }}
          error={errors.description}
        />

        <div>
          <label htmlFor="repair-images" className="mb-1 block text-sm font-medium">
            Ảnh minh họa (tối đa 3 ảnh, mỗi ảnh ≤ 2MB, jpg/png/webp)
          </label>
          <input
            id="repair-images"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            multiple
            disabled={images.length >= MAX_FILES}
            onChange={handleSelectFiles}
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100 dark:text-slate-300"
          />
          {errors.images && <p className="mt-1 text-sm text-red-600">{errors.images}</p>}

          {images.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-3">
              {images.map((item, idx) => (
                <div key={item.previewUrl} className="relative overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                  <img
                    src={item.previewUrl}
                    alt={`Xem trước ${idx + 1}`}
                    className="h-28 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    className="absolute right-1 top-1 rounded-full bg-black/70 px-2 py-0.5 text-xs text-white hover:bg-red-600"
                    aria-label="Xóa ảnh"
                  >
                    &times;
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <Button type="submit" loading={saving}>
            Gửi yêu cầu
          </Button>
          <Link
            to="/tenant/repairs"
            className="rounded-lg border border-slate-300 px-4 py-2 dark:border-slate-600"
          >
            Hủy
          </Link>
        </div>
      </form>
    </>
  );
};

export default RepairFormPage;
