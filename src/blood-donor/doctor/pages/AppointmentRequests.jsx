import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Building2,
  Eye,
  X,
  Clock,
  MapPin,
  Phone,
  User,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  Heart
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import StatusBadge from '../../components/StatusBadge';
import './DoctorPages.css';

const BLOOD_GROUPS = ['All', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const STATUS_OPTIONS = ['All', 'Pending', 'Under Review', 'Approved', 'Center Recommended', 'Confirmed', 'Rejected'];

export default function AppointmentRequests() {
  const navigate = useNavigate();
  const {
    doctorAppointments,
    doctorAppointmentsLoading,
    doctorAppointmentsError,
    doctorActionLoading,
    loadDoctorAppointments,
    updateAppointmentStatus,
    confirmAppointment,
    screeningList,
    loadScreeningList,
    recordDonation
  } = useBloodDonor();

  const [searchQuery, setSearchQuery] = useState('');
  const [bloodFilter, setBloodFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('All');

  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionError, setActionError] = useState(null);
  const [donationModalOpen, setDonationModalOpen] = useState(false);
  const [donationNotes, setDonationNotes] = useState('');
  const [unitsDonated, setUnitsDonated] = useState('1 Unit (450 mL)');

  // Load screening queue on mount to evaluate eligibility
  useEffect(() => {
    loadScreeningList({}, 'doctor');
  }, [loadScreeningList]);

  // Compute screening evaluation for selected appointment
  const selectedAppointmentScreening = useMemo(() => {
    if (!selectedAppointment || !screeningList) return null;
    return screeningList.find(
      (s) =>
        (s.appointmentId === selectedAppointment.id || s.appointmentDetails?.id === selectedAppointment.id) &&
        (s.donorId === selectedAppointment.donorId || s.donorDetails?.id === selectedAppointment.donorId)
    ) || null;
  }, [selectedAppointment, screeningList]);

  // Check if clinical screening is finalized and Eligible
  const isScreeningClearedForDonation = useMemo(() => {
    if (!selectedAppointmentScreening) return false;
    return (
      selectedAppointmentScreening.eligibilityStatus === 'Eligible' &&
      Boolean(selectedAppointmentScreening.finalizedAt)
    );
  }, [selectedAppointmentScreening]);

  // Extract unique cities from doctor appointments for filter
  const uniqueCities = useMemo(() => {
    const set = new Set(doctorAppointments.map((a) => a.city).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [doctorAppointments]);

  // Filtered appointment list
  const filteredAppointments = useMemo(() => {
    return doctorAppointments.filter((apt) => {
      // Search
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        apt.id.toLowerCase().includes(q) ||
        (apt.donorName && apt.donorName.toLowerCase().includes(q)) ||
        (apt.area && apt.area.toLowerCase().includes(q)) ||
        (apt.city && apt.city.toLowerCase().includes(q));

      // Blood group
      const matchesBlood = bloodFilter === 'All' || apt.bloodGroup === bloodFilter;

      // Status
      const matchesStatus = statusFilter === 'All' || apt.status === statusFilter;

      // City
      const matchesCity = cityFilter === 'All' || apt.city === cityFilter;

      return matchesSearch && matchesBlood && matchesStatus && matchesCity;
    });
  }, [doctorAppointments, searchQuery, bloodFilter, statusFilter, cityFilter]);

  const handleApprove = async (id) => {
    setActionError(null);
    const result = await updateAppointmentStatus(id, 'Approved');
    if (result.success) {
      if (selectedAppointment && selectedAppointment.id === id) {
        setSelectedAppointment((prev) => ({ ...prev, status: 'Approved' }));
      }
    } else {
      setActionError(result.error);
    }
  };

  const handleMarkUnderReview = async (id) => {
    setActionError(null);
    const result = await updateAppointmentStatus(id, 'Under Review');
    if (result.success) {
      if (selectedAppointment && selectedAppointment.id === id) {
        setSelectedAppointment((prev) => ({ ...prev, status: 'Under Review' }));
      }
    } else {
      setActionError(result.error);
    }
  };

  const handleOpenReject = (apt) => {
    setSelectedAppointment(apt);
    setRejectionReason('');
    setActionError(null);
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectionReason.trim()) {
      setActionError('Please specify a clinical rejection reason.');
      return;
    }
    setActionError(null);
    const result = await updateAppointmentStatus(selectedAppointment.id, 'Rejected', rejectionReason.trim());
    if (result.success) {
      setRejectModalOpen(false);
      setSelectedAppointment(null);
    } else {
      setActionError(result.error);
    }
  };

  const handleGoToRecommend = (id) => {
    setSelectedAppointment(null);
    navigate(`/blood-donor/doctor/dashboard/recommend?id=${id}`);
  };

  const handleConfirmAppointment = async (id) => {
    setActionError(null);
    const result = await confirmAppointment(id, 'doctor');
    if (result && result.success) {
      if (selectedAppointment && selectedAppointment.id === id) {
        setSelectedAppointment((prev) => (prev ? { ...prev, status: 'Confirmed' } : null));
      }
    } else {
      setActionError(result?.error || 'Failed to confirm appointment schedule.');
    }
  };

  const handleOpenCompleteDonation = () => {
    setActionError(null);
    setDonationNotes('');
    setUnitsDonated('1 Unit (450 mL)');
    setDonationModalOpen(true);
  };

  const handleConfirmDonation = async (e) => {
    e.preventDefault();
    if (!selectedAppointment) return;
    setActionError(null);

    const payload = {
      appointmentId: selectedAppointment.id,
      unitsDonated: unitsDonated.trim(),
      notes: donationNotes.trim()
    };

    const result = await recordDonation(payload, 'doctor');
    if (result.success) {
      setDonationModalOpen(false);
      setSelectedAppointment(null);
    } else {
      setActionError(result.error);
    }
  };

  return (
    <div className="doc-requests-page">
      <div className="doc-card">
        <div className="doc-card-header">
          <div>
            <h2 className="doc-card-title">
              <ClipboardList size={22} />
              <span>Donor Appointment Requests</span>
            </h2>
            <div className="doc-card-subtitle">
              Screen donor health submissions, evaluate clinical eligibility, and assign verified regional donation centers.
            </div>
          </div>
          <button
            type="button"
            className="doc-btn doc-btn-secondary"
            onClick={() => loadDoctorAppointments()}
            disabled={doctorAppointmentsLoading}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <RefreshCw size={14} className={doctorAppointmentsLoading ? 'doc-spinner' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        {doctorAppointmentsError && (
          <div style={{ margin: '1rem', padding: '0.85rem 1rem', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 'var(--radius-md)', color: '#991B1B', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
            <AlertCircle size={18} />
            <span>{doctorAppointmentsError}</span>
          </div>
        )}

        {/* Search & Filter Toolbar */}
        <div className="doc-toolbar">
          <div className="doc-search-wrapper">
            <Search size={18} className="doc-search-icon" />
            <input
              type="text"
              className="doc-search-input"
              placeholder="Search by Donor Name, ID, Area or City..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="doc-filter-select"
            value={bloodFilter}
            onChange={(e) => setBloodFilter(e.target.value)}
            aria-label="Filter by Blood Group"
          >
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                Blood: {bg}
              </option>
            ))}
          </select>

          <select
            className="doc-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by Request Status"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                Status: {st}
              </option>
            ))}
          </select>

          <select
            className="doc-filter-select"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filter by City"
          >
            {uniqueCities.map((c) => (
              <option key={c} value={c}>
                City: {c}
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        {doctorAppointmentsLoading && doctorAppointments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#FAF5FF', borderRadius: 'var(--radius-lg)' }}>
            <RefreshCw size={36} color="var(--primary)" className="doc-spinner" style={{ margin: '0 auto 1rem', animation: 'spin 1s linear infinite' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.35rem' }}>
              Loading Appointment Requests...
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-light)', maxWidth: 420, margin: '0 auto' }}>
              Fetching verified donor appointment triage requests from the clinical database.
            </p>
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#FAF5FF', borderRadius: 'var(--radius-lg)' }}>
            <ClipboardList size={36} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.35rem' }}>
              No Matching Appointment Requests
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-light)', maxWidth: 420, margin: '0 auto' }}>
              No requests found matching your filter parameters. Try clearing the search query or adjusting filter values.
            </p>
          </div>
        ) : (
          <div className="doc-table-wrapper">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Donor Details</th>
                  <th>Blood Group</th>
                  <th>Contact</th>
                  <th>Location</th>
                  <th>Preferred Slot</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.map((apt) => (
                  <tr key={apt.id}>
                    <td>
                      <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--primary)' }}>
                        {apt.id}
                      </span>
                    </td>
                    <td>
                      <strong>{apt.donorName || 'Sarah Johnson'}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                        Age: {apt.donorAge || 28} years
                      </div>
                    </td>
                    <td>
                      <span className="doc-blood-chip">{apt.bloodGroup || 'O+'}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem' }}>
                        <Phone size={13} color="#059669" />
                        <span>{apt.contactNumber}</span>
                      </div>
                    </td>
                    <td>
                      <div>{apt.area}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                        {apt.city}
                      </div>
                    </td>
                    <td>
                      <div><strong>{apt.requestedDate}</strong></div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                        {apt.requestedTime}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={apt.status} size="sm" />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="doc-btn doc-btn-secondary"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                        onClick={() => setSelectedAppointment(apt)}
                      >
                        <Eye size={13} />
                        <span>Review</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedAppointment && !rejectModalOpen && (
        <div className="doc-modal-backdrop" onClick={() => setSelectedAppointment(null)}>
          <div className="doc-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="doc-modal-header">
              <h3 className="doc-modal-title">
                <ClipboardList size={20} color="var(--primary)" />
                <span>Clinical Review: {selectedAppointment.id}</span>
              </h3>
              <button
                type="button"
                className="doc-mobile-close"
                style={{ display: 'block' }}
                onClick={() => setSelectedAppointment(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="doc-modal-body">
              {actionError && (
                <div style={{ marginBottom: '1rem', padding: '0.75rem', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 'var(--radius-md)', color: '#991B1B', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <AlertCircle size={16} />
                  <span>{actionError}</span>
                </div>
              )}

              {/* Donor Summary Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem',
                  background: 'var(--bg-surface)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)'
                }}
              >
                <div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    {selectedAppointment.donorName || 'Voluntary Donor'}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>
                    Age: {selectedAppointment.donorAge || 'N/A'} • Phone: {selectedAppointment.contactNumber}
                  </div>
                  {selectedAppointment.donorDetails && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      Gender: {selectedAppointment.donorDetails.gender} • City: {selectedAppointment.donorDetails.city} • Status: {selectedAppointment.donorDetails.availabilityStatus}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="doc-blood-chip" style={{ fontSize: '0.9rem', padding: '0.2rem 0.65rem' }}>
                    {selectedAppointment.bloodGroup || 'O+'}
                  </span>
                  <StatusBadge status={selectedAppointment.status} size="md" />
                </div>
              </div>

              {/* Clinical Eligibility Assessment Section */}
              <div
                style={{
                  padding: '0.85rem 1rem',
                  background: isScreeningClearedForDonation
                    ? '#F0FDF4'
                    : selectedAppointmentScreening?.eligibilityStatus === 'Pending'
                    ? '#EFF6FF'
                    : selectedAppointmentScreening?.eligibilityStatus === 'Temporarily Deferred'
                    ? '#FFFBEB'
                    : '#FEF2F2',
                  border: '1px solid',
                  borderColor: isScreeningClearedForDonation
                    ? '#BBF7D0'
                    : selectedAppointmentScreening?.eligibilityStatus === 'Pending'
                    ? '#BFDBFE'
                    : selectedAppointmentScreening?.eligibilityStatus === 'Temporarily Deferred'
                    ? '#FDE68A'
                    : '#FECACA',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.85rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, color: isScreeningClearedForDonation ? '#166534' : '#1E293B' }}>
                    <ShieldCheck size={16} color={isScreeningClearedForDonation ? '#166534' : 'var(--primary)'} />
                    <span>Clinical Pre-Screening Clearance</span>
                  </div>
                  <span
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      padding: '0.15rem 0.5rem',
                      borderRadius: 999,
                      background: isScreeningClearedForDonation
                        ? '#DCFCE7'
                        : selectedAppointmentScreening?.eligibilityStatus === 'Pending'
                        ? '#DBEAFE'
                        : '#FEE2E2',
                      color: isScreeningClearedForDonation
                        ? '#15803D'
                        : selectedAppointmentScreening?.eligibilityStatus === 'Pending'
                        ? '#1D4ED8'
                        : '#B91C1C'
                    }}
                  >
                    {selectedAppointmentScreening
                      ? selectedAppointmentScreening.eligibilityStatus === 'Pending'
                        ? 'Pending Doctor Sign-off'
                        : selectedAppointmentScreening.eligibilityStatus
                      : 'No Screening Record'}
                  </span>
                </div>
                <div style={{ color: isScreeningClearedForDonation ? '#15803D' : '#4B5563', lineHeight: 1.45 }}>
                  {isScreeningClearedForDonation ? (
                    <span>• Cleared: Attending physician verified pre-donation health declarations and vitals. Ready for phlebotomy collection.</span>
                  ) : selectedAppointmentScreening?.eligibilityStatus === 'Pending' ? (
                    <span>• Donor submitted pre-screening questionnaire; attending physician clinical sign-off is pending.</span>
                  ) : selectedAppointmentScreening?.eligibilityStatus === 'Temporarily Deferred' ? (
                    <span>• Voluntary donation is deferred until {selectedAppointmentScreening.deferralEndDate || 'scheduled interval'}. Collection prohibited.</span>
                  ) : selectedAppointmentScreening?.eligibilityStatus === 'Permanently Ineligible' ? (
                    <span>• Clinically contraindicated. Blood donation cannot be completed.</span>
                  ) : (
                    <span>• Finalized Eligible clinical screening is required before phlebotomy donation can be recorded.</span>
                  )}
                </div>
              </div>

              {/* Request Metadata */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.88rem' }}>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block', marginBottom: 2 }}>Requested Date</span>
                  <strong>{selectedAppointment.requestedDate}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block', marginBottom: 2 }}>Preferred Time</span>
                  <strong>{selectedAppointment.requestedTime}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block', marginBottom: 2 }}>City</span>
                  <strong>{selectedAppointment.city}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block', marginBottom: 2 }}>Preferred Area</span>
                  <strong>{selectedAppointment.area}</strong>
                </div>
              </div>

              {/* Notes */}
              {selectedAppointment.additionalInfo && (
                <div>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-light)', display: 'block', marginBottom: 4 }}>
                    Donor Submission Notes:
                  </span>
                  <div
                    style={{
                      padding: '0.75rem',
                      background: '#FAF5FF',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '0.88rem',
                      borderLeft: '3px solid var(--primary)'
                    }}
                  >
                    {selectedAppointment.additionalInfo}
                  </div>
                </div>
              )}

              {/* Existing Recommendation if present */}
              {selectedAppointment.doctorRecommendation && (
                <div
                  style={{
                    padding: '0.85rem 1rem',
                    background: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.85rem'
                  }}
                >
                  <div style={{ fontWeight: 800, color: '#065F46', marginBottom: 3 }}>
                    Assigned Center: {selectedAppointment.doctorRecommendation.centerName}
                  </div>
                  <div style={{ color: '#047857' }}>
                    {selectedAppointment.doctorRecommendation.address}, {selectedAppointment.doctorRecommendation.city}
                  </div>
                  <div style={{ color: '#047857', marginTop: 3 }}>
                    Slot: {selectedAppointment.doctorRecommendation.appointmentDate} at {selectedAppointment.doctorRecommendation.appointmentTime}
                  </div>
                </div>
              )}

              {/* If Rejected, show reason */}
              {selectedAppointment.status === 'Rejected' && selectedAppointment.rejectionReason && (
                <div
                  style={{
                    padding: '0.85rem 1rem',
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.85rem',
                    color: '#991B1B'
                  }}
                >
                  <strong>Clinical Rejection Reason:</strong> {selectedAppointment.rejectionReason}
                </div>
              )}
            </div>

            <div className="doc-modal-footer">
              <button
                type="button"
                className="doc-btn doc-btn-secondary"
                onClick={() => setSelectedAppointment(null)}
                disabled={doctorActionLoading}
              >
                Close
              </button>

              {selectedAppointment.status === 'Pending' && (
                <button
                  type="button"
                  className="doc-btn doc-btn-secondary"
                  onClick={() => handleMarkUnderReview(selectedAppointment.id)}
                  disabled={doctorActionLoading}
                >
                  {doctorActionLoading ? 'Updating...' : 'Mark Under Review'}
                </button>
              )}

              {selectedAppointment.status !== 'Rejected' && selectedAppointment.status !== 'Completed' && (
                <button
                  type="button"
                  className="doc-btn doc-btn-danger"
                  onClick={() => handleOpenReject(selectedAppointment)}
                  disabled={doctorActionLoading}
                >
                  <XCircle size={15} />
                  <span>Reject</span>
                </button>
              )}

              {selectedAppointment.status !== 'Approved' && selectedAppointment.status !== 'Rejected' && (
                <button
                  type="button"
                  className="doc-btn doc-btn-primary"
                  onClick={() => handleApprove(selectedAppointment.id)}
                  disabled={doctorActionLoading}
                >
                  <CheckCircle2 size={15} />
                  <span>{doctorActionLoading ? 'Processing...' : 'Approve Request'}</span>
                </button>
              )}

              <button
                type="button"
                className="doc-btn doc-btn-primary"
                style={{ background: 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)' }}
                onClick={() => handleGoToRecommend(selectedAppointment.id)}
                disabled={doctorActionLoading}
              >
                <Building2 size={15} />
                <span>Recommend Center</span>
              </button>

              {/* Confirm Appointment Action: Available strictly when status is 'Center Recommended' */}
              {selectedAppointment.status === 'Center Recommended' && (
                <button
                  type="button"
                  className="doc-btn doc-btn-primary"
                  style={{ background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)' }}
                  onClick={() => handleConfirmAppointment(selectedAppointment.id)}
                  disabled={doctorActionLoading}
                  title="Confirm donor attendance schedule at recommended center"
                >
                  <CheckCircle2 size={15} />
                  <span>{doctorActionLoading ? 'Confirming...' : 'Confirm Appointment'}</span>
                </button>
              )}

              {/* Log Completed Donation Action: Guarded by Confirmed status & Finalized Eligible Screening */}
              {selectedAppointment.status === 'Confirmed' && (
                <button
                  type="button"
                  className="doc-btn doc-btn-primary"
                  style={{
                    background: isScreeningClearedForDonation
                      ? 'linear-gradient(135deg, #059669 0%, #047857 100%)'
                      : '#9CA3AF',
                    cursor: isScreeningClearedForDonation ? 'pointer' : 'not-allowed'
                  }}
                  onClick={handleOpenCompleteDonation}
                  disabled={doctorActionLoading || !isScreeningClearedForDonation}
                  title={
                    isScreeningClearedForDonation
                      ? 'Log completed blood collection'
                      : 'Requires finalized Eligible screening before donation can be recorded.'
                  }
                >
                  <Heart size={15} />
                  <span>Log Completed Donation</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Clinical Rejection Reason Modal */}
      {rejectModalOpen && selectedAppointment && (
        <div className="doc-modal-backdrop" onClick={() => setRejectModalOpen(false)}>
          <div className="doc-modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="doc-modal-header">
              <h3 className="doc-modal-title" style={{ color: '#DC2626' }}>
                <XCircle size={20} />
                <span>Clinical Rejection Protocol</span>
              </h3>
              <button
                type="button"
                className="doc-mobile-close"
                style={{ display: 'block' }}
                onClick={() => setRejectModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="doc-modal-body">
              {actionError && (
                <div style={{ marginBottom: '0.75rem', padding: '0.75rem', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 'var(--radius-md)', color: '#991B1B', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <AlertCircle size={16} />
                  <span>{actionError}</span>
                </div>
              )}
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                Please specify a clinical explanation for rejecting request{' '}
                <strong style={{ fontFamily: 'monospace' }}>{selectedAppointment.id}</strong> (e.g. interval conflict, reported recent travel/medication, or clinic capacity).
              </p>
              <textarea
                rows={3}
                className="bdd-textarea"
                placeholder="Enter clinical rejection rationale..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                disabled={doctorActionLoading}
              />
            </div>
            <div className="doc-modal-footer">
              <button
                type="button"
                className="doc-btn doc-btn-secondary"
                onClick={() => setRejectModalOpen(false)}
                disabled={doctorActionLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="doc-btn doc-btn-danger"
                onClick={handleConfirmReject}
                disabled={doctorActionLoading}
              >
                {doctorActionLoading ? 'Rejecting...' : 'Confirm Clinical Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Log Completed Donation Modal */}
      {donationModalOpen && selectedAppointment && (
        <div className="doc-modal-backdrop" onClick={() => setDonationModalOpen(false)}>
          <div className="doc-modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="doc-modal-header">
              <h3 className="doc-modal-title" style={{ color: '#059669' }}>
                <Heart size={20} />
                <span>Log Completed Donation Record</span>
              </h3>
              <button
                type="button"
                className="doc-mobile-close"
                style={{ display: 'block' }}
                onClick={() => setDonationModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleConfirmDonation}>
              <div className="doc-modal-body">
                {actionError && (
                  <div style={{ marginBottom: '0.75rem', padding: '0.75rem', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 'var(--radius-md)', color: '#991B1B', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <AlertCircle size={16} />
                    <span>{actionError}</span>
                  </div>
                )}

                <div
                  style={{
                    padding: '0.75rem 1rem',
                    background: '#F0FDF4',
                    border: '1px solid #BBF7D0',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.85rem',
                    marginBottom: '1rem',
                    color: '#166534'
                  }}
                >
                  <div>Donor: <strong>{selectedAppointment.donorName}</strong> ({selectedAppointment.bloodGroup})</div>
                  <div>Appointment: <strong>{selectedAppointment.id}</strong></div>
                  <div>Center: <strong>{selectedAppointment.doctorRecommendation?.centerName || 'Assigned Center'}</strong></div>
                </div>

                <div className="bdd-form-group">
                  <label className="bdd-form-label" htmlFor="unitsDonatedField">
                    Units Collected <span className="required">*</span>
                  </label>
                  <input
                    id="unitsDonatedField"
                    type="text"
                    className="bdd-input"
                    value={unitsDonated}
                    onChange={(e) => setUnitsDonated(e.target.value)}
                    placeholder="e.g. 1 Unit (450 mL)"
                    disabled={doctorActionLoading}
                    required
                  />
                </div>

                <div className="bdd-form-group">
                  <label className="bdd-form-label" htmlFor="donationNotesField">
                    Attending Physician Phlebotomy Notes (Optional)
                  </label>
                  <textarea
                    id="donationNotesField"
                    rows={2}
                    className="bdd-textarea"
                    value={donationNotes}
                    onChange={(e) => setDonationNotes(e.target.value)}
                    placeholder="Clinical notes on venipuncture, donor tolerance, or storage..."
                    disabled={doctorActionLoading}
                  />
                </div>
              </div>

              <div className="doc-modal-footer">
                <button
                  type="button"
                  className="doc-btn doc-btn-secondary"
                  onClick={() => setDonationModalOpen(false)}
                  disabled={doctorActionLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="doc-btn doc-btn-primary"
                  style={{ background: 'linear-gradient(135deg, #059669 0%, #047857 100%)' }}
                  disabled={doctorActionLoading}
                >
                  {doctorActionLoading ? 'Saving...' : 'Confirm & Log Donation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
