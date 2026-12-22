import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  CalendarCheck2,
  CalendarPlus,
  AlertCircle,
  CheckCircle2,
  Clock,
  Lock,
  Info,
  Calendar,
  Building2,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { useBloodDonor } from '../context/BloodDonorContext';
import './DonorPages.css';

export default function PreDonationScreening() {
  const [searchParams] = useSearchParams();
  const appointmentIdParam = searchParams.get('appointmentId');

  const {
    appointments,
    appointmentsLoading,
    myLatestScreening,
    loadMyLatestScreening,
    appointmentScreeningHistory,
    appointmentScreeningLoading,
    appointmentScreeningError,
    loadAppointmentScreeningHistory,
    submitScreeningQuestionnaire,
    screeningLoading,
    screeningSubmitting,
    screeningError
  } = useBloodDonor();

  // Selected appointment ID
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(appointmentIdParam || '');

  // Questionnaire responses state (initialized to null to prevent silent defaults)
  const [answers, setAnswers] = useState({
    hasChronicIllness: null,
    takingPrescriptionMedications: null,
    recentTravelHistory: null,
    recentTattoosOrPiercings: null,
    feelingWellToday: null
  });

  const [additionalNotes, setAdditionalNotes] = useState('');
  const [validationError, setValidationError] = useState('');
  const [submissionSuccess, setSubmissionSuccess] = useState(false);

  // Compatible appointments: Active appointments that are not Cancelled, Rejected, or Completed
  const compatibleAppointments = useMemo(() => {
    return (appointments || []).filter(
      (a) => a.status !== 'Cancelled' && a.status !== 'Rejected' && a.status !== 'Completed'
    );
  }, [appointments]);

  // Synchronize URL search param or auto-select first compatible appointment
  useEffect(() => {
    if (appointmentIdParam && compatibleAppointments.some((a) => a.id === appointmentIdParam)) {
      setSelectedAppointmentId(appointmentIdParam);
    } else if (!selectedAppointmentId && compatibleAppointments.length > 0) {
      setSelectedAppointmentId(compatibleAppointments[0].id);
    }
  }, [appointmentIdParam, compatibleAppointments, selectedAppointmentId]);

  // Load appointment-specific screening history when selected appointment changes
  useEffect(() => {
    if (selectedAppointmentId) {
      loadAppointmentScreeningHistory(selectedAppointmentId);
    }
  }, [selectedAppointmentId, loadAppointmentScreeningHistory]);

  // Derive latest assessment for this specific appointment
  const currentAppointmentAssessment = useMemo(() => {
    if (!appointmentScreeningHistory || appointmentScreeningHistory.length === 0) return null;
    return appointmentScreeningHistory[0]; // Newest first
  }, [appointmentScreeningHistory]);

  // Check if currently selected appointment already has a pending screening assessment
  const isSelectedAppointmentPending = useMemo(() => {
    if (currentAppointmentAssessment) {
      return currentAppointmentAssessment.eligibilityStatus === 'Pending';
    }
    // Fallback to myLatestScreening if matches selected appointment
    if (!myLatestScreening || !selectedAppointmentId) return false;
    return (
      (myLatestScreening.appointmentId === selectedAppointmentId ||
        myLatestScreening.appointmentDetails?.id === selectedAppointmentId) &&
      myLatestScreening.eligibilityStatus === 'Pending'
    );
  }, [currentAppointmentAssessment, myLatestScreening, selectedAppointmentId]);

  // Selected appointment details
  const currentAppointment = useMemo(() => {
    return compatibleAppointments.find((a) => a.id === selectedAppointmentId) || null;
  }, [compatibleAppointments, selectedAppointmentId]);

  const handleRadioChange = (field, value) => {
    setAnswers((prev) => ({ ...prev, [field]: value }));
    setValidationError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    setSubmissionSuccess(false);

    if (!selectedAppointmentId) {
      setValidationError('Please select an active blood donation appointment for this questionnaire.');
      return;
    }

    if (
      answers.hasChronicIllness === null ||
      answers.takingPrescriptionMedications === null ||
      answers.recentTravelHistory === null ||
      answers.recentTattoosOrPiercings === null ||
      answers.feelingWellToday === null
    ) {
      setValidationError('Please answer all 5 mandatory pre-donation health questions before submitting.');
      return;
    }

    if (additionalNotes.length > 1000) {
      setValidationError('Additional declaration notes cannot exceed 1000 characters.');
      return;
    }

    const payload = {
      appointmentId: selectedAppointmentId,
      questionnaireResponses: {
        hasChronicIllness: answers.hasChronicIllness,
        takingPrescriptionMedications: answers.takingPrescriptionMedications,
        recentTravelHistory: answers.recentTravelHistory,
        recentTattoosOrPiercings: answers.recentTattoosOrPiercings,
        feelingWellToday: answers.feelingWellToday,
        additionalDeclarationNotes: additionalNotes.trim()
      }
    };

    // Include previous assessment ID if a finalized assessment exists
    if (myLatestScreening && myLatestScreening.id && myLatestScreening.eligibilityStatus !== 'Pending') {
      payload.previousAssessmentId = myLatestScreening.id;
    }

    const res = await submitScreeningQuestionnaire(payload);
    if (res.success) {
      setSubmissionSuccess(true);
      // Reset form
      setAnswers({
        hasChronicIllness: null,
        takingPrescriptionMedications: null,
        recentTravelHistory: null,
        recentTattoosOrPiercings: null,
        feelingWellToday: null
      });
      setAdditionalNotes('');
      // Refresh latest screening data & appointment screening history
      loadMyLatestScreening();
      if (selectedAppointmentId) {
        loadAppointmentScreeningHistory(selectedAppointmentId);
      }
    }
  };

  return (
    <div className="bdd-screening-page">
      <div className="bdd-card">
        {/* Header */}
        <div className="bdd-card-header">
          <div>
            <h2 className="bdd-card-title">
              <ShieldCheck size={22} />
              <span>Pre-Donation Medical Screening Questionnaire</span>
            </h2>
            <div className="bdd-card-subtitle">
              Confidential self-reported health declaration required prior to clinical blood collection.
            </div>
          </div>
        </div>

        {/* Clinical Disclaimer Notice */}
        <div className="bdd-notice-box" style={{ margin: '0 1.5rem 1rem' }}>
          <Info size={20} />
          <div>
            <strong>Educational Demo Guidance — Not a Medical Diagnosis</strong>
            <span>
              This pre-screening questionnaire assists attending physicians with health triage.
              Final clinical donor eligibility is confirmed in-person by licensed medical staff upon testing at the assigned blood center.
            </span>
          </div>
        </div>

        {/* Selected Appointment Assessment Status Banner */}
        {selectedAppointmentId && (
          <div style={{ margin: '0 1.5rem 1.25rem' }}>
            {appointmentScreeningLoading ? (
              <div
                style={{
                  padding: '0.85rem 1.25rem',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  background: '#F8FAFC',
                  color: '#64748B',
                  fontSize: '0.88rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <Clock size={16} className="animate-spin" />
                <span>Checking screening assessment history for appointment...</span>
              </div>
            ) : appointmentScreeningError ? (
              <div
                style={{
                  padding: '0.85rem 1.25rem',
                  borderRadius: '8px',
                  border: '1px solid #FECACA',
                  background: '#FEF2F2',
                  color: '#991B1B',
                  fontSize: '0.88rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <AlertCircle size={16} />
                <span>{appointmentScreeningError}</span>
              </div>
            ) : currentAppointmentAssessment ? (
              <div
                style={{
                  padding: '1rem 1.25rem',
                  borderRadius: '8px',
                  border: '1.5px solid',
                  background:
                    currentAppointmentAssessment.eligibilityStatus === 'Eligible'
                      ? '#ECFDF5'
                      : currentAppointmentAssessment.eligibilityStatus === 'Temporarily Deferred'
                      ? '#FFFBEB'
                      : currentAppointmentAssessment.eligibilityStatus === 'Permanently Ineligible'
                      ? '#FEF2F2'
                      : '#EFF6FF',
                  borderColor:
                    currentAppointmentAssessment.eligibilityStatus === 'Eligible'
                      ? '#A7F3D0'
                      : currentAppointmentAssessment.eligibilityStatus === 'Temporarily Deferred'
                      ? '#FDE68A'
                      : currentAppointmentAssessment.eligibilityStatus === 'Permanently Ineligible'
                      ? '#FECACA'
                      : '#BFDBFE',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '1rem'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.25rem' }}>
                    {currentAppointmentAssessment.eligibilityStatus === 'Eligible' ? (
                      <CheckCircle2 size={18} color="#059669" />
                    ) : currentAppointmentAssessment.eligibilityStatus === 'Pending' ? (
                      <Clock size={18} color="#2563EB" />
                    ) : (
                      <AlertCircle size={18} color="#DC2626" />
                    )}
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: '0.95rem',
                        color:
                          currentAppointmentAssessment.eligibilityStatus === 'Eligible'
                            ? '#065F46'
                            : currentAppointmentAssessment.eligibilityStatus === 'Temporarily Deferred'
                            ? '#92400E'
                            : currentAppointmentAssessment.eligibilityStatus === 'Permanently Ineligible'
                            ? '#991B1B'
                            : '#1E40AF'
                      }}
                    >
                      Appointment Screening Status:{' '}
                      {currentAppointmentAssessment.eligibilityStatus === 'Pending'
                        ? 'Pending Assessment (Awaiting Doctor Review)'
                        : currentAppointmentAssessment.eligibilityStatus === 'Eligible'
                        ? 'Clinically Verified Eligible'
                        : currentAppointmentAssessment.eligibilityStatus === 'Temporarily Deferred'
                        ? `Temporarily Deferred${
                            currentAppointmentAssessment.deferralEndDate
                              ? ` (Until ${new Date(currentAppointmentAssessment.deferralEndDate).toLocaleDateString()})`
                              : ''
                          }`
                        : 'Permanently Ineligible'}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: '#4B5563', lineHeight: 1.45 }}>
                    {currentAppointmentAssessment.eligibilityStatus === 'Pending'
                      ? 'Your questionnaire for this appointment is in the physician triage queue.'
                      : currentAppointmentAssessment.eligibilityStatus === 'Eligible'
                      ? 'An attending physician verified this appointment as medically eligible for voluntary blood donation.'
                      : currentAppointmentAssessment.eligibilityStatus === 'Temporarily Deferred'
                      ? 'Voluntary donation is temporarily deferred for clinical safety.'
                      : 'Based on physician clinical assessment, voluntary blood donation is contraindicated.'}
                  </p>
                </div>
                {currentAppointmentAssessment.finalizedAt && (
                  <div style={{ textAlign: 'right', flexShrink: 0, fontSize: '0.78rem', color: '#6B7280' }}>
                    Evaluated: {new Date(currentAppointmentAssessment.finalizedAt).toLocaleDateString()}
                  </div>
                )}
              </div>
            ) : (
              <div
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: '1px dashed #CBD5E1',
                  background: '#F8FAFC',
                  color: '#64748B',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <Info size={16} color="#64748B" />
                <span>No screening questionnaire submitted yet for this appointment. Please complete the declarations below.</span>
              </div>
            )}
          </div>
        )}

        {/* Latest Assessment Status Banner (If present and different from selected appointment) */}
        {myLatestScreening && (!currentAppointmentAssessment || currentAppointmentAssessment.id !== myLatestScreening.id) && (
          <div
            style={{
              margin: '0 1.5rem 1.25rem',
              padding: '1rem 1.25rem',
              borderRadius: '8px',
              border: '1.5px solid',
              background:
                myLatestScreening.eligibilityStatus === 'Eligible'
                  ? '#ECFDF5'
                  : myLatestScreening.eligibilityStatus === 'Temporarily Deferred'
                  ? '#FFFBEB'
                  : myLatestScreening.eligibilityStatus === 'Permanently Ineligible'
                  ? '#FEF2F2'
                  : '#EFF6FF',
              borderColor:
                myLatestScreening.eligibilityStatus === 'Eligible'
                  ? '#A7F3D0'
                  : myLatestScreening.eligibilityStatus === 'Temporarily Deferred'
                  ? '#FDE68A'
                  : myLatestScreening.eligibilityStatus === 'Permanently Ineligible'
                  ? '#FECACA'
                  : '#BFDBFE',
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '1rem'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.25rem' }}>
                {myLatestScreening.eligibilityStatus === 'Eligible' ? (
                  <CheckCircle2 size={18} color="#059669" />
                ) : myLatestScreening.eligibilityStatus === 'Pending' ? (
                  <Clock size={18} color="#2563EB" />
                ) : (
                  <AlertCircle size={18} color="#DC2626" />
                )}
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    color:
                      myLatestScreening.eligibilityStatus === 'Eligible'
                        ? '#065F46'
                        : myLatestScreening.eligibilityStatus === 'Temporarily Deferred'
                        ? '#92400E'
                        : myLatestScreening.eligibilityStatus === 'Permanently Ineligible'
                        ? '#991B1B'
                        : '#1E40AF'
                  }}
                >
                  Latest Status:{' '}
                  {myLatestScreening.eligibilityStatus === 'Pending'
                    ? 'Pending Assessment (Awaiting Doctor Review)'
                    : myLatestScreening.eligibilityStatus === 'Eligible'
                    ? 'Clinically Verified Eligible'
                    : myLatestScreening.eligibilityStatus === 'Temporarily Deferred'
                    ? `Temporarily Deferred${
                        myLatestScreening.deferralEndDate
                          ? ` (Until ${new Date(myLatestScreening.deferralEndDate).toLocaleDateString()})`
                          : ''
                      }`
                    : 'Permanently Ineligible'}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#4B5563', lineHeight: 1.45 }}>
                {myLatestScreening.eligibilityStatus === 'Pending'
                  ? 'Your screening questionnaire was received and is currently in the physician triage queue.'
                  : myLatestScreening.eligibilityStatus === 'Eligible'
                  ? 'An attending physician has verified your donor profile as medically eligible for voluntary blood donation.'
                  : myLatestScreening.eligibilityStatus === 'Temporarily Deferred'
                  ? 'Voluntary donation is temporarily deferred for clinical safety. You may submit a new questionnaire once the deferral period concludes.'
                  : 'Based on physician clinical assessment, voluntary blood donation is contraindicated.'}
              </p>
            </div>
            {myLatestScreening.finalizedAt && (
              <div style={{ textAlign: 'right', flexShrink: 0, fontSize: '0.78rem', color: '#6B7280' }}>
                Evaluated: {new Date(myLatestScreening.finalizedAt).toLocaleDateString()}
              </div>
            )}
          </div>
        )}

        {/* Submission Success Confirmation */}
        {submissionSuccess && (
          <div
            style={{
              margin: '0 1.5rem 1.25rem',
              padding: '1rem 1.25rem',
              background: '#ECFDF5',
              border: '1.5px solid #6EE7B7',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              color: '#065F46'
            }}
          >
            <CheckCircle2 size={22} color="#059669" style={{ flexShrink: 0 }} />
            <div>
              <strong style={{ display: 'block', fontSize: '0.95rem' }}>
                Screening Questionnaire Submitted Successfully!
              </strong>
              <span style={{ fontSize: '0.84rem' }}>
                Your responses have been recorded with status <strong>Pending Assessment</strong>. Attending medical staff will review your declarations prior to your scheduled donation.
              </span>
            </div>
          </div>
        )}

        {/* Validation Error Banner */}
        {validationError && (
          <div
            style={{
              margin: '0 1.5rem 1.25rem',
              padding: '0.85rem 1.25rem',
              background: '#FEF2F2',
              border: '1.5px solid #FCA5A5',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              color: '#991B1B',
              fontSize: '0.88rem'
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{validationError}</span>
          </div>
        )}

        {/* Screening Error (e.g. 409 Conflict) */}
        {screeningError && (
          <div
            style={{
              margin: '0 1.5rem 1.25rem',
              padding: '0.85rem 1.25rem',
              background: '#FEF2F2',
              border: '1.5px solid #FCA5A5',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              color: '#991B1B',
              fontSize: '0.88rem'
            }}
          >
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            <span>{screeningError}</span>
          </div>
        )}

        {/* Content Body */}
        {compatibleAppointments.length === 0 ? (
          <div className="bdd-empty-state" style={{ padding: '3rem 1.5rem' }}>
            <div className="bdd-empty-icon red">
              <CalendarCheck2 size={28} />
            </div>
            <div className="bdd-empty-title">No Active Appointments Found</div>
            <p className="bdd-empty-desc">
              Pre-donation health questionnaires must be linked to a scheduled blood donation appointment.
              Please book an appointment first to proceed with screening.
            </p>
            <Link to="/blood-donor/dashboard/book" className="bdd-btn bdd-btn-primary">
              <CalendarPlus size={16} />
              <span>Book Appointment Now</span>
            </Link>
          </div>
        ) : isSelectedAppointmentPending ? (
          <div style={{ padding: '2rem 1.5rem', textAlign: 'center' }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                background: '#EFF6FF',
                color: '#2563EB',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem'
              }}
            >
              <Clock size={28} />
            </div>
            <h3 style={{ fontSize: '1.15rem', color: '#1E293B', marginBottom: '0.5rem' }}>
              Pending Assessment In Progress
            </h3>
            <p style={{ maxWidth: 520, margin: '0 auto 1.5rem', color: '#64748B', fontSize: '0.9rem', lineHeight: 1.5 }}>
              A pre-donation screening questionnaire is already pending physician review for appointment{' '}
              <strong style={{ fontFamily: 'monospace', color: '#1E40AF' }}>{selectedAppointmentId}</strong>.
              In accordance with clinical protocol, responses cannot be edited while awaiting doctor triage.
            </p>
            <div style={{ display: 'inline-flex', gap: '0.75rem' }}>
              <Link to="/blood-donor/dashboard/appointments" className="bdd-btn bdd-btn-secondary">
                <CalendarCheck2 size={16} />
                <span>View My Appointments</span>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ padding: '0 1.5rem 1.5rem' }}>
            {/* Step 1: Appointment Selection */}
            <div style={{ marginBottom: '1.75rem' }}>
              <label className="bdd-form-label" style={{ fontWeight: 700, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Calendar size={16} color="#7C3AED" />
                <span>Select Appointment to Screen For</span>
                <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <select
                className="bdd-input"
                value={selectedAppointmentId}
                onChange={(e) => setSelectedAppointmentId(e.target.value)}
                disabled={screeningSubmitting}
                required
              >
                {compatibleAppointments.map((apt) => (
                  <option key={apt.id} value={apt.id}>
                    Slot: {apt.requestedDate} ({apt.requestedTime}) — {apt.city} ({apt.area}) [ID: {apt.id}]
                  </option>
                ))}
              </select>

              {currentAppointment && (
                <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: '#64748B' }}>
                  Status: <strong style={{ color: '#1E293B' }}>{currentAppointment.status}</strong> •
                  Location: {currentAppointment.area}, {currentAppointment.city}
                </div>
              )}
            </div>

            {/* Step 2: 5 Mandatory Health Questions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1.75rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1E293B', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.5rem', margin: 0 }}>
                Health & Lifestyle Declarations
              </h3>

              {/* Question 1: Chronic Illness */}
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '1rem' }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1E293B', marginBottom: '0.5rem' }}>
                  1. Do you currently have any chronic illness or systemic disease (e.g., cardiovascular disease, diabetes, hypertension, epilepsy, or asthma)?
                  <span style={{ color: '#DC2626', marginLeft: 4 }}>*</span>
                </div>
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem' }}>
                    <input
                      type="radio"
                      name="hasChronicIllness"
                      checked={answers.hasChronicIllness === true}
                      onChange={() => handleRadioChange('hasChronicIllness', true)}
                      disabled={screeningSubmitting}
                    />
                    <span>Yes</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem' }}>
                    <input
                      type="radio"
                      name="hasChronicIllness"
                      checked={answers.hasChronicIllness === false}
                      onChange={() => handleRadioChange('hasChronicIllness', false)}
                      disabled={screeningSubmitting}
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>

              {/* Question 2: Medications */}
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '1rem' }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1E293B', marginBottom: '0.5rem' }}>
                  2. Are you currently taking any prescription medications (including antibiotics, blood thinners, or immunosuppressants)?
                  <span style={{ color: '#DC2626', marginLeft: 4 }}>*</span>
                </div>
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem' }}>
                    <input
                      type="radio"
                      name="takingPrescriptionMedications"
                      checked={answers.takingPrescriptionMedications === true}
                      onChange={() => handleRadioChange('takingPrescriptionMedications', true)}
                      disabled={screeningSubmitting}
                    />
                    <span>Yes</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem' }}>
                    <input
                      type="radio"
                      name="takingPrescriptionMedications"
                      checked={answers.takingPrescriptionMedications === false}
                      onChange={() => handleRadioChange('takingPrescriptionMedications', false)}
                      disabled={screeningSubmitting}
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>

              {/* Question 3: Recent Travel */}
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '1rem' }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1E293B', marginBottom: '0.5rem' }}>
                  3. Have you traveled internationally or visited infectious disease-endemic regions within the past 6 months?
                  <span style={{ color: '#DC2626', marginLeft: 4 }}>*</span>
                </div>
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem' }}>
                    <input
                      type="radio"
                      name="recentTravelHistory"
                      checked={answers.recentTravelHistory === true}
                      onChange={() => handleRadioChange('recentTravelHistory', true)}
                      disabled={screeningSubmitting}
                    />
                    <span>Yes</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem' }}>
                    <input
                      type="radio"
                      name="recentTravelHistory"
                      checked={answers.recentTravelHistory === false}
                      onChange={() => handleRadioChange('recentTravelHistory', false)}
                      disabled={screeningSubmitting}
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>

              {/* Question 4: Tattoos or Piercings */}
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '1rem' }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1E293B', marginBottom: '0.5rem' }}>
                  4. Have you received any tattoos, body piercings, cosmetic dermal procedures, or acupuncture within the past 6 months?
                  <span style={{ color: '#DC2626', marginLeft: 4 }}>*</span>
                </div>
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem' }}>
                    <input
                      type="radio"
                      name="recentTattoosOrPiercings"
                      checked={answers.recentTattoosOrPiercings === true}
                      onChange={() => handleRadioChange('recentTattoosOrPiercings', true)}
                      disabled={screeningSubmitting}
                    />
                    <span>Yes</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem' }}>
                    <input
                      type="radio"
                      name="recentTattoosOrPiercings"
                      checked={answers.recentTattoosOrPiercings === false}
                      onChange={() => handleRadioChange('recentTattoosOrPiercings', false)}
                      disabled={screeningSubmitting}
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>

              {/* Question 5: Feeling Well Today */}
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '1rem' }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1E293B', marginBottom: '0.5rem' }}>
                  5. Are you feeling completely healthy, well, and free of cold/flu/fever symptoms today?
                  <span style={{ color: '#DC2626', marginLeft: 4 }}>*</span>
                </div>
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem' }}>
                    <input
                      type="radio"
                      name="feelingWellToday"
                      checked={answers.feelingWellToday === true}
                      onChange={() => handleRadioChange('feelingWellToday', true)}
                      disabled={screeningSubmitting}
                    />
                    <span>Yes</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem' }}>
                    <input
                      type="radio"
                      name="feelingWellToday"
                      checked={answers.feelingWellToday === false}
                      onChange={() => handleRadioChange('feelingWellToday', false)}
                      disabled={screeningSubmitting}
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Step 3: Additional Notes (Optional, max 1000 characters) */}
            <div className="bdd-form-group" style={{ marginBottom: '1.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                <label className="bdd-form-label" style={{ fontWeight: 600, fontSize: '0.88rem', margin: 0 }}>
                  Additional Health Notes or Disclosures (Optional)
                </label>
                <span style={{ fontSize: '0.78rem', color: additionalNotes.length > 900 ? '#DC2626' : '#64748B' }}>
                  {additionalNotes.length} / 1000 characters
                </span>
              </div>
              <textarea
                rows={3}
                className="bdd-textarea"
                placeholder="Mention any allergies, recent dental procedures, lightheadedness during past donations, or other details for attending staff..."
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value.slice(0, 1000))}
                disabled={screeningSubmitting}
              />
            </div>

            {/* Step 4: Donor Truthfulness Affirmation */}
            <div
              style={{
                background: '#FAF5FF',
                border: '1.5px solid #E9D5FF',
                borderRadius: '8px',
                padding: '0.85rem 1rem',
                marginBottom: '1.5rem',
                fontSize: '0.82rem',
                color: '#6B21A8',
                lineHeight: 1.45
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                <Lock size={15} />
                <span>Confidential Donor Declaration</span>
              </div>
              I hereby certify that the declarations provided above are true, complete, and accurate to the best of my knowledge. I understand that truthful disclosure is essential to ensure transfusion safety for recipients.
            </div>

            {/* Assessment History for Selected Appointment */}
            {appointmentScreeningHistory && appointmentScreeningHistory.length > 0 && (
              <div style={{ marginTop: '1.75rem', marginBottom: '1.5rem', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '1rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1E293B', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Clock size={16} color="#475569" />
                  <span>Screening History for this Appointment ({appointmentScreeningHistory.length})</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {appointmentScreeningHistory.map((rec) => (
                    <div
                      key={rec.id}
                      style={{
                        padding: '0.65rem 0.85rem',
                        background: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '0.84rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span
                          style={{
                            fontWeight: 700,
                            padding: '0.15rem 0.45rem',
                            borderRadius: '4px',
                            fontSize: '0.75rem',
                            background:
                              rec.eligibilityStatus === 'Eligible'
                                ? '#ECFDF5'
                                : rec.eligibilityStatus === 'Temporarily Deferred'
                                ? '#FFFBEB'
                                : rec.eligibilityStatus === 'Permanently Ineligible'
                                ? '#FEF2F2'
                                : '#EFF6FF',
                            color:
                              rec.eligibilityStatus === 'Eligible'
                                ? '#059669'
                                : rec.eligibilityStatus === 'Temporarily Deferred'
                                ? '#D97706'
                                : rec.eligibilityStatus === 'Permanently Ineligible'
                                ? '#DC2626'
                                : '#2563EB'
                          }}
                        >
                          {rec.eligibilityStatus}
                        </span>
                        <span style={{ color: '#64748B' }}>
                          Submitted: {new Date(rec.createdAt || rec.assessmentDate).toLocaleDateString()}
                        </span>
                        {rec.deferralEndDate && (
                          <span style={{ color: '#B45309', fontWeight: 600, fontSize: '0.78rem' }}>
                            (Deferred until {new Date(rec.deferralEndDate).toLocaleDateString()})
                          </span>
                        )}
                      </div>
                      {rec.finalizedAt ? (
                        <span style={{ color: '#10B981', fontSize: '0.78rem', fontWeight: 600 }}>
                          Evaluated: {new Date(rec.finalizedAt).toLocaleDateString()}
                        </span>
                      ) : (
                        <span style={{ color: '#3B82F6', fontSize: '0.78rem', fontWeight: 600 }}>
                          Pending Doctor Review
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="submit"
                className="bdd-btn bdd-btn-primary"
                disabled={screeningSubmitting}
              >
                {screeningSubmitting ? 'Submitting Questionnaire...' : 'Submit Health Questionnaire'}
              </button>
              <Link to="/blood-donor/dashboard/appointments" className="bdd-btn bdd-btn-secondary">
                Back to Appointments
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
