import React, { useState } from 'react';
import {
  Bell,
  Eye,
  EyeOff,
  Globe,
  Database,
  Save,
  RotateCcw,
  Download,
  ShieldCheck,
  Lock,
  KeyRound,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { useDashboard } from './DashboardContext';
import { authApi } from '../services/api';

export default function SettingsPage() {
  const { profile, settings, updateSettings, resetAllDemoData, showToast } = useDashboard();

  const [localSettings, setLocalSettings] = useState({ ...settings });

  // Security & Password Management state (Live Backend Integration)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Password visibility toggles
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Validation, status & loading state
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleToggle = (key) => {
    setLocalSettings((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleSelectChange = (key, val) => {
    setLocalSettings((prev) => ({
      ...prev,
      [key]: val
    }));
  };

  const handleSave = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    updateSettings(localSettings);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess(false);

    // Rule 1: All three fields must be filled
    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      setPasswordError('All three fields are required. Please fill in Current, New, and Confirm password.');
      return;
    }

    // Rule 2: New password must contain at least 8 characters
    if (newPassword.length < 8) {
      setPasswordError('New password must contain at least 8 characters.');
      return;
    }

    // Rule 3: New password must differ from current password
    if (newPassword === currentPassword) {
      setPasswordError('New password must be different from your current password.');
      return;
    }

    // Rule 4: New password and confirmation must match
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation password do not match.');
      return;
    }

    setIsChangingPassword(true);
    try {
      const result = await authApi.changePassword({
        currentPassword,
        newPassword
      });

      setPasswordError('');
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);

      showToast(result.message || 'Password changed successfully.', 'success');
    } catch (err) {
      setPasswordSuccess(false);
      setPasswordError(err.message || 'Failed to update password. Please check your credentials.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleClearPasswordForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    setPasswordSuccess(false);
  };

  const handleExportJSON = () => {
    const exportBundle = {
      project: 'Smart Healthcare Assistant using AI B.Tech Demo',
      exportTimestamp: new Date().toISOString(),
      patientProfile: profile,
      portalSettings: localSettings
    };

    const blob = new Blob([JSON.stringify(exportBundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smart-hospital-demo-patient-${profile.id}.json`;
    link.click();
    URL.revokeObjectURL(url);

    showToast('Exported demo session snapshot as JSON.', 'success');
  };

  return (
    <div className="settings-page">
      {/* Page Header */}
      <div className="page-header-row">
        <div className="page-title-group">
          <h1>Portal Settings & Display Preferences</h1>
          <p>
            Configure local interface preferences, notification triggers, and security options.
          </p>
        </div>

        <div className="page-header-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
            <Save size={15} />
            <span>Save Preferences</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSave}>
        {/* Section 1: Notifications */}
        <div className="settings-card">
          <div className="dash-card-header">
            <div className="dash-card-title">
              <Bell size={18} className="dash-card-title-icon" />
              <span>Notification & Alert Channels</span>
            </div>
            <span className="status-pill purple">Local Demo State</span>
          </div>

          <div
            style={{
              fontSize: '0.825rem',
              color: '#92400E',
              backgroundColor: '#FFFBEB',
              border: '1px solid #FDE68A',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.25rem',
              lineHeight: '1.5'
            }}
          >
            <strong>Scope Notice:</strong> Notification channels and interface preferences are stored locally in your browser session. The backend API currently does not provide a remote user preferences endpoint, so remote push, SMS, and email triggers remain in educational demo mode.
          </div>

          <div className="settings-row">
            <div className="settings-row-info">
              <span className="settings-row-title">Email Appointment Reminders</span>
              <span className="settings-row-desc">
                Receive simulated reminders 24 hours prior to scheduled clinic consultations.
              </span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={localSettings.emailReminders}
                onChange={() => handleToggle('emailReminders')}
              />
              <span className="slider" />
            </label>
          </div>

          <div className="settings-row">
            <div className="settings-row-info">
              <span className="settings-row-title">SMS Schedule Notifications</span>
              <span className="settings-row-desc">
                Receive direct phone alerts for room changes or physician availability.
              </span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={localSettings.smsAlerts}
                onChange={() => handleToggle('smsAlerts')}
              />
              <span className="slider" />
            </label>
          </div>

          <div className="settings-row">
            <div className="settings-row-info">
              <span className="settings-row-title">Diagnostic Lab Result Alerts</span>
              <span className="settings-row-desc">
                Notify immediately when verified diagnostic pathology or imaging files are ready.
              </span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={localSettings.labAlerts}
                onChange={() => handleToggle('labAlerts')}
              />
              <span className="slider" />
            </label>
          </div>

          <div className="settings-row">
            <div className="settings-row-info">
              <span className="settings-row-title">Monthly Health Advisory Newsletter</span>
              <span className="settings-row-desc">
                Receive curated preventive health articles and seasonal wellness tips.
              </span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={localSettings.newsletter}
                onChange={() => handleToggle('newsletter')}
              />
              <span className="slider" />
            </label>
          </div>
        </div>

        {/* Section 2: Display & Accessibility */}
        <div className="settings-card">
          <div className="dash-card-header">
            <div className="dash-card-title">
              <Eye size={18} className="dash-card-title-icon" />
              <span>Display & Accessibility</span>
            </div>
          </div>

          <div className="settings-row">
            <div className="settings-row-info">
              <span className="settings-row-title">Portal Typography Size</span>
              <span className="settings-row-desc">
                Adjust baseline font size across cards, tables, and assistant transcripts.
              </span>
            </div>
            <select
              className="form-input"
              style={{ width: 'auto', minWidth: '160px', padding: '0.45rem 0.85rem' }}
              value={localSettings.fontSize}
              onChange={(e) => handleSelectChange('fontSize', e.target.value)}
            >
              <option value="normal">Standard (16px)</option>
              <option value="large">Enlarged (17px)</option>
            </select>
          </div>

          <div className="settings-row">
            <div className="settings-row-info">
              <span className="settings-row-title">Compact Card Density</span>
              <span className="settings-row-desc">
                Display cards and appointment items with reduced internal padding.
              </span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={localSettings.compactView}
                onChange={() => handleToggle('compactView')}
              />
              <span className="slider" />
            </label>
          </div>
        </div>

        {/* Section 3: Localization */}
        <div className="settings-card">
          <div className="dash-card-header">
            <div className="dash-card-title">
              <Globe size={18} className="dash-card-title-icon" />
              <span>Language & Regional Preferences</span>
            </div>
          </div>

          <div className="settings-row">
            <div className="settings-row-info">
              <span className="settings-row-title">Portal Display Language</span>
              <span className="settings-row-desc">
                Frontend interface language selector (Academic demonstration).
              </span>
            </div>
            <select
              className="form-input"
              style={{ width: 'auto', minWidth: '160px', padding: '0.45rem 0.85rem' }}
              value={localSettings.language}
              onChange={(e) => handleSelectChange('language', e.target.value)}
            >
              <option value="English">English (US)</option>
              <option value="Spanish">Español (Demo)</option>
              <option value="Hindi">हिन्दी / Hindi (Demo)</option>
            </select>
          </div>

          <div className="settings-row">
            <div className="settings-row-info">
              <span className="settings-row-title">Clinic Timezone</span>
              <span className="settings-row-desc">
                Used to format appointment slot times and timestamps.
              </span>
            </div>
            <select
              className="form-input"
              style={{ width: 'auto', minWidth: '220px', padding: '0.45rem 0.85rem' }}
              value={localSettings.timezone}
              onChange={(e) => handleSelectChange('timezone', e.target.value)}
            >
              <option value="Central Time (US & Canada)">Central Time (US & Canada)</option>
              <option value="Eastern Time (US & Canada)">Eastern Time (US & Canada)</option>
              <option value="India Standard Time (IST)">India Standard Time (IST)</option>
              <option value="Coordinated Universal Time (UTC)">UTC</option>
            </select>
          </div>
        </div>

        {/* Save button for preferences */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1.75rem' }}>
          <button type="submit" className="btn btn-primary" style={{ padding: '0.85rem 2rem' }}>
            <Save size={16} />
            <span>Save All Preferences</span>
          </button>
        </div>
      </form>

      {/* Section 4: Security & Password Management */}
      <div className="settings-card">
        <div className="dash-card-header">
          <div className="dash-card-title">
            <ShieldCheck size={18} className="dash-card-title-icon" />
            <span>Security & Password Management</span>
          </div>
          <span className="status-pill success">Live Authentication</span>
        </div>

        <p style={{ fontSize: '0.875rem', color: 'var(--text-light)', marginBottom: '1.25rem', lineHeight: '1.5' }}>
          Update your portal authentication credentials. Password changes are securely verified and updated in MongoDB via the backend authentication service (<code>PUT /api/auth/change-password</code>).
        </p>

        {passwordError && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              padding: '0.85rem 1rem',
              marginBottom: '1.25rem',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: 'var(--radius-md)',
              color: '#991B1B',
              fontSize: '0.9rem',
              fontWeight: 500
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0, color: '#DC2626' }} />
            <span>{passwordError}</span>
          </div>
        )}

        {passwordSuccess && (
          <div
            role="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              padding: '0.85rem 1rem',
              marginBottom: '1.25rem',
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              borderRadius: 'var(--radius-md)',
              color: '#065F46',
              fontSize: '0.9rem',
              fontWeight: 500
            }}
          >
            <CheckCircle2 size={18} style={{ flexShrink: 0, color: '#059669' }} />
            <span>Password updated successfully in MongoDB. Your new credentials are active for subsequent sign-ins.</span>
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} noValidate>
          <div className="security-form-grid">
            {/* Current Password */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="settings-current-password" className="form-label">
                Current Password *
              </label>
              <div className="password-input-wrapper">
                <Lock size={16} className="password-field-icon" />
                <input
                  id="settings-current-password"
                  type={showCurrentPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (passwordError) setPasswordError('');
                    if (passwordSuccess) setPasswordSuccess(false);
                  }}
                  disabled={isChangingPassword}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                  disabled={isChangingPassword}
                >
                  {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="settings-new-password" className="form-label">
                New Password *
              </label>
              <div className="password-input-wrapper">
                <Lock size={16} className="password-field-icon" />
                <input
                  id="settings-new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Min. 8 characters"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (passwordError) setPasswordError('');
                    if (passwordSuccess) setPasswordSuccess(false);
                  }}
                  disabled={isChangingPassword}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  disabled={isChangingPassword}
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="settings-confirm-password" className="form-label">
                Confirm New Password *
              </label>
              <div className="password-input-wrapper">
                <Lock size={16} className="password-field-icon" />
                <input
                  id="settings-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Repeat new password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (passwordError) setPasswordError('');
                    if (passwordSuccess) setPasswordSuccess(false);
                  }}
                  disabled={isChangingPassword}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
                  disabled={isChangingPassword}
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          {/* Security & Bcrypt disclaimer note */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.65rem',
              fontSize: '0.825rem',
              color: 'var(--text-light)',
              backgroundColor: 'var(--bg-light)',
              border: '1px solid var(--border-light)',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.25rem'
            }}
          >
            <KeyRound size={16} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Security Compliance:</strong> Passwords are cryptographically salted and hashed using bcrypt on the server before storage. Authentication tokens and passwords are never logged to console or stored in unencrypted browser storage. New passwords must be at least 8 characters and differ from your current password.
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleClearPasswordForm}
              disabled={(!currentPassword && !newPassword && !confirmPassword) || isChangingPassword}
            >
              Clear Fields
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={isChangingPassword}
            >
              <ShieldCheck size={15} />
              <span>{isChangingPassword ? 'Updating Password...' : 'Update Password'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Section 5: Demo Session & Data Management */}
      <div className="settings-card">
        <div className="dash-card-header">
          <div className="dash-card-title">
            <Database size={18} className="dash-card-title-icon" />
            <span>Demo Session & Storage Management</span>
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-info">
            <span className="settings-row-title">Export Demo Session Bundle</span>
            <span className="settings-row-desc">
              Download a clean JSON archive containing current patient demographics, appointments, and preferences.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleExportJSON}
          >
            <Download size={14} />
            <span>Export JSON Demo</span>
          </button>
        </div>

        <div className="settings-row">
          <div className="settings-row-info">
            <span className="settings-row-title" style={{ color: '#DC2626' }}>
              Reset All Dashboard Demo Data
            </span>
            <span className="settings-row-desc">
              Clears all local browser state overrides and restores initial fictional defaults for Sarah Johnson.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ color: '#DC2626', borderColor: '#FECACA' }}
            onClick={resetAllDemoData}
          >
            <RotateCcw size={14} />
            <span>Restore Factory Defaults</span>
          </button>
        </div>
      </div>
    </div>
  );
}

