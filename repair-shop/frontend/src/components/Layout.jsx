import { useNavigate, Link, Outlet, useLocation } from 'react-router-dom';
import { useState } from 'react';
import './Layout.css';

const navItems = [['dashboard', '/dashboard', 'Home', '⌂'], ['owner', '/customers', 'Customers', '♙'], ['owner', '/jobs', 'Repair Jobs', '⚒'], ['team', '/requests', 'Requests', '↗'], ['owner', '/payments', 'Payments', '₱'], ['tech', '/my-jobs', 'Assigned Jobs', '⚒'], ['tech', '/parts', 'Parts Inventory', '▣'], ['customer', '/my-devices', 'My Devices', '▱'], ['customer', '/my-history', 'Repair History', '▤']];

export default function Layout() {
  const navigate = useNavigate(); const location = useLocation(); const user = JSON.parse(localStorage.getItem('user') || 'null'); const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  if (!user) { navigate('/'); return null; }
  const roles = user.roles || []; const isOwner = roles.includes('owner'); const isManager = roles.includes('branch_manager'); const isReceptionist = roles.includes('receptionist'); const isTech = roles.includes('technician'); const isCustomer = roles.includes('customer'); const canManage = isOwner || isManager || isReceptionist;
  const visible = (scope) => scope === 'dashboard' || (scope === 'owner' && canManage) || (scope === 'team' && (canManage || isTech)) || (scope === 'tech' && isTech) || (scope === 'customer' && isCustomer);
  const logout = () => { localStorage.removeItem('user'); navigate('/'); };
  return <div className={`app-shell ${isSidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
    <aside className="app-sidebar"><div className="sidebar-brand"><span className="sidebar-mark">R</span><span><strong>RepairFlow</strong><small>REPAIR OPERATIONS</small></span></div><nav className="sidebar-nav"><div className="sidebar-label">WORKSPACE</div>{navItems.filter(([scope]) => visible(scope)).map(([, to, label, icon]) => <Link key={to} to={to} className={`nav-link ${location.pathname === to ? 'active' : ''}`} onClick={() => setIsSidebarOpen(true)}><span className="nav-icon">{icon}</span>{label}</Link>)}{isOwner && <><div className="sidebar-label sidebar-label-spaced">OWNER CONTROLS</div><Link to="/reports" className={`nav-link ${location.pathname === '/reports' ? 'active' : ''}`}><span className="nav-icon">◫</span>Reports</Link><Link to="/shops" className={`nav-link ${location.pathname === '/shops' ? 'active' : ''}`}><span className="nav-icon">⌂</span>Branches</Link><Link to="/staff" className={`nav-link ${location.pathname === '/staff' ? 'active' : ''}`}><span className="nav-icon">♙</span>Staff</Link></>}<div className="sidebar-label sidebar-label-spaced">ACCOUNT</div><Link to="/profile" className="nav-link"><span className="nav-icon">◎</span>Profile</Link></nav><button className="logout-button" onClick={logout}>Log out <span>↗</span></button></aside>
    <section className="app-main"><header className="app-topbar"><div className="topbar-left"><button className="menu-button" type="button" onClick={() => setIsSidebarOpen((open) => !open)} aria-label="Toggle sidebar">☰</button><div className="search-box"><span>⌕</span><input placeholder="Search jobs, customers, or IMEI..." /></div></div><div className="user-chip"><div><strong>{user.full_name}</strong><small>{roles[0] || 'User'}</small></div><span>{user.full_name?.charAt(0)?.toUpperCase()}</span></div></header><main className="app-content"><Outlet /></main></section>
  </div>;
}
