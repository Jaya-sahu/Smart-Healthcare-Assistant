import React, { useState, useEffect } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate, Navigate } from 'react-router-dom';
import {
  Stethoscope,
  LayoutDashboard,
  ClipboardList,
  CalendarCheck2,
  Users,
  Building2,
  History,
  User,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  ArrowLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Info,
  Droplets
} from 'lucide-react';
import { BloodDonorProvider, useBloodDonor } from '../../context/BloodDonorContext';
import './DoctorDashboardLayout.css';

function DoctorDashboardInnerLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { doctor, doctorStats, doctorLogout, toast, isDoctorAuthenticated, isCheckingDoctorAuth } = useBloodDonor();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  // Loading state while verifying or restoring Doctor session
  if (isCheckingDoctorAuth) {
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
          <Stethoscope size={26} className="spin-slow" />
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', fontWeight: 500 }}>
          Verifying Doctor session...
        </p>
      </div>
    );
  }

  // Route Protection: If doctor is not authenticated, redirect to doctor login
  if (!isDoctorAuthenticated) {
    return <Navigate to="/blood-donor/doctor/login" replace state={{ from: location }} />;
  }

  const getPageMeta = () => {
    const path = location.pathname;
    if (path === '/blood-donor/doctor/dashboard') {
      return { title: 'Doctor Dashboard Overview', subtitle: 'Clinical review & appointment triage center' };
    }
    if (path.includes('/requests')) {
      return { title: 'Appointment Requests', subtitle: 'Review and triage pending blood donation requests' };
    }
    if (path.includes('/appointments')) {
      return { title: 'All Appointments', subtitle: 'Master schedule of voluntary donor appointments' };
    }
    if (path.includes('/screening')) {
      return { title: 'Clinical Screening Queue', subtitle: 'Physician pre-donation health review and clinical eligibility verification' };
    }
    if (path.includes('/donors')) {
      return { title: 'Donor Registry & Details', subtitle: 'Registered donor directory and clinical profiles' };
    }
    if (path.includes('/recommend')) {
      return { title: 'Recommend Donation Center', subtitle: 'Assign verified regional centers to eligible donors' };
    }
    if (path.includes('/records')) {
      return { title: 'Donation Records', subtitle: 'Completed voluntary donation logs and documentation' };
    }
    if (path.includes('/profile')) {
      return { title: 'Doctor Profile & Credentials', subtitle: 'Attending physician clinical credentials' };
    }
    return { title: 'Doctor Portal', subtitle: 'Smart Healthcare Assistant using AI' };
  };

  const { title } = getPageMeta();

  const handleConfirmLogout = () => {
    doctorLogout();
    setLogoutModalOpen(false);
    navigate('/blood-donor/doctor/login');
  };

  return (
    <div className="doc-root">
      {/* Mobile Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="doc-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside className={`doc-sidebar ${mobileSidebarOpen ? 'open' : ''}`} aria-label="Doctor Navigation">
        {/* Brand */}
        <div className="doc-sidebar-header">
          <Link to="/blood-donor" className="doc-sidebar-brand" title="Blood Donor Landing">
            <div className="doc-brand-icon">
              <Stethoscope size={22} strokeWidth={2.4} />
            </div>
            <div className="doc-brand-text">
              <span className="doc-brand-title">
                Doctor <span className="doc-brand-highlight">Portal</span>
              </span>
              <span className="doc-brand-badge">HEMATOLOGY CLINIC</span>
            </div>
          </Link>
          <button
            type="button"
            className="doc-mobile-close"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar navigation"
          >
            <X size={20} />
          </button>
        </div>

        {/* Sidebar Nav */}
        <nav className="doc-sidebar-nav">
          <div className="doc-nav-section-title">Clinical Operations</div>

          <NavLink
            to="/blood-donor/doctor/dashboard"
            end
            className={({ isActive }) => `doc-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="doc-nav-icon">
              <LayoutDashboard size={18} />
            </span>
            <span>Dashboard Overview</span>
          </NavLink>

          <NavLink
            to="/blood-donor/doctor/dashboard/requests"
            className={({ isActive }) => `doc-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="doc-nav-icon">
              <ClipboardList size={18} />
            </span>
            <span>Appointment Requests</span>
            {doctorStats.pendingRequests > 0 && (
              <span className="doc-nav-badge warning">{doctorStats.pendingRequests}</span>
            )}
          </NavLink>

          <NavLink
            to="/blood-donor/doctor/dashboard/appointments"
            className={({ isActive }) => `doc-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="doc-nav-icon">
              <CalendarCheck2 size={18} />
            </span>
            <span>All Appointments</span>
            <span className="doc-nav-badge">{doctorStats.totalRequests}</span>
          </NavLink>

          <NavLink
            to="/blood-donor/doctor/dashboard/screening"
            className={({ isActive }) => `doc-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="doc-nav-icon">
              <ShieldCheck size={18} />
            </span>
            <span>Clinical Screening</span>
          </NavLink>

          <NavLink
            to="/blood-donor/doctor/dashboard/donors"
            className={({ isActive }) => `doc-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="doc-nav-icon">
              <Users size={18} />
            </span>
            <span>Donor Details</span>
          </NavLink>

          <NavLink
            to="/blood-donor/doctor/dashboard/recommend"
            className={({ isActive }) => `doc-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="doc-nav-icon">
              <Building2 size={18} />
            </span>
            <span>Recommend Center</span>
          </NavLink>

          <NavLink
            to="/blood-donor/doctor/dashboard/records"
            className={({ isActive }) => `doc-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="doc-nav-icon">
              <History size={18} />
            </span>
            <span>Donation Records</span>
          </NavLink>

          <div className="doc-nav-section-title" style={{ marginTop: '1.25rem' }}>
            Account & System
          </div>

          <NavLink
            to="/blood-donor/doctor/dashboard/profile"
            className={({ isActive }) => `doc-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="doc-nav-icon">
              <User size={18} />
            </span>
            <span>Physician Profile</span>
          </NavLink>

          <button
            type="button"
            className="doc-nav-link doc-logout-btn"
            onClick={() => setLogoutModalOpen(true)}
          >
            <span className="doc-nav-icon">
              <LogOut size={18} />
            </span>
            <span>Sign Out</span>
          </button>

          <div className="doc-nav-section-title" style={{ marginTop: '0.75rem' }}>
            External Navigation
          </div>

          <Link to="/blood-donor" className="doc-nav-link">
            <span className="doc-nav-icon">
              <ArrowLeft size={18} />
            </span>
            <span>Blood Donor Home</span>
          </Link>
        </nav>

        {/* Sidebar Footer */}
        <div className="doc-sidebar-footer">
          <div className="doc-physician-card">
            <div className="doc-physician-avatar">
              DR
            </div>
            <div className="doc-physician-meta">
              <div className="doc-physician-name">{doctor.name}</div>
              <div className="doc-physician-specialty">{doctor.specialty}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="doc-main-wrapper">
        {/* Header */}
        <header className="doc-header" role="banner">
          <div className="doc-header-left">
            <button
              type="button"
              className="doc-mobile-toggle"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar navigation"
            >
              <Menu size={22} />
            </button>

            <div className="doc-header-title-box">
              <h1 className="doc-header-title">{title}</h1>
              <div className="doc-breadcrumbs">
                <Link to="/blood-donor">Blood Donor</Link>
                <ChevronRight size={13} />
                <span>Doctor Portal</span>
                <ChevronRight size={13} />
                <span className="current">{title}</span>
              </div>
            </div>
          </div>

          <div className="doc-header-right">
            <Link to="/blood-donor/doctor/dashboard/requests" className="doc-requests-badge-btn">
              <ClipboardList size={16} />
              <span>Pending Requests</span>
              {doctorStats.pendingRequests > 0 && (
                <span className="doc-badge-count">{doctorStats.pendingRequests}</span>
              )}
            </Link>

            <div className="doc-doctor-chip">
              <div className="doc-doctor-dot" />
              <span>{doctor.name}</span>
            </div>
          </div>
        </header>

        {/* Page Container */}
        <main className="doc-page-container">
          <Outlet />
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      {logoutModalOpen && (
        <div className="doc-modal-backdrop" onClick={() => setLogoutModalOpen(false)}>
          <div className="doc-modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="doc-modal-header">
              <h3 className="doc-modal-title" style={{ color: '#DC2626' }}>
                <LogOut size={20} />
                <span>End Doctor Session?</span>
              </h3>
              <button
                type="button"
                className="doc-mobile-close"
                style={{ display: 'block' }}
                onClick={() => setLogoutModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="doc-modal-body">
              <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                Are you sure you want to log out of the attending physician portal?
                Any unsubmitted review notes will not be saved.
              </p>
            </div>
            <div className="doc-modal-footer">
              <button
                type="button"
                className="doc-btn doc-btn-secondary"
                onClick={() => setLogoutModalOpen(false)}
              >
                Stay Logged In
              </button>
              <button
                type="button"
                className="doc-btn doc-btn-primary"
                onClick={handleConfirmLogout}
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`doc-toast ${toast.type}`} role="alert">
          {toast.type === 'error' ? (
            <AlertCircle size={18} />
          ) : toast.type === 'info' ? (
            <Info size={18} />
          ) : (
            <CheckCircle2 size={18} />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default function DoctorDashboardLayout() {
  return (
    <BloodDonorProvider>
      <DoctorDashboardInnerLayout />
    </BloodDonorProvider>
  );
}
