import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import Spinner from './common/Spinner';
import type { Role } from '../types';
import { isOwnerRole } from '../utils/roles';

// <Route element={<ProtectedRoute roles={['owner', 'landlord']} />}> ... </Route>
const ProtectedRoute = ({ roles }: { roles?: Role[] }) => {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return <Spinner text="Đang kiểm tra đăng nhập..." />;

  if (!user) {
    // luu lai trang dang muon vao de dang nhap xong quay lai
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={isOwnerRole(user.role) ? '/owner' : '/tenant'} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
