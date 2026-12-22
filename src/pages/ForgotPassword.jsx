import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, Info, KeyRound } from 'lucide-react';
import Button from '../components/Button';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email) return;
    setSubmitted(true);
  };

  return (
    <div className="forgot-password-page section" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center' }}>
      <div className="container container-sm">
        <div className="card" style={{ padding: '2.5rem', boxShadow: 'var(--shadow-xl)' }}>
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div className="section-badge" style={{ marginBottom: '0.75rem' }}>
              <KeyRound size={14} />
              <span>Account Recovery</span>
            </div>
            <h1 style={{ fontSize: '1.85rem', marginBottom: '0.5rem' }}>Reset Your Password</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '1rem', lineHeight: '1.6' }}>
              Enter your registered email address to check account recovery options.
            </p>
          </div>

          {submitted ? (
            <div className="alert alert-info" style={{ flexDirection: 'column', gap: '0.75rem', padding: '1.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Info size={24} color="var(--primary)" />
                <strong style={{ fontSize: '1.1rem' }}>Password Recovery Service Notice</strong>
              </div>
              <p style={{ margin: 0, color: 'var(--text)', fontSize: '0.95rem', lineHeight: '1.6' }}>
                Automated password reset via email is not yet implemented on the backend for <strong>{email}</strong>. If you know your credentials, please sign in. Once authenticated, you can change your password securely inside <strong>Portal Settings</strong>.
              </p>
              <Button to="/login" variant="primary" size="sm" style={{ marginTop: '0.5rem' }}>
                Return to Sign In
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="reset-email" className="form-label">Registered Account Email *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="reset-email"
                    type="email"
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

              <Button type="submit" variant="primary" block disabled={!email}>
                Send Password Reset Link
              </Button>
            </form>
          )}

          {/* Back to Login Link */}
          <div style={{ textAlign: 'center', marginTop: '1.75rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-light)' }}>
            <Link
              to="/login"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.95rem',
                fontWeight: 600,
                color: 'var(--primary)'
              }}
            >
              <ArrowLeft size={16} /> Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
