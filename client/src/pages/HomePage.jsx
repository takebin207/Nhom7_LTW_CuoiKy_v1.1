import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

const FEATURES = [
  { title: 'Tìm phòng trống', text: 'Lọc theo giá, diện tích và để lại số điện thoại, chủ trọ sẽ gọi lại.' },
  { title: 'Hóa đơn minh bạch', text: 'Tiền phòng, điện, nước, dịch vụ được tính tự động mỗi tháng.' },
  { title: 'Báo hỏng nhanh', text: 'Người thuê gửi yêu cầu sửa chữa kèm ảnh và theo dõi tiến độ.' },
];

const HomePage = () => {
  const { user } = useAuth();

  return (
    <>
      <section className="rounded-2xl bg-brand-700 px-6 py-12 text-white sm:px-10">
        <h1 className="max-w-xl text-3xl font-bold sm:text-4xl">Quản lý nhà trọ gọn gàng, không cần sổ sách</h1>
        <p className="mt-3 max-w-xl text-brand-100">
          Chủ trọ theo dõi phòng, hợp đồng, điện nước và doanh thu. Người thuê xem hóa đơn ngay trên điện thoại.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/rooms" className="rounded-lg bg-white px-4 py-2 font-medium text-brand-700 hover:bg-brand-50">
            Xem phòng trống
          </Link>
          {!user && (
            <Link to="/login" className="rounded-lg border border-white/60 px-4 py-2 font-medium hover:bg-white/10">
              Đăng nhập
            </Link>
          )}
        </div>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <article key={f.title} className="card">
            <h2 className="font-semibold">{f.title}</h2>
            <p className="mt-1 text-sm text-slate-500">{f.text}</p>
          </article>
        ))}
      </section>
    </>
  );
};

export default HomePage;
