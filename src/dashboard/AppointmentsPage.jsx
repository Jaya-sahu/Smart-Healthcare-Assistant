import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Plus,
  Trash2,
  ShieldAlert,
  CalendarCheck,
  History,
  Activity,
  Edit3,
  RefreshCw,
  AlertCircle,
  X
} from 'lucide-react';
import { useDashboard } from './DashboardContext';

export default function AppointmentsPage() {
  const {
    profile,
    appointments,
    appointmentsLoading,
    appointmentsError,
    fetchAppointments,
    pastAppointments,
    doctors,
    doctorsLoading,
    doctorsError,
    fetchDoctors,
    addAppointment,
    updateAppointment,
    cancelAppointment,
    showToast
  } = useDashboard();

  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' | 'past' | 'book'

  // Booking Form State
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [appointmentType, setAppointmentType] = useState('In-Person');
  const [appointmentDate, setAppointmentDate] = useState('2026-10-28');
  const [appointmentTime, setAppointmentTime] = useState('10:15 AM');
  const [visitReason, setVisitReason] = useState('');
  const [acknowledgedDemo, setAcknowledgedDemo] = useState(true);
  const [isBooking, setIsBooking] = useState(false);

  // Reschedule / Edit Modal State
  const [editingAppt, setEditingAppt] = useState(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Cancellation Confirmation Modal State
  const [cancellingAppt, setCancellingAppt] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  // Extract distinct departments from loaded dynamic doctors
  const availableDepartments = Array.from(
    new Set(doctors.map((d) => d.department).filter(Boolean))
  );

  const effectiveDept =
    selectedDept && availableDepartments.includes(selectedDept)
      ? selectedDept
      : availableDepartments[0] || '';

  // Filter doctors by effective department
  const filteredDoctors = doctors.filter((doc) =>
    effectiveDept ? doc.department === effectiveDept : true
  );

  const currentDoctor =
    (selectedDoctorId && filteredDoctors.find((d) => (d.id || d._id) === selectedDoctorId)) ||
    filteredDoctors[0] ||
    doctors[0] ||
    null;

  const effectiveDoctorId = currentDoctor ? currentDoctor.id || currentDoctor._id : '';

  const handleDepartmentChange = (e) => {
    const dept = e.target.value;
    setSelectedDept(dept);
    const docsInDept = doctors.filter((d) => d.department === dept);
    if (docsInDept.length > 0) {
      setSelectedDoctorId(docsInDept[0].id || docsInDept[0]._id);
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!currentDoctor) {
      showToast('Please select an available attending physician.', 'error');
      return;
    }
    if (!visitReason.trim()) {
      showToast('Please provide a brief reason or notes for your consultation.', 'error');
      return;
    }

    setIsBooking(true);
    try {
      const newAppt = {
        doctorId: currentDoctor.id || currentDoctor._id,
        doctor: currentDoctor.name,
        specialty: currentDoctor.specialty || currentDoctor.specialization,
        department: currentDoctor.department,
        date: appointmentDate,
        time: appointmentTime,
        type: appointmentType,
        location:
          appointmentType === 'In-Person'
            ? currentDoctor.room || 'Main Clinic, Suite 100'
            : 'Smart-Hospital Secure Video Room',
        reason: visitReason.trim(),
        status: 'scheduled'
      };

      await addAppointment(newAppt);
      setVisitReason('');
      setActiveTab('upcoming');
    } catch {
      // Error toast handled in context
    } finally {
      setIsBooking(false);
    }
  };

  const openEditModal = (appt) => {
    setEditingAppt(appt);
    setEditDate(appt.date);
    setEditTime(appt.time);
    setEditNotes(appt.notes || '');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingAppt) return;

    setIsUpdating(true);
    try {
      await updateAppointment(editingAppt.id, {
        date: editDate,
        time: editTime,
        notes: editNotes
      });
      setEditingAppt(null);
    } catch {
      // Error toast handled in context
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancellingAppt) return;

    setIsCancelling(true);
    try {
      await cancelAppointment(cancellingAppt.id);
      setCancellingAppt(null);
    } catch {
      // Error toast handled in context
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusBadgeClass = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'confirmed' || s === 'completed') return 'success';
    if (s === 'cancelled') return 'danger';
    return 'purple';
  };

  return (
    <div className="appointments-page">
      {/* Page Header */}
      <div className="page-header-row">
        <div className="page-title-group">
          <h1>Clinic Appointments & Scheduling</h1>
          <p>
            Schedule visits with clinic physicians and manage upcoming consultations for {profile.fullName}.
          </p>
        </div>

        <div className="page-header-actions" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => fetchAppointments()}
            disabled={appointmentsLoading}
            title="Refresh appointments from database"
          >
            <RefreshCw size={14} className={appointmentsLoading ? 'spin-slow' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setActiveTab('book')}
          >
            <Plus size={16} />
            <span>Schedule New Visit</span>
          </button>
        </div>
      </div>

      {/* Mandatory Demo Disclaimer Banner */}
      <div
        style={{
          background: '#FFFBEB',
          border: '1px solid #FDE68A',
          borderRadius: 'var(--radius-md)',
          padding: '0.85rem 1.25rem',
          marginBottom: '1.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.85rem',
          fontSize: '0.875rem',
          color: '#92400E'
        }}
      >
        <ShieldAlert size={20} style={{ flexShrink: 0, color: '#D97706' }} />
        <div>
          <strong>Notice:</strong> Demo appointments are connected to your authenticated account database. All clinic bookings and specialist schedules are academic demonstration records.
        </div>
      </div>

      {/* Clearly Separated Navigation Tabs */}
      <div className="appointment-tabs-header">
        <button
          type="button"
          className={`appointment-tab-btn ${activeTab === 'upcoming' ? 'active' : ''}`}
          onClick={() => setActiveTab('upcoming')}
        >
          <Calendar size={16} />
          <span>
            Upcoming Appointments ({appointmentsLoading ? '...' : appointments.length})
          </span>
        </button>

        <button
          type="button"
          className={`appointment-tab-btn ${activeTab === 'book' ? 'active' : ''}`}
          onClick={() => setActiveTab('book')}
        >
          <Plus size={16} />
          <span>Book New Consultation</span>
        </button>

        <button
          type="button"
          className={`appointment-tab-btn ${activeTab === 'past' ? 'active' : ''}`}
          onClick={() => setActiveTab('past')}
        >
          <History size={16} />
          <span>Consultation History ({pastAppointments.length})</span>
        </button>
      </div>

      {/* ====================================================================
          TAB 1: Upcoming Appointments
          ==================================================================== */}
      {activeTab === 'upcoming' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {appointmentsLoading ? (
            <div className="dash-card" style={{ textAlign: 'center', padding: '3.5rem 2rem' }}>
              <Activity size={36} className="spin-slow" color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                Loading your scheduled clinic appointments from the database...
              </p>
            </div>
          ) : appointmentsError ? (
            <div className="alert alert-danger" style={{ alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <AlertCircle size={22} color="#DC2626" />
                <div>
                  <strong>Failed to retrieve appointments:</strong>
                  <div style={{ fontSize: '0.88rem', marginTop: 2 }}>{appointmentsError}</div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={fetchAppointments}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <RefreshCw size={14} />
                <span>Retry</span>
              </button>
            </div>
          ) : appointments.length > 0 ? (
            appointments.map((appt) => (
              <div key={appt.id} className="appointment-preview-item" style={{ background: '#FFFFFF', padding: '1.5rem' }}>
                <div className="appointment-preview-header">
                  <div className="doctor-info-group">
                    <div className="doctor-avatar-circle" style={{ overflow: 'hidden' }}>
                      <img
                        src="/images/appointment_doctor.jpg"
                        alt={appt.doctor}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                    <div>
                      <div className="doctor-name-title">{appt.doctor}</div>
                      <div className="doctor-dept-sub">
                        {appt.specialty || 'General Care'} • {appt.department || 'Outpatient Clinic'}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-light)', marginTop: 2 }}>
                        Record ID: <strong>{appt.id}</strong>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <span className={`status-pill ${getStatusBadgeClass(appt.status)}`}>
                      {appt.status ? appt.status.charAt(0).toUpperCase() + appt.status.slice(1) : 'Scheduled'}
                    </span>
                    <span className="status-pill purple" style={{ fontSize: '0.74rem' }}>
                      {appt.type || 'In-Person'}
                    </span>
                  </div>
                </div>

                <div className="appointment-meta-grid" style={{ marginBottom: '1rem', marginTop: '0.5rem' }}>
                  <div className="meta-item-box">
                    <Calendar size={16} className="meta-icon-subtle" />
                    <span><strong>Date:</strong> {appt.date}</span>
                  </div>
                  <div className="meta-item-box">
                    <Clock size={16} className="meta-icon-subtle" />
                    <span><strong>Time:</strong> {appt.time}</span>
                  </div>
                  <div className="meta-item-box">
                    {appt.type && appt.type.includes('Video') ? (
                      <Video size={16} className="meta-icon-subtle" />
                    ) : (
                      <MapPin size={16} className="meta-icon-subtle" />
                    )}
                    <span><strong>Location:</strong> {appt.location || 'Hospital Outpatient Suite'}</span>
                  </div>
                </div>

                <div style={{ fontSize: '0.9rem', color: 'var(--text-main)', marginBottom: '0.75rem', lineHeight: 1.5 }}>
                  <strong>Reason for Consultation:</strong> {appt.reason || appt.title}
                </div>

                {appt.notes && (
                  <div style={{ fontSize: '0.825rem', color: 'var(--text-light)', background: 'var(--bg-surface)', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
                    <strong>Clinic Notes:</strong> {appt.notes}
                  </div>
                )}

                <div className="appointment-action-row" style={{ marginTop: '1.25rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openEditModal(appt)}
                  >
                    <Edit3 size={14} />
                    <span>Reschedule / Edit</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ color: '#DC2626', borderColor: '#FECACA' }}
                    onClick={() => setCancellingAppt(appt)}
                  >
                    <Trash2 size={14} />
                    <span>Cancel Visit</span>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="dash-card" style={{ textAlign: 'center', padding: '3.5rem 2rem' }}>
              <Calendar size={42} color="var(--primary)" style={{ opacity: 0.5, margin: '0 auto 1rem' }} />
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>No Upcoming Appointments</h3>
              <p style={{ color: 'var(--text-light)', marginBottom: '1.5rem', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
                You have no scheduled visits at this time. Book a consultation with a hospital specialist below.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setActiveTab('book')}
              >
                Book Your First Appointment
              </button>
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          TAB 2: Book New Appointment Form
          ==================================================================== */}
      {activeTab === 'book' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Booking Illustration Banner */}
          <div
            style={{
              background: 'linear-gradient(135deg, #FAF5FF 0%, #EDE9FE 60%, #FFFFFF 100%)',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-xl)',
              padding: '1.5rem 2rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1.5rem',
              boxShadow: 'var(--shadow-xs)',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ flex: '1', minWidth: '280px' }}>
              <div className="section-badge" style={{ marginBottom: '0.5rem' }}>
                <CalendarCheck size={14} />
                <span>Clinic Outpatient Scheduling</span>
              </div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                Schedule Your Next Clinic Consultation
              </h2>
              <p style={{ fontSize: '0.925rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                Select a medical specialty, choose your physician, pick a convenient date & time slot, and submit your booking to the backend database.
              </p>
            </div>

            <div
              style={{
                width: '180px',
                height: '110px',
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                boxShadow: '0 4px 14px rgba(109, 40, 217, 0.15)',
                border: '2px solid #FFFFFF',
                flexShrink: 0
              }}
            >
              <img
                src="/images/appointment_booking.jpg"
                alt="Healthcare Appointment Booking Illustration"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
          </div>

          {/* Booking Form Card */}
          <form onSubmit={handleBookingSubmit} className="dash-card" style={{ padding: '2.25rem' }}>
            <div style={{ marginBottom: '1.75rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-light)' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.25rem' }}>
                Consultation Intake Details
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-light)', margin: 0 }}>
                Please fill in your appointment details. Bookings are linked directly to your authenticated patient account.
              </p>
            </div>

            {/* Doctors Error Notice */}
            {doctorsError && (
              <div
                role="alert"
                style={{
                  background: '#FEF2F2',
                  border: '1px solid #FECACA',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.85rem 1.25rem',
                  color: '#991B1B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1.5rem',
                  flexWrap: 'wrap',
                  gap: '0.75rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={18} color="#DC2626" />
                  <span style={{ fontSize: '0.875rem' }}>{doctorsError}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => fetchDoctors()}
                  style={{
                    borderColor: '#DC2626',
                    color: '#DC2626',
                    backgroundColor: '#FFFFFF',
                    padding: '0.3rem 0.75rem',
                    fontSize: '0.8rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem'
                  }}
                >
                  <RefreshCw size={13} />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {/* Empty Doctors Directory State */}
            {!doctorsLoading && doctors.length === 0 && !doctorsError && (
              <div
                style={{
                  padding: '1.75rem 1.25rem',
                  textAlign: 'center',
                  background: '#FAF9FE',
                  border: '1px dashed var(--border-light)',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '1.5rem'
                }}
              >
                <Activity size={28} color="var(--primary)" style={{ margin: '0 auto 0.5rem' }} />
                <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.25rem' }}>
                  No Attending Physicians Available
                </h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: 460, margin: '0 auto 1rem' }}>
                  The doctor directory currently has no active attending physicians listed. Please reload or check back shortly.
                </p>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => fetchDoctors()}
                >
                  <RefreshCw size={14} />
                  <span>Reload Directory</span>
                </button>
              </div>
            )}

            <div className="booking-form-grid" style={{ marginBottom: '1.5rem' }}>
              {/* Department Selection */}
              <div className="form-group">
                <label htmlFor="dept-select" className="form-label">
                  Hospital Specialty & Department *
                </label>
                <select
                  id="dept-select"
                  className="form-input"
                  value={effectiveDept}
                  onChange={handleDepartmentChange}
                  disabled={doctorsLoading || availableDepartments.length === 0}
                  required
                >
                  {availableDepartments.length > 0 ? (
                    availableDepartments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))
                  ) : (
                    <option value="">
                      {doctorsLoading ? 'Loading departments...' : 'No departments available'}
                    </option>
                  )}
                </select>
              </div>

              {/* Doctor Selection */}
              <div className="form-group">
                <label htmlFor="doc-select" className="form-label">
                  Attending Physician *
                </label>
                <select
                  id="doc-select"
                  className="form-input"
                  value={effectiveDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  disabled={doctorsLoading || filteredDoctors.length === 0}
                  required
                >
                  {filteredDoctors.length > 0 ? (
                    filteredDoctors.map((doc) => {
                      const docId = doc.id || doc._id;
                      return (
                        <option key={docId} value={docId}>
                          {doc.name} — {doc.specialty} {doc.copay ? `(${doc.copay})` : ''}
                        </option>
                      );
                    })
                  ) : (
                    <option value="">
                      {doctorsLoading
                        ? 'Loading attending physicians...'
                        : 'No physicians available for this department'}
                    </option>
                  )}
                </select>
              </div>

              {/* Visit Mode */}
              <div className="form-group">
                <label className="form-label">Consultation Mode *</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.75rem 1rem',
                      border: appointmentType === 'In-Person' ? '2px solid var(--primary)' : '1px solid var(--border-light)',
                      borderRadius: 'var(--radius-md)',
                      background: appointmentType === 'In-Person' ? 'var(--bg-lavender-tint)' : '#FFFFFF',
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: '0.9rem'
                    }}
                  >
                    <input
                      type="radio"
                      name="apptType"
                      value="In-Person"
                      checked={appointmentType === 'In-Person'}
                      onChange={(e) => setAppointmentType(e.target.value)}
                    />
                    <span>In-Person Clinic Visit</span>
                  </label>

                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.75rem 1rem',
                      border: appointmentType === 'Video Consultation' ? '2px solid var(--primary)' : '1px solid var(--border-light)',
                      borderRadius: 'var(--radius-md)',
                      background: appointmentType === 'Video Consultation' ? 'var(--bg-lavender-tint)' : '#FFFFFF',
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: '0.9rem'
                    }}
                  >
                    <input
                      type="radio"
                      name="apptType"
                      value="Video Consultation"
                      checked={appointmentType === 'Video Consultation'}
                      onChange={(e) => setAppointmentType(e.target.value)}
                    />
                    <span>Telehealth Video Call</span>
                  </label>
                </div>
              </div>

              {/* Date Selection */}
              <div className="form-group">
                <label htmlFor="appt-date" className="form-label">
                  Preferred Consultation Date *
                </label>
                <input
                  id="appt-date"
                  type="date"
                  className="form-input"
                  min="2026-10-20"
                  max="2026-12-31"
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Time Slot Selection */}
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label">Available Time Slots for {appointmentDate} *</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                {[
                  '09:00 AM',
                  '09:45 AM',
                  '10:15 AM',
                  '11:00 AM',
                  '01:30 PM',
                  '02:15 PM',
                  '03:45 PM',
                  '04:30 PM'
                ].map((timeSlot) => (
                  <button
                    key={timeSlot}
                    type="button"
                    className={`symptom-chip-btn ${appointmentTime === timeSlot ? 'selected' : ''}`}
                    onClick={() => setAppointmentTime(timeSlot)}
                  >
                    {timeSlot}
                  </button>
                ))}
              </div>
            </div>

            {/* Chief Complaint / Notes */}
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label htmlFor="appt-reason" className="form-label">
                Reason for Visit / Chief Health Symptoms *
              </label>
              <textarea
                id="appt-reason"
                className="form-input"
                rows={3}
                placeholder="e.g. Follow-up for routine blood pressure check, review recent laboratory findings..."
                value={visitReason}
                onChange={(e) => setVisitReason(e.target.value)}
                required
              />
            </div>

            {/* Doctor Card Snapshot with Doctor Details */}
            {currentDoctor ? (
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1.5px solid var(--border-light)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.15rem 1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1.5rem',
                  flexWrap: 'wrap',
                  gap: '1.25rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div
                    style={{
                      width: 54,
                      height: 54,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      border: '2px solid var(--primary)',
                      boxShadow: '0 2px 8px rgba(109, 40, 217, 0.2)',
                      flexShrink: 0,
                      background: 'var(--bg-lavender-tint)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      color: 'var(--primary)',
                      fontSize: '1.05rem'
                    }}
                  >
                    <img
                      src={currentDoctor.profileImage || '/images/appointment_doctor.jpg'}
                      alt={currentDoctor.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        if (e.currentTarget.parentElement) {
                          e.currentTarget.parentElement.textContent = currentDoctor.avatar || 'DR';
                        }
                      }}
                    />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-main)' }}>
                      {currentDoctor.name}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-light)', marginTop: 2 }}>
                      {currentDoctor.specialty || currentDoctor.specialization} • {currentDoctor.experience || `${currentDoctor.experienceYears || 10} yrs experience`}
                    </div>
                    {currentDoctor.qualification && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 1 }}>
                        {currentDoctor.qualification}
                      </div>
                    )}
                    <div style={{ fontSize: '0.78rem', color: 'var(--primary)', marginTop: 2 }}>
                      Room: {currentDoctor.room || 'Main Clinic, Suite 100'}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="status-pill purple" style={{ fontSize: '0.8rem' }}>
                    {currentDoctor.copay || (currentDoctor.consultationFee ? `$${currentDoctor.consultationFee} (Demo Copay)` : '$40 (Demo Copay)')}
                  </span>
                  {currentDoctor.isSampleData && (
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-light)', marginTop: '0.35rem' }}>
                      Sample Demo Profile
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {/* Academic disclaimer acknowledgment */}
            <div style={{ marginBottom: '1.75rem', background: '#FAF9FE', padding: '0.85rem 1.15rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
              <label className="form-checkbox-label">
                <input
                  type="checkbox"
                  checked={acknowledgedDemo}
                  onChange={(e) => setAcknowledgedDemo(e.target.checked)}
                  required
                />
                <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  I acknowledge that appointments are for educational demonstration and routine review.
                </span>
              </label>
            </div>

            {/* Form Actions */}
            <div style={{ display: 'flex', gap: '1rem', borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!acknowledgedDemo || isBooking}
                style={{ padding: '0.85rem 2rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
              >
                {isBooking ? (
                  <>
                    <Activity size={18} className="spin-slow" />
                    <span>Saving to Database...</span>
                  </>
                ) : (
                  <>
                    <Calendar size={18} />
                    <span>Confirm & Book Visit</span>
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setActiveTab('upcoming')}
                disabled={isBooking}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ====================================================================
          TAB 3: Past Consultations History
          ==================================================================== */}
      {activeTab === 'past' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {pastAppointments.map((past) => (
            <div key={past.id} className="appointment-preview-item" style={{ background: '#FFFFFF', padding: '1.5rem' }}>
              <div className="appointment-preview-header">
                <div className="doctor-info-group">
                  <div className="doctor-avatar-circle" style={{ overflow: 'hidden' }}>
                    <img
                      src="/images/appointment_doctor.jpg"
                      alt={past.doctor}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                  <div>
                    <div className="doctor-name-title">{past.doctor}</div>
                    <div className="doctor-dept-sub">{past.specialty} • {past.department}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-light)', marginTop: 2 }}>
                      Reference ID: <strong>{past.id}</strong>
                    </div>
                  </div>
                </div>

                <span className="status-pill info">Completed</span>
              </div>

              <div className="appointment-meta-grid" style={{ marginBottom: '0.85rem', marginTop: '0.5rem' }}>
                <div className="meta-item-box">
                  <Calendar size={15} className="meta-icon-subtle" />
                  <span><strong>Date:</strong> {past.date}</span>
                </div>
                <div className="meta-item-box">
                  <Clock size={15} className="meta-icon-subtle" />
                  <span><strong>Time:</strong> {past.time}</span>
                </div>
                <div className="meta-item-box">
                  <MapPin size={15} className="meta-icon-subtle" />
                  <span><strong>Location:</strong> {past.location}</span>
                </div>
              </div>

              <div style={{ fontSize: '0.9rem', color: 'var(--text-main)', marginBottom: '0.5rem' }}>
                <strong>Chief Reason:</strong> {past.reason}
              </div>

              <div style={{ background: 'var(--bg-surface)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <strong>Clinical Outcome Note:</strong> {past.outcome}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ====================================================================
          RESCHEDULE / EDIT APPOINTMENT MODAL (PUT /api/appointments/:id)
          ==================================================================== */}
      {editingAppt && (
        <div className="modal-backdrop-overlay" role="dialog" aria-modal="true">
          <div className="report-modal-dialog" style={{ maxWidth: '520px' }}>
            <div className="report-modal-header">
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  Reschedule Appointment
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                  With {editingAppt.doctor} • ID: {editingAppt.id}
                </p>
              </div>
              <button
                type="button"
                className="sidebar-close-mobile"
                onClick={() => setEditingAppt(null)}
                style={{ display: 'block', padding: 6 }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} style={{ padding: '1.5rem' }}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">New Consultation Date *</label>
                <input
                  type="date"
                  className="form-input"
                  min="2026-10-20"
                  max="2026-12-31"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Preferred Time Slot *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. 10:15 AM"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">Preparation Notes / Updates</label>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder="Additional notes for your physician..."
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-light)', paddingTop: '1.25rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditingAppt(null)}
                  disabled={isUpdating}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={isUpdating}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  {isUpdating ? <Activity size={14} className="spin-slow" /> : <Edit3 size={14} />}
                  <span>{isUpdating ? 'Updating...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          CANCELLATION CONFIRMATION MODAL (DELETE /api/appointments/:id)
          ==================================================================== */}
      {cancellingAppt && (
        <div className="modal-backdrop-overlay" role="dialog" aria-modal="true">
          <div className="logout-modal-card">
            <div className="logout-modal-icon" style={{ background: '#FEE2E2', color: '#DC2626' }}>
              <Trash2 size={28} />
            </div>
            <h3 className="logout-modal-title">Cancel Appointment?</h3>
            <p className="logout-modal-text">
              Are you sure you want to cancel your scheduled appointment with{' '}
              <strong>{cancellingAppt.doctor}</strong> on <strong>{cancellingAppt.date}</strong> at{' '}
              <strong>{cancellingAppt.time}</strong>? This action will remove the record from your schedule.
            </p>
            <div className="logout-modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setCancellingAppt(null)}
                disabled={isCancelling}
              >
                Keep Visit
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmCancel}
                disabled={isCancelling}
                style={{ background: '#DC2626', borderColor: '#DC2626' }}
              >
                {isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
