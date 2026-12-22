import React from 'react';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  HeartPulse,
  Clock,
  Activity
} from 'lucide-react';
import Button from '../components/Button';
import './Home.css';

export default function Home() {
  return (
    <div className="home-page">
      {/* 1. Hero Section */}
      <section className="hero-section" aria-label="Hero">
        <div className="container">
          <div className="hero-grid">
            {/* Hero Left Content */}
            <div className="hero-content">
              <div className="section-badge">
                <Sparkles size={14} />
                <span>Next-Gen Healthcare Intelligence</span>
              </div>

              <h1 className="hero-headline">
                Smarter Healthcare, <br />
                <span className="hero-headline-gradient">Powered by AI</span>
              </h1>

              <p className="hero-description">
                Experience accessible health information, structured symptom organization, and a simpler healthcare navigation experience—designed as an educational healthcare assistant.
              </p>

              <div className="hero-actions">
                <Button
                  to="/dashboard/assistant"
                  size="lg"
                  variant="primary"
                  icon={<Sparkles size={18} />}
                >
                  Explore AI Assistant
                </Button>
                <Button
                  to="/about"
                  size="lg"
                  variant="secondary"
                  icon={<ArrowRight size={18} />}
                >
                  Learn More
                </Button>
              </div>

              {/* Trust Indicators (Honest, neutral labels) */}
              <div className="hero-trust-row">
                <div className="hero-trust-item">
                  <ShieldCheck size={18} />
                  <span>Designed with Privacy in Mind</span>
                </div>
                <div className="hero-trust-item">
                  <HeartPulse size={18} />
                  <span>Evidence-Grounded Concepts</span>
                </div>
                <div className="hero-trust-item">
                  <Clock size={18} />
                  <span>Accessible Online Anytime</span>
                </div>
              </div>
            </div>

            {/* Hero Right Visual with Floating UI Cards */}
            <div className="hero-media-wrapper">
              <div className="hero-image-frame">
                <img
                  src="/images/hero_ai_medical.jpg"
                  alt="Smart Healthcare Assistant using AI Interface"
                  className="hero-image"
                  width="600"
                  height="450"
                  loading="eager"
                />
              </div>

              {/* Floating UI Card 1: Top Right */}
              <div className="floating-card-1 animate-float">
                <div className="floating-icon-box">
                  <Activity size={20} />
                </div>
                <div>
                  <div className="floating-card-title">Health Assistant Demo</div>
                  <div className="floating-card-subtitle">General Health Information</div>
                </div>
              </div>

              {/* Floating UI Card 2: Bottom Left */}
              <div className="floating-card-2 animate-float-slow">
                <div className="floating-icon-box" style={{ background: '#ECFDF5', color: '#059669' }}>
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <div className="floating-card-title">Privacy-Minded</div>
                  <div className="floating-card-subtitle">Informational Platform</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
