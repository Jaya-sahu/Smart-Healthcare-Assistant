import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Search,
  Droplets,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Eye,
  Shield,
  Lock,
  HeartHandshake,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import './AdminPages.css';

export default function ManageDonors() {
  const {
    adminDonors,
    adminDonorsLoading,
    adminDonorsError,
    adminDonorsPagination,
    loadAdminDonors
  } = useBloodDonor();

  const [searchTerm, setSearchTerm] = useState('');
  const [bloodGroupFilter, setBloodGroupFilter] = useState('All');
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Trigger backend fetch with pagination & filters
  const fetchDonors = useCallback((page = 1, bg = bloodGroupFilter, search = searchTerm) => {
    const params = { page, limit: 10 };
    if (bg && bg !== 'All') {
      params.bloodGroup = bg;
    }
    if (search && search.trim()) {
      params.search = search.trim();
    }
    loadAdminDonors(params);
  }, [loadAdminDonors, bloodGroupFilter, searchTerm]);

  // Initial load on mount
  useEffect(() => {
    fetchDonors(1);
  }, []);

  const handleBloodGroupChange = (bg) => {
    setBloodGroupFilter(bg);
    setCurrentPage(1);
    fetchDonors(1, bg, searchTerm);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchDonors(1, bloodGroupFilter, searchTerm);
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > (adminDonorsPagination.totalPages || 1)) return;
    setCurrentPage(newPage);
    fetchDonors(newPage, bloodGroupFilter, searchTerm);
  };

  return (
    <div className="adm-page-container">
      {/* Donor Privacy & Confidentiality Notice */}
      <div className="adm-banner-notice privacy">
        <Lock className="adm-banner-icon" size={20} color="#475569" />
        <div className="adm-banner-content">
          <strong>Donor Data Privacy & Healthcare Confidentiality Protocol</strong>
          <span>
            Voluntary blood donor records contain protected health information (PHI). Access is strictly restricted
            to authorized administrative audit personnel and licensed attending triage staff in accordance with clinical
            governance guidelines.
          </span>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="adm-card">
        <div className="adm-card-header">
          <div className="adm-card-title-group">
            <Users size={20} color="#6D28D9" />
            <h2 className="adm-card-title">Registered Donors Registry</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              className="adm-btn adm-btn-secondary"
              onClick={() => fetchDonors(currentPage, bloodGroupFilter, searchTerm)}
              disabled={adminDonorsLoading}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}
            >
              <RefreshCw size={13} className={adminDonorsLoading ? 'doc-spinner' : ''} />
              <span>Refresh</span>
            </button>
            <span style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: '600' }}>
              Showing {adminDonors.length} of {adminDonorsPagination.total || 0} Registered Donors
            </span>
          </div>
        </div>

        {/* Error Alert */}
        {adminDonorsError && (
          <div
            style={{
              margin: '1rem',
              padding: '0.85rem 1rem',
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: 'var(--radius-md)',
              color: '#991B1B',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.9rem'
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{adminDonorsError}</span>
          </div>
        )}

        <div className="adm-card-body">
          {/* Toolbar */}
          <div className="adm-toolbar">
            <div className="adm-toolbar-left">
              <form onSubmit={handleSearchSubmit} className="adm-search-wrapper">
                <Search className="adm-search-icon" size={17} />
                <input
                  type="text"
                  className="adm-search-input"
                  placeholder="Search donor name, email, phone, city..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </form>

              <div className="adm-filter-group" role="group" aria-label="Filter by Blood Group">
                {['All', 'O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    className={`adm-filter-pill ${bloodGroupFilter === bg ? 'active' : ''}`}
                    onClick={() => handleBloodGroupChange(bg)}
                  >
                    {bg}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Table */}
          {adminDonorsLoading && adminDonors.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#64748B' }}>
              <RefreshCw size={24} className="doc-spinner" style={{ marginBottom: '0.5rem' }} />
              <p style={{ margin: 0 }}>Loading registered donor profiles...</p>
            </div>
          ) : adminDonors.length === 0 ? (
            <div className="adm-empty-state">
              <div className="adm-empty-icon">
                <Users size={28} />
              </div>
              <p className="adm-empty-title">No Donor Records Found</p>
              <p className="adm-empty-desc">
                No registered voluntary donors match your current search and blood group filter.
              </p>
            </div>
          ) : (
            <>
              <div className="adm-table-container">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Donor Name & ID</th>
                      <th>Blood Group</th>
                      <th>Age & Gender</th>
                      <th>Contact & Location</th>
                      <th>Donation Activity</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminDonors.map((donor) => (
                      <tr key={donor.id}>
                        <td>
                          <div style={{ fontWeight: '700', color: '#0F172A' }}>{donor.fullName}</div>
                          <div style={{ fontSize: '0.74rem', color: '#64748B', fontFamily: 'monospace' }}>{donor.id}</div>
                        </td>
                        <td>
                          <span className="adm-badge blood-type">
                            <Droplets size={12} />
                            {donor.bloodGroup}
                          </span>
                        </td>
                        <td>
                          <div>{donor.age} yrs</div>
                          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{donor.gender}</div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem' }}>
                            <MapPin size={13} color="#6D28D9" />
                            <span>{donor.city}{donor.state ? `, ${donor.state}` : ''}</span>
                          </div>
                          {donor.phone && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem', color: '#64748B', marginTop: '0.15rem' }}>
                              <Phone size={11} />
                              <span>{donor.phone}</span>
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ fontWeight: '700', color: '#0F172A' }}>
                            {donor.totalDonations} {donor.totalDonations === 1 ? 'Donation' : 'Donations'}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                            Last: {donor.lastDonationDate || 'None'}
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="adm-table-btn view"
                            onClick={() => setSelectedDonor(donor)}
                            title="View Profile Dossier"
                          >
                            <Eye size={13} />
                            <span>Dossier</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              {adminDonorsPagination.totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', borderTop: '1px solid #E2E8F0' }}>
                  <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                    Page {adminDonorsPagination.page} of {adminDonorsPagination.totalPages}
                  </span>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage <= 1 || adminDonorsLoading}
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                    >
                      <ChevronLeft size={14} /> Previous
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage >= adminDonorsPagination.totalPages || adminDonorsLoading}
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                    >
                      Next <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Donor Dossier Modal */}
      {selectedDonor && (
        <div className="adm-modal-overlay" role="dialog" aria-modal="true">
          <div className="adm-modal-card adm-form-modal">
            <div className="adm-modal-header">
              <Shield size={22} color="#6D28D9" />
              <h3>Confidential Donor Profile</h3>
            </div>
            <p className="adm-modal-body" style={{ margin: 0 }}>
              Confidential medical registry entry for <strong>{selectedDonor.fullName}</strong>.
            </p>

            <div className="adm-detail-grid">
              <div className="adm-detail-item">
                <span className="adm-detail-label">Donor Registry ID</span>
                <span className="adm-detail-value" style={{ fontFamily: 'monospace' }}>{selectedDonor.id}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Blood Group</span>
                <span className="adm-detail-value">
                  <span className="adm-badge blood-type">
                    {selectedDonor.bloodGroup}
                  </span>
                </span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Full Name</span>
                <span className="adm-detail-value">{selectedDonor.fullName}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Age & Gender</span>
                <span className="adm-detail-value">{selectedDonor.age} years ({selectedDonor.gender})</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Availability Status</span>
                <span className="adm-detail-value">{selectedDonor.availabilityStatus}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Contact Phone</span>
                <span className="adm-detail-value">{selectedDonor.phone || 'Not recorded'}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Email Address</span>
                <span className="adm-detail-value">{selectedDonor.email || 'Not recorded'}</span>
              </div>
              <div className="adm-detail-item" style={{ gridColumn: '1 / -1' }}>
                <span className="adm-detail-label">Registered Address & Location</span>
                <span className="adm-detail-value">
                  {selectedDonor.address ? `${selectedDonor.address}, ` : ''}
                  {selectedDonor.city}
                  {selectedDonor.state ? `, ${selectedDonor.state}` : ''}
                  {selectedDonor.zipCode ? ` - ${selectedDonor.zipCode}` : ''}
                </span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Completed Donations</span>
                <span className="adm-detail-value">{selectedDonor.totalDonations}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Last Donation Log</span>
                <span className="adm-detail-value">{selectedDonor.lastDonationDate || 'First-time candidate'}</span>
              </div>
            </div>

            <div className="adm-modal-actions">
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setSelectedDonor(null)}
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
