import React, { useState, useEffect } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate, Navigate } from 'react-router-dom';
import {
  ShieldAlert,
  LayoutDashboard,
  Stethoscope,
  Building2,
  Users,
  CalendarCheck2,
  History,
  UserCheck,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  ArrowLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Info,
  Droplets,
  Bell
} from 'lucide-react';
import { BloodDonorProvider, useBloodDonor } from '../../context/BloodDonorContext';
import './AdminDashboardLayout.css';

function AdminDashboardInnerLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { admin, adminStats, adminLogout, toast, isAdminAuthenticated, isCheckingAdminAuth } = useBloodDonor();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  // Loading state while verifying or restoring Administrator session
  if (isCheckingAdminAuth) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          background: 'var(--bg-light)'
        }}
        aria-live="polite"
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: '50%',
            background: 'var(--bg-lavender-tint)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--primary)'
          }}
        >
          <ShieldAlert size={26} className="spin-slow" />
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', fontWeight: 500 }}>
          Verifying Administrator session...
        </p>
      </div>
    );
  }

  // Route Protection: If administrator is not authenticated, redirect to admin login
  if (!isAdminAuthenticated) {
    return <Navigate to="/blood-donor/admin/login" replace state={{ from: location }} />;
  }

  const getPageMeta = () => {
    const path = location.pathname;
    if (path === '/blood-donor/admin/dashboard' || path === '/blood-donor/admin/dashboard/') {
      return { title: 'Admin Overview', subtitle: 'Global blood donor system surveillance & statistics' };
    }
    if (path.includes('/doctors')) {
      return { title: 'Manage Doctors', subtitle: 'Review clinical credentials & verify attending physicians' };
    }
    if (path.includes('/centers')) {
      return { title: 'Manage Donation Centers', subtitle: 'Audit regional blood banks & verify certified collection bays' };
    }
    if (path.includes('/donors')) {
      return { title: 'Manage Donors', subtitle: 'Surveillance of registered voluntary donors & confidentiality registry' };
    }
    if (path.includes('/appointments')) {
      return { title: 'Manage Appointments', subtitle: 'System-wide audit of all donor appointment requests & triage states' };
    }
    if (path.includes('/records')) {
      return { title: 'Donation Records Audit', subtitle: 'Completed voluntary donation records confirmed by verified centers' };
    }
    if (path.includes('/profile')) {
      return { title: 'Administrator Profile', subtitle: 'Governance authority credentials & system oversight privileges' };
    }
    return { title: 'Admin Portal', subtitle: 'Smart Healthcare Assistant AI Oversight' };
  };

  const { title, subtitle } = getPageMeta();

  const handleConfirmLogout = () => {
    adminLogout();
    setLogoutModalOpen(false);
    navigate('/blood-donor/admin/login');
  };

  const totalPendingActionItems = (adminStats.pendingDoctors || 0) + (adminStats.pendingCenters || 0);

  return (
    <div className="adm-root">
      {/* Mobile Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="adm-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside className={`adm-sidebar ${mobileSidebarOpen ? 'open' : ''}`} aria-label="Admin Navigation">
        {/* Brand */}
        <div className="adm-sidebar-header">
          <Link to="/blood-donor" className="adm-sidebar-brand" title="Back to Blood Donor Home">
            <div className="adm-brand-icon">
              <ShieldAlert size={22} strokeWidth={2.4} />
            </div>
            <div className="adm-brand-text">
              <span className="adm-brand-title">
                Admin <span className="adm-brand-highlight">Console</span>
              </span>
              <span className="adm-brand-badge">GOVERNANCE & AUDIT</span>
            </div>
          </Link>
          <button
            type="button"
            className="adm-mobile-close"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        {/* Demo Mode Notice in Sidebar */}
        <div className="adm-sidebar-demo-pill">
          <Droplets size={13} color="#DC2626" />
          <span>Academic Demo • Super Admin</span>
        </div>

        {/* Nav Links */}
        <nav className="adm-nav" aria-label="Admin Sections">
          <NavLink
            to="/blood-donor/admin/dashboard"
            end
            className={({ isActive }) => `adm-nav-item ${isActive ? 'active' : ''}`}
          >
            <LayoutDashboard size={19} />
            <span className="adm-nav-label">Dashboard Overview</span>
          </NavLink>

          <NavLink
            to="/blood-donor/admin/dashboard/doctors"
            className={({ isActive }) => `adm-nav-item ${isActive ? 'active' : ''}`}
          >
            <Stethoscope size={19} />
            <span className="adm-nav-label">Manage Doctors</span>
            {adminStats.pendingDoctors > 0 && (
              <span className="adm-nav-badge warning" title={`${adminStats.pendingDoctors} pending verification`}>
                {adminStats.pendingDoctors}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/blood-donor/admin/dashboard/centers"
            className={({ isActive }) => `adm-nav-item ${isActive ? 'active' : ''}`}
          >
            <Building2 size={19} />
            <span className="adm-nav-label">Manage Donation Centers</span>
            {adminStats.pendingCenters > 0 && (
              <span className="adm-nav-badge warning" title={`${adminStats.pendingCenters} pending verification`}>
                {adminStats.pendingCenters}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/blood-donor/admin/dashboard/donors"
            className={({ isActive }) => `adm-nav-item ${isActive ? 'active' : ''}`}
          >
            <Users size={19} />
            <span className="adm-nav-label">Manage Donors</span>
            <span className="adm-nav-badge subtle">{adminStats.totalDonors || 0}</span>
          </NavLink>

          <NavLink
            to="/blood-donor/admin/dashboard/appointments"
            className={({ isActive }) => `adm-nav-item ${isActive ? 'active' : ''}`}
          >
            <CalendarCheck2 size={19} />
            <span className="adm-nav-label">Manage Appointments</span>
            <span className="adm-nav-badge">{adminStats.totalAppointments || 0}</span>
          </NavLink>

          <NavLink
            to="/blood-donor/admin/dashboard/records"
            className={({ isActive }) => `adm-nav-item ${isActive ? 'active' : ''}`}
          >
            <History size={19} />
            <span className="adm-nav-label">Donation Records</span>
            <span className="adm-nav-badge success">{adminStats.completedDonations || 0}</span>
          </NavLink>

          <NavLink
            to="/blood-donor/admin/dashboard/profile"
            className={({ isActive }) => `adm-nav-item ${isActive ? 'active' : ''}`}
          >
            <UserCheck size={19} />
            <span className="adm-nav-label">Admin Profile</span>
          </NavLink>
        </nav>

        {/* Sidebar Footer */}
        <div className="adm-sidebar-footer">
          <div className="adm-admin-mini-profile">
            <div className="adm-avatar">
              {admin.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
            </div>
            <div className="adm-admin-details">
              <span className="adm-admin-name">{admin.name}</span>
              <span className="adm-admin-role">System Administrator</span>
            </div>
          </div>

          <button
            type="button"
            className="adm-logout-btn"
            onClick={() => setLogoutModalOpen(true)}
          >
            <LogOut size={17} />
            <span>Sign Out</span>
          </button>

          <Link to="/blood-donor" className="adm-back-hub-btn">
            <ArrowLeft size={14} />
            <span>Back to Blood Donor Home</span>
          </Link>
        </div>
      </aside>

      {/* Main Container */}
      <div className="adm-main-wrapper">
        {/* Top Header */}
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-hamburger"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open mobile navigation"
            >
              <Menu size={22} />
            </button>
            <div>
              <div className="adm-breadcrumbs">
                <Link to="/blood-donor/admin/dashboard">Admin Console</Link>
                <ChevronRight size={14} />
                <span>{title}</span>
              </div>
              <h1 className="adm-page-title">{title}</h1>
              {subtitle && <p className="adm-page-subtitle">{subtitle}</p>}
            </div>
          </div>

          <div className="adm-topbar-right">
            {totalPendingActionItems > 0 && (
              <div className="adm-pending-alert-badge" title="Pending items require administrator attention">
                <Bell size={15} />
                <span>{totalPendingActionItems} Pending Approvals</span>
              </div>
            )}

            <div className="adm-user-pill">
              <div className="adm-user-avatar">
                {admin.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div className="adm-user-info">
                <span className="adm-user-name">{admin.name}</span>
                <span className="adm-user-title">Super Administrator</span>
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic Outlet */}
        <main className="adm-content-area" id="admin-main-content">
          <Outlet />
        </main>
      </div>

      {/* Toast Notification Container */}
      {toast && (
        <div className={`adm-toast ${toast.type}`} role="status" aria-live="polite">
          {toast.type === 'success' && <CheckCircle2 size={18} />}
          {toast.type === 'error' && <AlertCircle size={18} />}
          {toast.type === 'info' && <Info size={18} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {logoutModalOpen && (
        <div className="adm-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="logout-title">
          <div className="adm-modal-card">
            <div className="adm-modal-header danger">
              <ShieldAlert size={24} />
              <h3 id="logout-title">Sign Out of Admin Console</h3>
            </div>
            <p className="adm-modal-body">
              Are you sure you want to end your administrator session? You will be returned to the Admin Sign In screen.
            </p>
            <div className="adm-modal-actions">
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setLogoutModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-danger"
                onClick={handleConfirmLogout}
              >
                Confirm Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardLayout() {
  return (
    <BloodDonorProvider>
      <AdminDashboardInnerLayout />
    </BloodDonorProvider>
  );
}
