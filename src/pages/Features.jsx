import React from 'react';
import {
  MessageSquare,
  Activity,
  FolderHeart,
  CalendarCheck,
  ShieldCheck,
  Check,
  X,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import Button from '../components/Button';
import './Features.css';

export default function Features() {
  const coreFeatures = [
    {
      id: "ai-health-chat",
      title: "AI Health Chat",
      badge: "Conversational Guide",
      icon: <MessageSquare size={22} />,
      image: "/images/hero_ai_medical.jpg",
      imageAlt: "AI Health Chat interface displaying clinical guidance",
      desc: "Engage in accessible conversational health inquiries online. Ask questions about general wellness, clarify medical terminology, and receive comforting, structured guidance in plain everyday language.",
      points: [
        "Plain-language explanation of complex health topics",
        "Clear guidance on safe lifestyle & self-care measures",
        "Pre-visit preparation questions for your doctor"
      ]
    },
    {
      id: "symptom-checker",
      title: "Symptom Checker",
      badge: "Symptom Intake",
      icon: <Activity size={22} />,
      image: "/images/feature_symptom_checker.jpg",
      imageAlt: "Interactive symptom checker interface with body triage mapping",
      desc: "An intuitive digital intake tool to document your symptoms, onset, and severity. Helps identify potential concerns and assesses whether symptoms appear routine or suggest urgent attention.",
      points: [
        "Systematic bodily intake across common symptom categories",
        "Tracks duration, intensity scale, and trigger factors",
        "Detects critical red flags requiring emergency care"
      ]
    },
    {
      id: "health-records",
      title: "Health Records",
      badge: "Records Organizer",
      icon: <FolderHeart size={22} />,
      image: "/images/feature_health_records.jpg",
      imageAlt: "Electronic health records folder concept",
      desc: "Organize medical reports, laboratory test values, and discharge instructions in a structured digital space. Translates complex biomarker readings into accessible, patient-friendly context.",
      points: [
        "Simplified breakdown of common lab tests (CBC, Lipid, Metabolic)",
        "Chronological symptom history log for doctor visits",
        "Designed with patient privacy and data respect in mind"
      ]
    },
    {
      id: "appointments",
      title: "Appointments & Department Routing",
      badge: "Care Scheduling",
      icon: <CalendarCheck size={22} />,
      image: "/images/feature_appointments.jpg",
      imageAlt: "Hospital appointment booking calendar with doctor consultation schedule",
      desc: "Eliminates the confusion of choosing which specialist you need. Maps your documented symptoms to the right hospital department—connecting you smoothly to clinical care.",
      points: [
        "Specialty matching (Cardiology, ENT, Internal Medicine, etc.)",
        "Assists with preparation notes prior to scheduling",
        "Streamlines coordination between patient and clinic staff"
      ]
    }
  ];

  return (
    <div className="features-page">
      {/* Header */}
      <section className="section" style={{ paddingBottom: '3rem' }}>
        <div className="container">
          <div className="section-header">
            <div className="section-badge">
              <Sparkles size={14} />
              <span>Core Platform Features</span>
            </div>
            <h1 className="section-title">Intelligent Healthcare Features</h1>
            <p className="section-subtitle">
              Explore the four primary pillars engineered to provide accessible health information, streamline symptom organization, and connect you with clinical care.
            </p>
          </div>

          {/* 4 Core Features with Dedicated Visuals */}
          <div className="features-grid">
            {coreFeatures.map((feat) => (
              <div key={feat.id} className="feature-visual-card">
                <div className="feature-image-wrapper">
                  <img
                    src={feat.image}
                    alt={feat.imageAlt}
                    className="feature-card-image"
                    loading="lazy"
                  />
                  <div className="feature-card-badge-overlay">
                    <span className="badge badge-purple">{feat.badge}</span>
                  </div>
                </div>

                <div className="feature-card-body">
                  <div className="feature-card-header">
                    <div className="feature-card-icon">
                      {feat.icon}
                    </div>
                    <h2 className="feature-card-title">{feat.title}</h2>
                  </div>

                  <p className="feature-card-desc">{feat.desc}</p>

                  <ul className="feature-points-list">
                    {feat.points.map((pt, pIdx) => (
                      <li key={pIdx}>
                        <CheckCircle2 size={16} />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-light)' }}>
                    <Button to="/how-it-works" variant="secondary" size="sm" icon={<ArrowRight size={16} />}>
                      See How It Operates
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Important Medical Disclaimer Notice */}
          <div className="alert alert-info" style={{ maxWidth: '960px', margin: '0 auto', padding: '1.25rem 1.5rem' }}>
            <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--primary)' }} />
            <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: '1.55', color: 'var(--text-main)' }}>
              <strong>Clinical Advisory Notice:</strong> Features on this platform are designed for supportive education and pre-consultation organization. They do not substitute for a formal clinical evaluation or provide confirmed medical diagnoses.
            </p>
          </div>
        </div>
      </section>

      {/* Comparison Section: Smart Healthcare Assistant vs Generic Search */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <div className="section-badge">
              <ShieldCheck size={14} />
              <span>Care Comparison</span>
            </div>
            <h2 className="section-title">Why Smart Healthcare Assistant vs Generic Search Engines?</h2>
            <p className="section-subtitle">
              Searching symptoms randomly online often causes unnecessary worry. Smart Healthcare Assistant structures information responsibly.
            </p>
          </div>

          <div style={{
            background: '#FFFFFF',
            borderRadius: 'var(--radius-xl)',
            overflow: 'hidden',
            border: '1.5px solid var(--border-light)',
            boxShadow: 'var(--shadow-md)'
          }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
                <thead>
                  <tr style={{ background: '#FAF9FE', borderBottom: '1.5px solid var(--border-light)' }}>
                    <th style={{ padding: '1.25rem 1.5rem', fontWeight: 700, color: 'var(--text-main)' }}>Key Capability</th>
                    <th style={{ padding: '1.25rem 1.5rem', fontWeight: 700, color: 'var(--primary)', width: '38%' }}>
                      Smart Healthcare Assistant
                    </th>
                    <th style={{ padding: '1.25rem 1.5rem', fontWeight: 700, color: 'var(--text-muted)', width: '38%' }}>
                      Generic Web Search
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '1.25rem 1.5rem', fontWeight: 600 }}>Clinical Guardrails</td>
                    <td style={{ padding: '1.25rem 1.5rem', color: 'var(--success)', fontWeight: 600 }}>
                      <Check size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                      Physician-aligned guidance boundaries
                    </td>
                    <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-light)' }}>
                      <X size={18} style={{ verticalAlign: 'middle', marginRight: 6, color: 'var(--danger)' }} />
                      Unverified forums, blog posts, and ads
                    </td>
                  </tr>

                  <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '1.25rem 1.5rem', fontWeight: 600 }}>Triage & Urgency Stratification</td>
                    <td style={{ padding: '1.25rem 1.5rem', color: 'var(--success)', fontWeight: 600 }}>
                      <Check size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                      Routine vs. Urgent care guidance
                    </td>
                    <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-light)' }}>
                      <X size={18} style={{ verticalAlign: 'middle', marginRight: 6, color: 'var(--danger)' }} />
                      Often surfaces alarming worst-case scenarios
                    </td>
                  </tr>

                  <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '1.25rem 1.5rem', fontWeight: 600 }}>Doctor-Ready Preparation</td>
                    <td style={{ padding: '1.25rem 1.5rem', color: 'var(--success)', fontWeight: 600 }}>
                      <Check size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                      Formats symptom history for your visit
                    </td>
                    <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-light)' }}>
                      <X size={18} style={{ verticalAlign: 'middle', marginRight: 6, color: 'var(--danger)' }} />
                      Scattered browser tabs with no summary
                    </td>
                  </tr>

                  <tr>
                    <td style={{ padding: '1.25rem 1.5rem', fontWeight: 600 }}>Patient Data Privacy</td>
                    <td style={{ padding: '1.25rem 1.5rem', color: 'var(--success)', fontWeight: 600 }}>
                      <Check size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                      Designed with privacy in mind, no ad tracking
                    </td>
                    <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-light)' }}>
                      <X size={18} style={{ verticalAlign: 'middle', marginRight: 6, color: 'var(--danger)' }} />
                      Searches frequently tracked for ad targeting
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section">
        <div className="container" style={{ textAlign: 'center' }}>
          <h2 style={{ marginBottom: '1rem' }}>See How Triaging Works in Detail</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: 580, margin: '0 auto 2rem' }}>
            Follow our 3-step patient journey to understand the safeguards behind every interaction.
          </p>
          <Button to="/how-it-works" variant="primary" icon={<ArrowRight size={18} />}>
            View How It Works
          </Button>
        </div>
      </section>
    </div>
  );
}
