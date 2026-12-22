import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  Heart,
  Droplets,
  CalendarPlus,
  ShieldCheck,
  Building2,
  Calendar,
  Award,
  CheckCircle2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { useBloodDonor } from '../context/BloodDonorContext';
import './DonorPages.css';

export default function DonationHistory() {
  const {
    donorHistory,
    donorHistoryLoading,
    donorHistoryError,
    loadDonorHistory,
    profile
  } = useBloodDonor();

  // Load authentic patient donation history on mount
  useEffect(() => {
    loadDonorHistory();
  }, [loadDonorHistory]);

  const completedRecords = donorHistory.filter((h) => h.status === 'Completed');

  return (
    <div className="bdd-history-page">
      <div className="bdd-card">
        <div className="bdd-card-header">
          <div>
            <h2 className="bdd-card-title">
              <History size={22} />
              <span>Voluntary Donation History</span>
            </h2>
            <div className="bdd-card-subtitle">
              Verified clinical records of completed whole blood and component donations.
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              className="bdd-btn bdd-btn-secondary"
              onClick={() => loadDonorHistory()}
              disabled={donorHistoryLoading}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
            >
              <RefreshCw size={14} className={donorHistoryLoading ? 'doc-spinner' : ''} />
              <span>Refresh</span>
            </button>
            <Link to="/blood-donor/dashboard/book" className="bdd-btn bdd-btn-primary">
              <CalendarPlus size={16} />
              <span>Schedule Next Donation</span>
            </Link>
          </div>
        </div>

        {/* Error Banner */}
        {donorHistoryError && (
          <div
            style={{
              margin: '1rem 0',
              padding: '0.85rem 1rem',
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: 'var(--radius-md)',
              color: '#991B1B',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.9rem'
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{donorHistoryError}</span>
          </div>
        )}

        {/* Milestone Banner if donor has completed donations */}
        {completedRecords.length > 0 && (
          <div
            style={{
              padding: '1.25rem 1.5rem',
              background: 'linear-gradient(135deg, #FAF5FF 0%, #FEF2F2 100%)',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.75rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1.5rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: '#FEE2E2',
                  color: '#DC2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <Award size={26} />
              </div>
              <div>
                <strong style={{ fontSize: '1rem', color: 'var(--text-main)' }}>
                  Life Saver Milestone: {completedRecords.length} Completed Donation
                  {completedRecords.length > 1 ? 's' : ''}
                </strong>
                <p style={{ margin: '0.15rem 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Each standard whole blood donation can help save up to 3 patient lives in critical care.
                </p>
              </div>
            </div>
            <div
              style={{
                fontSize: '0.9rem',
                fontWeight: 700,
                color: '#DC2626',
                background: '#FFFFFF',
                padding: '0.45rem 0.85rem',
                borderRadius: 'var(--radius-full)',
                border: '1px solid #FECACA',
                whiteSpace: 'nowrap'
              }}
            >
              Blood Group: {profile.bloodGroup || 'O+'}
            </div>
          </div>
        )}

        {/* Loading Spinner */}
        {donorHistoryLoading && completedRecords.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#64748B' }}>
            <RefreshCw size={26} className="doc-spinner" style={{ marginBottom: '0.5rem' }} />
            <p style={{ margin: 0, fontSize: '0.92rem' }}>Loading authentic donation history...</p>
          </div>
        ) : completedRecords.length === 0 ? (
          <div className="bdd-empty-state">
            <div className="bdd-empty-icon red">
              <Heart size={32} />
            </div>
            <h3 className="bdd-empty-title">No Completed Donation Records Yet</h3>
            <p className="bdd-empty-desc">
              Your official donation records will appear here once an attending physician or authorized
              staff member logs a completed donation at a verified blood donation center.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
              <Link to="/blood-donor/dashboard/book" className="bdd-btn bdd-btn-primary">
                <CalendarPlus size={16} />
                <span>Book Your First Donation</span>
              </Link>
              <Link to="/blood-donor/dashboard/profile" className="bdd-btn bdd-btn-secondary">
                Review Donor Profile
              </Link>
            </div>
          </div>
        ) : (
          <div className="bdd-table-wrapper">
            <table className="bdd-table">
              <thead>
                <tr>
                  <th>Record ID</th>
                  <th>Donation Date</th>
                  <th>Blood Group</th>
                  <th>Donation Facility</th>
                  <th>Units</th>
                  <th>Status</th>
                  <th>Attending Notes</th>
                </tr>
              </thead>
              <tbody>
                {completedRecords.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--primary)' }}>
                        {item.id}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Calendar size={14} color="var(--primary)" />
                        <strong>{item.donationDate}</strong>
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '0.15rem 0.5rem',
                          background: '#FEE2E2',
                          color: '#DC2626',
                          fontWeight: 800,
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.85rem'
                        }}
                      >
                        {item.bloodGroup}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{item.centerName}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>{item.city}</div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600 }}>{item.unitsDonated}</span>
                    </td>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          padding: '0.2rem 0.6rem',
                          background: '#ECFDF5',
                          border: '1px solid #A7F3D0',
                          color: '#059669',
                          borderRadius: 'var(--radius-full)',
                          fontSize: '0.78rem',
                          fontWeight: 700
                        }}
                      >
                        <CheckCircle2 size={13} /> Completed
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {item.notes}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Safety & Frequency Notice */}
        <div className="bdd-notice-box" style={{ marginTop: '2rem', marginBottom: 0 }}>
          <ShieldCheck size={22} />
          <div>
            <strong>Standard Donation Interval Policy</strong>
            <span>
              According to standard clinical health guidelines, voluntary whole blood donors should wait
              at least <strong>56 days (8 weeks)</strong> between donations to allow full red blood cell
              replenishment. Female donors may be advised to wait 12 weeks depending on baseline ferritin levels.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
