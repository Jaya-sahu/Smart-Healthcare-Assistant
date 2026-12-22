import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Stethoscope,
  Building2,
  Users,
  CalendarCheck2,
  History,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  Info,
  Droplets,
  ExternalLink
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import './AdminPages.css';

export default function AdminOverview() {
  const {
    admin,
    adminStats,
    adminOverviewStatsLoading,
    adminDoctors,
    donationCenters,
    loadAdminStats
  } = useBloodDonor();

  // Load latest aggregate overview statistics on mount
  useEffect(() => {
    loadAdminStats();
  }, [loadAdminStats]);

  const pendingDoctors = adminDoctors.filter(
    (d) => d.verificationStatus === 'Pending' || (!d.verificationStatus && d.status === 'Pending')
  );
  const pendingCenters = donationCenters.filter((c) => c.status === 'Pending' || (!c.isVerified && c.status !== 'Rejected'));

  return (
    <div className="adm-page-container">
      {/* Welcome Banner */}
      <div className="adm-banner-notice">
        <ShieldCheck className="adm-banner-icon" size={22} />
        <div className="adm-banner-content">
          <strong>Administrative Governance Active • {admin.department}</strong>
          <span>
            Logged in as <strong>{admin.name}</strong> ({admin.accessLevel}). This dashboard oversees attending doctors,
            regional donation centers, voluntary donor safety audits, and appointment scheduling integrity.
          </span>
        </div>
      </div>

      {/* 8 Core Administrative Stats */}
      <section aria-label="System Metrics">
        <div className="adm-stats-grid">
          {/* 1. Total Doctors */}
          <div className="adm-stat-card">
            <div className="adm-stat-icon purple">
              <Stethoscope size={24} />
            </div>
            <div className="adm-stat-info">
              <span className="adm-stat-value">{adminStats.totalDoctors}</span>
              <span className="adm-stat-label">Total Doctors</span>
              <span className="adm-stat-sub">{adminStats.verifiedDoctors} Verified</span>
            </div>
          </div>

          {/* 2. Verified Doctors */}
          <div className="adm-stat-card">
            <div className="adm-stat-icon green">
              <CheckCircle2 size={24} />
            </div>
            <div className="adm-stat-info">
              <span className="adm-stat-value">{adminStats.verifiedDoctors}</span>
              <span className="adm-stat-label">Verified Doctors</span>
              <span className="adm-stat-sub">Active Triage Physicians</span>
            </div>
          </div>

          {/* 3. Pending Doctors */}
          <div className="adm-stat-card">
            <div className="adm-stat-icon amber">
              <Clock size={24} />
            </div>
            <div className="adm-stat-info">
              <span className="adm-stat-value">{adminStats.pendingDoctors}</span>
              <span className="adm-stat-label">Pending Doctor Approvals</span>
              <span className="adm-stat-sub">Awaiting Credential Check</span>
            </div>
          </div>

          {/* 4. Total Donation Centers */}
          <div className="adm-stat-card">
            <div className="adm-stat-icon blue">
              <Building2 size={24} />
            </div>
            <div className="adm-stat-info">
              <span className="adm-stat-value">{adminStats.totalCenters}</span>
              <span className="adm-stat-label">Regional Blood Centers</span>
              <span className="adm-stat-sub">{adminStats.verifiedCentersCount} Verified</span>
            </div>
          </div>

          {/* 5. Verified Centers */}
          <div className="adm-stat-card">
            <div className="adm-stat-icon green">
              <ShieldCheck size={24} />
            </div>
            <div className="adm-stat-info">
              <span className="adm-stat-value">{adminStats.verifiedCentersCount}</span>
              <span className="adm-stat-label">Verified Centers</span>
              <span className="adm-stat-sub">Available for Doctor Assign</span>
            </div>
          </div>

          {/* 6. Total Donors */}
          <div className="adm-stat-card">
            <div className="adm-stat-icon purple">
              <Users size={24} />
            </div>
            <div className="adm-stat-info">
              <span className="adm-stat-value">{adminStats.totalDonors}</span>
              <span className="adm-stat-label">Registered Donors</span>
              <span className="adm-stat-sub">Voluntary Registrations</span>
            </div>
          </div>

          {/* 7. Total Appointments */}
          <div className="adm-stat-card">
            <div className="adm-stat-icon amber">
              <CalendarCheck2 size={24} />
            </div>
            <div className="adm-stat-info">
              <span className="adm-stat-value">{adminStats.totalAppointments}</span>
              <span className="adm-stat-label">Total Appointments</span>
              <span className="adm-stat-sub">{adminStats.pendingAppointments} Pending / Review</span>
            </div>
          </div>

          {/* 8. Completed Donations */}
          <div className="adm-stat-card">
            <div className="adm-stat-icon red">
              <Droplets size={24} />
            </div>
            <div className="adm-stat-info">
              <span className="adm-stat-value">{adminStats.completedDonations}</span>
              <span className="adm-stat-label">Completed Donations</span>
              <span className="adm-stat-sub">Verified Facility Logs</span>
            </div>
          </div>
        </div>
      </section>

      {/* Actionable Triage Grids */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
        {/* Pending Doctors Section */}
        <div className="adm-card">
          <div className="adm-card-header">
            <div className="adm-card-title-group">
              <Stethoscope size={20} color="#6D28D9" />
              <h2 className="adm-card-title">Pending Doctor Credentials</h2>
            </div>
            <Link to="/blood-donor/admin/dashboard/doctors" className="adm-table-btn view">
              Manage All <ArrowRight size={14} />
            </Link>
          </div>
          <div className="adm-card-body" style={{ padding: '0.75rem 1.25rem' }}>
            {pendingDoctors.length === 0 ? (
              <div className="adm-empty-state" style={{ padding: '2rem 1rem' }}>
                <CheckCircle2 size={36} color="#16A34A" style={{ marginBottom: '0.5rem' }} />
                <p className="adm-empty-title">All Doctor Credentials Up to Date</p>
                <p className="adm-empty-desc">No physician accounts are currently awaiting administrative verification.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {pendingDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.85rem 1rem',
                      background: '#FFFBEB',
                      border: '1px solid #FDE68A',
                      borderRadius: '8px'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: '700', color: '#0F172A', fontSize: '0.92rem' }}>
                        {doc.fullName || doc.name}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                        {doc.specialization || doc.specialty || 'General Transfusion Medicine'} • {doc.hospital || 'Hospital not specified'}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#B45309', fontWeight: '600', marginTop: '0.2rem' }}>
                        License: {doc.licenseNumber}
                      </div>
                    </div>
                    <Link
                      to="/blood-donor/admin/dashboard/doctors"
                      className="adm-table-btn verify"
                      style={{ textDecoration: 'none' }}
                    >
                      Review
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Pending Centers Section */}
        <div className="adm-card">
          <div className="adm-card-header">
            <div className="adm-card-title-group">
              <Building2 size={20} color="#6D28D9" />
              <h2 className="adm-card-title">Pending Regional Centers</h2>
            </div>
            <Link to="/blood-donor/admin/dashboard/centers" className="adm-table-btn view">
              Manage All <ArrowRight size={14} />
            </Link>
          </div>
          <div className="adm-card-body" style={{ padding: '0.75rem 1.25rem' }}>
            {pendingCenters.length === 0 ? (
              <div className="adm-empty-state" style={{ padding: '2rem 1rem' }}>
                <CheckCircle2 size={36} color="#16A34A" style={{ marginBottom: '0.5rem' }} />
                <p className="adm-empty-title">All Regional Facilities Verified</p>
                <p className="adm-empty-desc">All blood donation collection points are verified and ready for triage.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {pendingCenters.map((center) => (
                  <div
                    key={center.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.85rem 1rem',
                      background: '#F0F9FF',
                      border: '1px solid #BAE6FD',
                      borderRadius: '8px'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: '700', color: '#0F172A', fontSize: '0.92rem' }}>{center.name}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                        {center.city} • {center.area}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#0369A1', fontWeight: '600', marginTop: '0.2rem' }}>
                        Contact: {center.contactNumber}
                      </div>
                    </div>
                    <Link
                      to="/blood-donor/admin/dashboard/centers"
                      className="adm-table-btn verify"
                      style={{ textDecoration: 'none' }}
                    >
                      Audit
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Governance & Compliance Guidelines */}
      <div className="adm-banner-notice privacy">
        <Info className="adm-banner-icon" size={20} />
        <div className="adm-banner-content">
          <strong>Compliance & Transfusion Safety Protocol</strong>
          <span>
            Only verified donation centers appear in the attending doctor's recommendation list. Administrative changes
            to doctor verification or regional center status take effect across the Doctor and Donor portals in real-time.
          </span>
        </div>
      </div>
    </div>
  );
}
