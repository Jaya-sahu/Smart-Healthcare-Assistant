import React from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  CheckCircle2,
  Heart,
  Droplets,
  CalendarPlus,
  User,
  Building2,
  History,
  ShieldCheck,
  ArrowRight,
  Info
} from 'lucide-react';
import { useBloodDonor } from '../context/BloodDonorContext';
import StatusBadge from '../components/StatusBadge';
import './DonorPages.css';

export default function DonorOverview() {
  const { profile, hasDonorProfile, appointments, appointmentsLoading, stats } = useBloodDonor();

  const recentAppointments = appointments.slice(0, 3);

  return (
    <div className="bdd-overview">
      {/* Welcome Banner */}
      <div className="bdd-welcome-banner">
        <div className="bdd-welcome-text">
          <h2>
            Welcome back, {profile?.fullName || 'Valued Donor'}!
          </h2>
          <p>
            Thank you for being part of the voluntary blood donation initiative. Track your
            upcoming appointments, update your donor registration, and explore verified donation centers.
          </p>
        </div>
        <div className="bdd-welcome-actions">
          <Link to="/blood-donor/dashboard/book" className="bdd-btn bdd-btn-primary">
            <CalendarPlus size={18} />
            <span>Book Appointment</span>
          </Link>
        </div>
      </div>

      {/* 4 Summary Stat Cards */}
      <div className="bdd-stats-grid">
        <div className="bdd-stat-card">
          <div className="bdd-stat-icon-wrapper purple">
            <Calendar size={26} />
          </div>
          <div className="bdd-stat-info">
            <div className="bdd-stat-value">{stats.totalAppointments}</div>
            <div className="bdd-stat-label">Total Appointments</div>
          </div>
        </div>

        <div className="bdd-stat-card">
          <div className="bdd-stat-icon-wrapper amber">
            <Clock size={26} />
          </div>
          <div className="bdd-stat-info">
            <div className="bdd-stat-value">{stats.pendingAppointments}</div>
            <div className="bdd-stat-label">Pending Review</div>
          </div>
        </div>

        <div className="bdd-stat-card">
          <div className="bdd-stat-icon-wrapper emerald">
            <CheckCircle2 size={26} />
          </div>
          <div className="bdd-stat-info">
            <div className="bdd-stat-value">{stats.approvedAppointments}</div>
            <div className="bdd-stat-label">Approved & Ready</div>
          </div>
        </div>

        <div className="bdd-stat-card">
          <div className="bdd-stat-icon-wrapper red">
            <Heart size={26} />
          </div>
          <div className="bdd-stat-info">
            <div className="bdd-stat-value">{stats.completedDonations}</div>
            <div className="bdd-stat-label">Completed Donations</div>
          </div>
        </div>
      </div>

      {/* Profile Completion Indicator */}
      <div className="bdd-completion-card">
        <div className="bdd-completion-left">
          <div className="bdd-completion-icon">
            <User size={20} />
          </div>
          <div className="bdd-completion-details">
            <div className="bdd-completion-title">
              <span>
                {hasDonorProfile
                  ? `Donor Profile Completion: ${stats.completionPercentage}%`
                  : 'Voluntary Donor Registration: Not Registered'}
              </span>
              {hasDonorProfile && stats.completionPercentage === 100 && (
                <CheckCircle2 size={16} color="#059669" />
              )}
            </div>
            <div className="bdd-completion-sub">
              {hasDonorProfile
                ? (stats.completionPercentage === 100
                    ? 'Your registration details are complete and ready for physician review.'
                    : 'Complete all address and contact details to expedite appointment approval.')
                : 'Register as a voluntary blood donor to start scheduling appointments and saving lives.'}
            </div>
            <div className="bdd-progress-bar-bg">
              <div
                className="bdd-progress-bar-fill"
                style={{ width: `${hasDonorProfile ? stats.completionPercentage : 0}%` }}
              />
            </div>
          </div>
        </div>
        <Link to="/blood-donor/dashboard/profile" className="bdd-completion-action-link">
          {hasDonorProfile
            ? (stats.completionPercentage === 100 ? 'View Profile' : 'Complete Profile')
            : 'Register as Donor'} &rarr;
        </Link>
      </div>

      {/* Two-Column Main Content */}
      <div className="bdd-two-col-grid">
        {/* Left Column: Recent Activity */}
        <div>
          <div className="bdd-card">
            <div className="bdd-card-header">
              <div>
                <h3 className="bdd-card-title">
                  <Droplets size={20} />
                  <span>Recent Appointment Activity</span>
                </h3>
                <div className="bdd-card-subtitle">
                  Latest status on your requested donation slots
                </div>
              </div>
              <Link to="/blood-donor/dashboard/appointments" className="bdd-completion-action-link">
                View All &rarr;
              </Link>
            </div>

            {recentAppointments.length === 0 ? (
              <div className="bdd-empty-state" style={{ padding: '2rem 1rem' }}>
                <div className="bdd-empty-icon red" style={{ width: 48, height: 48 }}>
                  <Calendar size={24} />
                </div>
                <div className="bdd-empty-title">No appointments requested yet</div>
                <p className="bdd-empty-desc">
                  Schedule your preferred date and time to initiate your voluntary blood donation.
                </p>
                <Link to="/blood-donor/dashboard/book" className="bdd-btn bdd-btn-primary">
                  Book First Appointment
                </Link>
              </div>
            ) : (
              <div className="bdd-table-wrapper">
                <table className="bdd-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Requested Slot</th>
                      <th>Location</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAppointments.map((apt) => (
                      <tr key={apt.id}>
                        <td>
                          <span style={{ fontWeight: 700, fontFamily: 'monospace' }}>
                            {apt.id}
                          </span>
                        </td>
                        <td>
                          <div>
                            <strong>{apt.requestedDate}</strong>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                              {apt.requestedTime}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div>{apt.area}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                            {apt.city}
                          </div>
                        </td>
                        <td>
                          <StatusBadge status={apt.status} size="sm" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Medical Safety & Screening Notice */}
          <div className="bdd-notice-box">
            <ShieldCheck size={22} />
            <div>
              <strong>Responsible Medical Protocol Notice</strong>
              <span>
                Blood donation eligibility is confirmed only by qualified medical personnel
                at authorized blood donation centers following hemoglobin testing and health
                screening. This application does not independently certify donor eligibility.
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Quick Actions & Educational Notes */}
        <div>
          <div className="bdd-card">
            <div className="bdd-card-header">
              <h3 className="bdd-card-title">
                <Clock size={20} />
                <span>Quick Actions</span>
              </h3>
            </div>

            <div className="bdd-quick-actions-panel">
              <Link to="/blood-donor/dashboard/book" className="bdd-quick-action-item">
                <div className="bdd-quick-action-icon">
                  <CalendarPlus size={20} />
                </div>
                <div className="bdd-quick-action-texts">
                  <h4>Book Appointment</h4>
                  <p>Choose your preferred date, time and city</p>
                </div>
                <ArrowRight size={16} style={{ marginLeft: 'auto', color: 'var(--text-light)' }} />
              </Link>

              <Link to="/blood-donor/dashboard/profile" className="bdd-quick-action-item">
                <div className="bdd-quick-action-icon purple">
                  <User size={20} />
                </div>
                <div className="bdd-quick-action-texts">
                  <h4>Donor Profile</h4>
                  <p>Review blood group, phone & address</p>
                </div>
                <ArrowRight size={16} style={{ marginLeft: 'auto', color: 'var(--text-light)' }} />
              </Link>

              <Link to="/blood-donor/dashboard/centers" className="bdd-quick-action-item">
                <div className="bdd-quick-action-icon green">
                  <Building2 size={20} />
                </div>
                <div className="bdd-quick-action-texts">
                  <h4>Recommended Centers</h4>
                  <p>Check doctor-recommended facilities</p>
                </div>
                <ArrowRight size={16} style={{ marginLeft: 'auto', color: 'var(--text-light)' }} />
              </Link>

              <Link to="/blood-donor/dashboard/history" className="bdd-quick-action-item">
                <div className="bdd-quick-action-icon purple">
                  <History size={20} />
                </div>
                <div className="bdd-quick-action-texts">
                  <h4>Donation History</h4>
                  <p>View your past verified donation logs</p>
                </div>
                <ArrowRight size={16} style={{ marginLeft: 'auto', color: 'var(--text-light)' }} />
              </Link>
            </div>
          </div>

          {/* Quick Pre-Donation Guidance */}
          <div className="bdd-card" style={{ background: '#FAF5FF' }}>
            <div className="bdd-card-header" style={{ borderColor: 'var(--border-light)' }}>
              <h3 className="bdd-card-title" style={{ fontSize: '1rem' }}>
                <Info size={18} color="var(--primary)" />
                <span style={{ color: 'var(--primary)' }}>Pre-Donation Guidelines</span>
              </h3>
            </div>
            <ul style={{ paddingLeft: '1.25rem', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.65' }}>
              <li>Stay well-hydrated: drink 500 mL of water before donation.</li>
              <li>Eat a healthy, iron-rich meal within 2 hours of donation.</li>
              <li>Avoid strenuous physical activity immediately post-donation.</li>
              <li>Carry a valid government photo identification to the center.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
