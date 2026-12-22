import React from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Droplets,
  UserPlus,
  CalendarCheck,
  ShieldCheck,
  MapPin,
  Clock,
  ArrowRight,
  Stethoscope,
  Activity
} from 'lucide-react';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import './BloodDonorLanding.css';

export default function BloodDonorLanding() {
  const { isAuthenticated } = useAuth();

  const registerTarget = isAuthenticated
    ? '/blood-donor/dashboard/profile'
    : '/login';
  const registerState = isAuthenticated
    ? undefined
    : { from: '/blood-donor/dashboard/profile' };

  const dashboardTarget = isAuthenticated
    ? '/blood-donor/dashboard'
    : '/login';
  const dashboardState = isAuthenticated
    ? undefined
    : { from: '/blood-donor/dashboard' };

  return (
    <div className="bd-landing">
      {/* Hero Section */}
      <section className="bd-hero" aria-label="Blood Donor Hero">
        <div className="container">
          <div className="bd-hero-grid">
            <div className="bd-hero-content">
              <div className="bd-hero-badge">
                <Droplets size={14} />
                <span>Blood Donor Management System</span>
              </div>

              <h1 className="bd-hero-headline">
                Every Drop <br />
                <span className="bd-hero-gradient">Saves a Life</span>
              </h1>

              <p className="bd-hero-description">
                Register as a blood donor, book donation appointments, and connect with verified
                blood donation centers — all through a secure, streamlined platform managed by
                qualified medical professionals.
              </p>

              <div className="bd-hero-actions">
                <Button
                  to={registerTarget}
                  state={registerState}
                  size="lg"
                  variant="primary"
                  className="bd-btn-primary"
                  icon={<UserPlus size={18} />}
                >
                  Register as Donor
                </Button>
                <Button
                  to={dashboardTarget}
                  state={dashboardState}
                  size="lg"
                  variant="secondary"
                  icon={<ArrowRight size={18} />}
                >
                  Donor Dashboard
                </Button>
              </div>

              <div className="bd-hero-trust">
                <div className="bd-trust-item">
                  <ShieldCheck size={18} />
                  <span>Verified Centers Only</span>
                </div>
                <div className="bd-trust-item">
                  <Stethoscope size={18} />
                  <span>Doctor Supervised</span>
                </div>
                <div className="bd-trust-item">
                  <Clock size={18} />
                  <span>Easy Scheduling</span>
                </div>
              </div>
            </div>

            {/* Hero Right Visual */}
            <div className="bd-hero-visual">
              <div className="bd-hero-icon-circle">
                <Droplets size={80} strokeWidth={1.5} />
              </div>

              {/* Floating Card 1 */}
              <div className="bd-float-card bd-float-1 bd-animate-float">
                <div className="bd-float-icon">
                  <Heart size={20} />
                </div>
                <div>
                  <div className="bd-float-title">Donate Blood</div>
                  <div className="bd-float-subtitle">Save Lives Today</div>
                </div>
              </div>

              {/* Floating Card 2 */}
              <div className="bd-float-card bd-float-2 bd-animate-float-slow">
                <div className="bd-float-icon bd-float-icon-green">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <div className="bd-float-title">Safe & Verified</div>
                  <div className="bd-float-subtitle">Medical Supervision</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Strip */}
      <section className="bd-features-strip" aria-label="Key Features">
        <div className="container">
          <div className="bd-features-grid">
            <div className="bd-feature-item">
              <div className="bd-feature-icon">
                <UserPlus size={24} />
              </div>
              <h3>Donor Registration</h3>
              <p>Register with your details and blood group to become a verified donor.</p>
            </div>
            <div className="bd-feature-item">
              <div className="bd-feature-icon">
                <CalendarCheck size={24} />
              </div>
              <h3>Book Appointments</h3>
              <p>Select your preferred date, time, and location for blood donation.</p>
            </div>
            <div className="bd-feature-item">
              <div className="bd-feature-icon">
                <MapPin size={24} />
              </div>
              <h3>Nearby Centers</h3>
              <p>Get recommended verified blood donation centers based on your city.</p>
            </div>
            <div className="bd-feature-item">
              <div className="bd-feature-icon">
                <Activity size={24} />
              </div>
              <h3>Track History</h3>
              <p>View your complete donation history and appointment records.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="bd-how-section" aria-label="How It Works">
        <div className="container">
          <div className="bd-section-header">
            <div className="bd-hero-badge">
              <Droplets size={14} />
              <span>Simple Process</span>
            </div>
            <h2>How Blood Donation Works</h2>
            <p>A safe, supervised process from registration to donation.</p>
          </div>

          <div className="bd-steps-grid">
            <div className="bd-step-card">
              <div className="bd-step-number">1</div>
              <h3>Register & Create Profile</h3>
              <p>Fill in your personal details, blood group, and location to register as a donor.</p>
            </div>
            <div className="bd-step-card">
              <div className="bd-step-number">2</div>
              <h3>Book an Appointment</h3>
              <p>Choose your preferred date, time, and area. A doctor reviews your request.</p>
            </div>
            <div className="bd-step-card">
              <div className="bd-step-number">3</div>
              <h3>Visit Donation Center</h3>
              <p>After approval, visit the recommended verified center for your donation.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Role Access Section */}
      <section className="bd-roles-section" aria-label="Portal Access">
        <div className="container">
          <div className="bd-section-header">
            <h2>Access Your Portal</h2>
            <p>Choose your role to access the appropriate dashboard.</p>
          </div>

          <div className="bd-roles-grid">
            <div className="bd-role-card bd-role-donor">
              <div className="bd-role-icon">
                <Heart size={28} />
              </div>
              <h3>Donor Portal</h3>
              <p>Register, book appointments, view donation history, and find nearby centers.</p>
              <Link to={dashboardTarget} state={dashboardState} className="bd-role-link">
                Open Donor Dashboard <ArrowRight size={16} />
              </Link>
            </div>

            <div className="bd-role-card bd-role-doctor">
              <div className="bd-role-icon">
                <Stethoscope size={28} />
              </div>
              <h3>Doctor Portal</h3>
              <p>Review appointment requests, verify donor information, and recommend centers.</p>
              <Link to="/blood-donor/doctor/login" className="bd-role-link">
                Doctor Login <ArrowRight size={16} />
              </Link>
            </div>

            <div className="bd-role-card bd-role-admin">
              <div className="bd-role-icon">
                <ShieldCheck size={28} />
              </div>
              <h3>Admin Portal</h3>
              <p>Manage doctors, donation centers, donors, and monitor all operations.</p>
              <Link to="/blood-donor/admin/login" className="bd-role-link">
                Admin Login <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Medical Disclaimer */}
      <section className="bd-disclaimer-section" aria-label="Medical Disclaimer">
        <div className="container">
          <div className="bd-disclaimer-box">
            <ShieldCheck size={22} />
            <div>
              <strong>Medical Safety Notice</strong>
              <p>
                This platform facilitates appointment scheduling only. Final donor eligibility
                is determined by qualified medical personnel at the authorized blood donation center
                after proper screening. This system does not independently declare any donor
                medically eligible.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
