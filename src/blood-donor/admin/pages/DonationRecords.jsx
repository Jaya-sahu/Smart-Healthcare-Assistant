import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  History,
  Search,
  Droplets,
  Calendar,
  Building2,
  CheckCircle2,
  Eye,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import './AdminPages.css';

export default function DonationRecords() {
  const {
    history,
    donationRecordsLoading,
    donationRecordsError,
    donationRecordsTotal,
    donationRecordsPagination,
    loadDonationRecords
  } = useBloodDonor();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const recoveringRef = useRef(false);

  const currentPage = donationRecordsPagination?.currentPage || 1;
  const totalPages = donationRecordsPagination?.totalPages || 0;
  const pageSize = donationRecordsPagination?.pageSize || 10;

  // Load authentic donation records from backend on mount for Admin
  useEffect(() => {
    loadDonationRecords({ page: 1, limit: pageSize }, 'admin');
  }, [loadDonationRecords, pageSize]);

  // Invalid page recovery: if records exist but current page exceeds totalPages
  useEffect(() => {
    if (donationRecordsLoading) {
      recoveringRef.current = false;
      return;
    }
    if (donationRecordsTotal > 0 && totalPages > 0 && currentPage > totalPages && !recoveringRef.current) {
      recoveringRef.current = true;
      const targetPage = Math.max(1, totalPages);
      loadDonationRecords({ page: targetPage, limit: pageSize }, 'admin');
    }
  }, [currentPage, totalPages, donationRecordsTotal, donationRecordsLoading, pageSize, loadDonationRecords]);

  // Navigation handlers
  const handlePreviousPage = () => {
    if (currentPage > 1 && !donationRecordsLoading) {
      loadDonationRecords({ page: currentPage - 1, limit: pageSize }, 'admin');
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages && !donationRecordsLoading) {
      loadDonationRecords({ page: currentPage + 1, limit: pageSize }, 'admin');
    }
  };

  const handleRefresh = () => {
    loadDonationRecords({ page: currentPage, limit: pageSize }, 'admin');
  };

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    if (currentPage !== 1) {
      loadDonationRecords({ page: 1, limit: pageSize }, 'admin');
    }
  };

  // Filtered donation records
  const filteredRecords = useMemo(() => {
    return history.filter((rec) => {
      const q = searchTerm.toLowerCase().trim();
      if (!q) return true;
      return (
        (rec.donorName || '').toLowerCase().includes(q) ||
        (rec.id || '').toLowerCase().includes(q) ||
        (rec.centerName || '').toLowerCase().includes(q) ||
        (rec.bloodGroup || '').toLowerCase().includes(q) ||
        (rec.city || '').toLowerCase().includes(q) ||
        (rec.recordedBy || '').toLowerCase().includes(q)
      );
    });
  }, [history, searchTerm]);

  const startRecord = donationRecordsTotal === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endRecord = donationRecordsTotal === 0 ? 0 : Math.min((currentPage - 1) * pageSize + history.length, donationRecordsTotal);

  return (
    <div className="adm-page-container">
      {/* Overview Notice */}
      <div className="adm-banner-notice info">
        <ShieldCheck className="adm-banner-icon" size={20} />
        <div className="adm-banner-content">
          <strong>Transfusion Chain of Custody & Completed Donation Logs</strong>
          <span>
            This audit ledger records completed voluntary blood donations physically conducted at authorized blood banks
            and verified by qualified medical attendants.
          </span>
        </div>
      </div>

      {donationRecordsError && (
        <div
          style={{
            margin: '0 0 1.25rem 0',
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
          <span>{donationRecordsError}</span>
        </div>
      )}

      {/* Main Table Card */}
      <div className="adm-card">
        <div className="adm-card-header">
          <div className="adm-card-title-group">
            <History size={20} color="#6D28D9" />
            <h2 className="adm-card-title">Completed Voluntary Donations Ledger</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.15rem' }}>
              <span style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: '600' }}>
                Showing {filteredRecords.length} of {history.length} on this page
              </span>
              <span style={{ fontSize: '0.74rem', color: '#94A3B8' }}>
                (Search filters currently loaded page &bull; {donationRecordsTotal} total in ledger)
              </span>
            </div>
            <button
              type="button"
              className="adm-btn adm-btn-secondary"
              onClick={handleRefresh}
              disabled={donationRecordsLoading}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
            >
              <RefreshCw size={13} className={donationRecordsLoading ? 'doc-spinner' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="adm-card-body">
          {/* Toolbar */}
          <div className="adm-toolbar">
            <div className="adm-toolbar-left">
              <div className="adm-search-wrapper">
                <Search className="adm-search-icon" size={17} />
                <input
                  type="text"
                  className="adm-search-input"
                  placeholder="Search current page by donor, facility, blood group, record ID..."
                  value={searchTerm}
                  onChange={handleSearchChange}
                />
              </div>
            </div>
          </div>

          {/* Loading Spinner */}
          {donationRecordsLoading && history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
              <RefreshCw size={24} className="doc-spinner" style={{ marginBottom: '0.5rem' }} />
              <p style={{ margin: 0 }}>Loading authentic donation ledger from server...</p>
            </div>
          ) : filteredRecords.length === 0 ? (
            /* Empty State */
            <div className="adm-empty-state">
              <div className="adm-empty-icon">
                <History size={28} />
              </div>
              <p className="adm-empty-title">No Completed Donation Records Found</p>
              <p className="adm-empty-desc">
                No completed donation records match your search criteria. Records appear here once logged by certified medical staff.
              </p>
            </div>
          ) : (
            /* Table & Pagination */
            <>
              <div className="adm-table-container">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Record ID</th>
                      <th>Donor Name</th>
                      <th>Blood Group</th>
                      <th>Units Donated</th>
                      <th>Date of Donation</th>
                      <th>Certified Center</th>
                      <th>Logged By</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.map((rec) => (
                      <tr key={rec.id}>
                        <td>
                          <code
                            style={{
                              background: '#F1F5F9',
                              padding: '0.2rem 0.4rem',
                              borderRadius: '4px',
                              fontSize: '0.78rem',
                              fontWeight: '700',
                              color: '#334155'
                            }}
                          >
                            {rec.id}
                          </code>
                        </td>
                        <td>
                          <div style={{ fontWeight: '700', color: '#0F172A' }}>{rec.donorName || 'Voluntary Donor'}</div>
                        </td>
                        <td>
                          <span className="adm-badge blood-type">
                            <Droplets size={12} />
                            {rec.bloodGroup}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontWeight: '600', color: '#0F172A' }}>
                            {rec.unitsDonated || '1 Unit (450 mL)'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem' }}>
                            <Calendar size={13} color="#6D28D9" />
                            <span>{rec.donationDate}</span>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem' }}>
                            <Building2 size={13} color="#64748B" />
                            <span>{rec.centerName || rec.city || 'Transfusion Center'}</span>
                          </div>
                          {rec.city && <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{rec.city}</div>}
                        </td>
                        <td>
                          <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: '500' }}>
                            {rec.recordedBy || 'Attending Physician'}
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="adm-table-btn view"
                            onClick={() => setSelectedRecord(rec)}
                            title="View Audit Record"
                          >
                            <Eye size={13} />
                            <span>Audit</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              {donationRecordsTotal > 0 && (
                <div className="adm-pagination">
                  <div className="adm-pagination-info">
                    Showing <strong>{startRecord}–{endRecord}</strong> of <strong>{donationRecordsTotal}</strong> completed donation records
                  </div>
                  <div className="adm-pagination-controls">
                    <button
                      type="button"
                      className="adm-page-btn"
                      onClick={handlePreviousPage}
                      disabled={currentPage <= 1 || donationRecordsLoading}
                      aria-label="Previous Page"
                    >
                      <ChevronLeft size={16} />
                      <span>Previous</span>
                    </button>
                    <span className="adm-page-indicator">
                      Page {currentPage} of {Math.max(totalPages, 1)}
                    </span>
                    <button
                      type="button"
                      className="adm-page-btn"
                      onClick={handleNextPage}
                      disabled={currentPage >= totalPages || donationRecordsLoading}
                      aria-label="Next Page"
                    >
                      <span>Next</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Record Audit Modal */}
      {selectedRecord && (
        <div className="adm-modal-overlay" role="dialog" aria-modal="true">
          <div className="adm-modal-card adm-form-modal">
            <div className="adm-modal-header">
              <CheckCircle2 size={22} color="#16A34A" />
              <h3>Donation Verification Record</h3>
            </div>
            <p className="adm-modal-body" style={{ margin: 0 }}>
              Completed transfusion provenance record <strong>{selectedRecord.id}</strong>.
            </p>

            <div className="adm-detail-grid">
              <div className="adm-detail-item">
                <span className="adm-detail-label">Record Number</span>
                <span className="adm-detail-value">{selectedRecord.id}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Verification Status</span>
                <span className="adm-detail-value">
                  <span className="adm-badge completed">
                    <CheckCircle2 size={12} />
                    Completed & Certified
                  </span>
                </span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Donor Name</span>
                <span className="adm-detail-value">{selectedRecord.donorName || 'Voluntary Donor'}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Blood Group</span>
                <span className="adm-detail-value">
                  <span className="adm-badge blood-type">{selectedRecord.bloodGroup}</span>
                </span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Date of Donation</span>
                <span className="adm-detail-value">{selectedRecord.donationDate}</span>
              </div>
              <div className="adm-detail-item">
                <span className="adm-detail-label">Units Donated</span>
                <span className="adm-detail-value">{selectedRecord.unitsDonated || '1 Unit (450 mL)'}</span>
              </div>
              <div className="adm-detail-item" style={{ gridColumn: '1 / -1' }}>
                <span className="adm-detail-label">Certified Donation Center</span>
                <span className="adm-detail-value">{selectedRecord.centerName || selectedRecord.city || 'Transfusion Center'} {selectedRecord.city ? `(${selectedRecord.city})` : ''}</span>
              </div>
              <div className="adm-detail-item" style={{ gridColumn: '1 / -1' }}>
                <span className="adm-detail-label">Attending Medical Officer</span>
                <span className="adm-detail-value">{selectedRecord.recordedBy || 'Clinical Staff Member'}</span>
              </div>
              <div className="adm-detail-item" style={{ gridColumn: '1 / -1' }}>
                <span className="adm-detail-label">Clinical Observations & Notes</span>
                <span className="adm-detail-value">{selectedRecord.notes || 'None logged.'}</span>
              </div>
            </div>

            <div className="adm-modal-actions">
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setSelectedRecord(null)}
              >
                Close Audit Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
