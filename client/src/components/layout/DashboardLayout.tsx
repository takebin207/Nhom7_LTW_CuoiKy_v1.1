import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import useAuth from '../../hooks/useAuth';

const DashboardLayout = () => {
  const { user } = useAuth();
  const [showMenu, setShowMenu] = useState(false);

  // layout nay luon nam trong ProtectedRoute nen user chac chan co
  if (!user) return null;

  return (
    <div className="min-h-screen">
      <Header />
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="card sticky top-20">
            <Sidebar role={user.role} />
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {/* tren dien thoai sidebar bien thanh nut mo menu */}
          <div className="mb-4 lg:hidden">
            <button className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-600" onClick={() => setShowMenu((v) => !v)}>
              {showMenu ? 'Đóng menu' : '☰ Menu quản lý'}
            </button>
            {showMenu && (
              <div className="card mt-2">
                <Sidebar role={user.role} onNavigate={() => setShowMenu(false)} />
              </div>
            )}
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
