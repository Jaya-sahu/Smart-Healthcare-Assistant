import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShieldAlert,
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
import './AdminLogin.css';

function AdminLoginInner() {
  const navigate = useNavigate();
  const location = useLocation();
  const { adminLogin, isAdminAuthenticated, isCheckingAdminAuth } = useBloodDonor();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/blood-donor/admin/dashboard';

  // If already authenticated and not verifying, navigate to admin dashboard
  useEffect(() => {
    if (!isCheckingAdminAuth && isAdminAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAdminAuthenticated, isCheckingAdminAuth, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please provide both administrator email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await adminLogin(email, password);
      if (result && result.success) {
        navigate(from, { replace: true });
      } else {
        setError(result?.error || 'Invalid administrator credentials.');
      }
    } catch (err) {
      setError(err?.message || 'Admin login failed. Please ensure backend is running.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickFill = () => {
    setEmail('admin@smarthospital.edu');
    setPassword('Admin@2026');
    setError('');
  };

  return (
    <div className="adm-login-root">
      <div className="adm-login-container">
        {/* Back Link */}
        <div style={{ marginBottom: '1.25rem' }}>
          <Link to="/blood-donor" className="adm-login-back-link">
            &larr; Back to Blood Donor Landing
          </Link>
        </div>

        {/* Card */}
        <div className="adm-login-card">
          {/* Header */}
          <div className="adm-login-header">
            <div className="adm-login-icon">
              <ShieldAlert size={32} />
            </div>
            <div className="adm-badge-pill">
              <Droplets size={13} color="#DC2626" />
              <span>Administrative Oversight Portal</span>
            </div>
            <h1 className="adm-login-title">Administrator Sign In</h1>
            <p className="adm-login-subtitle">
              Manage doctors, oversee verified donation centers, inspect registered donors, and audit blood transfusion operations.
            </p>
          </div>

          {/* Academic Demo Notice */}
          <div className="adm-demo-notice">
            <Info size={18} />
            <div>
              <strong>Frontend Demonstration Mode</strong>
              <span>
                This is an academic prototype interface for demonstration only. In Phase 7/8,
                production JWT and role-based access controls will securely authenticate against MongoDB.
              </span>
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="adm-login-error" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="adm-login-form" noValidate>
            <div className="adm-input-group">
              <label htmlFor="adminEmail" className="adm-label">
                Administrative Email
              </label>
              <div className="adm-input-wrapper">
                <Mail className="adm-input-icon" size={18} />
                <input
                  id="adminEmail"
                  type="email"
                  className="adm-input"
                  placeholder="admin@smarthospital.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="adm-input-group">
              <label htmlFor="adminPassword" className="adm-label">
                Password
              </label>
              <div className="adm-input-wrapper">
                <Lock className="adm-input-icon" size={18} />
                <input
                  id="adminPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="adm-input adm-input-pass"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="adm-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Quick Fill Demo Button */}
            <div className="adm-quickfill-bar">
              <button
                type="button"
                className="adm-quickfill-btn"
                onClick={handleQuickFill}
                title="Fill demo credentials"
              >
                <Sparkles size={14} />
                <span>Fill Demo Admin Credentials</span>
              </button>
            </div>

            <button
              type="submit"
              className="adm-submit-btn"
              disabled={submitting}
            >
              <span>{submitting ? 'Verifying...' : 'Access Admin Dashboard'}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          {/* Footer Navigation */}
          <div className="adm-login-footer">
            <div className="adm-role-links">
              <span>Looking for another portal?</span>
              <div className="adm-role-buttons">
                <Link to="/blood-donor/dashboard" className="adm-alt-link">
                  Donor Portal
                </Link>
                <span className="adm-divider">•</span>
                <Link to="/blood-donor/doctor/login" className="adm-alt-link">
                  Doctor Portal
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Security Badge Footer */}
        <div className="adm-trust-badge">
          <ShieldCheck size={16} />
          <span>Smart Healthcare Assistant AI • Blood Donor Governance & Oversight</span>
        </div>
      </div>
    </div>
  );
}

export default function AdminLogin() {
  return (
    <BloodDonorProvider>
      <AdminLoginInner />
    </BloodDonorProvider>
  );
}
