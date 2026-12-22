import React, { useState, useEffect } from 'react';
import {
  Building2,
  Search,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Edit2,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import './AdminPages.css';

export default function ManageDonationCenters() {
  const {
    donationCenters,
    donationCentersLoading,
    donationCentersError,
    loadDonationCenters,
    addDonationCenter,
    updateDonationCenter,
    verifyDonationCenter
  } = useBloodDonor();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedCenter, setSelectedCenter] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCenter, setEditingCenter] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Load authentic donation centers from backend on mount
  useEffect(() => {
    loadDonationCenters({}, 'admin');
  }, [loadDonationCenters]);

  // Form states for Add / Edit Center
  const [centerForm, setCenterForm] = useState({
    name: '',
    centerCode: '',
    city: '',
    area: '',
    address: '',
    contactNumber: '',
    email: '',
    operatingHours: '08:00 AM - 05:00 PM (Mon-Sat)',
    status: 'Pending'
  });

  const [formError, setFormError] = useState('');

  // Filtered donation centers
  const filteredCenters = donationCenters.filter((center) => {
    const centerName = center.name || center.centerName || '';
    const centerCity = center.city || '';
    const centerArea = center.area || '';
    const centerAddress = center.address || '';
    const centerCode = center.centerCode || '';

    const matchesSearch =
      !searchTerm ||
      centerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      centerCity.toLowerCase().includes(searchTerm.toLowerCase()) ||
      centerArea.toLowerCase().includes(searchTerm.toLowerCase()) ||
      centerAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
      centerCode.toLowerCase().includes(searchTerm.toLowerCase());

    const isVerified = center.status === 'Verified' || center.verificationStatus === 'Verified' || center.isVerified;
    let matchesStatus = true;
    if (statusFilter === 'Verified') matchesStatus = isVerified;
    if (statusFilter === 'Pending') matchesStatus = !isVerified && center.status !== 'Rejected' && center.verificationStatus !== 'Rejected';
    if (statusFilter === 'Rejected') matchesStatus = center.status === 'Rejected' || center.verificationStatus === 'Rejected';

    return matchesSearch && matchesStatus;
  });

  const handleOpenAddModal = () => {
    setCenterForm({
      name: '',
      centerCode: '',
      city: '',
      area: '',
      address: '',
      contactNumber: '+1 (555) ',
      email: '',
      operatingHours: '08:30 AM - 05:00 PM (Mon-Sat)',
      status: 'Pending'
    });
    setFormError('');
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (center) => {
    setEditingCenter(center);
    setCenterForm({
      name: center.name || center.centerName || '',
      centerCode: center.centerCode || '',
      city: center.city || '',
      area: center.area || '',
      address: center.address || '',
      contactNumber: center.contactNumber || '',
      email: center.email || '',
      operatingHours: center.operatingHours || '08:30 AM - 05:00 PM (Mon-Sat)',
      status: center.status || center.verificationStatus || (center.isVerified ? 'Verified' : 'Pending')
    });
    setFormError('');
  };

  const handleSaveCenter = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!centerForm.name.trim() || !centerForm.city.trim() || !centerForm.address.trim() || !centerForm.contactNumber.trim()) {
      setFormError('Center Name, City, Address, and Contact Number are required fields.');
      return;
    }

    if (centerForm.name.trim().length < 3) {
      setFormError('Center name must be at least 3 characters long.');
      return;
    }

    setActionLoading(true);

    const payload = {
      name: centerForm.name.trim(),
      centerName: centerForm.name.trim(),
      centerCode: (centerForm.centerCode || centerForm.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 6)).toUpperCase(),
      city: centerForm.city.trim(),
      area: centerForm.area.trim(),
      address: centerForm.address.trim(),
      contactNumber: centerForm.contactNumber.trim(),
      email: centerForm.email.trim(),
      operatingHours: centerForm.operatingHours.trim()
    };

    try {
      if (editingCenter) {
        const res = await updateDonationCenter(editingCenter.id, payload);
        if (res && res.success) {
          setEditingCenter(null);
        } else {
          setFormError(res?.error || 'Failed to update donation center.');
        }
      } else {
        const res = await addDonationCenter(payload);
        if (res && res.success) {
          setIsAddModalOpen(false);
        } else {
          setFormError(res?.error || 'Failed to register donation center.');
        }
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleVerification = async (center) => {
    setActionLoading(true);
    try {
      const isCurrentlyVerified = center.status === 'Verified' || center.verificationStatus === 'Verified' || center.isVerified;
      const nextStatus = isCurrentlyVerified ? 'Rejected' : 'Verified';
      await verifyDonationCenter(center.id, nextStatus, isCurrentlyVerified ? 'Flagged for re-certification' : '');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="adm-page-container">
      {/* Overview Notice */}
      <div className="adm-banner-notice info">
        <Building2 className="adm-banner-icon" size={20} />
        <div className="adm-banner-content">
          <strong>Certified Blood Donation Facilities Oversight</strong>
          <span>
            Only facilities certified with <strong>Verified</strong> status are made available to attending physicians
            when recommending safe regional donation bays for prospective donors.
          </span>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="adm-card">
        <div className="adm-card-header">
          <div className="adm-card-title-group">
            <Building2 size={20} color="#6D28D9" />
            <h2 className="adm-card-title">Regional Donation Centers Directory</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              className="adm-btn adm-btn-secondary"
              onClick={() => loadDonationCenters({}, 'admin')}
              disabled={donationCentersLoading}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}
            >
              <RefreshCw size={13} className={donationCentersLoading ? 'doc-spinner' : ''} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              className="adm-btn-primary"
              onClick={handleOpenAddModal}
            >
              <Plus size={16} />
              <span>Add Regional Center</span>
            </button>
          </div>
        </div>

        {donationCentersError && (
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
            <span>{donationCentersError}</span>
          </div>
        )}

        <div className="adm-card-body">
          {/* Toolbar */}
          <div className="adm-toolbar">
            <div className="adm-toolbar-left">
              <div className="adm-search-wrapper">
                <Search className="adm-search-icon" size={17} />
                <input
                  type="text"
                  className="adm-search-input"
                  placeholder="Search center name, city, area, address..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="adm-filter-group" role="group" aria-label="Filter centers by verification status">
                {['All', 'Verified', 'Pending', 'Rejected'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`adm-filter-pill ${statusFilter === status ? 'active' : ''}`}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <span style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: '600' }}>
              Showing {filteredCenters.length} of {donationCenters.length} Centers
            </span>
          </div>

          {/* Table */}
          {donationCentersLoading && donationCenters.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
              <RefreshCw size={24} className="doc-spinner" style={{ marginBottom: '0.5rem' }} />
              <p style={{ margin: 0 }}>Loading authentic regional donation centers...</p>
            </div>
          ) : filteredCenters.length === 0 ? (
            <div className="adm-empty-state">
              <div className="adm-empty-icon">
                <Building2 size={28} />
              </div>
              <p className="adm-empty-title">No Regional Centers Found</p>
              <p className="adm-empty-desc">
                No centers match your current filter. You can add a new facility using the button above.
              </p>
            </div>
          ) : (
            <div className="adm-table-container">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Center Name</th>
                    <th>City & Area</th>
                    <th>Full Address</th>
                    <th>Contact & Operating Hours</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCenters.map((center) => {
                    const isVerified = center.status === 'Verified' || center.isVerified;
                    return (
                      <tr key={center.id}>
                        <td>
                          <div style={{ fontWeight: '700', color: '#0F172A' }}>{center.name}</div>
                          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>ID: {center.id}</div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <MapPin size={14} color="#6D28D9" />
                            <span style={{ fontWeight: '600' }}>{center.city}</span>
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{center.area}</div>
                        </td>
                        <td>
                          <span style={{ fontSize: '0.84rem', color: '#334155' }}>{center.address}</span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem' }}>
                            <Phone size={13} color="#64748B" />
                            <span>{center.contactNumber}</span>
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '0.15rem' }}>
                            {center.operatingHours}
                          </div>
                        </td>
                        <td>
                          <span className={`adm-badge ${isVerified ? 'verified' : center.status === 'Rejected' ? 'rejected' : 'pending'}`}>
                            {isVerified && <CheckCircle2 size={12} />}
                            {!isVerified && center.status !== 'Rejected' && <Clock size={12} />}
                            {center.status === 'Rejected' && <XCircle size={12} />}
                            {isVerified ? 'Verified' : center.status || 'Pending'}
                          </span>
                        </td>
                        <td>
                          <div className="adm-action-group">
                            <button
                              type="button"
                              className="adm-table-btn view"
                              onClick={() => setSelectedCenter(center)}
                              title="View Details"
                            >
                              <Eye size={13} />
                              <span>View</span>
                            </button>

                            <button
                              type="button"
                              className="adm-table-btn edit"
                              onClick={() => handleOpenEditModal(center)}
                              title="Edit Center"
                            >
                              <Edit2 size={13} />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              className={`adm-table-btn ${isVerified ? 'reject' : 'verify'}`}
                              onClick={() => handleToggleVerification(center)}
                              title={isVerified ? 'Revoke Verification' : 'Verify Center'}
                            >
                              {isVerified ? <XCircle size={13} /> : <CheckCircle2 size={13} />}
                              <span>{isVerified ? 'Unverify' : 'Verify'}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* View Details Modal */}
      {selectedCenter && (
        <div className="adm-modal-overlay" role="dialog" aria-modal="true">
          <div className="adm-modal-card adm-form-modal">
            <div className="adm-modal-header">
              <Building2 size={22} color="#6D28D9" />
              <h3>Regional Center Facility Profile</h3>
            </div>
            <p className="adm-modal-body" style={{ margin: 0 }}>
              Audit details for <strong>{selectedCenter.name}</strong>.
            </p>

            <div className="adm-detail-grid">
              <div className="adm-detail-item">
                <span className="adm-detail-label">Facility ID</span>
                <span className="adm-detail-value">{selectedCenter.id}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Verification Status</span>
                <span className="adm-detail-value">
                  <span className={`adm-badge ${selectedCenter.isVerified || selectedCenter.status === 'Verified' ? 'verified' : 'pending'}`}>
                    {selectedCenter.isVerified || selectedCenter.status === 'Verified' ? 'Verified' : 'Pending'}
                  </span>
                </span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">City</span>
                <span className="adm-detail-value">{selectedCenter.city}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">District / Area</span>
                <span className="adm-detail-value">{selectedCenter.area}</span>
              </div>
              <div className="adm-detail-item" style={{ gridColumn: '1 / -1' }}>
                <span className="adm-detail-label">Street Address</span>
                <span className="adm-detail-value">{selectedCenter.address}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Contact Phone</span>
                <span className="adm-detail-value">{selectedCenter.contactNumber}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Official Email</span>
                <span className="adm-detail-value">{selectedCenter.email || 'N/A'}</span>
              </div>
              <div className="adm-detail-item" style={{ gridColumn: '1 / -1' }}>
                <span className="adm-detail-label">Operating Schedule</span>
                <span className="adm-detail-value">{selectedCenter.operatingHours}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Audited By</span>
                <span className="adm-detail-value">{selectedCenter.verifiedBy || 'System Administrator'}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Audit Date</span>
                <span className="adm-detail-value">{selectedCenter.verificationDate || 'Active Record'}</span>
              </div>
            </div>

            <div className="adm-modal-actions">
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setSelectedCenter(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Center Modal */}
      {(isAddModalOpen || editingCenter) && (
        <div className="adm-modal-overlay" role="dialog" aria-modal="true">
          <div className="adm-modal-card adm-form-modal">
            <div className="adm-modal-header">
              <Building2 size={22} color="#6D28D9" />
              <h3>{editingCenter ? 'Edit Regional Center' : 'Add New Regional Center'}</h3>
            </div>
            <p className="adm-modal-body" style={{ margin: 0, marginBottom: '1rem' }}>
              {editingCenter ? 'Update facility address and operational details.' : 'Register a new regional facility for blood donor appointments.'}
            </p>

            {formError && (
              <div
                style={{
                  background: '#FEF2F2',
                  border: '1px solid #FECACA',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '6px',
                  color: '#991B1B',
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '1rem'
                }}
              >
                <AlertCircle size={16} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCenter}>
              <div className="adm-form-grid">
                <div className="adm-form-group">
                  <label htmlFor="centerName" className="adm-form-label">
                    Center Name *
                  </label>
                  <input
                    id="centerName"
                    type="text"
                    className="adm-form-input"
                    placeholder="e.g. Metro Regional Blood Center"
                    value={centerForm.name}
                    onChange={(e) => setCenterForm({ ...centerForm, name: e.target.value })}
                    required
                  />
                </div>

                <div className="adm-form-group">
                  <label htmlFor="centerCode" className="adm-form-label">
                    Center Code *
                  </label>
                  <input
                    id="centerCode"
                    type="text"
                    className="adm-form-input"
                    placeholder="e.g. MRBC01"
                    value={centerForm.centerCode}
                    onChange={(e) => setCenterForm({ ...centerForm, centerCode: e.target.value.toUpperCase() })}
                    disabled={Boolean(editingCenter)}
                  />
                </div>

                <div className="adm-form-group">
                  <label htmlFor="centerCity" className="adm-form-label">
                    City *
                  </label>
                  <input
                    id="centerCity"
                    type="text"
                    className="adm-form-input"
                    placeholder="e.g. Metro City"
                    value={centerForm.city}
                    onChange={(e) => setCenterForm({ ...centerForm, city: e.target.value })}
                    required
                  />
                </div>

                <div className="adm-form-group">
                  <label htmlFor="centerArea" className="adm-form-label">
                    District / Area
                  </label>
                  <input
                    id="centerArea"
                    type="text"
                    className="adm-form-input"
                    placeholder="e.g. Downtown Health District"
                    value={centerForm.area}
                    onChange={(e) => setCenterForm({ ...centerForm, area: e.target.value })}
                  />
                </div>

                <div className="adm-form-group full-width">
                  <label htmlFor="centerAddress" className="adm-form-label">
                    Full Street Address *
                  </label>
                  <input
                    id="centerAddress"
                    type="text"
                    className="adm-form-input"
                    placeholder="e.g. Suite 200, 500 Medical Plaza Drive"
                    value={centerForm.address}
                    onChange={(e) => setCenterForm({ ...centerForm, address: e.target.value })}
                    required
                  />
                </div>

                <div className="adm-form-group">
                  <label htmlFor="centerContact" className="adm-form-label">
                    Contact Phone Number *
                  </label>
                  <input
                    id="centerContact"
                    type="text"
                    className="adm-form-input"
                    placeholder="e.g. +1 (555) 880-2566"
                    value={centerForm.contactNumber}
                    onChange={(e) => setCenterForm({ ...centerForm, contactNumber: e.target.value })}
                    required
                  />
                </div>

                <div className="adm-form-group">
                  <label htmlFor="centerEmail" className="adm-form-label">
                    Official Email
                  </label>
                  <input
                    id="centerEmail"
                    type="email"
                    className="adm-form-input"
                    placeholder="e.g. bloodbank@metro.org"
                    value={centerForm.email}
                    onChange={(e) => setCenterForm({ ...centerForm, email: e.target.value })}
                  />
                </div>

                <div className="adm-form-group full-width">
                  <label htmlFor="centerHours" className="adm-form-label">
                    Operating Schedule
                  </label>
                  <input
                    id="centerHours"
                    type="text"
                    className="adm-form-input"
                    placeholder="e.g. 08:00 AM - 06:00 PM (Mon-Sat)"
                    value={centerForm.operatingHours}
                    onChange={(e) => setCenterForm({ ...centerForm, operatingHours: e.target.value })}
                  />
                </div>

                <div className="adm-form-group full-width">
                  <label htmlFor="centerStatus" className="adm-form-label">
                    Certification Status
                  </label>
                  <select
                    id="centerStatus"
                    className="adm-form-select"
                    value={centerForm.status}
                    onChange={(e) => setCenterForm({ ...centerForm, status: e.target.value })}
                  >
                    <option value="Verified">Verified (Instantly available for doctor triage)</option>
                    <option value="Pending">Pending Audit (Awaiting inspection)</option>
                    <option value="Rejected">Rejected / Suspended</option>
                  </select>
                </div>
              </div>

              <div className="adm-modal-actions">
                <button
                  type="button"
                  className="adm-btn adm-btn-secondary"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingCenter(null);
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="adm-btn adm-btn-primary"
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Saving...' : (editingCenter ? 'Save Updates' : 'Add Regional Center')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
