import React, { useState, useEffect } from 'react';
import { NavLink, Link, Outlet, useLocation, Navigate } from 'react-router-dom';
import {
  Droplets,
  LayoutDashboard,
  User,
  CalendarPlus,
  CalendarCheck2,
  Building2,
  History,
  Menu,
  X,
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Info,
  ChevronRight,
  Heart,
  Activity
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BloodDonorProvider, useBloodDonor } from '../context/BloodDonorContext';
import './DonorDashboardLayout.css';

function DonorDashboardInnerLayout() {
  const location = useLocation();
  const { isAuthenticated, loading: isAuthLoading } = useAuth();
  const { profile, hasDonorProfile, profileLoading, appointments, recommendedCenters, stats, toast, myLatestScreening } = useBloodDonor();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Close drawer on route change
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  // Loading state while verifying or restoring Patient session
  if (isAuthLoading) {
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
          <Activity size={26} className="spin-slow" />
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', fontWeight: 500 }}>
          Verifying secure session...
        </p>
      </div>
    );
  }

  // Route Protection: If patient is not authenticated, redirect to patient login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Derive page title for header & breadcrumbs
  const getPageMeta = () => {
    const path = location.pathname;
    if (path === '/blood-donor/dashboard') {
      return { title: 'Donor Dashboard Overview', subtitle: 'Manage appointments, profile & donation status' };
    }
    if (path.includes('/profile')) {
      return { title: 'Donor Profile & Registration', subtitle: 'Personal information and blood group details' };
    }
    if (path.includes('/book')) {
      return { title: 'Book Donation Appointment', subtitle: 'Submit a new voluntary blood donation request' };
    }
    if (path.includes('/appointments')) {
      return { title: 'My Appointments', subtitle: 'Track review status, schedules and recommendations' };
    }
    if (path.includes('/screening')) {
      return { title: 'Pre-Donation Screening', subtitle: 'Self-reported medical history & pre-donation health questionnaire' };
    }
    if (path.includes('/centers')) {
      return { title: 'Recommended Donation Centers', subtitle: 'Verified donation centers approved by doctors' };
    }
    if (path.includes('/history')) {
      return { title: 'Donation History', subtitle: 'Records of past voluntary blood donations' };
    }
    return { title: 'Blood Donor Portal', subtitle: 'Smart Healthcare Assistant using AI' };
  };

  const { title } = getPageMeta();

  return (
    <div className="bdd-root">
      {/* Mobile Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="bdd-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside className={`bdd-sidebar ${mobileSidebarOpen ? 'open' : ''}`} aria-label="Donor Navigation">
        {/* Brand Header */}
        <div className="bdd-sidebar-header">
          <Link to="/blood-donor" className="bdd-sidebar-brand" title="Blood Donor Landing">
            <div className="bdd-brand-icon">
              <Droplets size={22} strokeWidth={2.4} />
            </div>
            <div className="bdd-brand-text">
              <span className="bdd-brand-title">
                Blood <span className="bdd-brand-highlight">Donor</span>
              </span>
              <span className="bdd-brand-badge">DONOR PORTAL</span>
            </div>
          </Link>
          <button
            type="button"
            className="bdd-mobile-close"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar navigation"
          >
            <X size={20} />
          </button>
        </div>

        {/* Sidebar Nav */}
        <nav className="bdd-sidebar-nav">
          <div className="bdd-nav-section-title">Donor Services</div>

          <NavLink
            to="/blood-donor/dashboard"
            end
            className={({ isActive }) => `bdd-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="bdd-nav-icon">
              <LayoutDashboard size={18} />
            </span>
            <span>Dashboard Overview</span>
          </NavLink>

          <NavLink
            to="/blood-donor/dashboard/profile"
            className={({ isActive }) => `bdd-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="bdd-nav-icon">
              <User size={18} />
            </span>
            <span>My Profile</span>
            {hasDonorProfile && stats.completionPercentage < 100 && (
              <span className="bdd-nav-badge warning">{stats.completionPercentage}%</span>
            )}
            {!hasDonorProfile && !profileLoading && (
              <span className="bdd-nav-badge warning">New</span>
            )}
          </NavLink>

          <NavLink
            to="/blood-donor/dashboard/book"
            className={({ isActive }) => `bdd-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="bdd-nav-icon">
              <CalendarPlus size={18} />
            </span>
            <span>Book Appointment</span>
          </NavLink>

          <NavLink
            to="/blood-donor/dashboard/appointments"
            className={({ isActive }) => `bdd-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="bdd-nav-icon">
              <CalendarCheck2 size={18} />
            </span>
            <span>My Appointments</span>
            {appointments.length > 0 && (
              <span className="bdd-nav-badge">{appointments.length}</span>
            )}
          </NavLink>

          <NavLink
            to="/blood-donor/dashboard/screening"
            className={({ isActive }) => `bdd-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="bdd-nav-icon">
              <ShieldCheck size={18} />
            </span>
            <span>Pre-Donation Screening</span>
            {myLatestScreening && myLatestScreening.eligibilityStatus === 'Pending' && (
              <span className="bdd-nav-badge warning">Pending</span>
            )}
          </NavLink>

          <NavLink
            to="/blood-donor/dashboard/centers"
            className={({ isActive }) => `bdd-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="bdd-nav-icon">
              <Building2 size={18} />
            </span>
            <span>Recommended Centers</span>
            {recommendedCenters.length > 0 && (
              <span className="bdd-nav-badge red">{recommendedCenters.length}</span>
            )}
          </NavLink>

          <NavLink
            to="/blood-donor/dashboard/history"
            className={({ isActive }) => `bdd-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="bdd-nav-icon">
              <History size={18} />
            </span>
            <span>Donation History</span>
          </NavLink>

          <div className="bdd-nav-section-title" style={{ marginTop: '1.25rem' }}>
            External Navigation
          </div>

          <Link to="/blood-donor" className="bdd-nav-link">
            <span className="bdd-nav-icon">
              <ArrowLeft size={18} />
            </span>
            <span>Blood Donor Home</span>
          </Link>

          <Link to="/dashboard" className="bdd-nav-link">
            <span className="bdd-nav-icon">
              <Heart size={18} />
            </span>
            <span>Patient Portal</span>
          </Link>
        </nav>

        {/* Sidebar Footer */}
        <div className="bdd-sidebar-footer">
          <div className="bdd-emergency-box">
            <ShieldAlert size={16} />
            <div>
              <strong>Medical Safety</strong>
              <span>Final donor eligibility is determined at the verified center after health screening.</span>
            </div>
          </div>

          <div className="bdd-donor-mini-card">
            <div className="bdd-donor-avatar">
              {profile?.bloodGroup || '—'}
            </div>
            <div className="bdd-donor-meta">
              <div className="bdd-donor-name">{profile?.fullName || (hasDonorProfile ? 'Registered Donor' : 'New Voluntary Donor')}</div>
              <div className="bdd-donor-sub">
                <span>{profile?.city || (hasDonorProfile ? 'Location not set' : 'Registration pending')}</span>
                {profile?.bloodGroup && (
                  <span className="bdd-blood-pill">{profile.bloodGroup}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="bdd-main-wrapper">
        {/* Top Header */}
        <header className="bdd-header" role="banner">
          <div className="bdd-header-left">
            <button
              type="button"
              className="bdd-mobile-toggle"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar navigation"
            >
              <Menu size={22} />
            </button>

            <div className="bdd-header-title-box">
              <h1 className="bdd-header-title">{title}</h1>
              <div className="bdd-breadcrumbs">
                <Link to="/blood-donor">Blood Donor</Link>
                <ChevronRight size={13} />
                <span>Dashboard</span>
                <ChevronRight size={13} />
                <span className="current">{title}</span>
              </div>
            </div>
          </div>

          <div className="bdd-header-right">
            <Link to="/blood-donor/dashboard/book" className="bdd-quick-book-btn">
              <CalendarPlus size={16} />
              <span>Book Appointment</span>
            </Link>

            <div className="bdd-donor-profile-pill">
              <span className="bdd-blood-badge">{profile.bloodGroup || 'O+'}</span>
              <span className="bdd-donor-name-short">{profile.fullName ? profile.fullName.split(' ')[0] : 'Donor'}</span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="bdd-page-container">
          <Outlet />
        </main>
      </div>

      {/* Floating Toast Notification */}
      {toast && (
        <div className={`bdd-toast ${toast.type}`} role="alert">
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

export default function DonorDashboardLayout() {
  return (
    <BloodDonorProvider>
      <DonorDashboardInnerLayout />
    </BloodDonorProvider>
  );
}
