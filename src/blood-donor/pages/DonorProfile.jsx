import React, { useState, useEffect } from 'react';
import {
  User,
  ShieldAlert,
  Save,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  Droplets,
  Info
} from 'lucide-react';
import { useBloodDonor } from '../context/BloodDonorContext';
import './DonorPages.css';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS = ['Female', 'Male', 'Other'];

export default function DonorProfile() {
  const {
    profile,
    hasDonorProfile,
    profileLoading,
    profileSaving,
    profileError,
    updateProfile
  } = useBloodDonor();

  const [formData, setFormData] = useState({
    fullName: profile?.fullName || '',
    age: profile?.age !== undefined && profile?.age !== null ? String(profile.age) : '',
    gender: profile?.gender && GENDERS.includes(profile.gender) ? profile.gender : 'Female',
    bloodGroup: profile?.bloodGroup || 'O+',
    mobileNumber: profile?.phone || profile?.mobileNumber || '',
    email: profile?.email || '',
    city: profile?.city || '',
    address: profile?.address || ''
  });

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Synchronize form when backend profile finishes loading
  useEffect(() => {
    if (!profileLoading) {
      setFormData({
        fullName: profile?.fullName || '',
        age: profile?.age !== undefined && profile?.age !== null ? String(profile.age) : '',
        gender: profile?.gender && GENDERS.includes(profile.gender) ? profile.gender : 'Female',
        bloodGroup: profile?.bloodGroup || 'O+',
        mobileNumber: profile?.phone || profile?.mobileNumber || '',
        email: profile?.email || '',
        city: profile?.city || '',
        address: profile?.address || ''
      });
    }
  }, [profile, profileLoading]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    setSubmitError('');
    setSavedSuccess(false);
  };

  const handleBloodSelect = (group) => {
    setFormData((prev) => ({ ...prev, bloodGroup: group }));
    if (errors.bloodGroup) {
      setErrors((prev) => ({ ...prev, bloodGroup: '' }));
    }
    setSavedSuccess(false);
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full Name is required.';
    }

    const ageNum = parseInt(formData.age, 10);
    if (!formData.age || isNaN(ageNum)) {
      newErrors.age = 'Age is required.';
    } else if (ageNum < 18 || ageNum > 65) {
      newErrors.age = 'Voluntary donors must be between 18 and 65 years of age.';
    }

    if (!formData.gender || !GENDERS.includes(formData.gender)) {
      newErrors.gender = 'Valid gender (Male, Female, or Other) is required.';
    }

    if (!formData.bloodGroup) {
      newErrors.bloodGroup = 'Blood group selection is required.';
    }

    if (!formData.mobileNumber.trim()) {
      newErrors.mobileNumber = 'Mobile phone number is required.';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Please provide a valid email address.';
    }

    if (!formData.city.trim()) {
      newErrors.city = 'City is required.';
    }

    if (!formData.address.trim()) {
      newErrors.address = 'Full residential address is required.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitError('');
    const result = await updateProfile({
      fullName: formData.fullName,
      age: parseInt(formData.age, 10),
      gender: formData.gender,
      bloodGroup: formData.bloodGroup,
      phone: formData.mobileNumber,
      email: formData.email,
      city: formData.city,
      address: formData.address
    });

    if (result && result.success) {
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 5000);
    } else if (result && result.error) {
      setSubmitError(result.error);
    }
  };

  if (profileLoading) {
    return (
      <div className="bdd-profile-page">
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
            Loading donor profile from hospital records...
          </p>
        </div>
      </div>
    );
  }

  const activeError = submitError || profileError;

  return (
    <div className="bdd-profile-page">
      <div className="bdd-card">
        <div className="bdd-card-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h2 className="bdd-card-title">
                <User size={22} />
                <span>{hasDonorProfile ? 'Donor Profile & Registration' : 'New Voluntary Donor Registration'}</span>
              </h2>
              {hasDonorProfile && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    background: '#ECFDF5',
                    color: '#065F46',
                    border: '1px solid #A7F3D0',
                    borderRadius: '9999px',
                    padding: '0.2rem 0.65rem',
                    fontSize: '0.8rem',
                    fontWeight: 600
                  }}
                >
                  <CheckCircle2 size={14} color="#059669" />
                  Total Verified Donations: {profile?.totalDonations ?? 0}
                </span>
              )}
            </div>
            <div className="bdd-card-subtitle">
              {hasDonorProfile
                ? 'Provide your accurate personal and contact details for appointment scheduling and verification.'
                : 'Complete this one-time voluntary donor registration to schedule donation appointments.'}
            </div>
          </div>
          {savedSuccess && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                color: '#059669',
                fontWeight: 700,
                fontSize: '0.88rem'
              }}
            >
              <CheckCircle2 size={16} /> {hasDonorProfile ? 'Saved!' : 'Registered!'}
            </span>
          )}
        </div>

        {/* Server / Validation Error Notice */}
        {activeError && (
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
              <strong>Error saving donor profile:</strong>
              <div>{activeError}</div>
            </div>
          </div>
        )}

        {/* Medical Scope Disclaimer */}
        <div className="bdd-notice-box">
          <ShieldAlert size={22} />
          <div>
            <strong>Medical Assessment Disclaimer</strong>
            <span>
              Self-reporting your health details or blood group does not declare you medically eligible
              to donate. Physical evaluation, hemoglobin level verification, and health screenings will
              be conducted on-site by qualified medical staff at the donation center prior to donation.
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="bdd-form-grid">
            {/* Full Name */}
            <div className="bdd-form-group">
              <label className="bdd-form-label" htmlFor="fullName">
                Full Name <span className="required">*</span>
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                className={`bdd-input ${errors.fullName ? 'error' : ''}`}
                placeholder="e.g. Sarah Johnson"
                value={formData.fullName}
                onChange={handleChange}
                disabled={profileSaving}
              />
              {errors.fullName && <span className="bdd-error-msg">{errors.fullName}</span>}
            </div>

            {/* Email Address */}
            <div className="bdd-form-group">
              <label className="bdd-form-label" htmlFor="email">
                Email Address <span className="required">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className={`bdd-input ${errors.email ? 'error' : ''}`}
                placeholder="sarah.johnson@example.com"
                value={formData.email}
                onChange={handleChange}
                disabled={profileSaving}
              />
              {errors.email && <span className="bdd-error-msg">{errors.email}</span>}
            </div>

            {/* Age (Years) */}
            <div className="bdd-form-group">
              <label className="bdd-form-label" htmlFor="age">
                Age (Years) <span className="required">*</span>
                {formData.age && (
                  <span className="bdd-age-pill">
                    Age: {formData.age} years
                  </span>
                )}
              </label>
              <input
                id="age"
                name="age"
                type="number"
                min="18"
                max="65"
                step="1"
                className={`bdd-input ${errors.age ? 'error' : ''}`}
                placeholder="e.g. 28"
                value={formData.age}
                onChange={handleChange}
                disabled={profileSaving}
              />
              {errors.age ? (
                <span className="bdd-error-msg">{errors.age}</span>
              ) : (
                <span className="bdd-hint">Voluntary donors must be between 18 and 65 years of age.</span>
              )}
            </div>

            {/* Gender */}
            <div className="bdd-form-group">
              <label className="bdd-form-label" htmlFor="gender">
                Gender <span className="required">*</span>
              </label>
              <select
                id="gender"
                name="gender"
                className="bdd-select"
                value={formData.gender}
                onChange={handleChange}
                disabled={profileSaving}
              >
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              {errors.gender && <span className="bdd-error-msg">{errors.gender}</span>}
            </div>

            {/* Blood Group Selection */}
            <div className="bdd-form-group full-width">
              <label className="bdd-form-label">
                Blood Group <span className="required">*</span>
                <span className="bdd-hint" style={{ fontWeight: 'normal', marginLeft: '0.5rem' }}>
                  (Select your ABO/Rh blood type)
                </span>
              </label>
              <div className="bdd-blood-selector">
                {BLOOD_GROUPS.map((bg) => (
                  <button
                    type="button"
                    key={bg}
                    className={`bdd-blood-btn ${formData.bloodGroup === bg ? 'selected' : ''}`}
                    onClick={() => handleBloodSelect(bg)}
                    disabled={profileSaving}
                  >
                    {bg}
                  </button>
                ))}
              </div>
              {errors.bloodGroup && <span className="bdd-error-msg">{errors.bloodGroup}</span>}
            </div>

            {/* Mobile Number */}
            <div className="bdd-form-group">
              <label className="bdd-form-label" htmlFor="mobileNumber">
                Mobile Number <span className="required">*</span>
              </label>
              <input
                id="mobileNumber"
                name="mobileNumber"
                type="tel"
                className={`bdd-input ${errors.mobileNumber ? 'error' : ''}`}
                placeholder="+1 (555) 000-0000"
                value={formData.mobileNumber}
                onChange={handleChange}
                disabled={profileSaving}
              />
              {errors.mobileNumber && <span className="bdd-error-msg">{errors.mobileNumber}</span>}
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
                className={`bdd-input ${errors.city ? 'error' : ''}`}
                placeholder="e.g. Metro City"
                value={formData.city}
                onChange={handleChange}
                disabled={profileSaving}
              />
              {errors.city && <span className="bdd-error-msg">{errors.city}</span>}
            </div>

            {/* Complete Address */}
            <div className="bdd-form-group full-width">
              <label className="bdd-form-label" htmlFor="address">
                Complete Residential Address <span className="required">*</span>
              </label>
              <textarea
                id="address"
                name="address"
                rows={3}
                className={`bdd-textarea ${errors.address ? 'error' : ''}`}
                placeholder="Street address, building/apartment number, postal code"
                value={formData.address}
                onChange={handleChange}
                disabled={profileSaving}
              />
              {errors.address && <span className="bdd-error-msg">{errors.address}</span>}
            </div>
          </div>

          <div className="bdd-form-actions">
            <button
              type="submit"
              className="bdd-btn bdd-btn-primary"
              disabled={profileSaving}
            >
              {profileSaving ? (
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
                  <span>{hasDonorProfile ? 'Saving Changes...' : 'Creating Profile...'}</span>
                </>
              ) : (
                <>
                  <Save size={18} />
                  <span>{hasDonorProfile ? 'Save Profile Changes' : 'Register as Blood Donor'}</span>
                </>
              )}
            </button>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-light)' }}>
              Details are securely synchronized with hospital medical records.
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
