import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Sparkles,
  AlertCircle,
  ArrowRight,
  Activity
} from 'lucide-react';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dob: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false
  });

  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim() || !formData.password) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setErrorMsg('Please provide a valid email address.');
      return;
    }

    if (formData.password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    if (!formData.agreeTerms) {
      setErrorMsg('Please review and accept the healthcare terms and AI disclaimer.');
      return;
    }

    setIsSubmitting(true);

    const fullName = `${formData.firstName.trim()} ${formData.lastName.trim()}`;
    const result = await register({
      name: fullName,
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
      phone: formData.phone.trim(),
      dateOfBirth: formData.dob.trim()
    });

    setIsSubmitting(false);

    if (!result.success) {
      setErrorMsg(result.error);
      return;
    }

    setSubmitted(true);
  };

  return (
    <div className="register-page section" style={{ minHeight: '85vh', display: 'flex', alignItems: 'center' }}>
      <div className="container container-sm">
        <div className="card" style={{ padding: '2.5rem', boxShadow: 'var(--shadow-xl)' }}>
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div className="section-badge" style={{ marginBottom: '0.75rem' }}>
              <Sparkles size={14} />
              <span>Join Smart Healthcare Assistant</span>
            </div>
            <h1 style={{ fontSize: '1.85rem', marginBottom: '0.5rem' }}>Create Patient Account</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '1rem', lineHeight: '1.6' }}>
              Set up your profile to save AI triage histories and schedule clinic appointments.
            </p>
          </div>

          {submitted ? (
            <div className="alert alert-success" style={{ flexDirection: 'column', gap: '0.75rem', padding: '1.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <CheckCircle2 size={24} color="#059669" />
                <strong style={{ fontSize: '1.1rem' }}>Account Created Successfully!</strong>
              </div>
              <p style={{ margin: 0, color: '#065F46', fontSize: '1rem', lineHeight: '1.6' }}>
                Welcome to Smart Healthcare Assistant using AI, <strong>{formData.firstName}</strong>! Your account has been registered and authenticated in the database.
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                <Button to="/dashboard" variant="primary" size="sm" icon={<ArrowRight size={16} />}>
                  Proceed to Patient Dashboard
                </Button>
                <Button to="/login" variant="secondary" size="sm">
                  Sign In Again
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              {errorMsg && (
                <div className="alert alert-danger">
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>{errorMsg}</div>
                </div>
              )}

              {/* Name fields row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label htmlFor="reg-first-name" className="form-label">First Name *</label>
                  <input
                    id="reg-first-name"
                    type="text"
                    className="form-input"
                    placeholder="Jane"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="reg-last-name" className="form-label">Last Name *</label>
                  <input
                    id="reg-last-name"
                    type="text"
                    className="form-input"
                    placeholder="Smith"
                    required
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  />
                </div>
              </div>

              {/* Email */}
              <div className="form-group">
                <label htmlFor="reg-email" className="form-label">Email Address *</label>
                <input
                  id="reg-email"
                  type="email"
                  className="form-input"
                  placeholder="name@example.com"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              {/* Phone & DOB */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label htmlFor="reg-phone" className="form-label">Phone Number</label>
                  <input
                    id="reg-phone"
                    type="tel"
                    className="form-input"
                    placeholder="e.g. +1 234 567 8900"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="reg-dob" className="form-label">Date of Birth</label>
                  <input
                    id="reg-dob"
                    type="date"
                    className="form-input"
                    value={formData.dob}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="form-group">
                <label htmlFor="reg-password" className="form-label">Create Password *</label>
                <input
                  id="reg-password"
                  type="password"
                  className="form-input"
                  placeholder="Minimum 8 characters"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>

              {/* Confirm Password */}
              <div className="form-group">
                <label htmlFor="reg-confirm-password" className="form-label">Confirm Password *</label>
                <input
                  id="reg-confirm-password"
                  type="password"
                  className="form-input"
                  placeholder="Repeat your password"
                  required
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                />
              </div>

              {/* Medical / AI Consent Checkbox */}
              <div className="form-group">
                <label className="form-checkbox-label" style={{ alignItems: 'flex-start' }}>
                  <input
                    type="checkbox"
                    required
                    checked={formData.agreeTerms}
                    onChange={(e) => setFormData({ ...formData, agreeTerms: e.target.checked })}
                    style={{ marginTop: '0.2rem' }}
                  />
                  <span style={{ fontSize: '0.925rem', lineHeight: '1.55' }}>
                    I acknowledge that Smart Healthcare Assistant using AI is an AI-powered health informational tool that does not replace emergency medical care or professional physician diagnoses. I accept the Terms of Service & Privacy Standards.
                  </span>
                </label>
              </div>

              <Button
                type="submit"
                variant="primary"
                block
                disabled={isSubmitting}
                icon={isSubmitting ? <Activity size={18} className="spin-slow" /> : <Sparkles size={18} />}
              >
                {isSubmitting ? 'Creating Patient Account...' : 'Create Patient Account'}
              </Button>
            </form>
          )}

          {/* Footer Navigation */}
          <div style={{ textAlign: 'center', marginTop: '1.75rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-light)' }}>
            <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)' }}>
              Already registered?{' '}
              <Link to="/login" style={{ fontWeight: 700, color: 'var(--primary)' }}>
                Sign In to Portal
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
