import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import ThemeToggle from './ThemeToggle';
import { homePath, isOwnerRole } from '../../utils/roles';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-brand-50 text-brand-700 dark:bg-slate-700 dark:text-brand-500' : 'hover:bg-slate-100 dark:hover:bg-slate-700'
  }`;

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isOwner = isOwnerRole(user?.role);
  const dashboardPath = homePath(user?.role);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-700 dark:bg-slate-800/90">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        <Link to="/" className="flex items-center gap-2 font-bold text-brand-700 dark:text-brand-500">
          <img src="/house.svg" alt="" className="h-6 w-6" />
          Nhà Trọ Xanh
        </Link>

        <button
          className="ml-auto rounded-lg px-2 py-1 md:hidden"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Mở menu"
          aria-expanded={menuOpen}
        >
          ☰
        </button>

        <nav
          className={`${menuOpen ? 'flex' : 'hidden'} absolute top-14 right-0 left-0 flex-col gap-1 border-b border-slate-200 bg-white p-3 md:static md:ml-auto md:flex md:flex-row md:items-center md:border-0 md:bg-transparent md:p-0 dark:border-slate-700 dark:bg-slate-800 md:dark:bg-transparent`}
          onClick={() => setMenuOpen(false)}
        >
          <NavLink to="/" end className={linkClass}>
            Trang chủ
          </NavLink>
          <NavLink to="/rooms" className={linkClass}>
            Phòng trống
          </NavLink>

          {user ? (
            <>
              <NavLink to={dashboardPath} className={linkClass}>
                {user.role === 'admin' ? 'Quản trị' : isOwner ? 'Quản lý' : 'Phòng của tôi'}
              </NavLink>
              <NavLink to="/profile" className={linkClass}>
                {user.name}
              </NavLink>
              <button onClick={handleLogout} className="rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700">
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Đăng nhập
              </NavLink>
              <NavLink to="/register" className={linkClass}>
                Đăng ký
              </NavLink>
            </>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
};

export default Header;
