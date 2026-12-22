import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  LayoutDashboard,
  Bot,
  Stethoscope,
  FileText,
  Calendar,
  User,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { DashboardProvider, useDashboard } from './DashboardContext';
import './DashboardLayout.css';
import './Dashboard.css';

function DashboardInnerLayout() {
  const location = useLocation();
  const {
    profile,
    appointments,
    notifications,
    settings,
    logoutModalOpen,
    toastMessage,
    setLogoutModalOpen,
    markNotificationRead,
    markAllNotificationsRead,
    handleConfirmLogout
  } = useDashboard();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const notifRef = useRef(null);
  const userRef = useRef(null);

  // Close drawers & dropdowns on route changes
  useEffect(() => {
    setMobileSidebarOpen(false);
    setNotifDropdownOpen(false);
    setUserDropdownOpen(false);
  }, [location.pathname]);

  // Click outside listener for dropdowns
  useEffect(() => {
    function handleClickOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifDropdownOpen(false);
      }
      if (userRef.current && !userRef.current.contains(event.target)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Compute unread notifications count
  const unreadCount = notifications.filter((n) => !n.read && !n.isRead).length;

  // Derive current page title for breadcrumb
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Dashboard Overview';
    if (path.includes('/dashboard/assistant')) return 'AI Health Assistant';
    if (path.includes('/dashboard/symptom-checker')) return 'Symptom Triage Checker';
    if (path.includes('/dashboard/records')) return 'Health Records & Reports';
    if (path.includes('/dashboard/appointments')) return 'Appointments & Scheduling';
    if (path.includes('/dashboard/profile')) return 'My Profile & Baseline';
    if (path.includes('/dashboard/settings')) return 'Portal Settings';
    return 'Patient Dashboard';
  };

  const patientInitials = profile?.fullName
    ? profile.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'SJ';

  return (
    <div
      className={`dashboard-root ${settings.fontSize === 'large' ? 'font-large' : ''}`}
      style={{
        fontSize: settings.fontSize === 'large' ? '17px' : '16px'
      }}
    >
      {/* Mobile Drawer Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="mobile-sidebar-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ====================================================================
          Left Sidebar (Desktop & Mobile Drawer)
          ==================================================================== */}
      <aside
        className={`dashboard-sidebar ${mobileSidebarOpen ? 'open' : ''}`}
        aria-label="Dashboard Sidebar"
      >
        {/* Sidebar Header / Brand */}
        <div className="sidebar-header">
          <Link to="/" className="sidebar-brand" title="Return to Smart Healthcare Assistant using AI Home">
            <div className="sidebar-brand-icon">
              <Activity size={20} strokeWidth={2.5} />
            </div>
            <div className="sidebar-brand-text">
              <span className="sidebar-brand-title">
                Smart Healthcare <span>Assistant</span>
              </span>
              <span className="sidebar-demo-badge">USING AI • PATIENT DEMO</span>
            </div>
          </Link>
          <button
            type="button"
            className="sidebar-close-mobile"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar navigation"
          >
            <X size={20} />
          </button>
        </div>

        {/* Sidebar Navigation Links */}
        <nav className="sidebar-nav">
          <div className="sidebar-nav-section-title">Patient Portal</div>

          <NavLink
            to="/dashboard"
            end
            className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-nav-icon">
              <LayoutDashboard size={18} />
            </span>
            <span>Overview</span>
          </NavLink>

          <NavLink
            to="/dashboard/assistant"
            className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-nav-icon">
              <Bot size={18} />
            </span>
            <span>AI Assistant</span>
            <span className="sidebar-badge" style={{ background: 'var(--primary-light)' }}>Demo</span>
          </NavLink>

          <NavLink
            to="/dashboard/symptom-checker"
            className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-nav-icon">
              <Stethoscope size={18} />
            </span>
            <span>Symptom Checker</span>
          </NavLink>

          <NavLink
            to="/dashboard/records"
            className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-nav-icon">
              <FileText size={18} />
            </span>
            <span>Health Records</span>
          </NavLink>

          <NavLink
            to="/dashboard/appointments"
            className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-nav-icon">
              <Calendar size={18} />
            </span>
            <span>Appointments</span>
            {appointments.length > 0 && (
              <span className="sidebar-badge">{appointments.length}</span>
            )}
          </NavLink>

          <div className="sidebar-nav-section-title" style={{ marginTop: '0.75rem' }}>
            Account & System
          </div>

          <NavLink
            to="/dashboard/profile"
            className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-nav-icon">
              <User size={18} />
            </span>
            <span>My Profile</span>
          </NavLink>

          <NavLink
            to="/dashboard/settings"
            className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-nav-icon">
              <Settings size={18} />
            </span>
            <span>Settings</span>
          </NavLink>

          {/* Dedicated Visible Logout Navigation Item */}
          <button
            type="button"
            className="sidebar-nav-link sidebar-logout-nav-item"
            onClick={() => setLogoutModalOpen(true)}
            aria-label="Sign out of account"
            title="Sign out of account"
          >
            <span className="sidebar-nav-icon">
              <LogOut size={18} />
            </span>
            <span>Sign Out</span>
          </button>
        </nav>

        {/* Sidebar Footer with Emergency Note & Patient Quick Card */}
        <div className="sidebar-footer">
          <div className="sidebar-emergency-box">
            <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Emergency?</strong> Call <strong>911 / 112</strong> immediately. This demo portal is for routine clinic care only.
            </div>
          </div>

          <div className="sidebar-patient-card">
            <div className="sidebar-patient-info">
              <div className="patient-avatar-circle">
                <img
                  src="/images/patient_profile_avatar.jpg"
                  alt={profile.fullName}
                  className="patient-avatar-thumb"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
                <span className="patient-avatar-fallback">{patientInitials}</span>
              </div>
              <div className="patient-details-text">
                <span className="patient-name-label">{profile.fullName}</span>
                <span className="patient-id-label">{profile.id}</span>
              </div>
            </div>
            <button
              type="button"
              className="sidebar-logout-btn"
              onClick={() => setLogoutModalOpen(true)}
              title="Sign out of account"
              aria-label="Sign out of account"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* ====================================================================
          Main Dashboard Wrapper
          ==================================================================== */}
      <div className="dashboard-main-wrapper">
        {/* Top Header */}
        <header className="dashboard-header" role="banner">
          <div className="header-left">
            <button
              type="button"
              className="header-mobile-toggle"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar navigation"
            >
              <Menu size={22} />
            </button>

            <div className="header-title-box">
              <h2 className="header-page-title">{getPageTitle()}</h2>
              <div className="header-breadcrumbs">
                <span>Patient Portal</span>
                <ChevronRight size={13} />
                <span>{getPageTitle()}</span>
              </div>
            </div>
          </div>

          <div className="header-right">
            {/* Notifications Popover */}
            <div className="header-user-wrapper" ref={notifRef}>
              <button
                type="button"
                className="header-action-btn"
                onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                aria-label="View notifications"
                aria-expanded={notifDropdownOpen}
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="notif-badge-count">{unreadCount}</span>
                )}
              </button>

              {notifDropdownOpen && (
                <div className="notif-popover" role="dialog" aria-label="Notifications list">
                  <div className="notif-popover-header">
                    <span className="notif-header-title">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="notif-read-all-btn"
                        onClick={markAllNotificationsRead}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="notif-list">
                    {notifications.length === 0 ? (
                      <div
                        style={{
                          padding: '2.5rem 1rem',
                          textAlign: 'center',
                          color: 'var(--text-light)',
                          fontSize: '0.875rem'
                        }}
                      >
                        <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.25rem' }}>
                          No notifications yet
                        </p>
                        <span style={{ fontSize: '0.78rem', opacity: 0.8 }}>
                          Updates on bookings and health records will appear here.
                        </span>
                      </div>
                    ) : (
                      notifications.map((notif) => {
                        const notifId = notif.id || notif._id;
                        const isRead = notif.isRead || notif.read;
                        return (
                          <div
                            key={notifId}
                            className={`notif-item ${isRead ? 'read' : 'unread'}`}
                            onClick={() => markNotificationRead(notifId)}
                          >
                            <div className="notif-item-body">
                              <div className="notif-item-title">{notif.title}</div>
                              <div className="notif-item-desc">{notif.message}</div>
                              <div className="notif-item-time">{notif.time || 'Just now'}</div>
                            </div>
                            {!isRead && (
                              <div
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  backgroundColor: 'var(--primary)',
                                  marginTop: 4
                                }}
                              />
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div className="header-user-wrapper" ref={userRef}>
              <button
                type="button"
                className="header-user-trigger"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                aria-label="User account menu"
                aria-expanded={userDropdownOpen}
              >
                <div className="patient-avatar-circle" style={{ width: 34, height: 34, fontSize: '0.8rem' }}>
                  <img
                    src="/images/patient_profile_avatar.jpg"
                    alt={profile.fullName}
                    className="patient-avatar-thumb"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                  <span className="patient-avatar-fallback">{patientInitials}</span>
                </div>
                <span className="header-user-name">{profile.fullName}</span>
              </button>

              {userDropdownOpen && (
                <div className="dropdown-menu-popover" role="menu">
                  <div className="dropdown-user-header">
                    <div className="dropdown-user-title">{profile.fullName}</div>
                    <div className="dropdown-user-subtitle">
                      {profile.email} • {profile.bloodGroup}
                    </div>
                  </div>

                  <Link
                    to="/dashboard/profile"
                    className="dropdown-item-link"
                    role="menuitem"
                    onClick={() => setUserDropdownOpen(false)}
                  >
                    <User size={16} />
                    <span>My Profile</span>
                  </Link>

                  <Link
                    to="/dashboard/settings"
                    className="dropdown-item-link"
                    role="menuitem"
                    onClick={() => setUserDropdownOpen(false)}
                  >
                    <Settings size={16} />
                    <span>Portal Settings</span>
                  </Link>

                  <Link
                    to="/"
                    className="dropdown-item-link"
                    role="menuitem"
                    onClick={() => setUserDropdownOpen(false)}
                  >
                    <ExternalLink size={16} />
                    <span>Public Website</span>
                  </Link>

                  <button
                    type="button"
                    className="dropdown-item-link danger"
                    role="menuitem"
                    onClick={() => {
                      setUserDropdownOpen(false);
                      setLogoutModalOpen(true);
                    }}
                  >
                    <LogOut size={16} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Main Content Area */}
        <main className="dashboard-page-container">
          {/* Child route pages */}
          <Outlet />
        </main>
      </div>

      {/* ====================================================================
          Logout Confirmation Modal
          ==================================================================== */}
      {logoutModalOpen && (
        <div
          className="modal-backdrop-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-dialog-title"
        >
          <div className="logout-modal-card">
            <div className="logout-modal-icon">
              <LogOut size={28} />
            </div>
            <h3 id="logout-dialog-title" className="logout-modal-title">
              Sign Out of Account?
            </h3>
            <p className="logout-modal-text">
              Are you sure you want to log out, <strong>{profile.fullName}</strong>?
              Signing out will clear your authentication token from this browser and return you to the sign-in screen.
            </p>
            <div className="logout-modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setLogoutModalOpen(false)}
              >
                Stay in Dashboard
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmLogout}
                style={{ background: '#DC2626', borderColor: '#DC2626' }}
              >
                Confirm & Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className={`dashboard-toast ${toastMessage.type}`} role="alert">
          {toastMessage.type === 'error' ? (
            <AlertCircle size={18} />
          ) : toastMessage.type === 'warning' ? (
            <AlertTriangle size={18} />
          ) : toastMessage.type === 'info' ? (
            <Info size={18} />
          ) : (
            <CheckCircle2 size={18} />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}
    </div>
  );
}

export default function DashboardLayout() {
  return (
    <DashboardProvider>
      <DashboardInnerLayout />
    </DashboardProvider>
  );
}
