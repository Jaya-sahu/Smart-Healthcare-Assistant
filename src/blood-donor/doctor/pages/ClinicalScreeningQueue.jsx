import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Eye,
  RefreshCw,
  User,
  Calendar,
  Activity,
  Heart,
  Thermometer,
  Scale,
  FileText,
  X
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import StatusBadge from '../../components/StatusBadge';
import './DoctorPages.css';

const ELIGIBILITY_FILTER_OPTIONS = ['All', 'Pending', 'Eligible', 'Temporarily Deferred', 'Permanently Ineligible'];

export default function ClinicalScreeningQueue() {
  const {
    screeningList,
    selectedScreening,
    screeningHistory,
    screeningLoading,
    screeningSubmitting,
    screeningError,
    loadScreeningList,
    loadScreeningDetails,
    submitEligibilityDecision,
    loadDonorScreeningHistory
  } = useBloodDonor();

  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeModalScreeningId, setActiveModalScreeningId] = useState(null);

  // Decision Form State
  const [decisionStatus, setDecisionStatus] = useState('');
  const [decisionRationale, setDecisionRationale] = useState('');
  const [deferralStartDate, setDeferralStartDate] = useState('');
  const [deferralEndDate, setDeferralEndDate] = useState('');
  const [clinicalMeasurements, setClinicalMeasurements] = useState({
    hemoglobinGdl: '',
    weightKg: '',
    systolicBp: '',
    diastolicBp: '',
    pulseBpm: '',
    temperatureCelsius: ''
  });
  const [formError, setFormError] = useState(null);
  const [confirmStep, setConfirmStep] = useState(false);

  // Load initial triage screening submissions
  useEffect(() => {
    loadScreeningList({}, 'doctor');
  }, [loadScreeningList]);

  // Filtered list
  const filteredSubmissions = useMemo(() => {
    return screeningList.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.id.toLowerCase().includes(q) ||
        (item.donorDetails?.fullName && item.donorDetails.fullName.toLowerCase().includes(q)) ||
        (item.appointmentDetails?.city && item.appointmentDetails.city.toLowerCase().includes(q));

      const matchesStatus = statusFilter === 'All' || item.eligibilityStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [screeningList, searchQuery, statusFilter]);

  // Open screening review modal and fetch details + history
  const handleOpenReview = async (id, donorId) => {
    setActiveModalScreeningId(id);
    setFormError(null);
    setConfirmStep(false);
    setDecisionStatus('');
    setDecisionRationale('');
    setDeferralStartDate('');
    setDeferralEndDate('');
    setClinicalMeasurements({
      hemoglobinGdl: '',
      weightKg: '',
      systolicBp: '',
      diastolicBp: '',
      pulseBpm: '',
      temperatureCelsius: ''
    });

    const res = await loadScreeningDetails(id, 'doctor');
    const phys = res.screening?.physiologicalMeasurements || res.screening?.clinicalMeasurements;
    if (res.success && phys) {
      setClinicalMeasurements({
        hemoglobinGdl: phys.hemoglobinGdl !== null && phys.hemoglobinGdl !== undefined ? String(phys.hemoglobinGdl) : '',
        weightKg: phys.weightKg !== null && phys.weightKg !== undefined ? String(phys.weightKg) : '',
        systolicBp: phys.bloodPressureSystolic !== undefined ? String(phys.bloodPressureSystolic) : (phys.systolicBp !== undefined ? String(phys.systolicBp) : ''),
        diastolicBp: phys.bloodPressureDiastolic !== undefined ? String(phys.bloodPressureDiastolic) : (phys.diastolicBp !== undefined ? String(phys.diastolicBp) : ''),
        pulseBpm: phys.pulseBpm !== null && phys.pulseBpm !== undefined ? String(phys.pulseBpm) : '',
        temperatureCelsius: phys.temperatureCelsius !== null && phys.temperatureCelsius !== undefined ? String(phys.temperatureCelsius) : ''
      });
    }

    if (donorId) {
      loadDonorScreeningHistory(donorId, 'doctor');
    }
  };

  const handleCloseModal = () => {
    setActiveModalScreeningId(null);
    setFormError(null);
    setConfirmStep(false);
  };

  // Submit clinical decision
  const handleSubmitDecision = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!decisionStatus) {
      setFormError('Please select a clinical eligibility determination.');
      return;
    }

    if (!decisionRationale.trim() || decisionRationale.trim().length < 5) {
      setFormError('A mandatory clinical rationale is required (minimum 5 characters).');
      return;
    }

    if (decisionStatus === 'Temporarily Deferred') {
      if (!deferralEndDate) {
        setFormError('Deferral end date is mandatory for a Temporarily Deferred decision.');
        return;
      }
      const s = deferralStartDate ? new Date(deferralStartDate).getTime() : Date.now();
      const end = new Date(deferralEndDate).getTime();
      if (end <= s) {
        setFormError('Deferral end date must be after deferral start date.');
        return;
      }
    }

    if (!confirmStep) {
      setConfirmStep(true);
      return;
    }

    // Build payload
    const payload = {
      eligibilityStatus: decisionStatus,
      decisionRationale: decisionRationale.trim()
    };

    if (decisionStatus === 'Temporarily Deferred') {
      payload.deferralStartDate = deferralStartDate || new Date().toISOString().split('T')[0];
      payload.deferralEndDate = deferralEndDate;
    }

    // Include measurements if provided
    const measurements = {};
    if (clinicalMeasurements.hemoglobinGdl !== '') measurements.hemoglobinGdl = Number(clinicalMeasurements.hemoglobinGdl);
    if (clinicalMeasurements.weightKg !== '') measurements.weightKg = Number(clinicalMeasurements.weightKg);
    if (clinicalMeasurements.systolicBp !== '') measurements.systolicBp = Number(clinicalMeasurements.systolicBp);
    if (clinicalMeasurements.diastolicBp !== '') measurements.diastolicBp = Number(clinicalMeasurements.diastolicBp);
    if (clinicalMeasurements.pulseBpm !== '') measurements.pulseBpm = Number(clinicalMeasurements.pulseBpm);
    if (clinicalMeasurements.temperatureCelsius !== '') measurements.temperatureCelsius = Number(clinicalMeasurements.temperatureCelsius);

    if (Object.keys(measurements).length > 0) {
      payload.clinicalMeasurements = measurements;
    }

    const res = await submitEligibilityDecision(activeModalScreeningId, payload);
    if (res.success) {
      setConfirmStep(false);
      // Reload list to refresh queue
      loadScreeningList({}, 'doctor');
    } else {
      setFormError(res.error || 'Failed to submit clinical decision.');
      setConfirmStep(false);
    }
  };

  const isFinalized = selectedScreening && selectedScreening.eligibilityStatus !== 'Pending' && selectedScreening.finalizedAt !== null;

  return (
    <div className="doc-screening-page">
      <div className="doc-card">
        <div className="doc-card-header">
          <div>
            <h2 className="doc-card-title">
              <ShieldCheck size={22} />
              <span>Donor Clinical Screening Queue</span>
            </h2>
            <div className="doc-card-subtitle">
              Physician-conducted pre-donation health screening and clinical eligibility verification.
            </div>
          </div>
          <button
            type="button"
            className="doc-btn doc-btn-secondary"
            onClick={() => loadScreeningList({ status: statusFilter !== 'All' ? statusFilter : undefined }, 'doctor')}
            disabled={screeningLoading}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <RefreshCw size={14} className={screeningLoading ? 'spin-slow' : ''} />
            <span>Refresh Queue</span>
          </button>
        </div>

        {/* Notice on Clinical Review vs Appointment Approval */}
        <div className="doc-notice-box" style={{ background: '#F8FAFC', borderColor: '#CBD5E1' }}>
          <AlertCircle size={20} color="#475569" />
          <div style={{ fontSize: '0.86rem', color: '#334155', lineHeight: 1.45 }}>
            <strong>Medical Governance Notice:</strong> Clinical eligibility evaluation is a separate medical clearance event from administrative appointment slot booking. All determinations are made by an authorized physician based on medical protocols.
          </div>
        </div>

        {screeningError && (
          <div style={{ margin: '1rem 0', padding: '0.85rem 1rem', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 'var(--radius-md)', color: '#991B1B', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={18} />
            <span>{screeningError}</span>
          </div>
        )}

        {/* Toolbar */}
        <div className="doc-toolbar">
          <div className="doc-search-wrapper">
            <Search size={18} className="doc-search-icon" />
            <input
              type="text"
              className="doc-search-input"
              placeholder="Search by Assessment ID, Donor Name, City..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="doc-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by Eligibility Status"
          >
            {ELIGIBILITY_FILTER_OPTIONS.map((st) => (
              <option key={st} value={st}>
                Status: {st}
              </option>
            ))}
          </select>
        </div>

        {/* Table / Queue */}
        {screeningLoading && screeningList.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#FAF5FF', borderRadius: 'var(--radius-lg)' }}>
            <RefreshCw size={36} color="var(--primary)" className="spin-slow" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.35rem' }}>
              Loading Screening Submissions...
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-light)', maxWidth: 420, margin: '0 auto' }}>
              Retrieving verified donor pre-donation questionnaires and clinical logs.
            </p>
          </div>
        ) : filteredSubmissions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#FAF5FF', borderRadius: 'var(--radius-lg)' }}>
            <ShieldCheck size={36} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.35rem' }}>
              No Screening Records Found
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-light)', maxWidth: 420, margin: '0 auto' }}>
              {statusFilter !== 'All'
                ? `No assessments found with status "${statusFilter}". Try resetting your filter.`
                : 'No donor screening questionnaires have been submitted yet.'}
            </p>
          </div>
        ) : (
          <div className="doc-table-wrapper">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>Assessment ID</th>
                  <th>Donor Details</th>
                  <th>Blood Group</th>
                  <th>Appointment Slot</th>
                  <th>Submission Date</th>
                  <th>Eligibility Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubmissions.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--primary)' }}>
                        {item.id}
                      </span>
                    </td>
                    <td>
                      <strong>{item.donorDetails?.fullName || 'Not provided'}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                        Age: {item.donorDetails?.age || 'N/A'} • {item.donorDetails?.city || 'Not provided'}
                      </div>
                    </td>
                    <td>
                      <span className="doc-blood-chip">{item.donorDetails?.bloodGroup || 'O+'}</span>
                    </td>
                    <td>
                      <div>{item.appointmentDetails?.appointmentDate || 'Not provided'}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                        {item.appointmentDetails?.appointmentTime || 'N/A'}
                      </div>
                    </td>
                    <td>
                      <div>
                        {item.assessmentDate
                          ? new Date(item.assessmentDate).toLocaleDateString()
                          : new Date(item.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`doc-badge ${
                          item.eligibilityStatus === 'Eligible'
                            ? 'success'
                            : item.eligibilityStatus === 'Temporarily Deferred'
                            ? 'warning'
                            : item.eligibilityStatus === 'Permanently Ineligible'
                            ? 'danger'
                            : 'neutral'
                        }`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          padding: '0.2rem 0.65rem',
                          borderRadius: 'var(--radius-full)',
                          fontSize: '0.78rem',
                          fontWeight: 700
                        }}
                      >
                        {item.eligibilityStatus === 'Eligible' && <CheckCircle2 size={12} />}
                        {item.eligibilityStatus === 'Temporarily Deferred' && <Clock size={12} />}
                        {item.eligibilityStatus === 'Permanently Ineligible' && <XCircle size={12} />}
                        {item.eligibilityStatus}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="doc-btn doc-btn-secondary"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                        onClick={() => handleOpenReview(item.id, item.donorId)}
                      >
                        <Eye size={13} />
                        <span>{item.eligibilityStatus === 'Pending' ? 'Evaluate' : 'View Record'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review & Decision Modal */}
      {activeModalScreeningId && selectedScreening && (
        <div className="doc-modal-backdrop" onClick={handleCloseModal}>
          <div className="doc-modal-card" style={{ maxWidth: 720 }} onClick={(e) => e.stopPropagation()}>
            <div className="doc-modal-header">
              <h3 className="doc-modal-title">
                <ShieldCheck size={20} color="var(--primary)" />
                <span>Clinical Screening Review: {selectedScreening.id}</span>
              </h3>
              <button
                type="button"
                className="doc-mobile-close"
                style={{ display: 'block' }}
                onClick={handleCloseModal}
              >
                <X size={20} />
              </button>
            </div>

            <div className="doc-modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
              {/* Donor Summary Card */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem',
                  background: 'var(--bg-surface)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)',
                  marginBottom: '1rem'
                }}
              >
                <div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    {selectedScreening.donorDetails?.fullName || 'Not provided'}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginTop: 2 }}>
                    Age: {selectedScreening.donorDetails?.age || 'N/A'} • Gender: {selectedScreening.donorDetails?.gender || 'N/A'} • Phone: {selectedScreening.donorDetails?.phone || 'Not provided'}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="doc-blood-chip" style={{ fontSize: '1rem', padding: '0.25rem 0.75rem' }}>
                    {selectedScreening.donorDetails?.bloodGroup || 'O+'}
                  </span>
                  <div style={{ marginTop: 4 }}>
                    <span
                      style={{
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        color:
                          selectedScreening.eligibilityStatus === 'Eligible'
                            ? '#059669'
                            : selectedScreening.eligibilityStatus === 'Temporarily Deferred'
                            ? '#D97706'
                            : selectedScreening.eligibilityStatus === 'Permanently Ineligible'
                            ? '#DC2626'
                            : '#6B7280'
                      }}
                    >
                      Status: {selectedScreening.eligibilityStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Section 1: Pre-Donation Questionnaire Responses */}
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <FileText size={16} color="var(--primary)" />
                  <span>Self-Reported Health Declarations</span>
                </h4>
                <div
                  style={{
                    background: '#FAF5FF',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.85rem 1rem',
                    fontSize: '0.86rem'
                  }}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-light)' }}>Chronic Illness: </span>
                      <strong>
                        {selectedScreening.questionnaireResponses?.hasChronicIllness === true
                          ? 'Yes (Reported)'
                          : selectedScreening.questionnaireResponses?.hasChronicIllness === false
                          ? 'No'
                          : 'Not provided'}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-light)' }}>Prescription Medications: </span>
                      <strong>
                        {selectedScreening.questionnaireResponses?.takingPrescriptionMedications === true
                          ? 'Yes (Reported)'
                          : selectedScreening.questionnaireResponses?.takingPrescriptionMedications === false
                          ? 'No'
                          : 'Not provided'}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-light)' }}>Recent Travel: </span>
                      <strong>
                        {selectedScreening.questionnaireResponses?.recentTravelHistory === true
                          ? 'Yes (Reported)'
                          : selectedScreening.questionnaireResponses?.recentTravelHistory === false
                          ? 'No'
                          : 'Not provided'}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-light)' }}>Recent Tattoos/Piercings: </span>
                      <strong>
                        {selectedScreening.questionnaireResponses?.recentTattoosOrPiercings === true
                          ? 'Yes (Reported)'
                          : selectedScreening.questionnaireResponses?.recentTattoosOrPiercings === false
                          ? 'No'
                          : 'Not provided'}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-light)' }}>Feeling Well Today: </span>
                      <strong>
                        {selectedScreening.questionnaireResponses?.feelingWellToday === true
                          ? 'Yes'
                          : selectedScreening.questionnaireResponses?.feelingWellToday === false
                          ? 'No (Unwell)'
                          : 'Not provided'}
                      </strong>
                    </div>
                  </div>
                  {selectedScreening.questionnaireResponses?.additionalDeclarationNotes && (
                    <div style={{ marginTop: '0.65rem', paddingTop: '0.65rem', borderTop: '1px solid var(--border-light)' }}>
                      <span style={{ color: 'var(--text-light)', display: 'block', marginBottom: 2 }}>Donor Notes:</span>
                      <em>"{selectedScreening.questionnaireResponses.additionalDeclarationNotes}"</em>
                    </div>
                  )}
                </div>
              </div>

              {/* Section 2: Clinical Physical Measurements */}
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Activity size={16} color="#059669" />
                  <span>Physiological Screening Measurements</span>
                </h4>
                {isFinalized ? (
                  <div
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-light)',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.85rem 1rem',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '0.75rem',
                      fontSize: '0.84rem'
                    }}
                  >
                    <div>
                      <span style={{ color: 'var(--text-light)', display: 'block' }}>Hemoglobin:</span>
                      <strong>
                        {(selectedScreening.physiologicalMeasurements?.hemoglobinGdl || selectedScreening.clinicalMeasurements?.hemoglobinGdl)
                          ? `${selectedScreening.physiologicalMeasurements?.hemoglobinGdl || selectedScreening.clinicalMeasurements?.hemoglobinGdl} g/dL`
                          : 'Not recorded'}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-light)', display: 'block' }}>Weight:</span>
                      <strong>
                        {(selectedScreening.physiologicalMeasurements?.weightKg || selectedScreening.clinicalMeasurements?.weightKg)
                          ? `${selectedScreening.physiologicalMeasurements?.weightKg || selectedScreening.clinicalMeasurements?.weightKg} kg`
                          : 'Not recorded'}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-light)', display: 'block' }}>Blood Pressure:</span>
                      <strong>
                        {(selectedScreening.physiologicalMeasurements?.bloodPressureSystolic && selectedScreening.physiologicalMeasurements?.bloodPressureDiastolic)
                          ? `${selectedScreening.physiologicalMeasurements.bloodPressureSystolic}/${selectedScreening.physiologicalMeasurements.bloodPressureDiastolic} mmHg`
                          : (selectedScreening.clinicalMeasurements?.systolicBp && selectedScreening.clinicalMeasurements?.diastolicBp)
                          ? `${selectedScreening.clinicalMeasurements.systolicBp}/${selectedScreening.clinicalMeasurements.diastolicBp} mmHg`
                          : 'Not recorded'}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-light)', display: 'block' }}>Pulse:</span>
                      <strong>
                        {(selectedScreening.physiologicalMeasurements?.pulseBpm || selectedScreening.clinicalMeasurements?.pulseBpm)
                          ? `${selectedScreening.physiologicalMeasurements?.pulseBpm || selectedScreening.clinicalMeasurements?.pulseBpm} bpm`
                          : 'Not recorded'}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-light)', display: 'block' }}>Temperature:</span>
                      <strong>
                        {(selectedScreening.physiologicalMeasurements?.temperatureCelsius || selectedScreening.clinicalMeasurements?.temperatureCelsius)
                          ? `${selectedScreening.physiologicalMeasurements?.temperatureCelsius || selectedScreening.clinicalMeasurements?.temperatureCelsius} °C`
                          : 'Not recorded'}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                    <div className="bdd-form-group">
                      <label className="bdd-form-label" style={{ fontSize: '0.8rem' }}>Hemoglobin (g/dL)</label>
                      <input
                        type="number"
                        step="0.1"
                        className="bdd-input"
                        placeholder="e.g. 14.2"
                        value={clinicalMeasurements.hemoglobinGdl}
                        onChange={(e) => setClinicalMeasurements({ ...clinicalMeasurements, hemoglobinGdl: e.target.value })}
                        disabled={screeningSubmitting}
                      />
                    </div>
                    <div className="bdd-form-group">
                      <label className="bdd-form-label" style={{ fontSize: '0.8rem' }}>Weight (kg)</label>
                      <input
                        type="number"
                        step="0.5"
                        className="bdd-input"
                        placeholder="e.g. 68"
                        value={clinicalMeasurements.weightKg}
                        onChange={(e) => setClinicalMeasurements({ ...clinicalMeasurements, weightKg: e.target.value })}
                        disabled={screeningSubmitting}
                      />
                    </div>
                    <div className="bdd-form-group">
                      <label className="bdd-form-label" style={{ fontSize: '0.8rem' }}>Systolic BP (mmHg)</label>
                      <input
                        type="number"
                        className="bdd-input"
                        placeholder="e.g. 120"
                        value={clinicalMeasurements.systolicBp}
                        onChange={(e) => setClinicalMeasurements({ ...clinicalMeasurements, systolicBp: e.target.value })}
                        disabled={screeningSubmitting}
                      />
                    </div>
                    <div className="bdd-form-group">
                      <label className="bdd-form-label" style={{ fontSize: '0.8rem' }}>Diastolic BP (mmHg)</label>
                      <input
                        type="number"
                        className="bdd-input"
                        placeholder="e.g. 80"
                        value={clinicalMeasurements.diastolicBp}
                        onChange={(e) => setClinicalMeasurements({ ...clinicalMeasurements, diastolicBp: e.target.value })}
                        disabled={screeningSubmitting}
                      />
                    </div>
                    <div className="bdd-form-group">
                      <label className="bdd-form-label" style={{ fontSize: '0.8rem' }}>Pulse (bpm)</label>
                      <input
                        type="number"
                        className="bdd-input"
                        placeholder="e.g. 72"
                        value={clinicalMeasurements.pulseBpm}
                        onChange={(e) => setClinicalMeasurements({ ...clinicalMeasurements, pulseBpm: e.target.value })}
                        disabled={screeningSubmitting}
                      />
                    </div>
                    <div className="bdd-form-group">
                      <label className="bdd-form-label" style={{ fontSize: '0.8rem' }}>Temperature (°C)</label>
                      <input
                        type="number"
                        step="0.1"
                        className="bdd-input"
                        placeholder="e.g. 36.6"
                        value={clinicalMeasurements.temperatureCelsius}
                        onChange={(e) => setClinicalMeasurements({ ...clinicalMeasurements, temperatureCelsius: e.target.value })}
                        disabled={screeningSubmitting}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Section 3: Finalized Decision Record OR Decision Form */}
              {isFinalized ? (
                <div
                  style={{
                    padding: '1rem',
                    background:
                      selectedScreening.eligibilityStatus === 'Eligible'
                        ? '#ECFDF5'
                        : selectedScreening.eligibilityStatus === 'Temporarily Deferred'
                        ? '#FEF3C7'
                        : '#FEF2F2',
                    border: `1px solid ${
                      selectedScreening.eligibilityStatus === 'Eligible'
                        ? '#A7F3D0'
                        : selectedScreening.eligibilityStatus === 'Temporarily Deferred'
                        ? '#FDE68A'
                        : '#FECACA'
                    }`,
                    borderRadius: 'var(--radius-md)',
                    marginBottom: '1.25rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                      Finalized Decision: {selectedScreening.eligibilityStatus}
                    </div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                      Finalized: {selectedScreening.finalizedAt ? new Date(selectedScreening.finalizedAt).toLocaleString() : 'N/A'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.86rem', marginBottom: '0.4rem' }}>
                    <strong>Clinical Rationale:</strong> {selectedScreening.decisionRationale}
                  </div>
                  {selectedScreening.eligibilityStatus === 'Temporarily Deferred' && (
                    <div style={{ fontSize: '0.84rem', color: '#B45309' }}>
                      <strong>Deferral Period:</strong> {selectedScreening.deferralStartDate || 'N/A'} to {selectedScreening.deferralEndDate || 'N/A'}
                    </div>
                  )}
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                    Evaluating Physician: <strong>{selectedScreening.doctorName || 'Attending Physician'}</strong> ({selectedScreening.doctorLicenseNumber || 'Verified'})
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitDecision} style={{ marginTop: '1rem' }}>
                  <div style={{ padding: '1rem', background: '#FFFFFF', border: '1.5px solid var(--primary)', borderRadius: 'var(--radius-md)', marginBottom: '1.25rem' }}>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <CheckCircle2 size={18} color="var(--primary)" />
                      <span>Physician Clinical Decision Sign-off</span>
                    </h4>

                    {formError && (
                      <div style={{ marginBottom: '0.75rem', padding: '0.65rem 0.85rem', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 'var(--radius-md)', color: '#991B1B', fontSize: '0.84rem' }}>
                        {formError}
                      </div>
                    )}

                    {/* Radio Select for Status */}
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem', cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="decisionStatus"
                          value="Eligible"
                          checked={decisionStatus === 'Eligible'}
                          onChange={(e) => setDecisionStatus(e.target.value)}
                          disabled={screeningSubmitting}
                        />
                        <strong style={{ color: '#059669' }}>Eligible for Collection</strong>
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem', cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="decisionStatus"
                          value="Temporarily Deferred"
                          checked={decisionStatus === 'Temporarily Deferred'}
                          onChange={(e) => setDecisionStatus(e.target.value)}
                          disabled={screeningSubmitting}
                        />
                        <strong style={{ color: '#D97706' }}>Temporarily Deferred</strong>
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem', cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="decisionStatus"
                          value="Permanently Ineligible"
                          checked={decisionStatus === 'Permanently Ineligible'}
                          onChange={(e) => setDecisionStatus(e.target.value)}
                          disabled={screeningSubmitting}
                        />
                        <strong style={{ color: '#DC2626' }}>Permanently Ineligible</strong>
                      </label>
                    </div>

                    {/* Deferral Date Inputs (if Temporarily Deferred) */}
                    {decisionStatus === 'Temporarily Deferred' && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem', background: '#FFFBEB', padding: '0.75rem', borderRadius: 'var(--radius-md)' }}>
                        <div className="bdd-form-group">
                          <label className="bdd-form-label" style={{ fontSize: '0.8rem' }}>Deferral Start Date</label>
                          <input
                            type="date"
                            className="bdd-input"
                            value={deferralStartDate}
                            onChange={(e) => setDeferralStartDate(e.target.value)}
                            disabled={screeningSubmitting}
                          />
                        </div>
                        <div className="bdd-form-group">
                          <label className="bdd-form-label" style={{ fontSize: '0.8rem' }}>
                            Deferral End Date <span style={{ color: '#DC2626' }}>*</span>
                          </label>
                          <input
                            type="date"
                            className="bdd-input"
                            value={deferralEndDate}
                            onChange={(e) => setDeferralEndDate(e.target.value)}
                            required
                            disabled={screeningSubmitting}
                          />
                        </div>
                      </div>
                    )}

                    {/* Decision Rationale */}
                    <div className="bdd-form-group" style={{ marginBottom: '1rem' }}>
                      <label className="bdd-form-label" style={{ fontSize: '0.84rem' }}>
                        Clinical Decision Rationale <span style={{ color: '#DC2626' }}>*</span>
                      </label>
                      <textarea
                        rows={3}
                        className="bdd-textarea"
                        placeholder="Provide medical justification (e.g. baseline vitals verified, acute infection protocol, travel window)..."
                        value={decisionRationale}
                        onChange={(e) => setDecisionRationale(e.target.value)}
                        required
                        disabled={screeningSubmitting}
                      />
                    </div>

                    {confirmStep ? (
                      <div style={{ padding: '0.75rem 1rem', background: '#FEF3C7', border: '1px solid #FDE68A', borderRadius: 'var(--radius-md)', marginBottom: '0.75rem' }}>
                        <h5 style={{ margin: '0 0 0.35rem 0', fontWeight: 700, color: '#92400E', fontSize: '0.9rem' }}>
                          Confirm Decision Submission
                        </h5>
                        <div style={{ fontSize: '0.86rem', color: '#92400E', marginBottom: '0.5rem', fontWeight: 500 }}>
                          ⚠️ Please confirm: This decision will permanently finalize this assessment and lock it as immutable.
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            type="submit"
                            className="doc-btn doc-btn-primary"
                            disabled={screeningSubmitting}
                          >
                            {screeningSubmitting ? 'Signing Off...' : 'Yes, Confirm & Finalize Assessment'}
                          </button>
                          <button
                            type="button"
                            className="doc-btn doc-btn-secondary"
                            onClick={() => setConfirmStep(false)}
                            disabled={screeningSubmitting}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="submit"
                        className="doc-btn doc-btn-primary"
                        disabled={screeningSubmitting}
                      >
                        Sign Off Clinical Decision
                      </button>
                    )}
                  </div>
                </form>
              )}

              {/* Section 4: Chronological Screening History */}
              <div>
                <h4 style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Clock size={16} color="var(--primary)" />
                  <span>Donor Screening History & Audit Lineage</span>
                </h4>
                {screeningHistory.length === 0 ? (
                  <div style={{ padding: '0.85rem', background: '#F8FAFC', borderRadius: 'var(--radius-md)', fontSize: '0.82rem', color: 'var(--text-light)', textAlign: 'center' }}>
                    No previous screening records recorded for this donor.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {screeningHistory.map((hist) => (
                      <div
                        key={hist.id}
                        style={{
                          padding: '0.65rem 0.85rem',
                          background: hist.id === selectedScreening.id ? '#FAF5FF' : '#FFFFFF',
                          border: `1px solid ${hist.id === selectedScreening.id ? 'var(--primary)' : 'var(--border-light)'}`,
                          borderRadius: 'var(--radius-md)',
                          fontSize: '0.82rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between'
                        }}
                      >
                        <div>
                          <strong>{hist.id}</strong> — Status: <span style={{ fontWeight: 700 }}>{hist.eligibilityStatus}</span>
                          <div style={{ color: 'var(--text-light)', marginTop: 2 }}>
                            {hist.finalizedAt ? `Finalized by ${hist.doctorName || 'Doctor'} on ${new Date(hist.finalizedAt).toLocaleDateString()}` : `Created on ${new Date(hist.createdAt).toLocaleDateString()} (Pending)`}
                          </div>
                        </div>
                        {hist.id === selectedScreening.id && (
                          <span style={{ fontSize: '0.72rem', background: 'var(--primary)', color: '#FFF', padding: '0.15rem 0.45rem', borderRadius: 'var(--radius-full)' }}>
                            Current
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="doc-modal-footer">
              <button
                type="button"
                className="doc-btn doc-btn-secondary"
                onClick={handleCloseModal}
              >
                Close Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
