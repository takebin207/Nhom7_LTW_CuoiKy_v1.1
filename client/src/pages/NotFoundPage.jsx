import { Link } from 'react-router-dom';

const NotFoundPage = () => (
  <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
    <p className="text-7xl font-bold text-brand-600">404</p>
    <h1 className="text-xl font-semibold">Không tìm thấy trang</h1>
    <p className="text-slate-500">Đường dẫn bạn truy cập không tồn tại hoặc đã bị xóa.</p>
    <Link to="/" className="mt-2 rounded-lg bg-brand-600 px-4 py-2 text-white hover:bg-brand-700">
      Về trang chủ
    </Link>
  </main>
);

export default NotFoundPage;
