import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Stethoscope,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  Droplets,
  AlertCircle,
  Sparkles,
  Info
} from 'lucide-react';
import { BloodDonorProvider, useBloodDonor } from '../context/BloodDonorContext';
import './DoctorLogin.css';

function DoctorLoginInner() {
  const navigate = useNavigate();
  const location = useLocation();
  const { doctorLogin, isDoctorAuthenticated, isCheckingDoctorAuth } = useBloodDonor();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/blood-donor/doctor/dashboard';

  // If already authenticated and not verifying, navigate to doctor dashboard
  useEffect(() => {
    if (!isCheckingDoctorAuth && isDoctorAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isDoctorAuthenticated, isCheckingDoctorAuth, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please provide both doctor email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await doctorLogin(email, password);
      if (result && result.success) {
        navigate(from, { replace: true });
      } else {
        setError(result?.error || 'Invalid doctor credentials.');
      }
    } catch (err) {
      setError(err?.message || 'Doctor login failed. Please ensure backend is running.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickFill = () => {
    setEmail('doctor@smarthospital.edu');
    setPassword('Doctor@2026');
    setError('');
  };

  return (
    <div className="doc-login-root">
      <div className="doc-login-container">
        {/* Back Link */}
        <div style={{ marginBottom: '1.25rem' }}>
          <Link to="/blood-donor" className="doc-login-back-link">
            &larr; Back to Blood Donor Landing
          </Link>
        </div>

        {/* Card */}
        <div className="doc-login-card">
          {/* Header */}
          <div className="doc-login-header">
            <div className="doc-login-icon">
              <Stethoscope size={32} />
            </div>
            <div className="doc-badge-pill">
              <Droplets size={13} color="#DC2626" />
              <span>Attending Physician Portal</span>
            </div>
            <h1 className="doc-login-title">Doctor Sign In</h1>
            <p className="doc-login-subtitle">
              Review donor requests, verify appointments, and recommend certified blood donation centers.
            </p>
          </div>

          {/* Academic Demo Notice */}
          <div className="doc-demo-notice">
            <Info size={18} />
            <div>
              <strong>Frontend Demonstration Mode</strong>
              <span>
                This is an educational frontend prototype for academic review. In Phase 7/8,
                secure JWT and bcrypt authentication will verify credentials against the backend.
              </span>
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="doc-login-error" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate>
            <div className="doc-form-group">
              <label htmlFor="doc-email" className="doc-form-label">
                Doctor Email Address
              </label>
              <div className="doc-input-wrapper">
                <Mail size={18} className="doc-field-icon" />
                <input
                  id="doc-email"
                  type="email"
                  className="doc-input"
                  placeholder="doctor@smarthospital.edu"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="doc-form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="doc-password" className="doc-form-label">
                  Password
                </label>
              </div>
              <div className="doc-input-wrapper">
                <Lock size={18} className="doc-field-icon" />
                <input
                  id="doc-password"
                  type={showPassword ? 'text' : 'password'}
                  className="doc-input"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="doc-pw-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="doc-submit-btn"
              disabled={submitting}
            >
              <span>{submitting ? 'Authenticating...' : 'Sign In to Doctor Dashboard'}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          {/* Quick Demo Fill Helper */}
          <div className="doc-quick-fill-box">
            <div style={{ fontSize: '0.82rem', color: 'var(--text-light)', marginBottom: '0.4rem' }}>
              Academic evaluation sample credentials:
            </div>
            <button
              type="button"
              className="doc-quick-fill-btn"
              onClick={handleQuickFill}
            >
              <Sparkles size={15} />
              <span>Fill Sample Doctor Credentials</span>
            </button>
          </div>

          {/* Footer note */}
          <div className="doc-login-footer">
            <ShieldCheck size={16} />
            <span>Authorized Medical Access • Clinical Boundary Protocols</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DoctorLogin() {
  return (
    <BloodDonorProvider>
      <DoctorLoginInner />
    </BloodDonorProvider>
  );
}
