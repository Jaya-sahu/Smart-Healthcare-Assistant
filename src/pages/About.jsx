import React from 'react';
import {
  ShieldCheck,
  Award,
  Heart,
  Users,
  CheckCircle,
  FileBadge,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import Button from '../components/Button';

export default function About() {
  return (
    <div className="about-page">
      {/* Page Header */}
      <section className="section" style={{ paddingBottom: '2.5rem' }}>
        <div className="container">
          <div className="section-header" style={{ marginBottom: '2.5rem' }}>
            <div className="section-badge">
              <Sparkles size={14} />
              <span>Our Purpose & Vision</span>
            </div>
            <h1 className="section-title">Bridging Health Information & Clear Navigation</h1>
            <p className="section-subtitle">
              Smart Healthcare Assistant using AI is an accessible healthcare web application designed to help patients organize symptom information, understand general medical terminology, and navigate healthcare services.
            </p>
          </div>
        </div>
      </section>

      {/* Team / Atmosphere Showcase */}
      <section className="section section-alt" style={{ paddingTop: '3rem', paddingBottom: '3.5rem' }}>
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: '3.5rem' }}>
            <div>
              <div className="section-badge">
                <Users size={14} />
                <span>Patient-Centered Interface</span>
              </div>
              <h2 style={{ marginBottom: '1.25rem', fontSize: '2.2rem' }}>
                Focused on Patient Clarity & Understanding
              </h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem', lineHeight: '1.7', fontSize: '1.05rem' }}>
                Healthcare can often feel complex and stressful. When people search their symptoms online without clear guidance, they frequently encounter confusing medical terms or alarmist search results.
              </p>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1.75rem', lineHeight: '1.7', fontSize: '1.05rem' }}>
                Smart Healthcare Assistant using AI provides a calm, structured interface. Our platform focuses on responsible, educational health guidance—helping users prepare organized symptom notes before speaking with their licensed healthcare provider.
              </p>
              <div style={{ display: 'flex', gap: '1.75rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <CheckCircle size={20} color="var(--primary)" />
                  <span style={{ fontWeight: 600, fontSize: '1rem' }}>Standard Health Guidance</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <CheckCircle size={20} color="var(--primary)" />
                  <span style={{ fontWeight: 600, fontSize: '1rem' }}>Designed with Privacy in Mind</span>
                </div>
              </div>
            </div>

            <div style={{ position: 'relative' }}>
              <div style={{
                borderRadius: 'var(--radius-xl)',
                overflow: 'hidden',
                boxShadow: 'var(--shadow-xl)',
                border: '1.5px solid var(--border-light)'
              }}>
                <img
                  src="/images/ai_clinical_team.jpg"
                  alt="Clinical care team in a modern hospital clinic environment"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Principles */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div className="section-badge">
              <Award size={14} />
              <span>Guiding Principles</span>
            </div>
            <h2 className="section-title">The Pillars of Smart Healthcare Assistant</h2>
            <p className="section-subtitle">
              Every feature we develop is held to rigorous safety, transparency, and design benchmarks.
            </p>
          </div>

          <div className="grid-3">
            <div className="card">
              <div style={{
                width: 50,
                height: 50,
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-lavender-tint)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem'
              }}>
                <ShieldCheck size={26} />
              </div>
              <h3 style={{ fontSize: '1.3rem', marginBottom: '0.75rem' }}>Safety & Transparency</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.025rem', lineHeight: '1.65' }}>
                We prioritize user safety over speculation. The platform clearly identifies emergency red flags and instructs users to seek immediate professional medical evaluation.
              </p>
            </div>

            <div className="card">
              <div style={{
                width: 50,
                height: 50,
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-lavender-tint)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem'
              }}>
                <FileBadge size={26} />
              </div>
              <h3 style={{ fontSize: '1.3rem', marginBottom: '0.75rem' }}>Privacy-Minded Design</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.025rem', lineHeight: '1.65' }}>
                Health inquiries are deeply personal. We treat health privacy with care and do not sell or monetize personal inquiry data with advertising brokers.
              </p>
            </div>

            <div className="card">
              <div style={{
                width: 50,
                height: 50,
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-lavender-tint)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem'
              }}>
                <Heart size={26} />
              </div>
              <h3 style={{ fontSize: '1.3rem', marginBottom: '0.75rem' }}>Human-Centered Communication</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.025rem', lineHeight: '1.65' }}>
                Our goal is to translate difficult clinical terms into accessible, reassuring language that helps users feel informed and prepared for doctor visits.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Ethical AI Principles */}
      <section id="ethics" className="section section-alt">
        <div className="container container-narrow">
          <div className="card" style={{ padding: '3rem', border: '1.5px solid var(--border-light)' }}>
            <div className="section-badge" style={{ marginBottom: '1rem' }}>
              <ShieldCheck size={14} />
              <span>Ethical AI Principles</span>
            </div>
            <h2 style={{ marginBottom: '1.25rem' }}>Our Responsible AI Principles</h2>
            <div style={{ color: 'var(--text-muted)', lineHeight: '1.75', fontSize: '1.025rem' }}>
              <p style={{ marginBottom: '1rem' }}>
                1. <strong>Non-Diagnostic Scope:</strong> Smart Healthcare Assistant using AI does not provide definitive medical diagnoses, prescribe prescription medications, or replace direct consultation with a licensed physician.
              </p>
              <p style={{ marginBottom: '1rem' }}>
                2. <strong>Educational Framing:</strong> Information is organized to help users understand potential health considerations and structure their thoughts for medical appointments.
              </p>
              <p style={{ marginBottom: '1rem' }}>
                3. <strong>Designed with Privacy in Mind:</strong> User inquiries are handled with care, without commercial advertising tracking.
              </p>
              <p style={{ margin: 0 }}>
                4. <strong>Immediate Emergency Priority:</strong> The application emphasizes immediate in-person emergency care (such as calling 911 or 112) whenever serious symptoms are present.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Next steps CTA */}
      <section className="section">
        <div className="container" style={{ textAlign: 'center' }}>
          <h2 style={{ marginBottom: '1rem' }}>Explore Our Features</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: 620, margin: '0 auto 2rem', fontSize: '1.05rem', lineHeight: '1.65' }}>
            Learn more about how our symptom checker, appointment routing, and health records tools assist patients.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Button to="/features" variant="primary" icon={<ArrowRight size={18} />}>
              Explore Features
            </Button>
            <Button to="/contact" variant="secondary">
              Contact Us
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
