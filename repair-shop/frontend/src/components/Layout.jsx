import { useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import BrandLogo from './BrandLogo';
import { Icon } from './Icons';
import './Layout.css';

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [search, setSearch] = useState('');

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const roles = user.roles || [];
  const isOwner = roles.includes('owner');
  const isManager = roles.includes('branch_manager');
  const isCashier = roles.includes('cashier');
  const isReceptionist = roles.includes('receptionist');
  const isTech = roles.includes('technician');
  const isCustomer = roles.includes('customer');

  const isFrontDesk = isOwner || isManager || isCashier || isReceptionist;
  const isStaff = isFrontDesk || isTech;
  const canViewReports = isOwner || isManager;

  const isActive = (path) => location.pathname === path;

  const logout = async () => {
    try {
      await apiClient.post('/logout.php');
    } catch {
      // Proceed with local sign-out even if server session already expired
    } finally {
      localStorage.removeItem('user');
      navigate('/');
    }
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const value = search.trim();
    if (!value) return;
    const target = isStaff ? '/jobs' : '/my-history';
    navigate(`${target}?search=${encodeURIComponent(value)}`);
  };

  const primaryRoleLabel = (roles[0] || 'user').replaceAll('_', ' ');

  return (
    <div className={`app-shell ${isSidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
      <aside className="app-sidebar no-print">
        <div className="sidebar-brand">
          <Link to="/dashboard">
            <BrandLogo size="sm" subtitle="OPERATIONS" />
          </Link>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          <div className="sidebar-section">
            <div className="sidebar-label">WORKSPACE</div>
            <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
              <Icon name="home" size={18} />
              <span>Dashboard</span>
            </Link>

            {isFrontDesk && (
              <Link to="/intake" className={`nav-link nav-link-accent ${isActive('/intake') ? 'active' : ''}`}>
                <Icon name="plus" size={18} />
                <span>New Intake</span>
              </Link>
            )}

            {isStaff && (
              <>
                <Link to="/jobs" className={`nav-link ${isActive('/jobs') ? 'active' : ''}`}>
                  <Icon name="wrench" size={18} />
                  <span>Repair Jobs</span>
                </Link>
                {isTech && (
                  <Link to="/my-jobs" className={`nav-link ${isActive('/my-jobs') ? 'active' : ''}`}>
                    <Icon name="clipboard" size={18} />
                    <span>Assigned Jobs</span>
                  </Link>
                )}
                <Link to="/customers" className={`nav-link ${isActive('/customers') ? 'active' : ''}`}>
                  <Icon name="users" size={18} />
                  <span>Customers</span>
                </Link>
                <Link to="/requests" className={`nav-link ${isActive('/requests') ? 'active' : ''}`}>
                  <Icon name="inbox" size={18} />
                  <span>Requests</span>
                </Link>
                <Link to="/payments" className={`nav-link ${isActive('/payments') ? 'active' : ''}`}>
                  <Icon name="money" size={18} />
                  <span>Payments &amp; Receipts</span>
                </Link>
                <Link to="/parts" className={`nav-link ${isActive('/parts') ? 'active' : ''}`}>
                  <Icon name="box" size={18} />
                  <span>Parts Inventory</span>
                </Link>
              </>
            )}

            {isFrontDesk && (
              <Link to="/warranty" className={`nav-link ${isActive('/warranty') ? 'active' : ''}`}>
                <Icon name="shield" size={18} />
                <span>Warranty Returns</span>
              </Link>
            )}

            {isCustomer && !isStaff && (
              <>
                <Link to="/requests" className={`nav-link nav-link-accent ${isActive('/requests') ? 'active' : ''}`}>
                  <Icon name="plus" size={18} />
                  <span>Request Repair</span>
                </Link>
                <Link to="/my-devices" className={`nav-link ${isActive('/my-devices') ? 'active' : ''}`}>
                  <Icon name="phone" size={18} />
                  <span>My Devices</span>
                </Link>
                <Link to="/my-history" className={`nav-link ${isActive('/my-history') ? 'active' : ''}`}>
                  <Icon name="history" size={18} />
                  <span>Repair History</span>
                </Link>
                <Link to="/payments" className={`nav-link ${isActive('/payments') ? 'active' : ''}`}>
                  <Icon name="money" size={18} />
                  <span>My Payments</span>
                </Link>
              </>
            )}
          </div>

          {(canViewReports || isOwner) && (
            <div className="sidebar-section">
              <div className="sidebar-label">MANAGEMENT</div>
              {canViewReports && (
                <Link to="/reports" className={`nav-link ${isActive('/reports') ? 'active' : ''}`}>
                  <Icon name="chart" size={18} />
                  <span>Reports</span>
                </Link>
              )}
              {isOwner && (
                <>
                  <Link to="/shops" className={`nav-link ${isActive('/shops') ? 'active' : ''}`}>
                    <Icon name="building" size={18} />
                    <span>Branches</span>
                  </Link>
                  <Link
                    to="/staff"
                    className={`nav-link ${isActive('/staff') || isActive('/staff-accounts') ? 'active' : ''}`}
                  >
                    <Icon name="userCheck" size={18} />
                    <span>Staff Accounts</span>
                  </Link>
                </>
              )}
            </div>
          )}

          <div className="sidebar-section">
            <div className="sidebar-label">ACCOUNT</div>
            <Link to="/profile" className={`nav-link ${isActive('/profile') ? 'active' : ''}`}>
              <Icon name="user" size={18} />
              <span>My Profile</span>
            </Link>
          </div>
        </nav>

        <div className="sidebar-footer">
          <button className="logout-button" type="button" onClick={logout}>
            <Icon name="logout" size={17} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <section className="app-main">
        <header className="app-topbar no-print">
          <div className="topbar-left">
            <button
              className="menu-button"
              type="button"
              onClick={() => setIsSidebarOpen((open) => !open)}
              aria-label="Toggle sidebar"
            >
              <Icon name="menu" size={20} />
            </button>

            <form className="search-box" onSubmit={submitSearch}>
              <Icon name="search" size={17} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={isStaff ? 'Search job #, customer, device, or IMEI…' : 'Search your repairs…'}
                aria-label="Search repairs"
              />
              {search && (
                <button className="search-submit" type="submit" aria-label="Search">
                  <Icon name="arrow" size={15} />
                </button>
              )}
            </form>
          </div>

          <Link to="/profile" className="user-chip">
            <div className="user-chip-text">
              <strong>{user.full_name}</strong>
              <small>{primaryRoleLabel}</small>
            </div>
            <span className="user-avatar">{user.full_name?.charAt(0)?.toUpperCase() || 'U'}</span>
          </Link>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </section>
    </div>
  );
}
