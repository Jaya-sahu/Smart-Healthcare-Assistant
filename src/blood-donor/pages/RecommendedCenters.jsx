import React from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Phone,
  Clock,
  Calendar,
  ShieldCheck,
  CalendarPlus,
  Info,
  CheckCircle2
} from 'lucide-react';
import { useBloodDonor } from '../context/BloodDonorContext';
import './DonorPages.css';

export default function RecommendedCenters() {
  const { recommendedCenters, appointmentsLoading } = useBloodDonor();

  if (appointmentsLoading && recommendedCenters.length === 0) {
    return (
      <div className="bdd-centers-page">
        <div className="bdd-card" style={{ padding: '3.5rem 2rem', textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-block',
              width: 36,
              height: 36,
              border: '3px solid #E9D5FF',
              borderTopColor: '#7C3AED',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite'
            }}
          />
          <p style={{ marginTop: '1rem', color: '#6B7280', fontSize: '0.95rem' }}>
            Loading center recommendations...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bdd-centers-page">
      <div className="bdd-card">
        <div className="bdd-card-header">
          <div>
            <h2 className="bdd-card-title">
              <Building2 size={22} />
              <span>Recommended Blood Donation Centers</span>
            </h2>
            <div className="bdd-card-subtitle">
              Verified clinical blood banks and donation centers assigned by reviewing physicians.
            </div>
          </div>
          <Link to="/blood-donor/dashboard/book" className="bdd-btn bdd-btn-primary">
            <CalendarPlus size={16} />
            <span>Request Center Match</span>
          </Link>
        </div>

        {/* Verification Policy Notice */}
        <div className="bdd-notice-box">
          <ShieldCheck size={22} />
          <div>
            <strong>Verified Centers Policy</strong>
            <span>
              All donation centers displayed here are verified healthcare facilities with licensed
              phlebotomists and proper cold-chain blood preservation standards. Only centers approved
              by attending medical doctors are assigned.
            </span>
          </div>
        </div>

        {/* Center Cards List or Empty State */}
        {recommendedCenters.length === 0 ? (
          <div className="bdd-empty-state">
            <div className="bdd-empty-icon red">
              <Building2 size={32} />
            </div>
            <h3 className="bdd-empty-title">No Center Recommendations Yet</h3>
            <p className="bdd-empty-desc">
              Center recommendations are made individually by attending doctors based on your
              preferred city, area, and appointment slot. Once a reviewing doctor processes
              your appointment request, verified center details and contact information will appear here.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
              <Link to="/blood-donor/dashboard/book" className="bdd-btn bdd-btn-primary">
                <CalendarPlus size={16} />
                <span>Submit Appointment Request</span>
              </Link>
              <Link to="/blood-donor/dashboard/appointments" className="bdd-btn bdd-btn-secondary">
                View My Requests
              </Link>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1.5rem' }}>
            {recommendedCenters.map((center, idx) => (
              <div key={idx} className="bdd-center-card">
                <div className="bdd-center-header">
                  <div>
                    <h3 className="bdd-center-name">{center.centerName}</h3>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginTop: 2 }}>
                      Linked to Request: <strong style={{ fontFamily: 'monospace' }}>{center.appointmentId}</strong>
                    </div>
                  </div>
                  <span className="bdd-center-verified-badge">
                    <ShieldCheck size={14} /> Verified Center
                  </span>
                </div>

                <div className="bdd-center-meta-list">
                  <div className="bdd-center-meta-item">
                    <MapPin size={16} />
                    <span>
                      {center.address}, {center.city}
                    </span>
                  </div>
                  <div className="bdd-center-meta-item">
                    <Phone size={16} color="#059669" />
                    <span>{center.contactNumber}</span>
                  </div>
                  <div className="bdd-center-meta-item">
                    <Calendar size={16} color="var(--primary)" />
                    <span>
                      Scheduled Date: <strong>{center.appointmentDate}</strong>
                    </span>
                  </div>
                  <div className="bdd-center-meta-item">
                    <Clock size={16} color="var(--primary)" />
                    <span>
                      Slot Time: <strong>{center.appointmentTime}</strong>
                    </span>
                  </div>
                </div>

                {center.doctorNotes && (
                  <div className="bdd-center-notes">
                    <strong>Physician Instructions:</strong> {center.doctorNotes}
                  </div>
                )}

                <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <CheckCircle2 size={14} color="#059669" /> Doctor Approved
                  </span>
                  <Link
                    to="/blood-donor/dashboard/appointments"
                    className="bdd-btn bdd-btn-secondary"
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                  >
                    View Appointment
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
