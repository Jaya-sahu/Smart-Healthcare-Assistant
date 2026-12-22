import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  Info,
  AlertCircle,
  CheckCircle2,
  Activity
} from 'lucide-react';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const from = location.state?.from?.pathname || (typeof location.state?.from === 'string' ? location.state.from : null) || '/dashboard';

  const handleDemoFill = () => {
    setEmail('sarah.johnson@example.com');
    setPassword('SecurePassword2026!');
    setStatusMessage({ type: 'info', text: 'Sample credentials populated. Click Sign In to authenticate with the backend.' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!email.trim() || !password) {
      setStatusMessage({ type: 'error', text: 'Please fill in both email and password.' });
      return;
    }

    setIsSubmitting(true);
    const result = await login(email.trim().toLowerCase(), password);
    setIsSubmitting(false);

    if (!result.success) {
      setStatusMessage({ type: 'error', text: result.error });
      return;
    }

    setStatusMessage({
      type: 'success',
      text: from === '/dashboard'
        ? 'Login successful! Redirecting to patient dashboard...'
        : 'Login successful! Redirecting...'
    });

    navigate(from, { replace: true });
  };

  return (
    <div className="login-page section" style={{ minHeight: '85vh', display: 'flex', alignItems: 'center' }}>
      <div className="container container-sm">
        <div className="card" style={{ padding: '2.5rem', boxShadow: 'var(--shadow-xl)' }}>
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div className="section-badge" style={{ marginBottom: '0.75rem' }}>
              <ShieldCheck size={14} />
              <span>Secure Health Portal</span>
            </div>
            <h1 style={{ fontSize: '1.85rem', marginBottom: '0.5rem' }}>Sign In to Smart Healthcare Assistant</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '1rem', lineHeight: '1.6' }}>
              Access your personalized health assistant, triage history, and clinic appointments.
            </p>
          </div>


          {/* Demo helper badge */}
          <div style={{
            background: '#FAF9FE',
            border: '1px dashed var(--border-light)',
            padding: '0.65rem 0.9rem',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1.5rem',
            fontSize: '0.875rem',
            color: 'var(--text-muted)',
            flexWrap: 'wrap',
            gap: '0.5rem'
          }}>
            <span>Registered test account?</span>
            <button
              type="button"
              onClick={handleDemoFill}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                fontWeight: 700,
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              Fill sample credentials
            </button>
          </div>

          {statusMessage && (
            <div className={`alert ${statusMessage.type === 'success' ? 'alert-success' : statusMessage.type === 'error' ? 'alert-danger' : 'alert-info'}`}>
              {statusMessage.type === 'success' ? (
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              ) : statusMessage.type === 'error' ? (
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              ) : (
                <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              )}
              <div>{statusMessage.text}</div>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} noValidate autoComplete="off">
            <div className="form-group">
              <label htmlFor="login-email" className="form-label">
                Patient Email Address *
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="off"
                  className="form-input"
                  placeholder="name@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ paddingLeft: '2.5rem' }}
                />
                <Mail
                  size={18}
                  style={{
                    position: 'absolute',
                    left: '0.85rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#9CA3AF'
                  }}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="login-password" className="form-label">Password *</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="off"
                  className="form-input"
                  placeholder="Enter your password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
                />
                <Lock
                  size={18}
                  style={{
                    position: 'absolute',
                    left: '0.85rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#9CA3AF'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '0.85rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#9CA3AF',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.5rem',
              fontSize: '0.925rem'
            }}>
              <label className="form-checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <Link to="/forgot-password" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              block
              disabled={isSubmitting}
              icon={isSubmitting ? <Activity size={18} className="spin-slow" /> : <Sparkles size={18} />}
            >
              {isSubmitting ? 'Signing In...' : 'Sign In to Patient Portal'}
            </Button>
          </form>

          {/* Footer Navigation */}
          <div style={{ textAlign: 'center', marginTop: '1.75rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-light)' }}>
            <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)' }}>
              New to Smart Healthcare Assistant?{' '}
              <Link to="/register" style={{ fontWeight: 700, color: 'var(--primary)' }}>
                Create a Patient Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
