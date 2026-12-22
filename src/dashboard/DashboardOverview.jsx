import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Activity,
  Calendar,
  FileText,
  Clock,
  Sparkles,
  Stethoscope,
  ChevronRight,
  Pill,
  Lightbulb,
  PhoneCall,
  MapPin,
  Plus,
  RefreshCw,
  AlertCircle,
  Thermometer,
  Droplets,
  Scale,
  X,
  Edit2,
  Trash2
} from 'lucide-react';
import { useDashboard } from './DashboardContext';

const formatRecordedDate = (dateStr) => {
  if (!dateStr) return 'Recently';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Recently';
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (isToday) return `Today, ${timeStr}`;
  return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeStr}`;
};

export default function DashboardOverview() {
  const {
    profile,
    vitals,
    vitalsLoading,
    vitalsError,
    fetchVitals,
    addVital,
    appointments,
    medications,
    medicationsLoading,
    medicationsError,
    fetchMedications,
    addMedication,
    updateMedication,
    updateMedicationStatus,
    deleteMedication
  } = useDashboard();

  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  // Medication Widget State (Step 10)
  const [isMedModalOpen, setIsMedModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState(null);
  const [medFormData, setMedFormData] = useState({
    name: '',
    dosage: '',
    frequency: '',
    instructions: '',
    indication: '',
    startDate: '',
    endDate: '',
    status: 'active',
    prescribedBy: ''
  });
  const [medFormSubmitting, setMedFormSubmitting] = useState(false);
  const [medFormError, setMedFormError] = useState(null);
  const [deletingMed, setDeletingMed] = useState(null);
  const [isDeletingMed, setIsDeletingMed] = useState(false);
  const [medFilter, setMedFilter] = useState('all'); // 'all' | 'active' | 'completed' | 'discontinued'

  const handleOpenAddMedModal = () => {
    setEditingMed(null);
    setMedFormData({
      name: '',
      dosage: '',
      frequency: '',
      instructions: '',
      indication: '',
      startDate: new Date().toISOString().slice(0, 10),
      endDate: '',
      status: 'active',
      prescribedBy: ''
    });
    setMedFormError(null);
    setIsMedModalOpen(true);
  };

  const handleOpenEditMedModal = (med) => {
    setEditingMed(med);
    setMedFormData({
      name: med.name || '',
      dosage: med.dosage || '',
      frequency: med.frequency || '',
      instructions: med.instructions || '',
      indication: med.indication || '',
      startDate: med.startDate || '',
      endDate: med.endDate || '',
      status: med.status || 'active',
      prescribedBy: med.prescribedBy || ''
    });
    setMedFormError(null);
    setIsMedModalOpen(true);
  };

  const handleMedInputChange = (field, value) => {
    setMedFormData((prev) => ({ ...prev, [field]: value }));
    if (medFormError) setMedFormError(null);
  };

  const handleMedFormSubmit = async (e) => {
    e.preventDefault();
    if (!medFormData.name.trim()) {
      setMedFormError('Medication name is required.');
      return;
    }
    if (medFormData.startDate && medFormData.endDate) {
      if (new Date(medFormData.endDate).getTime() < new Date(medFormData.startDate).getTime()) {
        setMedFormError('End date cannot be earlier than start date.');
        return;
      }
    }

    setMedFormSubmitting(true);
    setMedFormError(null);
    try {
      if (editingMed) {
        await updateMedication(editingMed.id || editingMed._id, medFormData);
      } else {
        await addMedication(medFormData);
      }
      setIsMedModalOpen(false);
    } catch (err) {
      setMedFormError(err.message || 'Failed to save medication record.');
    } finally {
      setMedFormSubmitting(false);
    }
  };

  const handleConfirmDeleteMed = async () => {
    if (!deletingMed) return;
    setIsDeletingMed(true);
    try {
      await deleteMedication(deletingMed.id || deletingMed._id);
      setDeletingMed(null);
    } catch {
      // Error handled via toast
    } finally {
      setIsDeletingMed(false);
    }
  };

  const displayedMedications = medications.filter((m) => {
    if (medFilter === 'all') return true;
    return m.status === medFilter;
  });
  const [formData, setFormData] = useState({
    systolic: '',
    diastolic: '',
    heartRate: '',
    spO2: '',
    bodyTemperature: '',
    bmi: '',
    bloodGlucose: '',
    notes: ''
  });

  const nextAppointment = appointments.length > 0 ? appointments[0] : null;

  const handleOpenLogModal = () => {
    setFormData({
      systolic: '',
      diastolic: '',
      heartRate: '',
      spO2: '',
      bodyTemperature: '',
      bmi: '',
      bloodGlucose: '',
      notes: ''
    });
    setFormError(null);
    setIsLogModalOpen(true);
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    const { systolic, diastolic, heartRate, spO2, bodyTemperature, bmi, bloodGlucose, notes } = formData;

    const hasBP = systolic.trim() !== '' || diastolic.trim() !== '';
    const hasHR = heartRate.trim() !== '';
    const hasSpO2 = spO2.trim() !== '';
    const hasTemp = bodyTemperature.trim() !== '';
    const hasBMI = bmi.trim() !== '';
    const hasGlucose = bloodGlucose.trim() !== '';

    if (!hasBP && !hasHR && !hasSpO2 && !hasTemp && !hasBMI && !hasGlucose) {
      setFormError('Please enter at least one vital measurement.');
      return;
    }

    if (hasBP) {
      if (systolic.trim() === '' || diastolic.trim() === '') {
        setFormError('Please provide both systolic and diastolic values for blood pressure.');
        return;
      }
    }

    const payload = {};
    if (hasBP) {
      payload.bloodPressure = {
        systolic: parseFloat(systolic),
        diastolic: parseFloat(diastolic)
      };
    }
    if (hasHR) payload.heartRate = parseFloat(heartRate);
    if (hasSpO2) payload.spO2 = parseFloat(spO2);
    if (hasTemp) payload.bodyTemperature = parseFloat(bodyTemperature);
    if (hasBMI) payload.bmi = parseFloat(bmi);
    if (hasGlucose) payload.bloodGlucose = parseFloat(bloodGlucose);
    if (notes.trim()) payload.notes = notes.trim();

    setFormSubmitting(true);
    try {
      await addVital(payload);
      setIsLogModalOpen(false);
    } catch (err) {
      setFormError(err.message || 'Failed to record vital measurement.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const hasAnyMeasurements = Boolean(
    vitals &&
      (vitals.bloodPressure ||
        vitals.heartRate ||
        vitals.spO2 ||
        vitals.bodyTemperature ||
        vitals.bmi ||
        vitals.bloodGlucose)
  );

  return (
    <div className="dashboard-overview-page">
      {/* Welcome Banner */}
      <div className="page-header-row">
        <div className="page-title-group">
          <h1>Welcome back, {profile.fullName.split(' ')[0]} 👋</h1>
          <p>
            Patient ID: <strong>{profile.id}</strong> • Primary Clinic: <strong>Springfield Central Clinic</strong>
          </p>
        </div>

        <div className="page-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleOpenLogModal}
            title="Record your current physiological measurements"
          >
            <Plus size={16} />
            <span>Log Vitals</span>
          </button>
          <Link to="/dashboard/appointments" className="btn btn-primary btn-sm">
            <Calendar size={16} />
            <span>Book Appointment</span>
          </Link>
          <Link to="/dashboard/assistant" className="btn btn-outline btn-sm">
            <Sparkles size={16} />
            <span>Ask AI Assistant</span>
          </Link>
        </div>
      </div>

      {/* Vitals Error Banner if loading failed */}
      {vitalsError && (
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
            <span style={{ fontSize: '0.875rem' }}>{vitalsError}</span>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={fetchVitals}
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

      {/* Vitals & Summary Statistics Grid */}
      {vitalsLoading ? (
        <div className="vitals-grid">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="vital-card"
              style={{
                minHeight: '150px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.65rem'
              }}
            >
              <RefreshCw size={22} color="var(--primary)" style={{ animation: 'message-in 0.3s ease-out' }} />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Loading vitals...</span>
            </div>
          ))}
        </div>
      ) : !hasAnyMeasurements ? (
        /* Empty Vitals State */
        <div
          className="vital-card"
          style={{
            padding: '2.25rem 1.75rem',
            textAlign: 'center',
            marginBottom: '2rem',
            background: '#FAF9FE',
            border: '1px dashed var(--border-light)'
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: 'var(--bg-lavender-tint)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem'
            }}
          >
            <Activity size={26} />
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.4rem' }}>
            No Patient Vitals Recorded
          </h3>
          <p
            style={{
              color: 'var(--text-muted)',
              fontSize: '0.875rem',
              maxWidth: '520px',
              margin: '0 auto 1.25rem',
              lineHeight: 1.5
            }}
          >
            You have not logged any physiological measurements yet. Record your resting blood pressure, heart rate, oxygen saturation, temperature, or blood glucose to track your wellness trends over time.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleOpenLogModal}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Plus size={16} />
              <span>Record Your First Measurement</span>
            </button>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', marginTop: '1.25rem' }}>
            Patient-reported measurements are for personal tracking and clinic consultation preparation.
          </div>
        </div>
      ) : (
        /* Dynamic Live Vitals Cards */
        <div className="vitals-grid">
          {/* Blood Pressure Card */}
          {vitals.bloodPressure && (
            <div className="vital-card">
              <div className="vital-card-top">
                <div className="vital-icon-box vital-icon-purple">
                  <Activity size={22} />
                </div>
                <span className="status-pill info">Patient Reported</span>
              </div>
              <div className="vital-card-label">Blood Pressure</div>
              <div className="vital-card-val-row">
                <span className="vital-val-large">{vitals.bloodPressure.value}</span>
                <span className="vital-val-unit">{vitals.bloodPressure.unit}</span>
              </div>
              <div className="vital-card-meta">
                Logged {formatRecordedDate(vitals.bloodPressure.measuredAt)}
              </div>
            </div>
          )}

          {/* Resting Heart Rate Card */}
          {vitals.heartRate && (
            <div className="vital-card">
              <div className="vital-card-top">
                <div className="vital-icon-box vital-icon-blue">
                  <Heart size={22} />
                </div>
                <span className="status-pill info">Patient Reported</span>
              </div>
              <div className="vital-card-label">Resting Heart Rate</div>
              <div className="vital-card-val-row">
                <span className="vital-val-large">{vitals.heartRate.value}</span>
                <span className="vital-val-unit">{vitals.heartRate.unit}</span>
              </div>
              <div className="vital-card-meta">
                Logged {formatRecordedDate(vitals.heartRate.measuredAt)}
              </div>
            </div>
          )}

          {/* Oxygen Saturation (SpO2) Card */}
          {vitals.spO2 && (
            <div className="vital-card">
              <div className="vital-card-top">
                <div className="vital-icon-box vital-icon-green">
                  <Activity size={22} />
                </div>
                <span className="status-pill info">Patient Reported</span>
              </div>
              <div className="vital-card-label">Oxygen Saturation (SpO2)</div>
              <div className="vital-card-val-row">
                <span className="vital-val-large">{vitals.spO2.value}</span>
                <span className="vital-val-unit">{vitals.spO2.unit}</span>
              </div>
              <div className="vital-card-meta">
                Logged {formatRecordedDate(vitals.spO2.measuredAt)}
              </div>
            </div>
          )}

          {/* Body Temperature Card */}
          {vitals.bodyTemperature && (
            <div className="vital-card">
              <div className="vital-card-top">
                <div className="vital-icon-box vital-icon-amber">
                  <Thermometer size={22} />
                </div>
                <span className="status-pill info">Patient Reported</span>
              </div>
              <div className="vital-card-label">Body Temperature</div>
              <div className="vital-card-val-row">
                <span className="vital-val-large">{vitals.bodyTemperature.value}</span>
                <span className="vital-val-unit">{vitals.bodyTemperature.unit}</span>
              </div>
              <div className="vital-card-meta">
                Logged {formatRecordedDate(vitals.bodyTemperature.measuredAt)}
              </div>
            </div>
          )}

          {/* Blood Glucose Card */}
          {vitals.bloodGlucose && (
            <div className="vital-card">
              <div className="vital-card-top">
                <div className="vital-icon-box vital-icon-purple">
                  <Droplets size={22} />
                </div>
                <span className="status-pill info">Patient Reported</span>
              </div>
              <div className="vital-card-label">Blood Glucose</div>
              <div className="vital-card-val-row">
                <span className="vital-val-large">{vitals.bloodGlucose.value}</span>
                <span className="vital-val-unit">{vitals.bloodGlucose.unit}</span>
              </div>
              <div className="vital-card-meta">
                Logged {formatRecordedDate(vitals.bloodGlucose.measuredAt)}
              </div>
            </div>
          )}

          {/* Body Mass Index (BMI) Card */}
          {vitals.bmi && (
            <div className="vital-card">
              <div className="vital-card-top">
                <div className="vital-icon-box vital-icon-blue">
                  <Scale size={22} />
                </div>
                <span className="status-pill info">Patient Reported</span>
              </div>
              <div className="vital-card-label">Body Mass Index (BMI)</div>
              <div className="vital-card-val-row">
                <span className="vital-val-large">{vitals.bmi.value}</span>
                <span className="vital-val-unit">{vitals.bmi.unit}</span>
              </div>
              <div className="vital-card-meta">
                Logged {formatRecordedDate(vitals.bmi.measuredAt)}
              </div>
            </div>
          )}

          {/* Scheduled Appointments Card */}
          <div className="vital-card">
            <div className="vital-card-top">
              <div className="vital-icon-box vital-icon-amber">
                <Calendar size={22} />
              </div>
              <span className="status-pill purple">Active</span>
            </div>
            <div className="vital-card-label">Upcoming Appointments</div>
            <div className="vital-card-val-row">
              <span className="vital-val-large">{appointments.length}</span>
              <span className="vital-val-unit">Scheduled</span>
            </div>
            <div className="vital-card-meta">
              {nextAppointment ? `Next: ${nextAppointment.date}` : 'No upcoming visits'}
            </div>
          </div>
        </div>
      )}

      {/* Quick Action Navigation Buttons */}
      <div className="quick-actions-bar">
        <Link to="/dashboard/appointments" className="quick-action-btn">
          <div className="quick-action-icon">
            <Calendar size={20} />
          </div>
          <div>
            <div>Book Appointment</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', fontWeight: 400 }}>
              Physician & Specialist
            </div>
          </div>
        </Link>

        <Link to="/dashboard/assistant" className="quick-action-btn">
          <div className="quick-action-icon">
            <Sparkles size={20} />
          </div>
          <div>
            <div>AI Health Assistant</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', fontWeight: 400 }}>
              Simulated Guidance
            </div>
          </div>
        </Link>

        <Link to="/dashboard/symptom-checker" className="quick-action-btn">
          <div className="quick-action-icon">
            <Stethoscope size={20} />
          </div>
          <div>
            <div>Symptom Checker</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', fontWeight: 400 }}>
              Triage Assessment
            </div>
          </div>
        </Link>

        <Link to="/dashboard/records" className="quick-action-btn">
          <div className="quick-action-icon">
            <FileText size={20} />
          </div>
          <div>
            <div>Health Records</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', fontWeight: 400 }}>
              Lab Reports & Notes
            </div>
          </div>
        </Link>
      </div>

      {/* Two Column Layout: Main Feed & Secondary Info */}
      <div className="dashboard-grid-2col">
        {/* Left Column: Next Appointment & Recent Activity */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {/* Next Upcoming Appointment */}
          <div className="dash-card">
            <div className="dash-card-header">
              <div className="dash-card-title">
                <Calendar className="dash-card-title-icon" size={20} />
                <span>Next Scheduled Appointment</span>
              </div>
              <Link to="/dashboard/appointments" className="dash-card-link">
                View All ({appointments.length}) <ChevronRight size={14} />
              </Link>
            </div>

            {nextAppointment ? (
              <div className="appointment-preview-item">
                <div className="appointment-preview-header">
                  <div className="doctor-info-group">
                    <div className="doctor-avatar-circle">
                      {(nextAppointment.doctor || 'Doctor')
                        .split(' ')
                        .filter(Boolean)
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2) || 'DR'}
                    </div>
                    <div>
                      <div className="doctor-name-title">{nextAppointment.doctor || 'Attending Physician'}</div>
                      <div className="doctor-dept-sub">
                        {nextAppointment.specialty || 'General Medicine'} {nextAppointment.department ? `• ${nextAppointment.department}` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="status-pill success">{nextAppointment.status}</span>
                </div>

                <div className="appointment-meta-grid">
                  <div className="meta-item-box">
                    <Calendar size={15} className="meta-icon-subtle" />
                    <span>{nextAppointment.date}</span>
                  </div>
                  <div className="meta-item-box">
                    <Clock size={15} className="meta-icon-subtle" />
                    <span>{nextAppointment.time}</span>
                  </div>
                  <div className="meta-item-box">
                    <MapPin size={15} className="meta-icon-subtle" />
                    <span>{nextAppointment.location}</span>
                  </div>
                </div>

                <p style={{ fontSize: '0.875rem', marginTop: '0.85rem', color: 'var(--text-muted)' }}>
                  <strong>Reason:</strong> {nextAppointment.reason}
                </p>

                <div className="appointment-action-row">
                  <Link to="/dashboard/appointments" className="btn btn-primary btn-sm">
                    Manage / Reschedule (Demo)
                  </Link>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
                  No upcoming appointments scheduled.
                </p>
                <Link to="/dashboard/appointments" className="btn btn-primary btn-sm">
                  Schedule New Visit
                </Link>
              </div>
            )}
          </div>

          {/* Recent Activity Timeline Feed */}
          <div className="dash-card">
            <div className="dash-card-header">
              <div className="dash-card-title">
                <Activity className="dash-card-title-icon" size={20} />
                <span>Recent Clinic Activity</span>
              </div>
              <span className="status-pill info">Demo Stream</span>
            </div>

            <div className="activity-feed-list">
              <div className="activity-feed-item">
                <div className="activity-icon-node">
                  <FileText size={18} />
                </div>
                <div className="activity-text-node">
                  <div className="activity-title">Diagnostic Lab Result Released</div>
                  <div className="activity-desc">
                    Complete Blood Count (CBC) with Differential verified by Dr. Elena Rostova. All parameters normal.
                  </div>
                  <div className="activity-time">Today, 10:15 AM • Pathology Lab</div>
                </div>
              </div>

              <div className="activity-feed-item">
                <div className="activity-icon-node">
                  <Calendar size={18} />
                </div>
                <div className="activity-text-node">
                  <div className="activity-title">Cardiology Follow-Up Confirmed</div>
                  <div className="activity-desc">
                    Routine review with Dr. Ali Smith scheduled for Oct 24 at 10:30 AM (Suite 304).
                  </div>
                  <div className="activity-time">Yesterday, 04:30 PM • Appointment Desk</div>
                </div>
              </div>

              <div className="activity-feed-item">
                <div className="activity-icon-node">
                  <Stethoscope size={18} />
                </div>
                <div className="activity-text-node">
                  <div className="activity-title">Symptom Check Triage Logged</div>
                  <div className="activity-desc">
                    Simulated guidance for seasonal rhinitis generated and archived to profile records.
                  </div>
                  <div className="activity-time">3 days ago • AI Triage Engine</div>
                </div>
              </div>

              <div className="activity-feed-item">
                <div className="activity-icon-node">
                  <Pill size={18} />
                </div>
                <div className="activity-text-node">
                  <div className="activity-title">Medication Refill Authorization</div>
                  <div className="activity-desc">
                    Loratadine 10mg authorization extended through Nov 2026 by Dr. Elena Rostova.
                  </div>
                  <div className="activity-time">1 week ago • Outpatient Pharmacy</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Medications, Wellness Tip & Emergency Support */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {/* Dynamic Patient Medications Widget (Step 10) */}
          <div className="dash-card">
            <div className="dash-card-header" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <div className="dash-card-title">
                <Pill className="dash-card-title-icon" size={20} />
                <span>Medication Schedule</span>
                <span className="status-pill purple" style={{ fontSize: '0.72rem', padding: '0.15rem 0.5rem' }}>
                  {medications.length}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleOpenAddMedModal}
                  style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  <Plus size={14} />
                  <span>Add Med</span>
                </button>
                <Link to="/dashboard/records" className="dash-card-link" style={{ fontSize: '0.78rem' }}>
                  View Rx <ChevronRight size={13} />
                </Link>
              </div>
            </div>

            {/* Filter Tabs */}
            {medications.length > 0 && (
              <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                {['all', 'active', 'completed', 'discontinued'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setMedFilter(tab)}
                    style={{
                      background: medFilter === tab ? 'var(--primary)' : 'var(--bg-surface)',
                      color: medFilter === tab ? '#FFFFFF' : 'var(--text-muted)',
                      border: '1px solid ' + (medFilter === tab ? 'var(--primary)' : 'var(--border-light)'),
                      borderRadius: 'var(--radius-sm)',
                      padding: '0.2rem 0.55rem',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textTransform: 'capitalize'
                    }}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            )}

            {/* Loading State */}
            {medicationsLoading && (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-light)', fontSize: '0.875rem' }}>
                <RefreshCw size={18} className="spin-slow" style={{ margin: '0 auto 0.5rem', display: 'block' }} />
                <span>Loading medication records...</span>
              </div>
            )}

            {/* Error State */}
            {!medicationsLoading && medicationsError && (
              <div
                style={{
                  padding: '0.85rem 1rem',
                  background: '#FEF2F2',
                  border: '1px solid #FECACA',
                  borderRadius: 'var(--radius-md)',
                  color: '#DC2626',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem'
                }}
              >
                <span>{medicationsError}</span>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => fetchMedications()}
                  style={{ borderColor: '#FECACA', color: '#DC2626', padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                >
                  Retry
                </button>
              </div>
            )}

            {/* Empty State */}
            {!medicationsLoading && !medicationsError && displayedMedications.length === 0 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '2.25rem 1.25rem',
                  background: 'var(--bg-surface)',
                  border: '1px dashed var(--border-light)',
                  borderRadius: 'var(--radius-md)'
                }}
              >
                <Pill size={32} color="var(--primary)" style={{ opacity: 0.4, margin: '0 auto 0.5rem' }} />
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', margin: '0 0 0.25rem' }}>
                  {medFilter === 'all' ? 'No Medications Logged' : `No ${medFilter} medications`}
                </h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 1rem', maxWidth: 300, marginLeft: 'auto', marginRight: 'auto' }}>
                  Track active prescription dosages, intake frequency, and treatment history.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleOpenAddMedModal}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', margin: '0 auto' }}
                >
                  <Plus size={14} />
                  <span>Add First Medication</span>
                </button>
              </div>
            )}

            {/* Medication List */}
            {!medicationsLoading && displayedMedications.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {displayedMedications.map((med) => {
                  const medId = med.id || med._id;
                  const statusColors = {
                    active: { bg: '#ECFDF5', text: '#059669', border: '#A7F3D0' },
                    completed: { bg: '#EFF6FF', text: '#2563EB', border: '#BFDBFE' },
                    discontinued: { bg: '#F3F4F6', text: '#6B7280', border: '#E5E7EB' }
                  };
                  const currentStatus = med.status || 'active';
                  const badge = statusColors[currentStatus] || statusColors.active;

                  return (
                    <div
                      key={medId}
                      style={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-light)',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.85rem 1rem',
                        transition: 'box-shadow var(--transition-fast)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <div>
                          <strong style={{ fontSize: '0.925rem', color: 'var(--text-main)', display: 'block' }}>
                            {med.name}
                          </strong>
                          {med.dosage && (
                            <span className="status-pill purple" style={{ fontSize: '0.68rem', marginTop: '3px', display: 'inline-block' }}>
                              {med.dosage}
                            </span>
                          )}
                        </div>

                        {/* Status Select Badge */}
                        <select
                          value={currentStatus}
                          onChange={(e) => updateMedicationStatus(medId, e.target.value)}
                          aria-label={`Status for ${med.name}`}
                          style={{
                            background: badge.bg,
                            color: badge.text,
                            border: `1px solid ${badge.border}`,
                            borderRadius: 'var(--radius-sm)',
                            padding: '0.2rem 0.45rem',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            outline: 'none'
                          }}
                        >
                          <option value="active">Active</option>
                          <option value="completed">Completed</option>
                          <option value="discontinued">Discontinued</option>
                        </select>
                      </div>

                      {/* Frequency & Instructions */}
                      <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '6px', lineHeight: 1.4 }}>
                        {med.frequency && <span>{med.frequency}</span>}
                        {med.instructions && <span> • {med.instructions}</span>}
                        {!med.instructions && med.indication && <span> • {med.indication}</span>}
                      </div>

                      {/* Prescriber & Dates */}
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-light)', marginTop: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <span>
                          {med.prescribedBy ? `Prescribed by: ${med.prescribedBy}` : 'Self-tracked'}
                          {med.startDate ? ` • Since: ${med.startDate}` : ''}
                        </span>

                        {/* Edit and Delete Actions */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <button
                            type="button"
                            onClick={() => handleOpenEditMedModal(med)}
                            title="Edit Medication"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)', padding: '2px', display: 'inline-flex' }}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingMed(med)}
                            title="Delete Medication"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#DC2626', padding: '2px', display: 'inline-flex' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Daily Health & Wellness Tip */}
          <div className="wellness-tip-widget">
            <div className="wellness-tip-badge">
              <Lightbulb size={16} />
              <span>Wellness Tip of the Day</span>
            </div>
            <div className="wellness-tip-text">
              "Optimal resting hydration supports healthy endothelial function and prevents tension-type headaches. Strive for 2.0 to 2.5 liters of clean water daily alongside your balanced diet."
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', marginTop: '4px' }}>
              Source: Preventive Medicine Advisory (Demo)
            </div>
          </div>

          {/* Clinic Support & Emergency Info */}
          <div className="clinic-support-card">
            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>
              Clinic Contact & Hours
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <PhoneCall size={16} color="var(--primary)" />
              <span>Appointments Desk: (555) 019-4820</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <Clock size={16} color="var(--primary)" />
              <span>Mon - Fri: 8:00 AM - 6:00 PM</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <MapPin size={16} color="var(--primary)" />
              <span>400 Innovation Way, Springfield Clinic Campus</span>
            </div>
          </div>
        </div>
      </div>

      {/* Log Patient Vitals Modal Dialog */}
      {isLogModalOpen && (
        <div
          className="modal-backdrop-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="log-vitals-modal-title"
        >
          <div className="report-modal-dialog" style={{ maxWidth: '580px', width: '95%' }}>
            {/* Modal Header */}
            <div className="report-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-lavender-tint)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Activity size={20} />
                </div>
                <div>
                  <h3 id="log-vitals-modal-title" style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    Record Patient Vitals
                  </h3>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                    Patient: <strong>{profile.fullName}</strong> • Non-Diagnostic Entry
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLogModalOpen(false)}
                disabled={formSubmitting}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-light)',
                  padding: '4px',
                  borderRadius: 'var(--radius-sm)'
                }}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleFormSubmit} style={{ padding: '1.5rem 1.75rem' }}>
              <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Enter your physiological measurements below. Fill only the readings you have taken; missing measurements will be safely omitted.
              </p>

              {formError && (
                <div
                  role="alert"
                  style={{
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.75rem 1rem',
                    color: '#991B1B',
                    fontSize: '0.85rem',
                    marginBottom: '1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <AlertCircle size={16} color="#DC2626" style={{ flexShrink: 0 }} />
                  <span>{formError}</span>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
                {/* Blood Pressure: Systolic */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                    BP Systolic (mmHg)
                  </label>
                  <input
                    type="number"
                    min="40"
                    max="300"
                    className="form-control"
                    placeholder="e.g. 120"
                    value={formData.systolic}
                    onChange={(e) => handleInputChange('systolic', e.target.value)}
                    disabled={formSubmitting}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                  />
                </div>

                {/* Blood Pressure: Diastolic */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                    BP Diastolic (mmHg)
                  </label>
                  <input
                    type="number"
                    min="30"
                    max="200"
                    className="form-control"
                    placeholder="e.g. 80"
                    value={formData.diastolic}
                    onChange={(e) => handleInputChange('diastolic', e.target.value)}
                    disabled={formSubmitting}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                  />
                </div>

                {/* Resting Heart Rate */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                    Heart Rate (bpm)
                  </label>
                  <input
                    type="number"
                    min="20"
                    max="300"
                    className="form-control"
                    placeholder="e.g. 72"
                    value={formData.heartRate}
                    onChange={(e) => handleInputChange('heartRate', e.target.value)}
                    disabled={formSubmitting}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                  />
                </div>

                {/* SpO2 Oxygen Saturation */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                    SpO2 Saturation (%)
                  </label>
                  <input
                    type="number"
                    min="50"
                    max="100"
                    className="form-control"
                    placeholder="e.g. 98"
                    value={formData.spO2}
                    onChange={(e) => handleInputChange('spO2', e.target.value)}
                    disabled={formSubmitting}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                  />
                </div>

                {/* Body Temperature */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                    Body Temp (°F)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="85"
                    max="115"
                    className="form-control"
                    placeholder="e.g. 98.6"
                    value={formData.bodyTemperature}
                    onChange={(e) => handleInputChange('bodyTemperature', e.target.value)}
                    disabled={formSubmitting}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                  />
                </div>

                {/* Blood Glucose */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                    Blood Glucose (mg/dL)
                  </label>
                  <input
                    type="number"
                    min="20"
                    max="1000"
                    className="form-control"
                    placeholder="e.g. 92"
                    value={formData.bloodGlucose}
                    onChange={(e) => handleInputChange('bloodGlucose', e.target.value)}
                    disabled={formSubmitting}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                  />
                </div>
              </div>

              {/* BMI and Notes Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem', marginBottom: '1.25rem' }}>
                {/* BMI */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                    BMI (kg/m²)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="10"
                    max="80"
                    className="form-control"
                    placeholder="e.g. 22.4"
                    value={formData.bmi}
                    onChange={(e) => handleInputChange('bmi', e.target.value)}
                    disabled={formSubmitting}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                  />
                </div>

                {/* Context Notes */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                    Context / Notes (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength="500"
                    className="form-control"
                    placeholder="e.g. Fasting morning sample, after 10 min rest"
                    value={formData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    disabled={formSubmitting}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                  />
                </div>
              </div>

              {/* Safety notice */}
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.65rem 0.85rem',
                  marginBottom: '1.5rem',
                  fontSize: '0.75rem',
                  color: 'var(--text-light)',
                  lineHeight: 1.4
                }}
              >
                <strong>Notice:</strong> Values are recorded as patient-reported physiological data. They provide self-tracking continuity and do not replace professional in-clinic medical diagnostics.
              </div>

              {/* Modal Actions */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setIsLogModalOpen(false)}
                  disabled={formSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={formSubmitting}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  {formSubmitting ? (
                    <>
                      <RefreshCw size={14} className="spin-animation" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Plus size={14} />
                      <span>Save Measurements</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Add / Edit Medication Modal */}
      {isMedModalOpen && (
        <div
          className="modal-backdrop-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="med-modal-title"
        >
          <div className="report-modal-dialog" style={{ maxWidth: '520px', width: '95%' }}>
            <div className="report-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-lavender-tint)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Pill size={20} />
                </div>
                <div>
                  <h3 id="med-modal-title" style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {editingMed ? 'Edit Medication Record' : 'Add Medication Record'}
                  </h3>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                    Patient: <strong>{profile.fullName}</strong> • Self-Managed Treatment
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMedModalOpen(false)}
                disabled={medFormSubmitting}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-light)', padding: '4px' }}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleMedFormSubmit} style={{ padding: '1.5rem 1.75rem' }}>
              {medFormError && (
                <div
                  role="alert"
                  style={{
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.75rem 1rem',
                    color: '#991B1B',
                    fontSize: '0.85rem',
                    marginBottom: '1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <AlertCircle size={16} color="#DC2626" style={{ flexShrink: 0 }} />
                  <span>{medFormError}</span>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                    Medication Name *
                  </label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="e.g. Amoxicillin, Lisinopril, Loratadine"
                    value={medFormData.name}
                    onChange={(e) => handleMedInputChange('name', e.target.value)}
                    disabled={medFormSubmitting}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                      Dosage
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. 10 mg, 500 mg"
                      value={medFormData.dosage}
                      onChange={(e) => handleMedInputChange('dosage', e.target.value)}
                      disabled={medFormSubmitting}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                      Frequency
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Once daily, Twice daily"
                      value={medFormData.frequency}
                      onChange={(e) => handleMedInputChange('frequency', e.target.value)}
                      disabled={medFormSubmitting}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                    Instructions / Notes
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Take with water after breakfast"
                    value={medFormData.instructions}
                    onChange={(e) => handleMedInputChange('instructions', e.target.value)}
                    disabled={medFormSubmitting}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                      Status
                    </label>
                    <select
                      className="form-control"
                      value={medFormData.status}
                      onChange={(e) => handleMedInputChange('status', e.target.value)}
                      disabled={medFormSubmitting}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                    >
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                      <option value="discontinued">Discontinued</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                      Prescribed By
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Dr. Elena Rostova"
                      value={medFormData.prescribedBy}
                      onChange={(e) => handleMedInputChange('prescribedBy', e.target.value)}
                      disabled={medFormSubmitting}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                      Start Date
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      value={medFormData.startDate}
                      onChange={(e) => handleMedInputChange('startDate', e.target.value)}
                      disabled={medFormSubmitting}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                      End Date (Optional)
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      value={medFormData.endDate}
                      onChange={(e) => handleMedInputChange('endDate', e.target.value)}
                      disabled={medFormSubmitting}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-light)' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setIsMedModalOpen(false)} disabled={medFormSubmitting}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={medFormSubmitting}>
                  {medFormSubmitting ? 'Saving...' : (editingMed ? 'Update Medication' : 'Save Medication')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingMed && (
        <div
          className="modal-backdrop-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-med-modal-title"
        >
          <div className="report-modal-dialog" style={{ maxWidth: '420px', width: '90%' }}>
            <div className="report-modal-header" style={{ borderBottom: 'none', paddingBottom: 0 }}>
              <h3 id="delete-med-modal-title" style={{ margin: 0, fontSize: '1.05rem', color: '#DC2626', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertCircle size={18} /> Delete Medication Record
              </h3>
              <button
                type="button"
                onClick={() => setDeletingMed(null)}
                disabled={isDeletingMed}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-light)', padding: '4px' }}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ padding: '1rem 1.75rem' }}>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Are you sure you want to delete <strong>{deletingMed.name}</strong> from your medication list? This action cannot be undone.
              </p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', padding: '1rem 1.75rem 1.25rem', borderTop: '1px solid var(--border-light)' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDeletingMed(null)} disabled={isDeletingMed}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ background: '#DC2626', borderColor: '#DC2626' }}
                disabled={isDeletingMed}
                onClick={handleConfirmDeleteMed}
              >
                {isDeletingMed ? 'Deleting...' : 'Delete Record'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
