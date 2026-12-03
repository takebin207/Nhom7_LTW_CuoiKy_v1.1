import { NavLink } from 'react-router-dom';

// moi thanh vien them link chuc nang cua minh vao day
const MENUS = {
  owner: [
    { to: '/owner', label: 'Tổng quan', end: true },
    { to: '/owner/buildings', label: 'Dãy trọ' },
    { to: '/owner/rooms', label: 'Phòng' },
    { to: '/owner/tenants', label: 'Người thuê' },
    { to: '/owner/contracts', label: 'Hợp đồng' },
    { to: '/owner/readings', label: 'Chỉ số điện nước' },
    { to: '/owner/invoices', label: 'Hóa đơn' },
    { to: '/owner/repairs', label: 'Yêu cầu sửa chữa' },
    { to: '/owner/contacts', label: 'Khách liên hệ' },
  ],
  tenant: [
    { to: '/tenant', label: 'Phòng của tôi', end: true },
    { to: '/tenant/invoices', label: 'Hóa đơn' },
    { to: '/tenant/repairs', label: 'Yêu cầu sửa chữa' },
  ],
};

const Sidebar = ({ role, onNavigate }) => (
  <nav aria-label="Menu quản lý" className="flex flex-col gap-1">
    {MENUS[role].map((item) => (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        className={({ isActive }) =>
          `rounded-lg px-3 py-2 text-sm font-medium ${
            isActive ? 'bg-brand-600 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-700'
          }`
        }
      >
        {item.label}
      </NavLink>
    ))}
  </nav>
);

export default Sidebar;
