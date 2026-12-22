import React from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  Heart,
  CalendarCheck2,
  Building2,
  Users,
  History,
  ShieldCheck,
  ArrowRight,
  Eye,
  AlertCircle
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import StatusBadge from '../../components/StatusBadge';
import './DoctorPages.css';

export default function DoctorOverview() {
  const { doctor, doctorAppointments, doctorAppointmentsLoading, doctorStats } = useBloodDonor();

  const recentRequests = doctorAppointments.slice(0, 4);
  const upcomingAppointments = doctorAppointments.filter(
    (a) => a.status === 'Approved' || a.status === 'Center Recommended' || a.status === 'Confirmed'
  );

  return (
    <div className="doc-overview">
      {/* Welcome Banner */}
      <div className="doc-welcome-banner">
        <div className="doc-welcome-text">
          <h2>
            Welcome, {doctor.name}
          </h2>
          <p>
            Attending Physician Dashboard — {doctor.department}.
            Review incoming donor requests, assign verified transfusion centers, and oversee donor safety protocols.
          </p>
        </div>
        <div className="doc-welcome-actions">
          <Link to="/blood-donor/doctor/dashboard/requests" className="doc-btn doc-btn-primary">
            <ClipboardList size={18} />
            <span>Review Pending Requests</span>
          </Link>
        </div>
      </div>

      {/* 5 Summary Stat Cards */}
      <div className="doc-stats-grid">
        <div className="doc-stat-card">
          <div className="doc-stat-icon purple">
            <ClipboardList size={24} />
          </div>
          <div className="doc-stat-info">
            <div className="doc-stat-value">{doctorStats.totalRequests}</div>
            <div className="doc-stat-label">Total Requests</div>
          </div>
        </div>

        <div className="doc-stat-card">
          <div className="doc-stat-icon amber">
            <Clock size={24} />
          </div>
          <div className="doc-stat-info">
            <div className="doc-stat-value">{doctorStats.pendingRequests}</div>
            <div className="doc-stat-label">Pending Review</div>
          </div>
        </div>

        <div className="doc-stat-card">
          <div className="doc-stat-icon emerald">
            <CheckCircle2 size={24} />
          </div>
          <div className="doc-stat-info">
            <div className="doc-stat-value">{doctorStats.approvedAppointments}</div>
            <div className="doc-stat-label">Approved Slots</div>
          </div>
        </div>

        <div className="doc-stat-card">
          <div className="doc-stat-icon red">
            <XCircle size={24} />
          </div>
          <div className="doc-stat-info">
            <div className="doc-stat-value">{doctorStats.rejectedRequests}</div>
            <div className="doc-stat-label">Rejected Requests</div>
          </div>
        </div>

        <div className="doc-stat-card">
          <div className="doc-stat-icon blue">
            <Heart size={24} />
          </div>
          <div className="doc-stat-info">
            <div className="doc-stat-value">{doctorStats.completedDonations}</div>
            <div className="doc-stat-label">Completed Units</div>
          </div>
        </div>
      </div>

      {/* Two-Column Grid */}
      <div className="doc-two-col">
        {/* Left Column: Recent Requests */}
        <div>
          <div className="doc-card">
            <div className="doc-card-header">
              <div>
                <h3 className="doc-card-title">
                  <ClipboardList size={20} />
                  <span>Recent Appointment Requests</span>
                </h3>
                <div className="doc-card-subtitle">
                  Latest donor requests awaiting clinical evaluation
                </div>
              </div>
              <Link to="/blood-donor/doctor/dashboard/requests" className="bdd-completion-action-link">
                View All &rarr;
              </Link>
            </div>

            {recentRequests.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-light)' }}>
                No appointment requests found in the system.
              </div>
            ) : (
              <div className="doc-table-wrapper">
                <table className="doc-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Donor Name</th>
                      <th>Blood Group</th>
                      <th>Requested Date</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentRequests.map((apt) => (
                      <tr key={apt.id}>
                        <td>
                          <span style={{ fontWeight: 800, fontFamily: 'monospace' }}>
                            {apt.id}
                          </span>
                        </td>
                        <td>
                          <strong>{apt.donorName || 'Voluntary Donor'}</strong>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-light)' }}>
                            {apt.city} • Age: {apt.donorAge || 28}
                          </div>
                        </td>
                        <td>
                          <span className="doc-blood-chip">{apt.bloodGroup || 'O+'}</span>
                        </td>
                        <td>
                          <div>{apt.requestedDate}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-light)' }}>
                            {apt.requestedTime}
                          </div>
                        </td>
                        <td>
                          <StatusBadge status={apt.status} size="sm" />
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <Link
                            to="/blood-donor/doctor/dashboard/requests"
                            className="doc-btn doc-btn-secondary"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
                          >
                            <Eye size={13} />
                            <span>Review</span>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Clinical Protocol Notice */}
          <div className="doc-notice-box">
            <ShieldCheck size={22} />
            <div>
              <strong>Medical Screening & Triage Protocol</strong>
              <span>
                Attending physicians review voluntary donor requests based on geographic area, blood
                type demand, and interval safety. Physical hemoglobin testing and vital sign confirmation
                are carried out on-site at the assigned verified donation facility.
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Quick Actions & Upcoming Schedule */}
        <div>
          <div className="doc-card">
            <div className="doc-card-header">
              <h3 className="doc-card-title">
                <Clock size={20} />
                <span>Physician Quick Actions</span>
              </h3>
            </div>

            <div className="doc-action-list">
              <Link to="/blood-donor/doctor/dashboard/requests" className="doc-action-card">
                <div className="doc-action-icon amber">
                  <ClipboardList size={20} />
                </div>
                <div className="doc-action-texts">
                  <h4>Review Requests</h4>
                  <p>Approve, reject or triage donor slots</p>
                </div>
                <ArrowRight size={16} style={{ marginLeft: 'auto', color: 'var(--text-light)' }} />
              </Link>

              <Link to="/blood-donor/doctor/dashboard/recommend" className="doc-action-card">
                <div className="doc-action-icon purple">
                  <Building2 size={20} />
                </div>
                <div className="doc-action-texts">
                  <h4>Recommend Center</h4>
                  <p>Assign verified transfusion centers</p>
                </div>
                <ArrowRight size={16} style={{ marginLeft: 'auto', color: 'var(--text-light)' }} />
              </Link>

              <Link to="/blood-donor/doctor/dashboard/donors" className="doc-action-card">
                <div className="doc-action-icon green">
                  <Users size={20} />
                </div>
                <div className="doc-action-texts">
                  <h4>Donor Directory</h4>
                  <p>Inspect registered donor clinical details</p>
                </div>
                <ArrowRight size={16} style={{ marginLeft: 'auto', color: 'var(--text-light)' }} />
              </Link>

              <Link to="/blood-donor/doctor/dashboard/records" className="doc-action-card">
                <div className="doc-action-icon red">
                  <History size={20} />
                </div>
                <div className="doc-action-texts">
                  <h4>Donation Logs</h4>
                  <p>Record and monitor completed units</p>
                </div>
                <ArrowRight size={16} style={{ marginLeft: 'auto', color: 'var(--text-light)' }} />
              </Link>
            </div>
          </div>

          {/* Upcoming Approved Appointments */}
          <div className="doc-card">
            <div className="doc-card-header">
              <h3 className="doc-card-title" style={{ fontSize: '1rem' }}>
                <CalendarCheck2 size={18} />
                <span>Confirmed & Recommended ({upcomingAppointments.length})</span>
              </h3>
            </div>

            {upcomingAppointments.length === 0 ? (
              <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-light)' }}>
                No approved or center-recommended appointments currently scheduled.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {upcomingAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    style={{
                      padding: '0.75rem',
                      background: 'var(--bg-surface)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-light)',
                      fontSize: '0.84rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                      <strong>{apt.donorName || 'Voluntary Donor'}</strong>
                      <span className="doc-blood-chip">{apt.bloodGroup || 'O+'}</span>
                    </div>
                    <div style={{ color: 'var(--text-light)', fontSize: '0.78rem' }}>
                      Slot: {apt.requestedDate} • {apt.requestedTime}
                    </div>
                    {apt.doctorRecommendation && (
                      <div style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.78rem', marginTop: 3 }}>
                        {apt.doctorRecommendation.centerName}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
