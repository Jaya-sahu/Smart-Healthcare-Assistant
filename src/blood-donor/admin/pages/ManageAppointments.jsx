import React, { useState, useEffect } from 'react';
import {
  CalendarCheck2,
  Search,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  Eye,
  AlertCircle,
  Building2,
  FileText,
  ShieldCheck,
  Ban,
  RefreshCw
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import './AdminPages.css';

export default function ManageAppointments() {
  const {
    doctorAppointments,
    doctorAppointmentsLoading,
    doctorAppointmentsError,
    loadDoctorAppointments,
    updateAppointmentStatus
  } = useBloodDonor();

  // Load hospital-wide appointments on mount using admin auth
  useEffect(() => {
    loadDoctorAppointments({}, 'admin');
  }, [loadDoctorAppointments]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [targetAptId, setTargetAptId] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  // Filtered appointments from authentic staff appointments
  const filteredAppointments = doctorAppointments.filter((apt) => {
    const matchesSearch =
      (apt.donorName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (apt.bloodGroup || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'All' ? true : apt.status.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  const handleOpenCancelModal = (aptId) => {
    setTargetAptId(aptId);
    setCancelReason('');
    setCancelModalOpen(true);
  };

  const handleConfirmCancel = async () => {
    if (!targetAptId) return;
    await updateAppointmentStatus(
      targetAptId,
      'Rejected',
      cancelReason.trim() || 'Cancelled by System Administrator during clinical schedule audit.'
    );
    setCancelModalOpen(false);
    setTargetAptId(null);
    await loadDoctorAppointments({}, 'admin');
  };

  return (
    <div className="adm-page-container">
      {/* Oversight & Integrity Notice */}
      <div className="adm-banner-notice info">
        <ShieldCheck className="adm-banner-icon" size={20} />
        <div className="adm-banner-content">
          <strong>Appointment Audit & Transfusion Scheduling Integrity</strong>
          <span>
            Administrators monitor appointment workflows and clinical recommendations. In accordance with medical safety
            regulations, appointments cannot be falsely marked completed by administrative decree; completion must be
            logged by authorized regional staff upon physical donor attendance.
          </span>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="adm-card">
        <div className="adm-card-header">
          <div className="adm-card-title-group">
            <CalendarCheck2 size={20} color="#6D28D9" />
            <h2 className="adm-card-title">Master Appointment Schedule</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              className="adm-btn adm-btn-secondary"
              onClick={() => loadDoctorAppointments({}, 'admin')}
              disabled={doctorAppointmentsLoading}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}
            >
              <RefreshCw size={13} className={doctorAppointmentsLoading ? 'doc-spinner' : ''} />
              <span>Refresh</span>
            </button>
            <span style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: '600' }}>
              Showing {filteredAppointments.length} of {doctorAppointments.length} Appointments
            </span>
          </div>
        </div>

        {doctorAppointmentsError && (
          <div
            style={{
              margin: '1rem',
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
            <span>{doctorAppointmentsError}</span>
          </div>
        )}

        <div className="adm-card-body">
          {/* Toolbar */}
          <div className="adm-toolbar">
            <div className="adm-toolbar-left">
              <div className="adm-search-wrapper">
                <Search className="adm-search-icon" size={17} />
                <input
                  type="text"
                  className="adm-search-input"
                  placeholder="Search donor name, ID, city, blood group..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="adm-filter-group" role="group" aria-label="Filter appointments by status">
                {['All', 'Pending', 'Under Review', 'Center Recommended', 'Approved', 'Completed', 'Cancelled', 'Rejected'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`adm-filter-pill ${statusFilter.toLowerCase() === status.toLowerCase() ? 'active' : ''}`}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Table */}
          {doctorAppointmentsLoading && doctorAppointments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#64748B' }}>
              <RefreshCw size={24} className="doc-spinner" style={{ marginBottom: '0.5rem' }} />
              <p style={{ margin: 0 }}>Loading hospital-wide appointments...</p>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="adm-empty-state">
              <div className="adm-empty-icon">
                <CalendarCheck2 size={28} />
              </div>
              <p className="adm-empty-title">No Appointments Found</p>
              <p className="adm-empty-desc">
                No appointments match your search criteria and status filter.
              </p>
            </div>
          ) : (
            <div className="adm-table-container">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Appointment ID</th>
                    <th>Donor Name</th>
                    <th>Blood Group</th>
                    <th>Requested Schedule</th>
                    <th>City & Area</th>
                    <th>Status</th>
                    <th>Assigned Center</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.map((apt) => {
                    const statusClass = apt.status.toLowerCase().replace(/\s+/g, '-');
                    return (
                      <tr key={apt.id}>
                        <td>
                          <code
                            style={{
                              background: '#F1F5F9',
                              padding: '0.2rem 0.4rem',
                              borderRadius: '4px',
                              fontSize: '0.78rem',
                              fontWeight: '700',
                              color: '#334155'
                            }}
                          >
                            {apt.id}
                          </code>
                        </td>
                        <td>
                          <div style={{ fontWeight: '700', color: '#0F172A' }}>{apt.donorName}</div>
                          {apt.donorAge && (
                            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Age: {apt.donorAge} yrs</div>
                          )}
                        </td>
                        <td>
                          <span className="adm-badge blood-type">
                            {apt.bloodGroup}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem' }}>
                            <Calendar size={13} color="#6D28D9" />
                            <span>{apt.requestedDate}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem', color: '#64748B', marginTop: '0.15rem' }}>
                            <Clock size={11} />
                            <span>{apt.requestedTime}</span>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem' }}>
                            <MapPin size={13} color="#64748B" />
                            <span>{apt.city}</span>
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{apt.area}</div>
                        </td>
                        <td>
                          <span className={`adm-badge ${statusClass}`}>
                            {apt.status}
                          </span>
                        </td>
                        <td>
                          {apt.doctorRecommendation ? (
                            <div>
                              <div style={{ fontWeight: '600', fontSize: '0.82rem', color: '#0F172A' }}>
                                {apt.doctorRecommendation.centerName}
                              </div>
                              <div style={{ fontSize: '0.74rem', color: '#16A34A', fontWeight: '600' }}>
                                Assigned by Physician
                              </div>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.78rem', color: '#94A3B8', fontStyle: 'italic' }}>
                              Pending Doctor Review
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="adm-action-group">
                            <button
                              type="button"
                              className="adm-table-btn view"
                              onClick={() => setSelectedAppointment(apt)}
                              title="Audit Appointment"
                            >
                              <Eye size={13} />
                              <span>Audit</span>
                            </button>

                            {apt.status !== 'Cancelled' && apt.status !== 'Completed' && (
                              <button
                                type="button"
                                className="adm-table-btn reject"
                                onClick={() => handleOpenCancelModal(apt.id)}
                                title="Cancel appointment"
                              >
                                <Ban size={12} />
                                <span>Cancel</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Audit Modal */}
      {selectedAppointment && (
        <div className="adm-modal-overlay" role="dialog" aria-modal="true">
          <div className="adm-modal-card adm-form-modal">
            <div className="adm-modal-header">
              <CalendarCheck2 size={22} color="#6D28D9" />
              <h3>Appointment Audit Dossier</h3>
            </div>
            <p className="adm-modal-body" style={{ margin: 0 }}>
              Master schedule inspection for <strong>{selectedAppointment.id}</strong>.
            </p>

            <div className="adm-detail-grid">
              <div className="adm-detail-item">
                <span className="adm-detail-label">Appointment ID</span>
                <span className="adm-detail-value">{selectedAppointment.id}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Current Status</span>
                <span className="adm-detail-value">
                  <span className={`adm-badge ${selectedAppointment.status.toLowerCase().replace(/\s+/g, '-')}`}>
                    {selectedAppointment.status}
                  </span>
                </span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Donor Name</span>
                <span className="adm-detail-value">{selectedAppointment.donorName}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Blood Group</span>
                <span className="adm-detail-value">
                  <span className="adm-badge blood-type">{selectedAppointment.bloodGroup}</span>
                </span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Requested Date & Time</span>
                <span className="adm-detail-value">{selectedAppointment.requestedDate} at {selectedAppointment.requestedTime}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">City & Area</span>
                <span className="adm-detail-value">{selectedAppointment.city} ({selectedAppointment.area})</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Contact Number</span>
                <span className="adm-detail-value">{selectedAppointment.contactNumber}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Created At</span>
                <span className="adm-detail-value">{selectedAppointment.createdAt || 'N/A'}</span>
              </div>
            </div>

            {/* Doctor Recommendation Block */}
            {selectedAppointment.doctorRecommendation ? (
              <div
                style={{
                  background: '#F0FDF4',
                  border: '1px solid #BBF7D0',
                  padding: '1rem',
                  borderRadius: '8px',
                  marginBottom: '1.25rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#166534', fontWeight: '700', marginBottom: '0.5rem' }}>
                  <Building2 size={16} />
                  <span>Physician Center Recommendation Assigned</span>
                </div>
                <div style={{ fontSize: '0.86rem', color: '#14532D', marginBottom: '0.3rem' }}>
                  <strong>Facility:</strong> {selectedAppointment.doctorRecommendation.centerName}
                </div>
                <div style={{ fontSize: '0.82rem', color: '#15803D', marginBottom: '0.3rem' }}>
                  <strong>Address:</strong> {selectedAppointment.doctorRecommendation.address}, {selectedAppointment.doctorRecommendation.city}
                </div>
                <div style={{ fontSize: '0.82rem', color: '#166534', fontStyle: 'italic' }}>
                  "{selectedAppointment.doctorRecommendation.doctorNotes}"
                </div>
              </div>
            ) : (
              <div
                style={{
                  background: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  padding: '0.85rem',
                  borderRadius: '8px',
                  color: '#92400E',
                  fontSize: '0.84rem',
                  marginBottom: '1.25rem'
                }}
              >
                <strong>Pending Attending Review:</strong> No regional facility recommendation has been assigned yet by the attending clinical staff.
              </div>
            )}

            {selectedAppointment.cancellationReason && (
              <div
                style={{
                  background: '#FEF2F2',
                  border: '1px solid #FECACA',
                  padding: '0.75rem',
                  borderRadius: '6px',
                  color: '#991B1B',
                  fontSize: '0.84rem',
                  marginBottom: '1rem'
                }}
              >
                <strong>Cancellation Rationale:</strong> {selectedAppointment.cancellationReason}
              </div>
            )}

            <div className="adm-modal-actions">
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setSelectedAppointment(null)}
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelModalOpen && (
        <div className="adm-modal-overlay" role="dialog" aria-modal="true">
          <div className="adm-modal-card">
            <div className="adm-modal-header danger">
              <AlertCircle size={22} />
              <h3>Cancel Appointment Request</h3>
            </div>
            <p className="adm-modal-body">
              Are you sure you want to cancel appointment <strong>{targetAptId}</strong>?
            </p>
            <div style={{ marginBottom: '1.25rem' }}>
              <label htmlFor="cancelReasonInput" className="adm-form-label">
                Administrative Cancellation Reason
              </label>
              <textarea
                id="cancelReasonInput"
                className="adm-form-textarea"
                rows={3}
                placeholder="e.g. Schedule conflict or invalid contact information..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </div>
            <div className="adm-modal-actions">
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setCancelModalOpen(false)}
              >
                Back
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-danger"
                onClick={handleConfirmCancel}
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
