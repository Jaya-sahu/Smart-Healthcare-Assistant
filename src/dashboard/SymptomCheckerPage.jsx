import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  RotateCcw,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  Plus,
  X,
  Clock,
  Activity,
  Check,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  AlertCircle
} from 'lucide-react';
import { aiApi } from '../services/api';

const COMMON_SYMPTOM_OPTIONS = [
  { id: 'headache', label: 'Headache & Migraine Tension', category: 'Neurological / Stress' },
  { id: 'cough', label: 'Cough & Chest Congestion', category: 'Respiratory' },
  { id: 'throat', label: 'Sore Throat & Swallowing Discomfort', category: 'ENT' },
  { id: 'fatigue', label: 'Fatigue & Low Energy Levels', category: 'General' },
  { id: 'fever', label: 'Mild Fever (< 100.5°F)', category: 'Systemic' },
  { id: 'congestion', label: 'Nasal Congestion & Sneezing', category: 'ENT / Allergy' },
  { id: 'joints', label: 'Joint Stiffness & Muscle Aches', category: 'Musculoskeletal' },
  { id: 'nausea', label: 'Mild Nausea & Digestive Upset', category: 'Gastrointestinal' },
  { id: 'rash', label: 'Localized Skin Rash & Itching', category: 'Dermatology' },
  { id: 'dizziness', label: 'Dizziness or Lightheadedness on Standing', category: 'Cardiovascular' }
];

const DURATION_OPTIONS = [
  { id: '< 24h', label: 'Less than 24 Hours', desc: 'Onset within the last day; acute initial symptoms.' },
  { id: '1-3 days', label: '1 to 3 Days', desc: 'Short-term acute symptoms ongoing for a few days.' },
  { id: '4-7 days', label: '4 to 7 Days', desc: 'Subacute symptoms persisting for up to a full week.' },
  { id: '> 1 week', label: 'More than 1 Week', desc: 'Prolonged or lingering symptoms requiring clinical review.' }
];

const SEVERITY_OPTIONS = [
  {
    id: 'mild',
    label: 'Mild Discomfort',
    desc: 'Noticeable symptoms, but does not disrupt work, study, or sleep. Manageable with rest.'
  },
  {
    id: 'moderate',
    label: 'Moderate Impact',
    desc: 'Discomfort causes noticeable interference with daily focus, physical chores, or restful sleep.'
  },
  {
    id: 'severe',
    label: 'Significant / Severe',
    desc: 'Pronounced distress substantially restricting normal functioning. Prompt review advised.'
  }
];

export default function SymptomCheckerPage() {
  // Stepper state: 1 to 5
  const [currentStep, setCurrentStep] = useState(1);

  // Form State
  const [selectedSymptoms, setSelectedSymptoms] = useState(['Headache & Migraine Tension']);
  const [customSymptomInput, setCustomSymptomInput] = useState('');
  const [duration, setDuration] = useState('1-3 days');
  const [severity, setSeverity] = useState('moderate');
  const [hasAllergies, setHasAllergies] = useState(true);
  const [isTakingMed, setIsTakingMed] = useState(false);

  // Result & AI state
  const [triageResult, setTriageResult] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationError, setEvaluationError] = useState(null);

  // Symptom selection toggle
  const toggleSymptom = (label) => {
    if (selectedSymptoms.includes(label)) {
      if (selectedSymptoms.length > 1) {
        setSelectedSymptoms(selectedSymptoms.filter((s) => s !== label));
      }
    } else {
      setSelectedSymptoms([...selectedSymptoms, label]);
    }
  };

  // Add custom symptom
  const handleAddCustom = (e) => {
    e.preventDefault();
    if (customSymptomInput.trim() && !selectedSymptoms.includes(customSymptomInput.trim())) {
      setSelectedSymptoms([...selectedSymptoms, customSymptomInput.trim()]);
      setCustomSymptomInput('');
    }
  };

  const handleRemoveSymptom = (symToRemove) => {
    if (selectedSymptoms.length > 1) {
      setSelectedSymptoms(selectedSymptoms.filter((s) => s !== symToRemove));
    }
  };

  // Evaluate logic connected to live AI Backend
  const handleEvaluate = async () => {
    if (isEvaluating) return;
    if (selectedSymptoms.length === 0) return;

    setIsEvaluating(true);
    setEvaluationError(null);
    setCurrentStep(5);

    const durationLabel = DURATION_OPTIONS.find((d) => d.id === duration)?.label || duration;
    const severityLabel = SEVERITY_OPTIONS.find((s) => s.id === severity)?.label || severity;
    const allergyInfo = hasAllergies ? 'Has reported allergies.' : 'No known allergies reported.';
    const medInfo = isTakingMed ? 'Currently taking over-the-counter medications.' : 'Not currently taking related medications.';

    const prompt = `Patient reported symptoms: ${selectedSymptoms.join(', ')}. Duration: ${durationLabel}. Severity: ${severityLabel}. Context: ${allergyInfo} ${medInfo}. Please provide educational health literacy guidance, common non-definitive explanations, home comfort tips, red flags to watch for, and recommended hospital specialty for clinical review.`;

    // Determine recommended department and physician for appointment booking CTA
    const symString = selectedSymptoms.join(' ').toLowerCase();
    let department = 'General Medicine';
    let recommendedPhysician = 'Dr. Elena Rostova';

    if (symString.includes('throat') || symString.includes('nasal') || symString.includes('congestion')) {
      department = 'ENT (Ear, Nose & Throat Center)';
      recommendedPhysician = 'Dr. Priya Patel';
    } else if (symString.includes('skin') || symString.includes('rash') || symString.includes('itching')) {
      department = 'Dermatology & Skin Wellness';
      recommendedPhysician = 'Dr. Marcus Vance';
    } else if (symString.includes('dizziness') || symString.includes('chest') || symString.includes('heart')) {
      department = 'Cardiovascular Health';
      recommendedPhysician = 'Dr. Ali Smith';
    } else if (symString.includes('joint') || symString.includes('muscle')) {
      department = 'Orthopedic & Sports Medicine';
      recommendedPhysician = 'Dr. James Wilson';
    }

    try {
      const response = await aiApi.chat({
        message: prompt,
        history: []
      });

      const { provider, data } = response;
      const isEmergency = Boolean(data?.isEmergency);

      setTriageResult({
        provider: provider || 'educational-simulation',
        isEmergency,
        urgency: isEmergency ? 'emergency' : (severity === 'severe' || duration === '> 1 week' ? 'moderate' : 'routine'),
        title: data?.tag || (isEmergency ? 'Emergency Medical Alert (Immediate Action Required)' : 'Structured Health Literacy Guidance'),
        summary: data?.summary || '',
        department,
        recommendedPhysician,
        symptoms: [...selectedSymptoms],
        duration: durationLabel,
        severity: severityLabel,
        recommendations: Array.isArray(data?.points) && data.points.length > 0
          ? data.points
          : [
              'Maintain adequate oral hydration and restful sleep.',
              'Keep a symptom timeline diary noting triggers and progression.',
              `Schedule a clinical consultation with ${department} for professional diagnosis.`
            ],
        lifestyleTips: Array.isArray(data?.lifestyleTips) ? data.lifestyleTips : [],
        redFlags: data?.redFlags || null,
        disclaimer: 'Educational AI Guidance — Not a Medical Diagnosis. Developed for B.Tech project presentation only.'
      });
    } catch (err) {
      let userErrMsg = err.message || 'Unable to connect to the AI evaluation service. Please verify your network and server connection.';
      if (err.status === 429) {
        userErrMsg = 'AI evaluation limit exceeded (maximum 20 requests per 15 minutes). Please wait a few moments before trying again.';
      } else if (err.status === 401) {
        userErrMsg = 'Your session has expired. Please sign in again to evaluate symptoms.';
      }
      setEvaluationError(userErrMsg);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleReset = () => {
    setSelectedSymptoms(['Headache & Migraine Tension']);
    setDuration('1-3 days');
    setSeverity('moderate');
    setTriageResult(null);
    setEvaluationError(null);
    setIsEvaluating(false);
    setCurrentStep(1);
  };

  const stepsList = [
    { number: 1, title: 'Select Symptoms' },
    { number: 2, title: 'Custom Symptoms' },
    { number: 3, title: 'Select Duration' },
    { number: 4, title: 'Select Severity' },
    { number: 5, title: 'AI Guidance' }
  ];

  return (
    <div className="symptom-checker-page">
      {/* Page Header */}
      <div className="page-header-row">
        <div className="page-title-group">
          <h1>Symptom Triage Checker</h1>
          <p>
            Structured 5-step triage evaluation tool with algorithmic educational guidance.
          </p>
        </div>

        <div className="page-header-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={handleReset} disabled={isEvaluating}>
            <RotateCcw size={15} />
            <span>Reset Wizard</span>
          </button>
        </div>
      </div>

      {/* Visible Step Indicator Stepper */}
      <div className="symptom-stepper-container">
        {stepsList.map((st) => {
          const isCurrent = currentStep === st.number;
          const isCompleted = currentStep > st.number;
          return (
            <div
              key={st.number}
              className={`symptom-step-item ${isCurrent ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
              onClick={() => {
                if (isEvaluating) return;
                if (isCompleted || (st.number <= 4 && triageResult)) {
                  setCurrentStep(st.number);
                }
              }}
              style={{ cursor: isEvaluating ? 'not-allowed' : (isCompleted ? 'pointer' : 'default') }}
            >
              <div className="symptom-step-circle">
                {isCompleted ? <Check size={14} strokeWidth={3} /> : st.number}
              </div>
              <span className="symptom-step-label">{st.title}</span>
            </div>
          );
        })}
      </div>

      {/* ====================================================================
          SECTION 1: Select Symptoms
          ==================================================================== */}
      {currentStep === 1 && (
        <div className="symptom-step-card">
          <div className="symptom-step-header">
            <div className="symptom-step-title">
              <span className="step-badge">Section 1</span>
              <h2>Select Common Symptoms</h2>
            </div>
            <p className="symptom-step-subtitle">
              Choose one or more symptoms that best describe your current physical state. Click to select or deselect.
            </p>
          </div>

          <div className="symptom-cards-grid">
            {COMMON_SYMPTOM_OPTIONS.map((sym) => {
              const isSelected = selectedSymptoms.includes(sym.label);
              return (
                <div
                  key={sym.id}
                  className={`symptom-selectable-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => toggleSymptom(sym.label)}
                >
                  <div className="selectable-card-top">
                    <span className="selectable-card-cat">{sym.category}</span>
                    <div className="selectable-card-check">
                      {isSelected && <Check size={14} strokeWidth={3} />}
                    </div>
                  </div>
                  <div className="selectable-card-label">{sym.label}</div>
                </div>
              );
            })}
          </div>

          <div className="symptom-step-footer">
            <span style={{ fontSize: '0.875rem', color: 'var(--text-light)', fontWeight: 600 }}>
              {selectedSymptoms.length} symptom{selectedSymptoms.length > 1 ? 's' : ''} selected
            </span>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setCurrentStep(2)}
              disabled={selectedSymptoms.length === 0}
            >
              <span>Continue to Custom Symptoms</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          SECTION 2: Enter Custom Symptoms
          ==================================================================== */}
      {currentStep === 2 && (
        <div className="symptom-step-card">
          <div className="symptom-step-header">
            <div className="symptom-step-title">
              <span className="step-badge">Section 2</span>
              <h2>Enter Custom or Additional Symptoms</h2>
            </div>
            <p className="symptom-step-subtitle">
              Add any specific symptoms not covered in the previous checklist, or refine your selected list.
            </p>
          </div>

          {/* Current Selection Tags */}
          <div style={{ marginBottom: '1.75rem' }}>
            <label className="form-label" style={{ fontWeight: 700 }}>
              Current Symptoms for Evaluation ({selectedSymptoms.length}):
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '0.5rem' }}>
              {selectedSymptoms.map((sym, idx) => (
                <span
                  key={idx}
                  style={{
                    background: 'var(--bg-lavender-tint)',
                    border: '1.5px solid var(--primary)',
                    color: 'var(--primary)',
                    padding: '0.45rem 0.85rem',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem'
                  }}
                >
                  <span>{sym}</span>
                  {selectedSymptoms.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSymptom(sym)}
                      style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', display: 'flex' }}
                      title="Remove symptom"
                    >
                      <X size={14} />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>

          {/* Add custom symptom input */}
          <form onSubmit={handleAddCustom} style={{ marginBottom: '2rem' }}>
            <label htmlFor="custom-sym-input" className="form-label">
              Add Another Symptom (Optional):
            </label>
            <div style={{ display: 'flex', gap: '0.75rem', maxWidth: '520px' }}>
              <input
                id="custom-sym-input"
                type="text"
                className="form-input"
                placeholder="e.g. Mild ear pressure, persistent dry throat..."
                value={customSymptomInput}
                onChange={(e) => setCustomSymptomInput(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-secondary"
                disabled={!customSymptomInput.trim()}
              >
                <Plus size={16} />
                <span>Add</span>
              </button>
            </div>
          </form>

          {/* Baseline Health Context Checkboxes */}
          <div style={{ background: 'var(--bg-surface)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)', marginBottom: '0.75rem' }}>
              Baseline Clinical Context:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <label className="form-checkbox-label">
                <input
                  type="checkbox"
                  checked={hasAllergies}
                  onChange={(e) => setHasAllergies(e.target.checked)}
                />
                <span>I have documented seasonal allergies or sensitivities (e.g. Allergic Rhinitis)</span>
              </label>
              <label className="form-checkbox-label">
                <input
                  type="checkbox"
                  checked={isTakingMed}
                  onChange={(e) => setIsTakingMed(e.target.checked)}
                />
                <span>Currently taking over-the-counter antihistamines or analgesics</span>
              </label>
            </div>
          </div>

          <div className="symptom-step-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCurrentStep(1)}
            >
              <ChevronLeft size={16} />
              <span>Previous: Select Symptoms</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setCurrentStep(3)}
              disabled={selectedSymptoms.length === 0}
            >
              <span>Continue to Duration</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          SECTION 3: Select Duration
          ==================================================================== */}
      {currentStep === 3 && (
        <div className="symptom-step-card">
          <div className="symptom-step-header">
            <div className="symptom-step-title">
              <span className="step-badge">Section 3</span>
              <h2>Select Symptom Duration</h2>
            </div>
            <p className="symptom-step-subtitle">
              How long have you been experiencing these noticeable symptoms?
            </p>
          </div>

          <div className="duration-options-grid">
            {DURATION_OPTIONS.map((opt) => {
              const isSelected = duration === opt.id;
              return (
                <div
                  key={opt.id}
                  className={`duration-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => setDuration(opt.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Clock size={18} color={isSelected ? 'var(--primary)' : 'var(--text-light)'} />
                      <strong style={{ fontSize: '1.05rem', color: isSelected ? 'var(--primary)' : 'var(--text-main)' }}>
                        {opt.label}
                      </strong>
                    </div>
                    <div className="selectable-card-check">
                      {isSelected && <Check size={14} strokeWidth={3} />}
                    </div>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                    {opt.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="symptom-step-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCurrentStep(2)}
            >
              <ChevronLeft size={16} />
              <span>Previous: Custom Symptoms</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setCurrentStep(4)}
            >
              <span>Continue to Severity</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          SECTION 4: Select Severity
          ==================================================================== */}
      {currentStep === 4 && (
        <div className="symptom-step-card">
          <div className="symptom-step-header">
            <div className="symptom-step-title">
              <span className="step-badge">Section 4</span>
              <h2>Select Perceived Severity</h2>
            </div>
            <p className="symptom-step-subtitle">
              How significantly do these symptoms impact your daily comfort, work, and sleep?
            </p>
          </div>

          <div className="severity-options-grid">
            {SEVERITY_OPTIONS.map((sev) => {
              const isSelected = severity === sev.id;
              return (
                <div
                  key={sev.id}
                  className={`severity-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => setSeverity(sev.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Activity size={18} color={isSelected ? 'var(--primary)' : 'var(--text-light)'} />
                      <strong style={{ fontSize: '1.05rem', color: isSelected ? 'var(--primary)' : 'var(--text-main)' }}>
                        {sev.label}
                      </strong>
                    </div>
                    <div className="selectable-card-check">
                      {isSelected && <Check size={14} strokeWidth={3} />}
                    </div>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                    {sev.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Pre-evaluation Summary Box */}
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.25rem 1.5rem',
              marginTop: '2rem'
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.925rem', color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              Summary of Inputs Ready for Evaluation:
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', fontSize: '0.85rem' }}>
              <div>
                <span style={{ color: 'var(--text-light)' }}>Symptoms:</span>{' '}
                <strong>{selectedSymptoms.join(', ')}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-light)' }}>Duration:</span>{' '}
                <strong>{DURATION_OPTIONS.find((d) => d.id === duration)?.label}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-light)' }}>Severity:</span>{' '}
                <strong>{SEVERITY_OPTIONS.find((s) => s.id === severity)?.label}</strong>
              </div>
            </div>
          </div>

          <div className="symptom-step-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCurrentStep(3)}
              disabled={isEvaluating}
            >
              <ChevronLeft size={16} />
              <span>Previous: Duration</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '0.75rem 1.75rem' }}
              onClick={handleEvaluate}
              disabled={isEvaluating || selectedSymptoms.length === 0}
            >
              {isEvaluating ? (
                <>
                  <Activity size={18} className="spin-slow" />
                  <span>Evaluating with AI Assistant...</span>
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  <span>Evaluate Symptoms with AI</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          SECTION 5: AI Guidance & Triage Evaluation Card
          ==================================================================== */}
      {currentStep === 5 && (
        <>
          {isEvaluating && (
            <div className="symptom-step-card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  background: 'var(--bg-lavender-tint)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--primary)',
                  marginBottom: '1.25rem'
                }}
              >
                <Activity size={28} className="spin-slow" />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
                Consulting AI Assistant...
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', maxWidth: '480px', margin: '0 auto' }}>
                Formulating structured educational guidance based on your reported symptoms, duration, and severity.
              </p>
            </div>
          )}

          {!isEvaluating && evaluationError && (
            <div className="symptom-step-card" style={{ textAlign: 'center', padding: '3rem 1.5rem', border: '2px solid #FCA5A5' }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  background: '#FEE2E2',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#DC2626',
                  marginBottom: '1.25rem'
                }}
              >
                <AlertCircle size={28} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#991B1B', marginBottom: '0.5rem' }}>
                Unable to Complete AI Evaluation
              </h3>
              <p style={{ color: '#7F1D1D', fontSize: '0.925rem', maxWidth: '480px', margin: '0 auto 1.5rem auto' }}>
                {evaluationError}
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setCurrentStep(4)}
                >
                  <ChevronLeft size={16} />
                  <span>Back to Selections</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleEvaluate}
                >
                  <RefreshCw size={16} />
                  <span>Retry Evaluation</span>
                </button>
              </div>
            </div>
          )}

          {!isEvaluating && !evaluationError && triageResult && (
            <div className="symptom-step-card triage-result-card" style={triageResult.isEmergency ? { borderColor: '#EF4444' } : {}}>
              {/* Emergency Banner */}
              {triageResult.isEmergency ? (
                <div
                  className="emergency-triage-banner"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1.25rem 1.5rem',
                    background: '#FEF2F2',
                    border: '2px solid #EF4444',
                    borderRadius: 'var(--radius-lg)',
                    marginBottom: '1.75rem',
                    color: '#991B1B',
                    flexWrap: 'wrap',
                    gap: '1rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        background: '#EF4444',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      <AlertTriangle size={26} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#DC2626', marginBottom: '0.25rem' }}>
                        Critical Emergency Notice — Immediate Medical Care Required
                      </div>
                      <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0, lineHeight: 1.25, color: '#991B1B' }}>
                        Call Emergency Helpline: 112 Immediately
                      </h2>
                    </div>
                  </div>
                  <span className="status-pill danger" style={{ fontSize: '0.8rem', background: '#FEE2E2', color: '#B91C1C', borderColor: '#FCA5A5' }}>
                    High-Acuity Emergency
                  </span>
                </div>
              ) : (
                /* Normal Triage Result Banner */
                <div className="triage-result-banner">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                    <div className="triage-result-icon-box">
                      <ShieldCheck size={26} />
                    </div>
                    <div>
                      <div className="triage-result-pill">
                        Educational AI Guidance — Not a Medical Diagnosis
                      </div>
                      <h2 className="triage-result-title">{triageResult.title}</h2>
                    </div>
                  </div>
                  <span className={`status-pill ${triageResult.provider === 'gemini' ? 'success' : 'purple'}`} style={{ fontSize: '0.8rem' }}>
                    {triageResult.provider === 'gemini' ? 'Gemini AI' : 'Educational Fallback'}
                  </span>
                </div>
              )}

              {/* AI Summary Section */}
              {triageResult.summary && (
                <div style={{ background: triageResult.isEmergency ? '#FFF5F5' : 'var(--bg-surface)', border: `1px solid ${triageResult.isEmergency ? '#FED7D7' : 'var(--border-light)'}`, borderRadius: 'var(--radius-md)', padding: '1.15rem 1.25rem', marginBottom: '1.5rem', lineHeight: 1.6, color: triageResult.isEmergency ? '#9B2C2C' : 'var(--text-main)', fontSize: '0.95rem' }}>
                  <strong style={{ display: 'block', marginBottom: '0.35rem', color: triageResult.isEmergency ? '#9B2C2C' : 'var(--primary)' }}>
                    {triageResult.isEmergency ? 'Emergency Assessment Summary:' : 'Clinical Guidance Summary:'}
                  </strong>
                  {triageResult.summary}
                </div>
              )}

              {/* Evaluated Parameters Snapshot */}
              <div className="triage-params-snapshot">
                <div className="triage-param-box">
                  <span className="triage-param-label">EVALUATED SYMPTOMS</span>
                  <div className="triage-param-val">{triageResult.symptoms.join(', ')}</div>
                </div>
                <div className="triage-param-box">
                  <span className="triage-param-label">DURATION & SEVERITY</span>
                  <div className="triage-param-val">{triageResult.duration} • {triageResult.severity}</div>
                </div>
                <div className="triage-param-box">
                  <span className="triage-param-label">RECOMMENDED DEPARTMENT</span>
                  <div className="triage-param-val" style={{ color: 'var(--primary)', fontWeight: 800 }}>
                    {triageResult.department}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', marginTop: 2 }}>
                    Physician: {triageResult.recommendedPhysician}
                  </div>
                </div>
              </div>

              {/* Structured Recommendations List */}
              {triageResult.recommendations && triageResult.recommendations.length > 0 && (
                <div className="triage-guidelines-box">
                  <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.75rem' }}>
                    {triageResult.isEmergency ? 'Critical Safety Directives:' : 'Educational Recommendations & Guidance:'}
                  </h4>
                  <ul className="triage-guidelines-list">
                    {triageResult.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Lifestyle / Ergonomic Tips (if provided by Gemini) */}
              {triageResult.lifestyleTips && triageResult.lifestyleTips.length > 0 && !triageResult.isEmergency && (
                <div className="triage-guidelines-box" style={{ background: '#F8FAFC' }}>
                  <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.75rem' }}>
                    Wellness & Supportive Care Considerations:
                  </h4>
                  <ul className="triage-guidelines-list">
                    {triageResult.lifestyleTips.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Red Flags / Emergency Warnings */}
              {triageResult.redFlags && (
                <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 'var(--radius-md)', padding: '1rem 1.25rem', marginBottom: '1.75rem', color: '#92400E', fontSize: '0.875rem', lineHeight: 1.5 }}>
                  <strong style={{ color: '#B45309' }}>Red Flag Notice: </strong>
                  {triageResult.redFlags}
                </div>
              )}

              {/* Action Row */}
              <div className="triage-result-footer">
                <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', fontStyle: 'italic', maxWidth: '400px' }}>
                  {triageResult.disclaimer}
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setCurrentStep(1)}
                  >
                    <ChevronLeft size={16} />
                    <span>Modify Selections</span>
                  </button>
                  <Link to="/dashboard/appointments" className="btn btn-primary btn-sm">
                    <Calendar size={16} />
                    <span>Book Consultation with {triageResult.recommendedPhysician}</span>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
