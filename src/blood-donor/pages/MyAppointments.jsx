import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck2,
  CalendarPlus,
  Eye,
  Ban,
  Building2,
  MapPin,
  Clock,
  Phone,
  FileText,
  User,
  X,
  ShieldCheck,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useBloodDonor } from '../context/BloodDonorContext';
import StatusBadge from '../components/StatusBadge';
import './DonorPages.css';

export default function MyAppointments() {
  const {
    appointments,
    appointmentsLoading,
    appointmentsError,
    cancelAppointment,
    cancellingAppointment,
    myLatestScreening,
    appointmentScreeningHistory,
    appointmentScreeningLoading,
    loadAppointmentScreeningHistory
  } = useBloodDonor();

  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState('');

  // When modal opens for an appointment, load its specific screening history
  useEffect(() => {
    if (selectedAppointment && selectedAppointment.id) {
      loadAppointmentScreeningHistory(selectedAppointment.id);
    }
  }, [selectedAppointment, loadAppointmentScreeningHistory]);

  // Filtered appointment list
  const filteredAppointments = useMemo(() => {
    if (activeFilter === 'All') return appointments;
    if (activeFilter === 'Pending') {
      return appointments.filter(
        (a) => a.status === 'Pending' || a.status === 'Under Review'
      );
    }
    if (activeFilter === 'Approved') {
      return appointments.filter(
        (a) =>
          a.status === 'Approved' ||
          a.status === 'Center Recommended' ||
          a.status === 'Confirmed'
      );
    }
    if (activeFilter === 'Completed') {
      return appointments.filter((a) => a.status === 'Completed');
    }
    if (activeFilter === 'Cancelled') {
      return appointments.filter((a) => a.status === 'Cancelled' || a.status === 'Rejected');
    }
    return appointments;
  }, [appointments, activeFilter]);

  const handleConfirmCancel = async (id) => {
    setCancelError('');
    const result = await cancelAppointment(id);
    if (result && result.success) {
      setCancellingId(null);
      if (selectedAppointment && selectedAppointment.id === id) {
        setSelectedAppointment(null);
      }
    } else if (result && result.error) {
      setCancelError(result.error);
    }
  };

  if (appointmentsLoading && appointments.length === 0) {
    return (
      <div className="bdd-appointments-page">
        <div className="bdd-card" style={{ padding: '3.5rem 2rem', textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-block',
              width: 36,
              height: 36,
              border: '3px solid #E9D5FF',
              borderTopColor: '#7C3AED',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite'
            }}
          />
          <p style={{ marginTop: '1rem', color: '#6B7280', fontSize: '0.95rem' }}>
            Loading your blood donation appointments...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bdd-appointments-page">
      <div className="bdd-card">
        <div className="bdd-card-header">
          <div>
            <h2 className="bdd-card-title">
              <CalendarCheck2 size={22} />
              <span>My Blood Donation Appointments</span>
            </h2>
            <div className="bdd-card-subtitle">
              Monitor the review progress, physician recommendations, and scheduled dates for your donation requests.
            </div>
          </div>
          <Link to="/blood-donor/dashboard/book" className="bdd-btn bdd-btn-primary">
            <CalendarPlus size={16} />
            <span>Book New Slot</span>
          </Link>
        </div>

        {/* Fetch Error Notice */}
        {appointmentsError && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.75rem',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: '8px',
              padding: '0.85rem 1rem',
              margin: '0 1.5rem 1rem',
              color: '#991B1B',
              fontSize: '0.9rem'
            }}
          >
            <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
            <div>
              <strong>Error loading appointments:</strong>
              <div>{appointmentsError}</div>
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="bdd-filter-bar">
          {['All', 'Pending', 'Approved', 'Completed', 'Cancelled'].map((tab) => (
            <button
              type="button"
              key={tab}
              className={`bdd-filter-btn ${activeFilter === tab ? 'active' : ''}`}
              onClick={() => setActiveFilter(tab)}
            >
              {tab === 'All' ? `All (${appointments.length})` : tab}
            </button>
          ))}
        </div>

        {/* Appointments List */}
        {filteredAppointments.length === 0 ? (
          <div className="bdd-empty-state">
            <div className="bdd-empty-icon red">
              <CalendarCheck2 size={28} />
            </div>
            <div className="bdd-empty-title">
              {activeFilter === 'All'
                ? 'No appointment requests yet'
                : `No ${activeFilter.toLowerCase()} appointments found`}
            </div>
            <p className="bdd-empty-desc">
              {activeFilter === 'All'
                ? 'Book your first voluntary donation appointment slot today to begin the medical review process.'
                : 'There are currently no records matching this filter criteria.'}
            </p>
            {activeFilter === 'All' && (
              <Link to="/blood-donor/dashboard/book" className="bdd-btn bdd-btn-primary">
                <CalendarPlus size={16} />
                <span>Book Appointment Now</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="bdd-table-wrapper">
            <table className="bdd-table">
              <thead>
                <tr>
                  <th>Appointment ID</th>
                  <th>Requested Slot</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Doctor's Recommendation</th>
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
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'flex-start' }}>
                        <StatusBadge status={apt.status} size="sm" />
                        {myLatestScreening &&
                          (myLatestScreening.appointmentId === apt.id ||
                            myLatestScreening.appointmentDetails?.id === apt.id) && (
                            <span
                              style={{
                                fontSize: '0.72rem',
                                padding: '0.15rem 0.45rem',
                                borderRadius: 4,
                                fontWeight: 700,
                                background:
                                  myLatestScreening.eligibilityStatus === 'Eligible'
                                    ? '#ECFDF5'
                                    : myLatestScreening.eligibilityStatus === 'Temporarily Deferred'
                                    ? '#FFFBEB'
                                    : myLatestScreening.eligibilityStatus === 'Permanently Ineligible'
                                    ? '#FEF2F2'
                                    : '#EFF6FF',
                                color:
                                  myLatestScreening.eligibilityStatus === 'Eligible'
                                    ? '#059669'
                                    : myLatestScreening.eligibilityStatus === 'Temporarily Deferred'
                                    ? '#D97706'
                                    : myLatestScreening.eligibilityStatus === 'Permanently Ineligible'
                                    ? '#DC2626'
                                    : '#2563EB'
                              }}
                            >
                              Screening: {myLatestScreening.eligibilityStatus}
                            </span>
                          )}
                      </div>
                    </td>
                    <td>
                      {apt.doctorRecommendation ? (
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Building2 size={14} color="#DC2626" />
                            <span>{apt.doctorRecommendation.centerName}</span>
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                            {apt.doctorRecommendation.appointmentDate} • {apt.doctorRecommendation.appointmentTime}
                          </div>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-light)', fontStyle: 'italic' }}>
                          Pending physician review
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <button
                          type="button"
                          className="bdd-btn bdd-btn-secondary"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                          onClick={() => setSelectedAppointment(apt)}
                          title="View appointment details"
                        >
                          <Eye size={14} />
                          <span>Details</span>
                        </button>
                        {apt.status !== 'Cancelled' &&
                          apt.status !== 'Rejected' &&
                          apt.status !== 'Completed' && (
                            <Link
                              to={`/blood-donor/dashboard/screening?appointmentId=${apt.id}`}
                              className="bdd-btn bdd-btn-secondary"
                              style={{
                                padding: '0.35rem 0.65rem',
                                fontSize: '0.8rem',
                                color: 'var(--primary)',
                                borderColor: '#DDD6FE'
                              }}
                              title="Pre-donation medical screening questionnaire"
                            >
                              <ShieldCheck size={14} />
                              <span>Screening</span>
                            </Link>
                          )}
                        {(apt.status === 'Pending' || apt.status === 'Under Review') && (
                          <button
                            type="button"
                            className="bdd-btn bdd-btn-secondary"
                            style={{
                              padding: '0.35rem 0.65rem',
                              fontSize: '0.8rem',
                              color: '#DC2626',
                              borderColor: '#FECACA'
                            }}
                            onClick={() => setCancellingId(apt.id)}
                            title="Cancel appointment"
                          >
                            <Ban size={14} />
                            <span>Cancel</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedAppointment && (
        <div className="bdd-modal-backdrop" onClick={() => setSelectedAppointment(null)}>
          <div className="bdd-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="bdd-modal-header">
              <h3 className="bdd-modal-title">
                <CalendarCheck2 size={20} color="#DC2626" />
                <span>Appointment Details: {selectedAppointment.id}</span>
              </h3>
              <button
                type="button"
                className="bdd-mobile-close"
                style={{ display: 'block' }}
                onClick={() => setSelectedAppointment(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="bdd-modal-body">
              {/* Status Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.85rem 1rem',
                  background: 'var(--bg-surface)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>Current Status</div>
                  <div style={{ marginTop: '0.25rem' }}>
                    <StatusBadge status={selectedAppointment.status} size="md" />
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>Submitted On</div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                    {new Date(selectedAppointment.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>

              {/* Slot Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginBottom: 2 }}>
                    Requested Date
                  </div>
                  <strong style={{ fontSize: '0.95rem' }}>{selectedAppointment.requestedDate}</strong>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginBottom: 2 }}>
                    Preferred Time Slot
                  </div>
                  <strong style={{ fontSize: '0.95rem' }}>{selectedAppointment.requestedTime}</strong>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginBottom: 2 }}>
                    City & Area
                  </div>
                  <strong style={{ fontSize: '0.95rem' }}>
                    {selectedAppointment.area}, {selectedAppointment.city}
                  </strong>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginBottom: 2 }}>
                    Contact Phone
                  </div>
                  <strong style={{ fontSize: '0.95rem' }}>{selectedAppointment.contactNumber}</strong>
                </div>
              </div>

              {/* Notes */}
              {selectedAppointment.additionalInfo && (
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginBottom: 4 }}>
                    Donor Notes
                  </div>
                  <div
                    style={{
                      padding: '0.65rem 0.85rem',
                      background: 'var(--bg-surface)',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '0.88rem'
                    }}
                  >
                    {selectedAppointment.additionalInfo}
                  </div>
                </div>
              )}

              {/* Pre-Donation Medical Screening Card */}
              {(() => {
                // Check if appointment-specific screening history has assessments for this appointment
                const specificAssessment =
                  appointmentScreeningHistory &&
                  appointmentScreeningHistory.length > 0 &&
                  (appointmentScreeningHistory[0].appointmentId === selectedAppointment.id ||
                    appointmentScreeningHistory[0].appointmentDetails?.id === selectedAppointment.id)
                    ? appointmentScreeningHistory[0]
                    : null;

                const modalScreening =
                  specificAssessment ||
                  (myLatestScreening &&
                  (myLatestScreening.appointmentId === selectedAppointment.id ||
                    myLatestScreening.appointmentDetails?.id === selectedAppointment.id)
                    ? myLatestScreening
                    : null);

                return (
                  <div
                    style={{
                      padding: '0.85rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-light)',
                      background: 'var(--bg-surface)'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '0.35rem'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          fontWeight: 700,
                          fontSize: '0.88rem',
                          color: 'var(--text-main)'
                        }}
                      >
                        <ShieldCheck size={16} color="var(--primary)" />
                        <span>Pre-Donation Medical Screening</span>
                      </div>
                      {appointmentScreeningLoading ? (
                        <span style={{ fontSize: '0.74rem', color: '#6B7280' }}>
                          Loading status...
                        </span>
                      ) : modalScreening ? (
                        <span
                          style={{
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            padding: '0.15rem 0.55rem',
                            borderRadius: 999,
                            background:
                              modalScreening.eligibilityStatus === 'Eligible'
                                ? '#ECFDF5'
                                : modalScreening.eligibilityStatus === 'Temporarily Deferred'
                                ? '#FFFBEB'
                                : modalScreening.eligibilityStatus === 'Permanently Ineligible'
                                ? '#FEF2F2'
                                : '#EFF6FF',
                            color:
                              modalScreening.eligibilityStatus === 'Eligible'
                                ? '#059669'
                                : modalScreening.eligibilityStatus === 'Temporarily Deferred'
                                ? '#D97706'
                                : modalScreening.eligibilityStatus === 'Permanently Ineligible'
                                ? '#DC2626'
                                : '#2563EB'
                          }}
                        >
                          {modalScreening.eligibilityStatus === 'Pending'
                            ? 'Pending Doctor Review'
                            : modalScreening.eligibilityStatus}
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>
                          Not Submitted
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                      {modalScreening ? (
                        modalScreening.eligibilityStatus === 'Pending' ? (
                          'Your pre-donation questionnaire has been received and is waiting for attending doctor evaluation.'
                        ) : modalScreening.eligibilityStatus === 'Eligible' ? (
                          'Physician review completed: You are clinically cleared and eligible for voluntary blood donation.'
                        ) : modalScreening.eligibilityStatus === 'Temporarily Deferred' ? (
                          `Physician review completed: Voluntary donation is temporarily deferred${
                            modalScreening.deferralEndDate
                              ? ` until ${new Date(modalScreening.deferralEndDate).toLocaleDateString()}`
                              : ''
                          }.`
                        ) : (
                          'Physician review completed: Voluntary blood donation is medically contraindicated at this time.'
                        )
                      ) : selectedAppointment.status !== 'Cancelled' &&
                        selectedAppointment.status !== 'Rejected' &&
                        selectedAppointment.status !== 'Completed' ? (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.35rem' }}>
                          <span>A pre-donation questionnaire is required prior to clinical blood collection.</span>
                          <Link
                            to={`/blood-donor/dashboard/screening?appointmentId=${selectedAppointment.id}`}
                            className="bdd-btn bdd-btn-primary"
                            style={{ padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
                            onClick={() => setSelectedAppointment(null)}
                          >
                            Complete Screening
                          </Link>
                        </div>
                      ) : (
                        <span>No screening questionnaire submitted for this appointment.</span>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Doctor Recommendation Block */}
              {selectedAppointment.doctorRecommendation ? (
                <div
                  style={{
                    padding: '1.25rem',
                    background: '#FAF5FF',
                    border: '1.5px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontWeight: 800,
                      color: 'var(--primary)',
                      marginBottom: '0.75rem'
                    }}
                  >
                    <Building2 size={18} />
                    <span>Doctor-Recommended Donation Center</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.88rem' }}>
                    <div>
                      <strong style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>
                        {selectedAppointment.doctorRecommendation.centerName}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
                      <MapPin size={15} color="#DC2626" />
                      <span>
                        {selectedAppointment.doctorRecommendation.address},{' '}
                        {selectedAppointment.doctorRecommendation.city}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
                      <Phone size={15} color="#059669" />
                      <span>{selectedAppointment.doctorRecommendation.contactNumber}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
                      <Clock size={15} color="var(--primary)" />
                      <span>
                        Confirmed Time: {selectedAppointment.doctorRecommendation.appointmentDate} at{' '}
                        {selectedAppointment.doctorRecommendation.appointmentTime}
                      </span>
                    </div>

                    {selectedAppointment.doctorRecommendation.doctorNotes && (
                      <div
                        style={{
                          marginTop: '0.5rem',
                          padding: '0.5rem 0.75rem',
                          background: '#FFFFFF',
                          borderLeft: '3px solid var(--primary)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.82rem',
                          fontStyle: 'italic'
                        }}
                      >
                        Doctor's Note: {selectedAppointment.doctorRecommendation.doctorNotes}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bdd-notice-box" style={{ margin: 0 }}>
                  <ShieldCheck size={20} />
                  <div>
                    <strong>Doctor Review Pending</strong>
                    <span>
                      An attending physician will review your requested time slot, inspect clinic
                      capacity, and assign an authorized verified donation center.
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="bdd-modal-footer">
              <button
                type="button"
                className="bdd-btn bdd-btn-secondary"
                onClick={() => setSelectedAppointment(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Confirmation Modal */}
      {cancellingId && (
        <div className="bdd-modal-backdrop" onClick={() => setCancellingId(null)}>
          <div className="bdd-modal-card" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="bdd-modal-header">
              <h3 className="bdd-modal-title" style={{ color: '#DC2626' }}>
                <Ban size={20} />
                <span>Cancel Appointment?</span>
              </h3>
              <button
                type="button"
                className="bdd-mobile-close"
                style={{ display: 'block' }}
                onClick={() => setCancellingId(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="bdd-modal-body">
              {cancelError && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.5rem',
                    background: '#FEF2F2',
                    border: '1px solid #FCA5A5',
                    borderRadius: '6px',
                    padding: '0.65rem 0.85rem',
                    marginBottom: '1rem',
                    color: '#991B1B',
                    fontSize: '0.85rem'
                  }}
                >
                  <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
                  <div>{cancelError}</div>
                </div>
              )}
              <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                Are you sure you want to cancel appointment{' '}
                <strong style={{ color: 'var(--text-main)', fontFamily: 'monospace' }}>
                  {cancellingId}
                </strong>
                ? This action will mark your slot as cancelled. You can book another appointment anytime.
              </p>
            </div>
            <div className="bdd-modal-footer">
              <button
                type="button"
                className="bdd-btn bdd-btn-secondary"
                disabled={cancellingAppointment}
                onClick={() => setCancellingId(null)}
              >
                Keep Appointment
              </button>
              <button
                type="button"
                className="bdd-btn bdd-btn-primary"
                disabled={cancellingAppointment}
                onClick={() => handleConfirmCancel(cancellingId)}
              >
                {cancellingAppointment ? (
                  <>
                    <div
                      style={{
                        display: 'inline-block',
                        width: 14,
                        height: 14,
                        border: '2px solid #FFFFFF',
                        borderTopColor: 'transparent',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite',
                        marginRight: '0.4rem'
                      }}
                    />
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Confirm Cancellation</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
