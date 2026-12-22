import React, { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  AlertOctagon,
  Send,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import Button from '../components/Button';

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    department: 'general',
    subject: '',
    message: '',
    emergencyAck: false
  });

  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Frontend-only confirmation simulation
    setSubmitted(true);
  };

  return (
    <div className="contact-page">
      {/* Page Header */}
      <section className="section" style={{ paddingBottom: '2.5rem' }}>
        <div className="container">
          <div className="section-header" style={{ marginBottom: '2.5rem' }}>
            <div className="section-badge">
              <Sparkles size={14} />
              <span>We're Here to Help</span>
            </div>
            <h1 className="section-title">Contact Smart Healthcare Assistant</h1>
            <p className="section-subtitle">
              Have questions about our AI triage platform, clinic integration, or patient account access? Reach out to our team.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="section section-alt" style={{ paddingTop: '3rem' }}>
        <div className="container">
          <div className="grid-2" style={{ gap: '3.5rem', alignItems: 'flex-start' }}>
            {/* Left: Contact Form */}
            <div className="card" style={{ padding: '2.5rem' }}>
              <h2 style={{ fontSize: '1.4rem', marginBottom: '0.5rem' }}>Send Us a Message</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '1rem', lineHeight: '1.6', marginBottom: '1.75rem' }}>
                Fill out the form below and our support or clinical partnership representative will respond within 1 business day.
              </p>

              {submitted ? (
                <div className="alert alert-success" style={{ flexDirection: 'column', gap: '0.75rem', padding: '1.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <CheckCircle2 size={24} color="#059669" />
                    <strong style={{ fontSize: '1.1rem' }}>Message Received Successfully!</strong>
                  </div>
                  <p style={{ margin: 0, color: '#065F46', fontSize: '1rem', lineHeight: '1.6' }}>
                    Thank you, <strong>{formData.name || 'there'}</strong>. We have logged your inquiry and a team member will reach out to <strong>{formData.email || 'your email'}</strong>.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSubmitted(false);
                      setFormData({
                        name: '',
                        email: '',
                        department: 'general',
                        subject: '',
                        message: '',
                        emergencyAck: false
                      });
                    }}
                    style={{ marginTop: '0.5rem' }}
                  >
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  <div className="form-group">
                    <label htmlFor="contact-name" className="form-label">Full Name *</label>
                    <input
                      id="contact-name"
                      type="text"
                      className="form-input"
                      placeholder="e.g. Dr. Jane Smith / John Doe"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="contact-email" className="form-label">Email Address *</label>
                    <input
                      id="contact-email"
                      type="email"
                      className="form-input"
                      placeholder="e.g. name@example.com"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="contact-dept" className="form-label">Department / Inquiry Type</label>
                    <select
                      id="contact-dept"
                      className="form-select"
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    >
                      <option value="general">General Inquiries</option>
                      <option value="patient">Patient Portal & Account Support</option>
                      <option value="clinical">Hospital & Clinic Partnerships</option>
                      <option value="compliance">AI Ethics & Medical Compliance</option>
                      <option value="technical">Technical Feedback & Bug Reports</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="contact-subject" className="form-label">Subject *</label>
                    <input
                      id="contact-subject"
                      type="text"
                      className="form-input"
                      placeholder="Brief topic of your inquiry"
                      required
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="contact-message" className="form-label">Message *</label>
                    <textarea
                      id="contact-message"
                      className="form-textarea"
                      placeholder="How can we assist you today? (Please do not submit urgent clinical symptoms here)..."
                      required
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-checkbox-label">
                      <input
                        type="checkbox"
                        required
                        checked={formData.emergencyAck}
                        onChange={(e) => setFormData({ ...formData, emergencyAck: e.target.checked })}
                      />
                      <span>I understand that this form is for non-urgent administrative and general inquiries only.</span>
                    </label>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    block
                    icon={<Send size={18} />}
                    disabled={!formData.name || !formData.email || !formData.message || !formData.emergencyAck}
                  >
                    Submit Inquiry
                  </Button>
                </form>
              )}
            </div>

            {/* Right: Hospital Details & Emergency Notice */}
            <div>
              {/* Emergency Warning Card */}
              <div style={{
                background: '#FEF2F2',
                border: '1.5px solid #FECACA',
                borderRadius: 'var(--radius-lg)',
                padding: '1.75rem',
                marginBottom: '2rem',
                display: 'flex',
                gap: '1rem',
                alignItems: 'flex-start'
              }}>
                <AlertOctagon size={24} color="#DC2626" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
                <div>
                  <h3 style={{ color: '#991B1B', fontSize: '1.15rem', marginBottom: '0.4rem' }}>
                    Immediate Medical Emergency?
                  </h3>
                  <p style={{ color: '#B91C1C', fontSize: '0.95rem', margin: 0, lineHeight: '1.6' }}>
                    Do not submit messages through this contact form if you or someone near you is experiencing severe symptoms, chest pain, difficulty breathing, or acute illness. <strong>Call 911 or your local emergency number immediately.</strong>
                  </p>
                </div>
              </div>

              {/* Contact Information Card with Clearly Labeled Placeholder */}
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                  <h3 style={{ fontSize: '1.3rem', margin: 0 }}>Contact Details</h3>
                  <span className="badge badge-purple">Project Notice</span>
                </div>

                <div style={{
                  background: 'var(--bg-lavender-tint)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem 1.25rem',
                  marginBottom: '1.75rem',
                  fontSize: '0.95rem',
                  color: 'var(--text-main)',
                  lineHeight: '1.6'
                }}>
                  Direct telephone numbers and physical facility contact information will be added later as official centers are configured.
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-lavender-tint)',
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <Mail size={22} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem' }}>Online Inquiries</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6' }}>
                        Please use the contact form on this page to send feedback, feature inquiries, or general messages to the project team.
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-lavender-tint)',
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <Clock size={22} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem' }}>Response Times</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6' }}>
                        Form inquiries are reviewed on business days. We typically respond within 1–2 business days.
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-lavender-tint)',
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <MapPin size={22} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem' }}>Location Information</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6' }}>
                        Contact information will be added later.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
