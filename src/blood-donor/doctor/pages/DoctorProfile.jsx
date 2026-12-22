import React from 'react';
import {
  User,
  Stethoscope,
  Building2,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  Award
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import './DoctorPages.css';

export default function DoctorProfile() {
  const { doctor } = useBloodDonor();

  return (
    <div className="doc-profile-page">
      <div className="doc-card">
        <div className="doc-card-header">
          <div>
            <h2 className="doc-card-title">
              <User size={22} />
              <span>Attending Physician Credentials & Profile</span>
            </h2>
            <div className="doc-card-subtitle">
              Verified clinical identity and departmental affiliations for voluntary transfusion review.
            </div>
          </div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.25rem 0.75rem',
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              borderRadius: 'var(--radius-full)',
              color: '#059669',
              fontSize: '0.8rem',
              fontWeight: 700
            }}
          >
            <ShieldCheck size={14} /> Board Verified Practitioner
          </span>
        </div>

        {/* Profile Header Box */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1.5rem',
            padding: '1.5rem',
            background: 'linear-gradient(135deg, #FAF5FF 0%, #F5F3FF 100%)',
            border: '1px solid var(--border-light)',
            borderRadius: 'var(--radius-lg)',
            marginBottom: '1.75rem'
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--primary) 0%, #8B5CF6 100%)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem',
              fontWeight: 800,
              boxShadow: '0 4px 12px rgba(109, 40, 217, 0.25)',
              flexShrink: 0
            }}
          >
            DR
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)' }}>
              {doctor.name}
            </h3>
            <div style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '0.95rem', marginTop: 2 }}>
              {doctor.title} • {doctor.specialty}
            </div>
            <div style={{ color: 'var(--text-light)', fontSize: '0.84rem', marginTop: 4 }}>
              License No: <strong style={{ fontFamily: 'monospace' }}>{doctor.licenseNumber}</strong> • Clinical ID: {doctor.id}
            </div>
          </div>
        </div>

        {/* Clinical Affiliation & Practice Metadata */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.25rem', fontSize: '0.9rem' }}>
          <div
            style={{
              padding: '1rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-light)', marginBottom: 4 }}>
              <Building2 size={16} color="var(--primary)" />
              <span style={{ fontWeight: 600 }}>Hospital Affiliation</span>
            </div>
            <strong>{doctor.hospital}</strong>
          </div>

          <div
            style={{
              padding: '1rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-light)', marginBottom: 4 }}>
              <Stethoscope size={16} color="var(--primary)" />
              <span style={{ fontWeight: 600 }}>Clinical Department</span>
            </div>
            <strong>{doctor.department}</strong>
          </div>

          <div
            style={{
              padding: '1rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-light)', marginBottom: 4 }}>
              <Mail size={16} color="var(--primary)" />
              <span style={{ fontWeight: 600 }}>Clinical Email</span>
            </div>
            <strong>{doctor.email}</strong>
          </div>

          <div
            style={{
              padding: '1rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-light)', marginBottom: 4 }}>
              <Phone size={16} color="#059669" />
              <span style={{ fontWeight: 600 }}>Clinical Direct Line</span>
            </div>
            <strong>{doctor.phone}</strong>
          </div>

          <div
            style={{
              gridColumn: '1 / -1',
              padding: '1rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-light)', marginBottom: 4 }}>
              <Clock size={16} color="var(--primary)" />
              <span style={{ fontWeight: 600 }}>Attending Review Shift Hours</span>
            </div>
            <strong>{doctor.shiftHours}</strong>
          </div>
        </div>

        {/* Ethical Standards Commitment */}
        <div className="doc-notice-box" style={{ marginTop: '1.75rem', marginBottom: 0 }}>
          <ShieldCheck size={22} />
          <div>
            <strong>Commitment to Safe Transfusion Practice</strong>
            <span>
              Attending doctors adhere strictly to World Health Organization (WHO) and National Blood
              Transfusion Council guidelines. Every voluntary donor request undergoes careful
              interval and capacity review prior to center recommendation.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
