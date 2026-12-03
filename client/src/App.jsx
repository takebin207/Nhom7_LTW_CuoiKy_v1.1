import { Route, Routes } from 'react-router-dom';

import MainLayout from './components/layout/MainLayout';
import DashboardLayout from './components/layout/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ToastContainer from './components/common/Toast';
import ComingSoon from './components/ComingSoon';

import HomePage from './pages/HomePage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';
import TenantsPage from './pages/owner/TenantsPage';
import TenantFormPage from './pages/owner/TenantFormPage';

// Cac trang <ComingSoon /> la cho trong, thanh vien phu trach thay bang trang that
const App = () => (
  <>
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="rooms" element={<ComingSoon title="Phòng trống" owner="TV2" />} />
        <Route path="rooms/:id" element={<ComingSoon title="Chi tiết phòng" owner="TV2" />} />

        <Route element={<ProtectedRoute />}>
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Chu tro */}
      <Route path="owner" element={<ProtectedRoute roles={['owner']} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<ComingSoon title="Tổng quan" owner="TV6" />} />
          <Route path="buildings" element={<ComingSoon title="Dãy trọ" owner="TV2" />} />
          <Route path="rooms" element={<ComingSoon title="Phòng" owner="TV2" />} />
          <Route path="contacts" element={<ComingSoon title="Khách liên hệ" owner="TV2" />} />
          <Route path="tenants" element={<TenantsPage />} />
          <Route path="tenants/new" element={<TenantFormPage />} />
          <Route path="tenants/:id" element={<TenantFormPage />} />
          <Route path="contracts" element={<ComingSoon title="Hợp đồng" owner="TV3" />} />
          <Route path="readings" element={<ComingSoon title="Chỉ số điện nước" owner="TV4" />} />
          <Route path="repairs" element={<ComingSoon title="Yêu cầu sửa chữa" owner="TV4" />} />
          <Route path="invoices" element={<ComingSoon title="Hóa đơn" owner="TV5" />} />
        </Route>
      </Route>

      {/* Nguoi thue */}
      <Route path="tenant" element={<ProtectedRoute roles={['tenant']} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<ComingSoon title="Phòng của tôi" owner="TV3" />} />
          <Route path="invoices" element={<ComingSoon title="Hóa đơn của tôi" owner="TV5" />} />
          <Route path="repairs" element={<ComingSoon title="Yêu cầu sửa chữa" owner="TV4" />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    <ToastContainer />
  </>
);

export default App;
