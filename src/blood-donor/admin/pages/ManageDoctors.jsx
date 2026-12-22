import React, { useState, useEffect, useCallback } from 'react';
import {
  Stethoscope,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  AlertCircle,
  FileCheck2,
  Building,
  ShieldCheck,
  RotateCcw,
  RefreshCw,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import './AdminPages.css';

export default function ManageDoctors() {
  const {
    adminDoctors,
    adminDoctorsLoading,
    adminDoctorsError,
    adminDoctorsPagination,
    loadAdminDoctors,
    verifyDoctor
  } = useBloodDonor();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [targetDoctorId, setTargetDoctorId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [actionLoading, setActionLoading] = useState(false);

  // Trigger backend fetch with pagination & filters
  const fetchDoctors = useCallback((page = 1, status = statusFilter, search = searchTerm) => {
    const params = { page, limit: 10 };
    if (status && status !== 'All') {
      params.verificationStatus = status;
    }
    if (search && search.trim()) {
      params.search = search.trim();
    }
    loadAdminDoctors(params);
  }, [loadAdminDoctors, statusFilter, searchTerm]);

  // Initial load on mount
  useEffect(() => {
    fetchDoctors(1);
  }, []);

  const handleStatusFilterChange = (status) => {
    setStatusFilter(status);
    setCurrentPage(1);
    fetchDoctors(1, status, searchTerm);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchDoctors(1, statusFilter, searchTerm);
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > (adminDoctorsPagination.totalPages || 1)) return;
    setCurrentPage(newPage);
    fetchDoctors(newPage, statusFilter, searchTerm);
  };

  const handleApprove = async (doctorId) => {
    setActionLoading(true);
    const result = await verifyDoctor(doctorId, 'Verified');
    setActionLoading(false);
    if (result && result.success) {
      fetchDoctors(currentPage, statusFilter, searchTerm);
    }
  };

  const handleOpenRejectModal = (doctorId) => {
    setTargetDoctorId(doctorId);
    setRejectionReason('');
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!targetDoctorId) return;
    if (!rejectionReason.trim()) {
      return;
    }
    setActionLoading(true);
    const result = await verifyDoctor(
      targetDoctorId,
      'Rejected',
      rejectionReason.trim()
    );
    setActionLoading(false);
    if (result && result.success) {
      setRejectModalOpen(false);
      setTargetDoctorId(null);
      fetchDoctors(currentPage, statusFilter, searchTerm);
    }
  };

  const handleResetPending = async (doctorId) => {
    setActionLoading(true);
    const result = await verifyDoctor(doctorId, 'Pending');
    setActionLoading(false);
    if (result && result.success) {
      fetchDoctors(currentPage, statusFilter, searchTerm);
    }
  };

  return (
    <div className="adm-page-container">
      {/* Overview Notice */}
      <div className="adm-banner-notice info">
        <FileCheck2 className="adm-banner-icon" size={20} />
        <div className="adm-banner-content">
          <strong>Doctor Credentialing & Transfusion Review Board</strong>
          <span>
            Only doctors with <strong>Verified</strong> status are authorized to review donor appointments, assign clinical
            evaluations, and recommend certified blood donation centers.
          </span>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="adm-card">
        <div className="adm-card-header">
          <div className="adm-card-title-group">
            <Stethoscope size={20} color="#6D28D9" />
            <h2 className="adm-card-title">Attending Physicians Directory</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              className="adm-btn adm-btn-secondary"
              onClick={() => fetchDoctors(currentPage, statusFilter, searchTerm)}
              disabled={adminDoctorsLoading || actionLoading}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}
            >
              <RefreshCw size={13} className={adminDoctorsLoading ? 'doc-spinner' : ''} />
              <span>Refresh</span>
            </button>
            <span style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: '600' }}>
              Showing {adminDoctors.length} of {adminDoctorsPagination.total || 0} Doctors
            </span>
          </div>
        </div>

        {/* Error Alert */}
        {adminDoctorsError && (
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
            <span>{adminDoctorsError}</span>
          </div>
        )}

        <div className="adm-card-body">
          {/* Toolbar */}
          <div className="adm-toolbar">
            <div className="adm-toolbar-left">
              <form onSubmit={handleSearchSubmit} className="adm-search-wrapper">
                <Search className="adm-search-icon" size={17} />
                <input
                  type="text"
                  className="adm-search-input"
                  placeholder="Search doctor, license, specialization, email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </form>

              <div className="adm-filter-group" role="group" aria-label="Filter by doctor status">
                {['All', 'Verified', 'Pending', 'Rejected'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`adm-filter-pill ${statusFilter === status ? 'active' : ''}`}
                    onClick={() => handleStatusFilterChange(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Table */}
          {adminDoctorsLoading && adminDoctors.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#64748B' }}>
              <RefreshCw size={24} className="doc-spinner" style={{ marginBottom: '0.5rem' }} />
              <p style={{ margin: 0 }}>Loading attending physicians directory...</p>
            </div>
          ) : adminDoctors.length === 0 ? (
            <div className="adm-empty-state">
              <div className="adm-empty-icon">
                <Stethoscope size={28} />
              </div>
              <p className="adm-empty-title">No Doctors Found</p>
              <p className="adm-empty-desc">
                No doctor records match your search criteria. Try modifying your search or filter settings.
              </p>
            </div>
          ) : (
            <>
              <div className="adm-table-container">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Doctor Name & Title</th>
                      <th>Specialization & Qualification</th>
                      <th>Affiliation / Contact</th>
                      <th>License Number</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminDoctors.map((doc) => {
                      const docStatus = doc.verificationStatus || 'Pending';
                      return (
                        <tr key={doc.id}>
                          <td>
                            <div style={{ fontWeight: '700', color: '#0F172A' }}>{doc.fullName}</div>
                            <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{doc.email}</div>
                          </td>
                          <td>
                            <div>{doc.specialization}</div>
                            <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{doc.qualification}</div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <Building size={14} color="#6D28D9" />
                              <span>{doc.hospital || 'Hospital not specified'}</span>
                            </div>
                            {doc.phone && (
                              <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '0.15rem' }}>
                                {doc.phone}
                              </div>
                            )}
                          </td>
                          <td>
                            <code
                              style={{
                                background: '#F1F5F9',
                                padding: '0.2rem 0.4rem',
                                borderRadius: '4px',
                                fontSize: '0.78rem',
                                fontWeight: '600',
                                color: '#475569'
                              }}
                            >
                              {doc.licenseNumber}
                            </code>
                          </td>
                          <td>
                            <span className={`adm-badge ${docStatus.toLowerCase()}`}>
                              {docStatus === 'Verified' && <CheckCircle2 size={12} />}
                              {docStatus === 'Pending' && <Clock size={12} />}
                              {docStatus === 'Rejected' && <XCircle size={12} />}
                              {docStatus}
                            </span>
                          </td>
                          <td>
                            <div className="adm-action-group">
                              <button
                                type="button"
                                className="adm-table-btn view"
                                onClick={() => setSelectedDoctor(doc)}
                                title="View Credentials"
                              >
                                <Eye size={13} />
                                <span>Details</span>
                              </button>

                              {docStatus !== 'Verified' && (
                                <button
                                  type="button"
                                  className="adm-table-btn verify"
                                  onClick={() => handleApprove(doc.id)}
                                  disabled={actionLoading}
                                  title="Approve & Verify Doctor"
                                >
                                  <CheckCircle2 size={13} />
                                  <span>Verify</span>
                                </button>
                              )}

                              {docStatus !== 'Rejected' && (
                                <button
                                  type="button"
                                  className="adm-table-btn reject"
                                  onClick={() => handleOpenRejectModal(doc.id)}
                                  disabled={actionLoading}
                                  title="Reject Doctor Credentials"
                                >
                                  <XCircle size={13} />
                                  <span>Reject</span>
                                </button>
                              )}

                              {docStatus !== 'Pending' && (
                                <button
                                  type="button"
                                  className="adm-table-btn"
                                  style={{ background: '#F8FAFC', border: '1px solid #CBD5E1', color: '#64748B' }}
                                  onClick={() => handleResetPending(doc.id)}
                                  disabled={actionLoading}
                                  title="Reset to Pending"
                                >
                                  <RotateCcw size={12} />
                                  <span>Pending</span>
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

              {/* Pagination Controls */}
              {adminDoctorsPagination.totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', borderTop: '1px solid #E2E8F0' }}>
                  <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                    Page {adminDoctorsPagination.page} of {adminDoctorsPagination.totalPages}
                  </span>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage <= 1 || adminDoctorsLoading}
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                    >
                      <ChevronLeft size={14} /> Previous
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage >= adminDoctorsPagination.totalPages || adminDoctorsLoading}
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                    >
                      Next <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Doctor Details Modal */}
      {selectedDoctor && (
        <div className="adm-modal-overlay" role="dialog" aria-modal="true">
          <div className="adm-modal-card adm-form-modal">
            <div className="adm-modal-header">
              <Stethoscope size={22} color="#6D28D9" />
              <h3>Physician Credential Dossier</h3>
            </div>
            <p className="adm-modal-body" style={{ margin: 0 }}>
              Official verification record for <strong>{selectedDoctor.fullName}</strong>.
            </p>

            <div className="adm-detail-grid">
              <div className="adm-detail-item">
                <span className="adm-detail-label">Doctor ID</span>
                <span className="adm-detail-value" style={{ fontFamily: 'monospace' }}>{selectedDoctor.id}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Status</span>
                <span className="adm-detail-value">
                  <span className={`adm-badge ${(selectedDoctor.verificationStatus || 'pending').toLowerCase()}`}>
                    {selectedDoctor.verificationStatus}
                  </span>
                </span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Full Name & Title</span>
                <span className="adm-detail-value">{selectedDoctor.fullName} ({selectedDoctor.qualification})</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Medical License #</span>
                <span className="adm-detail-value">{selectedDoctor.licenseNumber}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Specialization</span>
                <span className="adm-detail-value">{selectedDoctor.specialization}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Official Email</span>
                <span className="adm-detail-value">{selectedDoctor.email}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Direct Phone</span>
                <span className="adm-detail-value">{selectedDoctor.phone || 'Not recorded'}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Verified By</span>
                <span className="adm-detail-value">{selectedDoctor.verifiedBy || 'Pending decision'}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Verification Date</span>
                <span className="adm-detail-value">
                  {selectedDoctor.verifiedAt ? String(selectedDoctor.verifiedAt).split('T')[0] : 'Pending administrative decision'}
                </span>
              </div>
            </div>

            {selectedDoctor.rejectionReason && (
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
                <strong>Rejection Reason:</strong> {selectedDoctor.rejectionReason}
              </div>
            )}

            <div className="adm-modal-actions">
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setSelectedDoctor(null)}
              >
                Close
              </button>
              {selectedDoctor.verificationStatus !== 'Verified' && (
                <button
                  type="button"
                  className="adm-btn"
                  style={{ background: '#16A34A', color: '#FFF' }}
                  disabled={actionLoading}
                  onClick={async () => {
                    await handleApprove(selectedDoctor.id);
                    setSelectedDoctor(null);
                  }}
                >
                  Verify Doctor
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModalOpen && (
        <div className="adm-modal-overlay" role="dialog" aria-modal="true">
          <div className="adm-modal-card">
            <div className="adm-modal-header danger">
              <AlertCircle size={22} />
              <h3>Reject Physician Credentials</h3>
            </div>
            <p className="adm-modal-body">
              Please state the compliance, certification, or licensing reason for declining this doctor's credentials.
            </p>
            <div style={{ marginBottom: '1.25rem' }}>
              <label htmlFor="rejectReasonInput" className="adm-form-label">
                Rejection Rationale
              </label>
              <textarea
                id="rejectReasonInput"
                className="adm-form-textarea"
                rows={3}
                placeholder="e.g. Board certification expired; pending credential re-issuance..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
            </div>
            <div className="adm-modal-actions">
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setRejectModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-danger"
                disabled={!rejectionReason.trim() || actionLoading}
                onClick={handleConfirmReject}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
