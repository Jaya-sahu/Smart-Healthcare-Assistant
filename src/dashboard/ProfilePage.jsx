import React, { useState } from 'react';
import {
  User,
  Mail,
  Heart,
  Shield,
  Edit2,
  Save,
  RotateCcw,
  Plus,
  X,
  AlertCircle,
  Lock
} from 'lucide-react';
import { useDashboard } from './DashboardContext';

export default function ProfilePage() {
  const { profile, updateProfile, resetProfile } = useDashboard();

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({ ...profile });
  const [newAllergy, setNewAllergy] = useState('');
  const [avatarError, setAvatarError] = useState(false);

  // When editing, reflect active formData; when viewing, reflect authenticated profile
  const displayData = isEditing ? formData : profile;

  // Handle standard input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle nested emergency contact change
  const handleEmergencyChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      emergencyContact: {
        ...prev.emergencyContact,
        [name]: value
      }
    }));
  };

  // Allergy list management
  const handleAddAllergy = (e) => {
    e.preventDefault();
    if (newAllergy.trim() && !displayData.knownAllergies.includes(newAllergy.trim())) {
      setFormData((prev) => ({
        ...prev,
        knownAllergies: [...(prev.knownAllergies || displayData.knownAllergies), newAllergy.trim()]
      }));
      setNewAllergy('');
    }
  };

  const handleRemoveAllergy = (allergyToRemove) => {
    setFormData((prev) => ({
      ...prev,
      knownAllergies: (prev.knownAllergies || displayData.knownAllergies).filter((a) => a !== allergyToRemove)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await updateProfile(formData);
      setIsEditing(false);
    } catch {
      // Toast notification is triggered by DashboardContext
      // Keep isEditing: true so user inputs are preserved
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setFormData({ ...profile });
    setIsEditing(false);
  };

  const handleResetToDefault = () => {
    resetProfile();
    setFormData({ ...profile });
    setIsEditing(false);
  };

  const initials = profile?.fullName
    ? profile.fullName
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'PT';

  return (
    <div className="profile-page">
      {/* Page Header */}
      <div className="page-header-row">
        <div className="page-title-group">
          <h1>My Profile & Clinical Baseline</h1>
          <p>
            Manage personal demographic records, contact details, emergency contacts, and allergies for {profile.fullName}.
          </p>
        </div>

        <div className="page-header-actions">
          {!isEditing ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setFormData({ ...profile });
                setIsEditing(true);
              }}
            >
              <Edit2 size={15} />
              <span>Edit Profile</span>
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCancelEdit}
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={isSaving}
              >
                <Save size={15} />
                <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          )}

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleResetToDefault}
            title="Restore original demo patient data"
          >
            <RotateCcw size={15} />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {/* Verified Account Notice & Database Persistence Status */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: '0.75rem',
          padding: '0.9rem 1.15rem',
          marginBottom: '1.5rem',
          backgroundColor: '#F0FDF4',
          border: '1px solid #BBF7D0',
          borderRadius: 'var(--radius-md)',
          color: '#166534',
          fontSize: '0.875rem',
          lineHeight: '1.5'
        }}
      >
        <Shield size={18} style={{ color: '#16A34A', flexShrink: 0, marginTop: '2px' }} />
        <div>
          <strong>Verified Account Identity & MongoDB Persistence:</strong> Signed in as <strong>{profile.fullName}</strong> ({profile.email}).
          <div style={{ fontSize: '0.825rem', color: '#15803D', marginTop: '0.25rem' }}>
            Clinical baseline data, emergency contact details, and demographic edits are securely persisted directly to your MongoDB patient profile via the authenticated <code>PUT /api/auth/profile</code> endpoint. Account credentials (email & password) remain protected and can be managed in Security Settings.
          </div>
        </div>
      </div>

      {/* Patient Profile Hero Card with Photo */}
      <div className="profile-hero-card">
        <div className="profile-hero-left">
          <div className="profile-avatar-large">
            {!avatarError ? (
              <img
                src="/images/patient_profile_avatar.jpg"
                alt={profile.fullName}
                className="profile-avatar-large-img"
                onError={() => setAvatarError(true)}
              />
            ) : (
              <span className="profile-avatar-fallback">{initials}</span>
            )}
          </div>

          <div className="profile-hero-info">
            <div className="section-badge" style={{ marginBottom: '0.4rem' }}>
              <Shield size={13} />
              <span>Verified Patient Portal</span>
            </div>
            <h2>{profile.fullName}</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '0.5rem', alignItems: 'center' }}>
              <span className="status-pill purple" style={{ fontSize: '0.78rem' }}>
                Patient ID: {profile.id}
              </span>
              <span className="status-pill success" style={{ fontSize: '0.78rem' }}>
                Blood Group: {profile.bloodGroup}
              </span>
              <span className="status-pill info" style={{ fontSize: '0.78rem' }}>
                {profile.gender} • {profile.age} years
              </span>
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-light)', textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.06em' }}>
            PRIMARY CARE PHYSICIAN
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', marginTop: 2 }}>
            {profile.primaryPhysician}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--primary)', marginTop: 2 }}>
            Springfield Central Clinic Campus (Demo)
          </div>
        </div>
      </div>

      {/* Profile Form Organized into 4 Explicitly Separated Sections */}
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.75rem' }}>
          {/* SECTION 1: Personal Information */}
          <div className="dash-card">
            <div className="dash-card-header">
              <div className="dash-card-title">
                <User size={18} className="dash-card-title-icon" />
                <span>1. Personal Information</span>
              </div>
              <span className="status-pill purple">Demographics</span>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                <label htmlFor="fullName" className="form-label" style={{ marginBottom: 0 }}>Full Legal Name *</label>
                <span style={{ fontSize: '0.72rem', color: 'var(--primary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Lock size={11} /> Verified Account Identity
                </span>
              </div>
              <input
                id="fullName"
                type="text"
                name="fullName"
                className="form-input"
                value={displayData.fullName || profile.fullName || ''}
                disabled
                readOnly
                title="Account name is synchronized from authentication credentials and cannot be edited without a backend profile API."
                style={{ background: 'var(--bg-surface)' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label htmlFor="dateOfBirth" className="form-label">Date of Birth</label>
                <input
                  id="dateOfBirth"
                  type="date"
                  name="dateOfBirth"
                  className="form-input"
                  value={displayData.dateOfBirth}
                  onChange={handleChange}
                  disabled={!isEditing}
                />
              </div>

              <div className="form-group">
                <label htmlFor="gender" className="form-label">Biological Gender</label>
                <select
                  id="gender"
                  name="gender"
                  className="form-input"
                  value={displayData.gender}
                  onChange={handleChange}
                  disabled={!isEditing}
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-Binary">Non-Binary</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label htmlFor="bloodGroup" className="form-label">Blood Group</label>
                <select
                  id="bloodGroup"
                  name="bloodGroup"
                  className="form-input"
                  value={displayData.bloodGroup}
                  onChange={handleChange}
                  disabled={!isEditing}
                >
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Patient Record ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={displayData.id}
                  disabled
                  style={{ background: 'var(--bg-surface)' }}
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: Contact Details */}
          <div className="dash-card">
            <div className="dash-card-header">
              <div className="dash-card-title">
                <Mail size={18} className="dash-card-title-icon" />
                <span>2. Contact Details</span>
              </div>
              <span className="status-pill purple">Address</span>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                <label htmlFor="email" className="form-label" style={{ marginBottom: 0 }}>Email Address *</label>
                <span style={{ fontSize: '0.72rem', color: 'var(--primary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Lock size={11} /> Verified Account Credential
                </span>
              </div>
              <input
                id="email"
                type="email"
                name="email"
                className="form-input"
                value={displayData.email}
                disabled
                readOnly
                title="Account email is tied to authentication credentials and cannot be edited without a backend profile API."
                style={{ background: 'var(--bg-surface)' }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone" className="form-label">Phone Number *</label>
              <input
                id="phone"
                type="tel"
                name="phone"
                className="form-input"
                value={displayData.phone}
                onChange={handleChange}
                disabled={!isEditing}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="address" className="form-label">Residential Street Address</label>
              <input
                id="address"
                type="text"
                name="address"
                className="form-input"
                value={displayData.address}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label htmlFor="city" className="form-label">City</label>
                <input
                  id="city"
                  type="text"
                  name="city"
                  className="form-input"
                  value={displayData.city}
                  onChange={handleChange}
                  disabled={!isEditing}
                />
              </div>
              <div className="form-group">
                <label htmlFor="state" className="form-label">State</label>
                <input
                  id="state"
                  type="text"
                  name="state"
                  className="form-input"
                  value={displayData.state}
                  onChange={handleChange}
                  disabled={!isEditing}
                />
              </div>
              <div className="form-group">
                <label htmlFor="zipCode" className="form-label">ZIP Code</label>
                <input
                  id="zipCode"
                  type="text"
                  name="zipCode"
                  className="form-input"
                  value={displayData.zipCode}
                  onChange={handleChange}
                  disabled={!isEditing}
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: Emergency Contact */}
          <div className="dash-card">
            <div className="dash-card-header">
              <div className="dash-card-title">
                <Shield size={18} className="dash-card-title-icon" />
                <span>3. Emergency Contact</span>
              </div>
              <span className="status-pill purple">Next of Kin</span>
            </div>

            <div className="form-group">
              <label htmlFor="emergencyName" className="form-label">Emergency Contact Name *</label>
              <input
                id="emergencyName"
                type="text"
                name="name"
                className="form-input"
                value={displayData.emergencyContact?.name || ''}
                onChange={handleEmergencyChange}
                disabled={!isEditing}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label htmlFor="emergencyRelationship" className="form-label">Relationship</label>
                <input
                  id="emergencyRelationship"
                  type="text"
                  name="relationship"
                  className="form-input"
                  value={displayData.emergencyContact?.relationship || ''}
                  onChange={handleEmergencyChange}
                  disabled={!isEditing}
                />
              </div>

              <div className="form-group">
                <label htmlFor="emergencyPhone" className="form-label">Emergency Phone *</label>
                <input
                  id="emergencyPhone"
                  type="tel"
                  name="phone"
                  className="form-input"
                  value={displayData.emergencyContact?.phone || ''}
                  onChange={handleEmergencyChange}
                  disabled={!isEditing}
                  required
                />
              </div>
            </div>

            <div style={{ fontSize: '0.825rem', color: 'var(--text-light)', background: 'var(--bg-surface)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', marginTop: '0.5rem' }}>
              Designated contact will be contacted only in acute medical situations or clinical schedule emergencies.
            </div>
          </div>

          {/* SECTION 4: Allergies & Clinical Baseline */}
          <div className="dash-card">
            <div className="dash-card-header">
              <div className="dash-card-title">
                <Heart size={18} className="dash-card-title-icon" />
                <span>4. Allergies & Clinical Baseline</span>
              </div>
              <span className="status-pill purple">Safety Baseline</span>
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label className="form-label" style={{ fontWeight: 700 }}>
                Documented Allergies ({displayData.knownAllergies.length}):
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
                {displayData.knownAllergies.map((allergy, idx) => (
                  <span
                    key={idx}
                    style={{
                      background: '#FDF2F8',
                      border: '1.5px solid #FBCFE8',
                      color: '#BE185D',
                      padding: '0.4rem 0.85rem',
                      borderRadius: 'var(--radius-full)',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem'
                    }}
                  >
                    <span>{allergy}</span>
                    {isEditing && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAllergy(allergy)}
                        style={{ background: 'none', border: 'none', color: '#BE185D', cursor: 'pointer', padding: 0, display: 'flex' }}
                        title="Remove allergy"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </span>
                ))}
              </div>

              {isEditing && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Add an allergy (e.g. Latex, Sulfa, Shellfish)..."
                    value={newAllergy}
                    onChange={(e) => setNewAllergy(e.target.value)}
                    style={{ fontSize: '0.88rem' }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleAddAllergy}
                    disabled={!newAllergy.trim()}
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="chronicConditions" className="form-label">
                Baseline Chronic Health Conditions
              </label>
              <input
                id="chronicConditions"
                type="text"
                className="form-input"
                value={displayData.chronicConditions.join(', ')}
                disabled={!isEditing}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    chronicConditions: e.target.value.split(',').map((s) => s.trim())
                  }))
                }
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="primaryPhysician" className="form-label">
                Assigned Primary Care Physician
              </label>
              <input
                id="primaryPhysician"
                type="text"
                name="primaryPhysician"
                className="form-input"
                value={displayData.primaryPhysician}
                disabled={!isEditing}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Floating save notification bar when in edit mode */}
        {isEditing && (
          <div
            style={{
              position: 'sticky',
              bottom: '1.5rem',
              background: '#FFFFFF',
              border: '2px solid var(--warning)',
              borderRadius: 'var(--radius-lg)',
              padding: '1rem 1.75rem',
              boxShadow: 'var(--shadow-xl)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: '2rem',
              zIndex: 80,
              flexWrap: 'wrap',
              gap: '1rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <AlertCircle size={20} color="var(--warning)" />
              <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.95rem' }}>
                You have active unsaved demographic modifications.
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCancelEdit}
                disabled={isSaving}
              >
                Discard
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={isSaving}
              >
                <Save size={16} />
                <span>{isSaving ? 'Saving to MongoDB...' : 'Save to MongoDB'}</span>
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
