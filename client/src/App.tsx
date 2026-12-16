import { Route, Routes } from 'react-router-dom';

import MainLayout from './components/layout/MainLayout';
import DashboardLayout from './components/layout/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ToastContainer from './components/common/Toast';

import HomePage from './pages/HomePage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';
import TenantsPage from './pages/owner/TenantsPage';
import TenantFormPage from './pages/owner/TenantFormPage';
import RoomListPage from './pages/rooms/RoomListPage';
import RoomDetailPage from './pages/rooms/RoomDetailPage';
import BuildingsPage from './pages/owner/BuildingsPage';
import RoomsPage from './pages/owner/RoomsPage';
import ContactsPage from './pages/owner/ContactsPage';
import ContractsPage from './pages/owner/ContractsPage';
import ContractFormPage from './pages/owner/ContractFormPage';
import ReadingsPage from './pages/owner/ReadingsPage';
import OwnerRepairsPage from './pages/owner/RepairsPage';
import InvoicesPage from './pages/owner/InvoicesPage';
import InvoiceDetailPage from './pages/owner/InvoiceDetailPage';
import MyRoomPage from './pages/tenant/MyRoomPage';
import DashboardPage from './pages/owner/DashboardPage';
import TenantRepairsPage from './pages/tenant/RepairsPage';
import RepairFormPage from './pages/tenant/RepairFormPage';
import MyInvoicesPage from './pages/tenant/MyInvoicesPage';
import MyInvoiceDetailPage from './pages/tenant/MyInvoiceDetailPage';
import OwnersPage from './pages/admin/OwnersPage';

// Cac trang <ComingSoon /> la cho trong, thanh vien phu trach thay bang trang that
const App = () => (
  <>
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="rooms" element={<RoomListPage />} />
        <Route path="rooms/:id" element={<RoomDetailPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Chu tro */}
      <Route path="owner" element={<ProtectedRoute roles={['owner', 'landlord']} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="buildings" element={<BuildingsPage />} />
          <Route path="rooms" element={<RoomsPage />} />
          <Route path="contacts" element={<ContactsPage />} />
          <Route path="tenants" element={<TenantsPage />} />
          <Route path="tenants/new" element={<TenantFormPage />} />
          <Route path="tenants/:id" element={<TenantFormPage />} />
          <Route path="contracts" element={<ContractsPage />} />
          <Route path="contracts/new" element={<ContractFormPage />} />
          <Route path="readings" element={<ReadingsPage />} />
          <Route path="repairs" element={<OwnerRepairsPage />} />
          <Route path="invoices" element={<InvoicesPage />} />
          <Route path="invoices/:id" element={<InvoiceDetailPage />} />
        </Route>
      </Route>

      {/* Quan tri vien: duyet chu tro */}
      <Route path="admin" element={<ProtectedRoute roles={['admin']} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<OwnersPage />} />
        </Route>
      </Route>

      {/* Nguoi thue */}
      <Route path="tenant" element={<ProtectedRoute roles={['tenant']} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<MyRoomPage />} />
          <Route path="invoices" element={<MyInvoicesPage />} />
          <Route path="invoices/:id" element={<MyInvoiceDetailPage />} />
          <Route path="repairs" element={<TenantRepairsPage />} />
          <Route path="repairs/new" element={<RepairFormPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    <ToastContainer />
  </>
);

export default App;
