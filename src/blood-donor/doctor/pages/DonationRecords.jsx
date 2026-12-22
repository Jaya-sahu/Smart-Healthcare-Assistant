import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  Search,
  CheckCircle2,
  Calendar,
  ShieldCheck,
  ClipboardList,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import './DoctorPages.css';

export default function DonationRecords() {
  const {
    history,
    donationRecordsLoading,
    donationRecordsError,
    donationRecordsTotal,
    donationRecordsPagination,
    loadDonationRecords
  } = useBloodDonor();

  const [search, setSearch] = useState('');
  const recoveringRef = useRef(false);

  const currentPage = donationRecordsPagination?.currentPage || 1;
  const totalPages = donationRecordsPagination?.totalPages || 0;
  const pageSize = donationRecordsPagination?.pageSize || 10;

  // Load authentic donation records from backend on mount
  useEffect(() => {
    loadDonationRecords({ page: 1, limit: pageSize }, 'doctor');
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
      loadDonationRecords({ page: targetPage, limit: pageSize }, 'doctor');
    }
  }, [currentPage, totalPages, donationRecordsTotal, donationRecordsLoading, pageSize, loadDonationRecords]);

  // Navigation handlers
  const handlePreviousPage = () => {
    if (currentPage > 1 && !donationRecordsLoading) {
      loadDonationRecords({ page: currentPage - 1, limit: pageSize }, 'doctor');
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages && !donationRecordsLoading) {
      loadDonationRecords({ page: currentPage + 1, limit: pageSize }, 'doctor');
    }
  };

  const handleRefresh = () => {
    loadDonationRecords({ page: currentPage, limit: pageSize }, 'doctor');
  };

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearch(val);
    if (currentPage !== 1) {
      loadDonationRecords({ page: 1, limit: pageSize }, 'doctor');
    }
  };

  const filteredHistory = useMemo(() => {
    return history.filter((h) => {
      const q = search.toLowerCase().trim();
      return (
        !q ||
        (h.id && h.id.toLowerCase().includes(q)) ||
        (h.donorName && h.donorName.toLowerCase().includes(q)) ||
        (h.bloodGroup && h.bloodGroup.toLowerCase().includes(q)) ||
        (h.centerName && h.centerName.toLowerCase().includes(q)) ||
        (h.city && h.city.toLowerCase().includes(q)) ||
        (h.recordedBy && h.recordedBy.toLowerCase().includes(q))
      );
    });
  }, [history, search]);

  const startRecord = donationRecordsTotal === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endRecord = donationRecordsTotal === 0 ? 0 : Math.min((currentPage - 1) * pageSize + history.length, donationRecordsTotal);

  return (
    <div className="doc-records-page">
      <div className="doc-card">
        <div className="doc-card-header">
          <div>
            <h2 className="doc-card-title">
              <History size={22} />
              <span>Voluntary Donation Logs & Units Registry</span>
            </h2>
            <div className="doc-card-subtitle">
              Official medical documentation of processed whole blood and component collections.
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              className="doc-btn doc-btn-secondary"
              onClick={handleRefresh}
              disabled={donationRecordsLoading}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <RefreshCw size={14} className={donationRecordsLoading ? 'doc-spinner' : ''} />
              <span>Refresh</span>
            </button>
            <Link
              to="/blood-donor/doctor/dashboard/requests"
              className="doc-btn doc-btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <ClipboardList size={16} />
              <span>Manage Requests</span>
            </Link>
          </div>
        </div>

        {/* Clinical Protocol Information Notice */}
        <div
          style={{
            margin: '1rem',
            padding: '0.85rem 1rem',
            background: '#F0FDF4',
            border: '1px solid #BBF7D0',
            borderRadius: 'var(--radius-md)',
            color: '#166534',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            fontSize: '0.86rem'
          }}
        >
          <ShieldCheck size={20} style={{ flexShrink: 0 }} />
          <div>
            <strong>Authentic Phlebotomy Protocol:</strong> Completed donation records are created upon phlebotomy completion of verified <strong>Confirmed</strong> appointments in{' '}
            <Link to="/blood-donor/doctor/dashboard/requests" style={{ color: '#166534', fontWeight: 'bold', textDecoration: 'underline' }}>
              Appointment Requests
            </Link>{' '}
            following mandatory clinical eligibility clearance.
          </div>
        </div>

        {donationRecordsError && (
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
            <span>{donationRecordsError}</span>
          </div>
        )}

        {/* Toolbar */}
        <div className="doc-toolbar">
          <div className="doc-search-wrapper">
            <Search size={18} className="doc-search-icon" />
            <input
              type="text"
              className="doc-search-input"
              placeholder="Search current page by Donor Name, Record ID, Center, City..."
              value={search}
              onChange={handleSearchChange}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.15rem' }}>
            <span style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: '600' }}>
              Showing {filteredHistory.length} of {history.length} records on this page
            </span>
            <span style={{ fontSize: '0.74rem', color: '#94A3B8' }}>
              (Search filters currently loaded page &bull; {donationRecordsTotal} total in registry)
            </span>
          </div>
        </div>

        {/* Loading Spinner */}
        {donationRecordsLoading && history.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-light)' }}>
            <RefreshCw size={24} className="doc-spinner" style={{ marginBottom: '0.5rem' }} />
            <p style={{ margin: 0 }}>Loading authentic donation records from server...</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          /* Empty State */
          <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#FAF5FF', borderRadius: 'var(--radius-lg)' }}>
            <History size={32} style={{ color: '#A855F7', marginBottom: '0.5rem' }} />
            <p style={{ color: 'var(--text-dark)', fontWeight: 600, margin: '0 0 0.25rem 0' }}>
              No completed donation logs found
            </p>
            <p style={{ color: 'var(--text-light)', margin: 0, fontSize: '0.85rem' }}>
              Records will appear here once finalized by attending medical staff upon appointment completion.
            </p>
          </div>
        ) : (
          /* Records Table & Pagination */
          <>
            <div className="doc-table-wrapper">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th>Record ID</th>
                    <th>Donor Name</th>
                    <th>Blood Group</th>
                    <th>Donation Date</th>
                    <th>Facility / Center</th>
                    <th>Units</th>
                    <th>Logged By</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--primary)' }}>
                          {item.id}
                        </span>
                      </td>
                      <td>
                        <strong>{item.donorName || 'Voluntary Donor'}</strong>
                      </td>
                      <td>
                        <span className="doc-blood-chip">{item.bloodGroup}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <Calendar size={13} color="var(--primary)" />
                          <span>{item.donationDate}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{item.centerName || item.city || 'Transfusion Center'}</div>
                        {item.city && <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>{item.city}</div>}
                      </td>
                      <td>
                        <strong>{item.unitsDonated || '1 Unit (450 mL)'}</strong>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>{item.recordedBy || 'Attending Staff'}</span>
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            padding: '0.2rem 0.6rem',
                            background: '#ECFDF5',
                            border: '1px solid #A7F3D0',
                            color: '#059669',
                            borderRadius: 'var(--radius-full)',
                            fontSize: '0.75rem',
                            fontWeight: 700
                          }}
                        >
                          <CheckCircle2 size={13} /> Completed
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {donationRecordsTotal > 0 && (
              <div className="doc-pagination">
                <div className="doc-pagination-info">
                  Showing <strong>{startRecord}–{endRecord}</strong> of <strong>{donationRecordsTotal}</strong> completed donation records
                </div>
                <div className="doc-pagination-controls">
                  <button
                    type="button"
                    className="doc-page-btn"
                    onClick={handlePreviousPage}
                    disabled={currentPage <= 1 || donationRecordsLoading}
                    aria-label="Previous Page"
                  >
                    <ChevronLeft size={16} />
                    <span>Previous</span>
                  </button>
                  <span className="doc-page-indicator">
                    Page {currentPage} of {Math.max(totalPages, 1)}
                  </span>
                  <button
                    type="button"
                    className="doc-page-btn"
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
  );
}
