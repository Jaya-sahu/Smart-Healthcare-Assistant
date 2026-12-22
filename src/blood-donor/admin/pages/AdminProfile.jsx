import React, { useState } from 'react';
import {
  UserCheck,
  ShieldAlert,
  Mail,
  Phone,
  Building,
  ShieldCheck,
  Lock,
  Save,
  KeyRound,
  CheckCircle2,
  Info
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import './AdminPages.css';

export default function AdminProfile() {
  const { admin, updateAdminProfile } = useBloodDonor();

  const [formData, setFormData] = useState({
    name: admin.name || '',
    email: admin.email || '',
    department: admin.department || '',
    phone: admin.phone || '',
    accessLevel: admin.accessLevel || 'Super Administrator (Full Oversight)'
  });

  const [isEditing, setIsEditing] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateAdminProfile({
      name: formData.name.trim(),
      email: formData.email.trim(),
      department: formData.department.trim(),
      phone: formData.phone.trim(),
      accessLevel: formData.accessLevel
    });
    setIsEditing(false);
    setSuccessMsg('Administrator profile saved successfully.');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  return (
    <div className="adm-page-container">
      {/* Governance Notice */}
      <div className="adm-banner-notice info">
        <ShieldCheck className="adm-banner-icon" size={20} />
        <div className="adm-banner-content">
          <strong>System Administrator Authority Dossier</strong>
          <span>
            This profile holds primary oversight privileges for the Smart Healthcare Assistant AI Blood Donor Management Module,
            including physician credential validation and regional center certification.
          </span>
        </div>
      </div>

      {successMsg && (
        <div
          style={{
            background: '#DCFCE7',
            border: '1px solid #BBF7D0',
            color: '#166534',
            padding: '0.85rem 1.25rem',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            fontWeight: '600',
            fontSize: '0.88rem'
          }}
        >
          <CheckCircle2 size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
        {/* Profile Card */}
        <div className="adm-card">
          <div className="adm-card-header">
            <div className="adm-card-title-group">
              <UserCheck size={20} color="#6D28D9" />
              <h2 className="adm-card-title">Governance Profile</h2>
            </div>
            {!isEditing && (
              <button
                type="button"
                className="adm-table-btn edit"
                onClick={() => setIsEditing(true)}
              >
                Edit Information
              </button>
            )}
          </div>

          <div className="adm-card-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.5rem' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #4C1D95 0%, #6D28D9 100%)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.4rem',
                  fontWeight: '800',
                  boxShadow: '0 4px 12px rgba(109, 40, 217, 0.3)'
                }}
              >
                {admin.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '800', color: '#0F172A' }}>
                  {admin.name}
                </h3>
                <div style={{ fontSize: '0.82rem', color: '#6D28D9', fontWeight: '700', marginTop: '0.2rem' }}>
                  {admin.role}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '0.15rem' }}>
                  {admin.department}
                </div>
              </div>
            </div>

            {isEditing ? (
              <form onSubmit={handleSubmit}>
                <div className="adm-form-grid">
                  <div className="adm-form-group full-width">
                    <label htmlFor="adminNameInput" className="adm-form-label">
                      Administrator Full Name
                    </label>
                    <input
                      id="adminNameInput"
                      type="text"
                      name="name"
                      className="adm-form-input"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="adm-form-group">
                    <label htmlFor="adminEmailInput" className="adm-form-label">
                      Official Email
                    </label>
                    <input
                      id="adminEmailInput"
                      type="email"
                      name="email"
                      className="adm-form-input"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="adm-form-group">
                    <label htmlFor="adminPhoneInput" className="adm-form-label">
                      Direct Phone
                    </label>
                    <input
                      id="adminPhoneInput"
                      type="text"
                      name="phone"
                      className="adm-form-input"
                      value={formData.phone}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="adm-form-group full-width">
                    <label htmlFor="adminDeptInput" className="adm-form-label">
                      Governance Board / Department
                    </label>
                    <input
                      id="adminDeptInput"
                      type="text"
                      name="department"
                      className="adm-form-input"
                      value={formData.department}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="adm-modal-actions" style={{ marginTop: '1.25rem' }}>
                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary"
                    onClick={() => {
                      setFormData({
                        name: admin.name,
                        email: admin.email,
                        department: admin.department,
                        phone: admin.phone,
                        accessLevel: admin.accessLevel
                      });
                      setIsEditing(false);
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="adm-btn adm-btn-primary"
                  >
                    <Save size={15} />
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="adm-detail-grid" style={{ margin: 0 }}>
                <div className="adm-detail-item">
                  <span className="adm-detail-label">Access Level</span>
                  <span className="adm-detail-value">
                    <span className="adm-badge approved">
                      {admin.accessLevel}
                    </span>
                  </span>
                </div>
                <div className="adm-detail-item">
                  <span className="adm-detail-label">Designation</span>
                  <span className="adm-detail-value">{admin.role}</span>
                </div>
                <div className="adm-detail-item">
                  <span className="adm-detail-label">Administrative Email</span>
                  <span className="adm-detail-value">{admin.email}</span>
                </div>
                <div className="adm-detail-item">
                  <span className="adm-detail-label">Direct Contact</span>
                  <span className="adm-detail-value">{admin.phone}</span>
                </div>
                <div className="adm-detail-item" style={{ gridColumn: '1 / -1' }}>
                  <span className="adm-detail-label">Oversight Board</span>
                  <span className="adm-detail-value">{admin.department}</span>
                </div>
                <div className="adm-detail-item" style={{ gridColumn: '1 / -1' }}>
                  <span className="adm-detail-label">Last Active Session</span>
                  <span className="adm-detail-value">{admin.lastLogin || new Date().toLocaleString()}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Security & Access Privilege Card */}
        <div className="adm-card">
          <div className="adm-card-header">
            <div className="adm-card-title-group">
              <KeyRound size={20} color="#6D28D9" />
              <h2 className="adm-card-title">Security & Privilege Matrix</h2>
            </div>
          </div>

          <div className="adm-card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.85rem',
                  background: '#F8FAFC',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0'
                }}
              >
                <div>
                  <div style={{ fontWeight: '700', fontSize: '0.88rem', color: '#0F172A' }}>
                    Doctor Credential Verification
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    Authorize physicians to triage and schedule donor requests
                  </div>
                </div>
                <span className="adm-badge verified">Granted</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.85rem',
                  background: '#F8FAFC',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0'
                }}
              >
                <div>
                  <div style={{ fontWeight: '700', fontSize: '0.88rem', color: '#0F172A' }}>
                    Regional Center Certification
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    Add, verify, and suspend certified blood donation facilities
                  </div>
                </div>
                <span className="adm-badge verified">Granted</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.85rem',
                  background: '#F8FAFC',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0'
                }}
              >
                <div>
                  <div style={{ fontWeight: '700', fontSize: '0.88rem', color: '#0F172A' }}>
                    Protected Health Information (PHI) Audit
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    Read-only audit access to voluntary donor registration registry
                  </div>
                </div>
                <span className="adm-badge verified">Auditor Level</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.85rem',
                  background: '#F8FAFC',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0'
                }}
              >
                <div>
                  <div style={{ fontWeight: '700', fontSize: '0.88rem', color: '#0F172A' }}>
                    Transfusion Ledger Logging
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    Restricted to certified collection bay personnel
                  </div>
                </div>
                <span className="adm-badge pending">Physician & Facility Only</span>
              </div>
            </div>

            {/* Academic Notice */}
            <div style={{ marginTop: '1.5rem' }} className="adm-banner-notice privacy">
              <Info className="adm-banner-icon" size={18} />
              <div className="adm-banner-content">
                <strong>Phase 5 Frontend Scope</strong>
                <span>
                  Role-based permissions are enforced in React state for this demonstration phase. Real bcrypt password
                  hashing and JSON Web Token (JWT) cryptographic validation will be introduced in subsequent backend phases.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
