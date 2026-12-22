import React, { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { Activity, Menu, X, Sparkles, User, Droplets } from 'lucide-react';
import Button from './Button';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();

  // Close mobile menu whenever location changes
  React.useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  return (
    <header className="navbar" role="banner">
      <div className="container navbar-container">
        {/* Brand */}
        <Link to="/" className="navbar-brand" aria-label="Smart Healthcare Assistant">
          <div className="brand-icon-wrapper">
            <Activity size={22} strokeWidth={2.4} />
          </div>
          <div className="brand-text-container">
            <span className="brand-title">
              Smart Healthcare <span className="brand-highlight">Assistant</span>
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="nav-menu" aria-label="Main Navigation">
          <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
            Home
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            About
          </NavLink>
          <NavLink to="/features" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Features
          </NavLink>
          <NavLink to="/contact" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Contact
          </NavLink>
          <NavLink to="/blood-donor" className={({ isActive }) => `nav-link nav-link-blood ${isActive ? 'active' : ''}`}>
            <Droplets size={15} />
            Blood Donor
          </NavLink>
        </nav>

        {/* Desktop Action Buttons */}
        <div className="navbar-actions">
          {isAuthenticated ? (
            <Button to="/dashboard" variant="primary" size="sm" icon={<User size={16} />}>
              {user?.name ? user.name.split(' ')[0] : 'Dashboard'}
            </Button>
          ) : (
            <>
              <Button to="/login" variant="ghost" size="sm" icon={<User size={16} />}>
                Sign In
              </Button>
              <Button to="/register" variant="primary" size="sm" icon={<Sparkles size={16} />}>
                Get Started
              </Button>
            </>
          )}
        </div>

        {/* Mobile Toggle Button */}
        <button
          className="mobile-toggle-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="mobile-drawer" role="dialog" aria-label="Mobile Navigation">
          <ul className="mobile-nav-list">
            <li>
              <NavLink to="/" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`} end>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/features" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}>
                Features
              </NavLink>
            </li>
            <li>
              <NavLink to="/about" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}>
                About Us
              </NavLink>
            </li>
            <li>
              <NavLink to="/contact" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}>
                Contact
              </NavLink>
            </li>
            <li>
              <NavLink to="/blood-donor" className={({ isActive }) => `mobile-nav-link mobile-nav-blood ${isActive ? 'active' : ''}`}>
                <Droplets size={16} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                Blood Donor
              </NavLink>
            </li>
          </ul>

          <div className="mobile-nav-actions">
            {isAuthenticated ? (
              <Button to="/dashboard" variant="primary" block icon={<User size={16} />}>
                Go to Patient Dashboard
              </Button>
            ) : (
              <>
                <Button to="/login" variant="secondary" block icon={<User size={16} />}>
                  Sign In
                </Button>
                <Button to="/register" variant="primary" block icon={<Sparkles size={16} />}>
                  Create Patient Account
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
} 
