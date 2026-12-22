import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, ShieldCheck, AlertCircle, HeartHandshake } from 'lucide-react';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer" role="contentinfo">
      <div className="container">
        {/* Top columns */}
        <div className="footer-top">
          {/* Brand */}
          <div className="footer-brand">
            <Link to="/" className="footer-logo" aria-label="Smart Healthcare Assistant Home">
              <div className="footer-logo-icon">
                <Activity size={20} strokeWidth={2.5} />
              </div>
              <span>Smart Healthcare Assistant </span>
            </Link>
            <p className="footer-tagline">
              Empowering patients and clinicians with safe, accessible, and ethical AI-driven healthcare guidance and triage intelligence.
            </p>
            <div className="footer-trust-badge">
              <ShieldCheck size={16} />
              <span>Designed with Privacy in Mind • Educational Guidance</span>
            </div>
          </div>

          {/* Platform */}
          <div className="footer-col">
            <h4 className="footer-col-title">AI Platform</h4>
            <ul className="footer-links">
              <li><Link to="/features">Health Chat Assistant</Link></li>
              <li><Link to="/features">Symptom Checker</Link></li>
              <li><Link to="/features">Health Records Organization</Link></li>
              <li><Link to="/how-it-works">How It Works</Link></li>
            </ul>
          </div>

          {/* Quick Links */}
          <div className="footer-col">
            <h4 className="footer-col-title">Navigation</h4>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/about">About Smart Healthcare Assistant</Link></li>
              <li><Link to="/features">All Features</Link></li>
              <li><Link to="/contact">Contact & Inquiry</Link></li>
            </ul>
          </div>

          {/* Patient Portal */}
          <div className="footer-col">
            <h4 className="footer-col-title">Access</h4>
            <ul className="footer-links">
              <li><Link to="/login">Sign In</Link></li>
              <li><Link to="/register">Create Account</Link></li>
              <li><Link to="/forgot-password">Reset Password</Link></li>
              <li><Link to="/about">Responsible Principles</Link></li>
            </ul>
          </div>
        </div>

        {/* Responsible AI & Medical Notice Banner */}
        <div className="footer-disclaimer-card" role="note" aria-label="Medical Disclaimer">
          <AlertCircle className="disclaimer-icon" size={22} />
          <p className="disclaimer-text">
            <strong>Educational & Guidance Notice:</strong> Smart Healthcare Assistant using AI is designed for informational, educational, and general guidance purposes only. The assistant is currently a simulated frontend demonstration and is not connected to a live medical AI model or certified diagnostic service. It does not provide medical diagnoses, treatment plans, or emergency triage. Always consult a licensed healthcare professional for medical concerns. In an emergency, contact your local emergency services immediately.
          </p>
        </div>

        {/* Bottom bar */}
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} Smart Healthcare Assistant using AI Project. Informational & Educational Prototype.</p>
          <div className="footer-bottom-links">
            <Link to="/about">About Project</Link>
            <Link to="/contact">Contact Info</Link>
            <Link to="/about">Privacy Principles</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
