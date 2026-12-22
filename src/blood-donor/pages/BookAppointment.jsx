import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarPlus,
  Calendar,
  Clock,
  MapPin,
  Phone,
  FileText,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ArrowRight
} from 'lucide-react';
import { useBloodDonor } from '../context/BloodDonorContext';
import './DonorPages.css';

const TIME_SLOTS = [
  '09:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:30 AM - 12:30 PM',
  '02:00 PM - 03:00 PM',
  '03:30 PM - 04:30 PM',
  '04:30 PM - 05:30 PM'
];

export default function BookAppointment() {
  const navigate = useNavigate();
  const { profile, hasDonorProfile, profileLoading, bookAppointment, bookingAppointment } = useBloodDonor();

  const [formData, setFormData] = useState({
    preferredDate: '',
    preferredTime: TIME_SLOTS[0],
    city: profile?.city || '',
    preferredArea: profile?.area || '',
    contactNumber: profile?.phone || profile?.mobileNumber || '',
    additionalInfo: ''
  });

  // Sync city and contact number when profile loads asynchronously
  useEffect(() => {
    if (profile) {
      setFormData((prev) => ({
        ...prev,
        city: prev.city || profile.city || '',
        contactNumber: prev.contactNumber || profile.phone || profile.mobileNumber || ''
      }));
    }
  }, [profile]);

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submittedAppointment, setSubmittedAppointment] = useState(null);

  // Compute tomorrow's date string as minimum appointment date
  const tomorrowStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  })();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    setServerError('');
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.preferredDate) {
      newErrors.preferredDate = 'Please select a preferred appointment date.';
    } else if (formData.preferredDate < tomorrowStr) {
      newErrors.preferredDate = 'Appointments must be booked at least 24 hours in advance.';
    }

    if (!formData.preferredTime) {
      newErrors.preferredTime = 'Please select a preferred time slot.';
    }

    if (!formData.city.trim()) {
      newErrors.city = 'Please enter your city.';
    }

    if (!formData.preferredArea.trim()) {
      newErrors.preferredArea = 'Please enter your preferred area or district.';
    }

    if (!formData.contactNumber.trim()) {
      newErrors.contactNumber = 'Contact phone number is required.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setServerError('');
    const result = await bookAppointment(formData);
    if (result && result.success && result.appointment) {
      setSubmittedAppointment(result.appointment);
    } else if (result && result.error) {
      setServerError(result.error);
    }
  };

  const handleReset = () => {
    setSubmittedAppointment(null);
    setFormData({
      preferredDate: '',
      preferredTime: TIME_SLOTS[0],
      city: profile.city || '',
      preferredArea: profile.area || '',
      contactNumber: profile.mobileNumber || '',
      additionalInfo: ''
    });
  };

  if (!hasDonorProfile && !profileLoading) {
    return (
      <div className="bdd-book-page">
        <div className="bdd-card" style={{ padding: '3rem 2rem', textAlign: 'center' }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: '#FEF2F2',
              color: '#DC2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem'
            }}
          >
            <AlertCircle size={32} />
          </div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
            Voluntary Donor Registration Required
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', maxWidth: 480, margin: '0 auto 1.5rem', lineHeight: '1.5' }}>
            Hospital policy requires voluntary blood donors to register their donor profile and blood group before scheduling an appointment.
          </p>
          <Link to="/blood-donor/dashboard/profile" className="bdd-btn bdd-btn-primary">
            <span>Complete Donor Registration</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bdd-book-page">
      {/* Confirmation State */}
      {submittedAppointment ? (
        <div className="bdd-card" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              background: '#ECFDF5',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem'
            }}
          >
            <CheckCircle2 size={40} />
          </div>

          <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
            Appointment Request Submitted!
          </h2>

          <p style={{ color: 'var(--text-muted)', fontSize: '1rem', maxWidth: 520, margin: '0 auto 1.5rem' }}>
            Your request has been logged with ID{' '}
            <strong style={{ color: 'var(--primary)', fontFamily: 'monospace' }}>
              {submittedAppointment.id}
            </strong>
            . An attending doctor will review your requested slot and recommend an authorized donation center.
          </p>

          <div
            style={{
              maxWidth: 480,
              margin: '0 auto 2rem',
              background: '#FAF5FF',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem',
              textAlign: 'left',
              fontSize: '0.9rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-light)' }}>Status:</span>
              <strong style={{ color: '#D97706' }}>Pending Doctor Review</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-light)' }}>Requested Date:</span>
              <strong>{submittedAppointment.requestedDate}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-light)' }}>Requested Time:</span>
              <strong>{submittedAppointment.requestedTime}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-light)' }}>Location:</span>
              <strong>
                {submittedAppointment.area}, {submittedAppointment.city}
              </strong>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Link to="/blood-donor/dashboard/appointments" className="bdd-btn bdd-btn-primary">
              <span>View My Appointments</span>
              <ArrowRight size={16} />
            </Link>
            <button type="button" className="bdd-btn bdd-btn-secondary" onClick={handleReset}>
              Book Another Slot
            </button>
          </div>
        </div>
      ) : (
        <div className="bdd-card">
          <div className="bdd-card-header">
            <div>
              <h2 className="bdd-card-title">
                <CalendarPlus size={22} />
                <span>Book Blood Donation Appointment</span>
              </h2>
              <div className="bdd-card-subtitle">
                Select your preferred date, time window, and geographic area for voluntary blood donation.
              </div>
            </div>
          </div>

          {/* Server Error Alert */}
          {serverError && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem',
                background: '#FEF2F2',
                border: '1px solid #FCA5A5',
                borderRadius: '8px',
                padding: '0.85rem 1rem',
                marginBottom: '1.25rem',
                color: '#991B1B',
                fontSize: '0.9rem'
              }}
            >
              <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
              <div>
                <strong>Failed to submit appointment request:</strong>
                <div>{serverError}</div>
              </div>
            </div>
          )}

          {/* Clinical Protocol Notice */}
          <div className="bdd-notice-box">
            <ShieldCheck size={22} />
            <div>
              <strong>Doctor-Reviewed Appointment Request Protocol</strong>
              <span>
                Submitting this form logs your appointment request for clinical review. Attending physicians
                will inspect clinic capacity, verify blood requirements, and recommend authorized donation
                centers nearest your preferred location.
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="bdd-form-grid">
              {/* Preferred Date */}
              <div className="bdd-form-group">
                <label className="bdd-form-label" htmlFor="preferredDate">
                  Preferred Appointment Date <span className="required">*</span>
                </label>
                <input
                  id="preferredDate"
                  name="preferredDate"
                  type="date"
                  min={tomorrowStr}
                  className={`bdd-input ${errors.preferredDate ? 'error' : ''}`}
                  value={formData.preferredDate}
                  onChange={handleChange}
                />
                {errors.preferredDate ? (
                  <span className="bdd-error-msg">{errors.preferredDate}</span>
                ) : (
                  <span className="bdd-hint">Select a date starting from tomorrow onwards.</span>
                )}
              </div>

              {/* Preferred Time Window */}
              <div className="bdd-form-group">
                <label className="bdd-form-label" htmlFor="preferredTime">
                  Preferred Time Slot <span className="required">*</span>
                </label>
                <select
                  id="preferredTime"
                  name="preferredTime"
                  className={`bdd-select ${errors.preferredTime ? 'error' : ''}`}
                  value={formData.preferredTime}
                  onChange={handleChange}
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
                {errors.preferredTime && <span className="bdd-error-msg">{errors.preferredTime}</span>}
              </div>

              {/* City */}
              <div className="bdd-form-group">
                <label className="bdd-form-label" htmlFor="city">
                  City <span className="required">*</span>
                </label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  placeholder="e.g. Metro City"
                  className={`bdd-input ${errors.city ? 'error' : ''}`}
                  value={formData.city}
                  onChange={handleChange}
                />
                {errors.city && <span className="bdd-error-msg">{errors.city}</span>}
              </div>

              {/* Preferred Area / District */}
              <div className="bdd-form-group">
                <label className="bdd-form-label" htmlFor="preferredArea">
                  Preferred Area / District <span className="required">*</span>
                </label>
                <input
                  id="preferredArea"
                  name="preferredArea"
                  type="text"
                  placeholder="e.g. Downtown Health District, North Campus"
                  className={`bdd-input ${errors.preferredArea ? 'error' : ''}`}
                  value={formData.preferredArea}
                  onChange={handleChange}
                />
                {errors.preferredArea && (
                  <span className="bdd-error-msg">{errors.preferredArea}</span>
                )}
              </div>

              {/* Contact Number */}
              <div className="bdd-form-group full-width">
                <label className="bdd-form-label" htmlFor="contactNumber">
                  Contact Phone Number <span className="required">*</span>
                </label>
                <input
                  id="contactNumber"
                  name="contactNumber"
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  className={`bdd-input ${errors.contactNumber ? 'error' : ''}`}
                  value={formData.contactNumber}
                  onChange={handleChange}
                />
                {errors.contactNumber && (
                  <span className="bdd-error-msg">{errors.contactNumber}</span>
                )}
              </div>

              {/* Additional Information */}
              <div className="bdd-form-group full-width">
                <label className="bdd-form-label" htmlFor="additionalInfo">
                  Additional Notes or Preferences (Optional)
                </label>
                <textarea
                  id="additionalInfo"
                  name="additionalInfo"
                  rows={3}
                  className="bdd-textarea"
                  placeholder="e.g. Morning appointment preferred; first-time donor; preliminary questions for attending physician"
                  value={formData.additionalInfo}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="bdd-form-actions">
              <button
                type="submit"
                className="bdd-btn bdd-btn-primary"
                disabled={bookingAppointment || !hasDonorProfile}
              >
                {bookingAppointment ? (
                  <>
                    <div
                      style={{
                        display: 'inline-block',
                        width: 16,
                        height: 16,
                        border: '2px solid #FFFFFF',
                        borderTopColor: 'transparent',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite',
                        marginRight: '0.4rem'
                      }}
                    />
                    <span>Submitting Request...</span>
                  </>
                ) : (
                  <>
                    <CalendarPlus size={18} />
                    <span>Submit Appointment Request</span>
                  </>
                )}
              </button>
              <button
                type="button"
                className="bdd-btn bdd-btn-secondary"
                disabled={bookingAppointment}
                onClick={() => navigate('/blood-donor/dashboard')}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
