import React from 'react';
import { Link } from 'react-router-dom';
import { Home, HelpCircle, ArrowLeft, Activity } from 'lucide-react';
import Button from '../components/Button';

export default function NotFound() {
  return (
    <div className="notfound-page section" style={{ minHeight: '75vh', display: 'flex', alignItems: 'center' }}>
      <div className="container container-sm" style={{ textAlign: 'center' }}>
        <div className="card" style={{ padding: '3.5rem 2rem' }}>
          <div style={{
            width: 80,
            height: 80,
            borderRadius: '50%',
            background: 'var(--bg-lavender-tint)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem',
            boxShadow: '0 8px 20px rgba(109, 40, 217, 0.15)'
          }}>
            <Activity size={40} />
          </div>

          <div className="section-badge" style={{ marginBottom: '1rem' }}>
            <span>Error 404</span>
          </div>

          <h1 style={{ fontSize: '2.2rem', marginBottom: '1rem' }}>Page Not Found</h1>

          <p style={{ color: 'var(--text-muted)', fontSize: '1rem', lineHeight: '1.6', marginBottom: '2.5rem' }}>
            The clinical portal page or resource you requested could not be located. It may have been relocated or the URL might be mistyped.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Button to="/" variant="primary" icon={<Home size={18} />}>
              Back to Homepage
            </Button>
            <Button to="/contact" variant="secondary" icon={<HelpCircle size={18} />}>
              Contact Support
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
