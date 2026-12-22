import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  MapPin,
  Calendar,
  Clock,
  Phone,
  ShieldCheck,
  ClipboardList,
  ArrowRight
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import './DoctorPages.css';

export default function RecommendCenter() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    doctorAppointments,
    verifiedCenters,
    recommendCenter,
    doctorActionLoading,
    loadDonationCenters,
    donationCentersLoading,
    donationCentersError
  } = useBloodDonor();

  // Load verified centers on mount
  useEffect(() => {
    loadDonationCenters({ verificationStatus: 'Verified' }, 'doctor');
  }, [loadDonationCenters]);

  // Check if an appointment was preselected from URL query param
  const queryParams = new URLSearchParams(location.search);
  const preselectedId = queryParams.get('id');

  const eligibleAppointments = doctorAppointments.filter(
    (a) => a.status !== 'Rejected' && a.status !== 'Cancelled' && a.status !== 'Completed'
  );

  const [selectedAppointmentId, setSelectedAppointmentId] = useState(
    preselectedId || (eligibleAppointments[0]?.id || '')
  );

  useEffect(() => {
    if (!selectedAppointmentId && eligibleAppointments.length > 0) {
      setSelectedAppointmentId(preselectedId || eligibleAppointments[0].id);
    }
  }, [selectedAppointmentId, eligibleAppointments, preselectedId]);

  const currentAppointment = doctorAppointments.find((a) => a.id === selectedAppointmentId);

  const [selectedCenterId, setSelectedCenterId] = useState(verifiedCenters[0]?.id || '');

  // Keep selectedCenterId synchronized with loaded verifiedCenters
  useEffect(() => {
    if ((!selectedCenterId || !verifiedCenters.some((c) => c.id === selectedCenterId)) && verifiedCenters.length > 0) {
      setSelectedCenterId(verifiedCenters[0].id);
    }
  }, [selectedCenterId, verifiedCenters]);
  const [appointmentDate, setAppointmentDate] = useState(
    currentAppointment?.requestedDate || new Date().toISOString().split('T')[0]
  );
  const [appointmentTime, setAppointmentTime] = useState(
    currentAppointment?.requestedTime || '10:00 AM'
  );
  const [doctorNotes, setDoctorNotes] = useState(
    'Donor registration and baseline reviewed by attending physician. Recommended regional transfusion center with active donor slots.'
  );

  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    if (currentAppointment) {
      setAppointmentDate(currentAppointment.requestedDate);
      setAppointmentTime(currentAppointment.requestedTime);
    }
  }, [currentAppointment]);

  const selectedCenter = verifiedCenters.find((c) => c.id === selectedCenterId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAppointmentId || !selectedCenter) return;
    setErrorMessage(null);

    const result = await recommendCenter(selectedAppointmentId, {
      centerId: selectedCenter.id,
      centerName: selectedCenter.name,
      address: selectedCenter.address,
      city: selectedCenter.city,
      contactNumber: selectedCenter.contactNumber,
      appointmentDate,
      appointmentTime,
      doctorNotes
    });

    if (result.success) {
      setSubmittedSuccess(true);
    } else {
      setErrorMessage(result.error);
    }
  };

  return (
    <div className="doc-recommend-page">
      <div className="doc-card">
        <div className="doc-card-header">
          <div>
            <h2 className="doc-card-title">
              <Building2 size={22} />
              <span>Recommend Verified Blood Donation Center</span>
            </h2>
            <div className="doc-card-subtitle">
              Map screened donor requests to verified clinical blood banks with active collection capacity.
            </div>
          </div>
        </div>

        {/* Verification Policy */}
        <div className="doc-notice-box">
          <ShieldCheck size={22} />
          <div>
            <strong>Verified Centers Roster Requirement</strong>
            <span>
              Physicians can only assign centers that are officially verified and managed.
              Do not assign uncertified facilities or arbitrary addresses.
            </span>
          </div>
        </div>

        {(errorMessage || donationCentersError) && (
          <div style={{ margin: '1rem 0', padding: '0.85rem 1rem', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 'var(--radius-md)', color: '#991B1B', fontSize: '0.9rem' }}>
            {errorMessage || donationCentersError}
          </div>
        )}

        {submittedSuccess ? (
          <div style={{ textAlign: 'center', padding: '3rem 1.5rem', background: '#FAF5FF', borderRadius: 'var(--radius-lg)' }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: '#ECFDF5',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.25rem'
              }}
            >
              <CheckCircle2 size={36} />
            </div>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '0.5rem' }}>
              Center Recommendation Assigned Successfully!
            </h3>
            <p style={{ color: 'var(--text-muted)', maxWidth: 520, margin: '0 auto 1.5rem', fontSize: '0.95rem' }}>
              Appointment <strong>{selectedAppointmentId}</strong> has been assigned to{' '}
              <strong>{selectedCenter?.name}</strong>. The recommendation will appear on the donor's dashboard immediately.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
              <button
                type="button"
                className="doc-btn doc-btn-primary"
                onClick={() => setSubmittedSuccess(false)}
              >
                Recommend for Another Request
              </button>
              <button
                type="button"
                className="doc-btn doc-btn-secondary"
                onClick={() => navigate('/blood-donor/doctor/dashboard/requests')}
              >
                Return to Requests List
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="bdd-form-grid">
              {/* Select Appointment Request */}
              <div className="bdd-form-group full-width">
                <label className="bdd-form-label" htmlFor="appointment-select">
                  Select Donor Appointment Request <span className="required">*</span>
                </label>
                <select
                  id="appointment-select"
                  className="bdd-select"
                  value={selectedAppointmentId}
                  onChange={(e) => setSelectedAppointmentId(e.target.value)}
                  required
                >
                  {eligibleAppointments.map((apt) => (
                    <option key={apt.id} value={apt.id}>
                      {apt.id} — {apt.donorName || 'Donor'} ({apt.bloodGroup || 'O+'}) • {apt.area}, {apt.city} [{apt.status}]
                    </option>
                  ))}
                </select>
              </div>

              {/* Donor Summary Info Card */}
              {currentAppointment && (
                <div
                  className="full-width"
                  style={{
                    padding: '1rem 1.25rem',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.88rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '1rem'
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--text-light)', display: 'block' }}>Donor Information</span>
                    <strong>{currentAppointment.donorName || 'Voluntary Donor'}</strong> (Age {currentAppointment.donorAge || 28})
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-light)', display: 'block' }}>Blood Group</span>
                    <span className="doc-blood-chip">{currentAppointment.bloodGroup || 'O+'}</span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-light)', display: 'block' }}>Preferred Location</span>
                    <strong>{currentAppointment.area}, {currentAppointment.city}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-light)', display: 'block' }}>Donor Contact</span>
                    <strong>{currentAppointment.contactNumber}</strong>
                  </div>
                </div>
              )}

              {/* Select Verified Center */}
              <div className="bdd-form-group full-width">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <label className="bdd-form-label" htmlFor="center-select" style={{ margin: 0 }}>
                    Select Verified Blood Transfusion Center <span className="required">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => loadDonationCenters({ verificationStatus: 'Verified' }, 'doctor')}
                    disabled={donationCentersLoading}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      fontWeight: 600
                    }}
                  >
                    {donationCentersLoading ? 'Refreshing...' : '↻ Refresh Centers'}
                  </button>
                </div>
                {verifiedCenters.length === 0 ? (
                  <div style={{ padding: '0.85rem 1rem', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 'var(--radius-md)', color: '#92400E', fontSize: '0.88rem' }}>
                    {donationCentersLoading
                      ? 'Loading verified donation centers from backend roster...'
                      : 'No verified donation centers currently available. Centers must be registered and verified by an Administrator before they can be recommended.'}
                  </div>
                ) : (
                  <select
                    id="center-select"
                    className="bdd-select"
                    value={selectedCenterId}
                    onChange={(e) => setSelectedCenterId(e.target.value)}
                    required
                  >
                    {verifiedCenters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} — {c.address}, {c.city} ({c.operatingHours})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Selected Center Preview Card */}
              {selectedCenter && (
                <div
                  className="full-width"
                  style={{
                    padding: '1rem',
                    background: '#FAF5FF',
                    border: '1.5px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.86rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: 'var(--primary)', marginBottom: 4 }}>
                    <ShieldCheck size={16} color="#059669" />
                    <span>Verified Center Profile</span>
                  </div>
                  <div style={{ color: 'var(--text-main)', fontWeight: 700, fontSize: '0.95rem' }}>
                    {selectedCenter.name}
                  </div>
                  <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                    {selectedCenter.address}, {selectedCenter.city} • Contact: {selectedCenter.contactNumber}
                  </div>
                  <div style={{ color: 'var(--text-light)', fontSize: '0.8rem', marginTop: 2 }}>
                    Operating Hours: {selectedCenter.operatingHours}
                  </div>
                </div>
              )}

              {/* Confirmed Date */}
              <div className="bdd-form-group">
                <label className="bdd-form-label" htmlFor="appointmentDate">
                  Confirmed Appointment Date <span className="required">*</span>
                </label>
                <input
                  id="appointmentDate"
                  type="date"
                  className="bdd-input"
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  required
                >
                </input>
              </div>

              {/* Confirmed Time */}
              <div className="bdd-form-group">
                <label className="bdd-form-label" htmlFor="appointmentTime">
                  Confirmed Time Slot <span className="required">*</span>
                </label>
                <input
                  id="appointmentTime"
                  type="text"
                  className="bdd-input"
                  placeholder="e.g. 10:00 AM - 11:00 AM"
                  value={appointmentTime}
                  onChange={(e) => setAppointmentTime(e.target.value)}
                  required
                />
              </div>

              {/* Doctor Clinical Notes */}
              <div className="bdd-form-group full-width">
                <label className="bdd-form-label" htmlFor="doctorNotes">
                  Physician Recommendation Notes & Donor Preparation Instructions
                </label>
                <textarea
                  id="doctorNotes"
                  rows={3}
                  className="bdd-textarea"
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  placeholder="Specific preparation recommendations or clinical instructions for center staff..."
                />
              </div>
            </div>

            <div className="bdd-form-actions">
              <button
                type="submit"
                className="doc-btn doc-btn-primary"
                disabled={doctorActionLoading || !selectedAppointmentId || !selectedCenter || verifiedCenters.length === 0}
              >
                <Building2 size={18} />
                <span>{doctorActionLoading ? 'Assigning Center...' : 'Confirm & Assign Center Recommendation'}</span>
              </button>
              <button
                type="button"
                className="doc-btn doc-btn-secondary"
                onClick={() => navigate('/blood-donor/doctor/dashboard/requests')}
                disabled={doctorActionLoading}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
