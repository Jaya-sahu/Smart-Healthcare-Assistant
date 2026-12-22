import React, { useState, useRef } from 'react';
import {
  FileText,
  Search,
  Download,
  Eye,
  X,
  ShieldCheck,
  FileCheck,
  RotateCcw,
  FileQuestion,
  Plus,
  Trash2,
  AlertCircle,
  Activity,
  Edit3,
  Save,
  RefreshCw,
  UploadCloud,
  Paperclip
} from 'lucide-react';
import { useDashboard } from './DashboardContext';
import { recordApi } from '../services/api';

const CATEGORIES = ['All', 'Lab Reports', 'Radiology', 'Doctor Notes', 'Prescriptions'];

const getTodayDateString = () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export default function HealthRecordsPage() {
  const {
    profile,
    records,
    recordsLoading,
    recordsError,
    fetchRecords,
    addRecord,
    updateRecord,
    deleteRecord,
    downloadRecord,
    showToast
  } = useDashboard();

  // Filters & Search
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // View / Detail Modal State
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isEditingCommentary, setIsEditingCommentary] = useState(false);
  const [editedCommentary, setEditedCommentary] = useState('');
  const [isSavingCommentary, setIsSavingCommentary] = useState(false);

  // Add Record Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Lab Reports');
  const [newDate, setNewDate] = useState(getTodayDateString());
  const [newDoctor, setNewDoctor] = useState('Dr. Sarah Mitchell');
  const [newDepartment, setNewDepartment] = useState('Clinical Pathology');
  const [newSummary, setNewSummary] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [isSubmittingRecord, setIsSubmittingRecord] = useState(false);
  const fileInputRef = useRef(null);

  // Download State
  const [downloadingId, setDownloadingId] = useState(null);

  // Delete Confirmation Modal State
  const [recordToDelete, setRecordToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Filter records
  const filteredRecords = (records || []).filter((rec) => {
    const categoryVal = rec.category || rec.recordType || 'Lab Reports';
    const matchesCat = activeCategory === 'All' || categoryVal === activeCategory;
    const titleText = (rec.title || '').toLowerCase();
    const docText = (rec.doctor || '').toLowerCase();
    const deptText = (rec.department || '').toLowerCase();
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      titleText.includes(query) || docText.includes(query) || deptText.includes(query);
    return matchesCat && matchesSearch;
  });

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setFileError('');
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    const isAllowedExt = allowedExtensions.includes(ext);
    const isAllowedMime = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png'
    ].includes(file.type.toLowerCase());

    if (!isAllowedExt || !isAllowedMime) {
      setFileError('Invalid file format. Please upload a PDF, JPG, JPEG, or PNG document.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }

    const maxBytes = 10 * 1024 * 1024; // 10MB limit
    if (file.size > maxBytes) {
      setFileError(`File size exceeds 10MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB). Please select a smaller file.`);
      setSelectedFile(null);
      e.target.value = '';
      return;
    }

    setSelectedFile(file);

    // If title is currently blank, prefill title from filename
    if (!newTitle.trim()) {
      const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const cleanTitle = baseName.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      setNewTitle(cleanTitle);
    }
  };

  const handleDownload = async (rec) => {
    const recId = rec.id || rec._id;
    if (!recId) return;

    if (!rec.hasFile) {
      showToast(
        `"${rec.title}" is a text-based medical record without an attached physical scan. You can view all diagnostic details in the View dialog.`,
        'info'
      );
      return;
    }

    setDownloadingId(recId);
    try {
      await downloadRecord(rec);
    } catch {
      // Toast handled in context
    } finally {
      setDownloadingId(null);
    }
  };

  const handleResetFilters = () => {
    setActiveCategory('All');
    setSearchQuery('');
  };

  // Open detail view and optionally fetch full document via GET /api/records/:id
  const handleOpenDetailModal = async (rec) => {
    setSelectedRecord(rec);
    setIsEditingCommentary(false);
    setEditedCommentary(rec.doctorComments || rec.summary || rec.notes || '');

    const recordId = rec.id || rec._id;
    if (recordId) {
      try {
        const res = await recordApi.getById(recordId);
        if (res && res.record) {
          setSelectedRecord(res.record);
          setEditedCommentary(res.record.doctorComments || res.record.summary || res.record.notes || '');
        }
      } catch {
        // Retain currently displayed rec if fetch fails
      }
    }
  };

  // Handle saving clinical commentary update via PUT /api/records/:id
  const handleSaveCommentary = async () => {
    if (!selectedRecord) return;
    const recordId = selectedRecord.id || selectedRecord._id;
    if (!recordId) return;

    setIsSavingCommentary(true);
    try {
      const updated = await updateRecord(recordId, {
        doctorComments: editedCommentary.trim(),
        notes: editedCommentary.trim(),
        summary: editedCommentary.trim()
      });
      if (updated) {
        setSelectedRecord(updated);
      } else {
        setSelectedRecord((prev) => ({
          ...prev,
          doctorComments: editedCommentary.trim(),
          summary: editedCommentary.trim(),
          notes: editedCommentary.trim()
        }));
      }
      setIsEditingCommentary(false);
    } catch {
      // Toast message is handled in context
    } finally {
      setIsSavingCommentary(false);
    }
  };

  // Handle Add Record submit via POST /api/records
  const handleAddRecordSubmit = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      showToast('Record document title is required.', 'error');
      return;
    }
    if (!newDate.trim()) {
      showToast('Record date is required.', 'error');
      return;
    }

    setIsSubmittingRecord(true);
    try {
      const formData = new FormData();
      formData.append('title', newTitle.trim());
      formData.append('recordType', newCategory);
      formData.append('category', newCategory);
      formData.append('date', newDate.trim());
      formData.append('doctor', newDoctor.trim() || 'Attending Physician');
      formData.append('department', newDepartment.trim() || 'General Medicine');
      formData.append('notes', newSummary.trim() || 'Electronic medical record logged by patient portal.');
      formData.append('summary', newSummary.trim() || 'Electronic medical record logged by patient portal.');
      formData.append('status', 'Verified');
      formData.append('doctorComments', newSummary.trim() || 'Document registered electronically in patient portal.');

      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      await addRecord(formData);
      setIsAddModalOpen(false);
      setNewTitle('');
      setNewSummary('');
      setSelectedFile(null);
      setFileError('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch {
      // Toast handled in context
    } finally {
      setIsSubmittingRecord(false);
    }
  };

  // Handle Delete Record via DELETE /api/records/:id
  const handleConfirmDelete = async () => {
    if (!recordToDelete) return;
    const recordId = recordToDelete.id || recordToDelete._id;
    if (!recordId) return;

    setIsDeleting(true);
    try {
      await deleteRecord(recordId);
      setRecordToDelete(null);
      if (selectedRecord && (selectedRecord.id === recordId || selectedRecord._id === recordId)) {
        setSelectedRecord(null);
      }
    } catch {
      // Toast handled in context
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="health-records-page">
      {/* Page Header */}
      <div className="page-header-row">
        <div className="page-title-group">
          <h1>Health Records & Diagnostic Reports</h1>
          <p>
            Electronic laboratory diagnostic panels, radiology summaries, and electronic clinical notes for {profile.fullName}.
          </p>
        </div>

        <div className="page-header-actions" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setIsAddModalOpen(true)}
          >
            <Plus size={16} />
            <span>Add Health Record</span>
          </button>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => fetchRecords()}
            disabled={recordsLoading}
            title="Refresh records from database"
          >
            <RefreshCw size={14} className={recordsLoading ? 'spin-slow' : ''} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              if (!records || records.length === 0) {
                showToast('No health records available to export.', 'info');
                return;
              }
              const exportData = {
                patient: profile.fullName,
                patientId: profile.id,
                exportedAt: new Date().toISOString(),
                recordCount: records.length,
                records: records.map((r) => ({
                  title: r.title,
                  category: r.category || r.recordType,
                  date: r.date,
                  doctor: r.doctor,
                  department: r.department,
                  summary: r.summary || r.notes,
                  hasAttachedFile: !!r.hasFile,
                  fileName: r.originalName || r.fileName || null
                }))
              };
              const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `patient_records_${(profile.fullName || 'patient').replace(/\s+/g, '_').toLowerCase()}_summary.json`;
              document.body.appendChild(a);
              a.click();
              setTimeout(() => {
                window.URL.revokeObjectURL(url);
                if (a.parentNode) a.parentNode.removeChild(a);
              }, 200);
              showToast('Exported patient health records summary.', 'success');
            }}
            title="Export patient records summary as JSON"
          >
            <Download size={14} />
            <span>Export Summary (JSON)</span>
          </button>
        </div>
      </div>

      {/* Database & Storage Notice Banner */}
      <div
        style={{
          background: 'var(--bg-lavender-tint)',
          border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-md)',
          padding: '0.85rem 1.25rem',
          marginBottom: '1.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.85rem',
          fontSize: '0.875rem',
          color: '#4C1D95'
        }}
      >
        <ShieldCheck size={20} style={{ flexShrink: 0, color: 'var(--primary)' }} />
        <div>
          <strong>Secure Health Records & Document Management:</strong> Electronic diagnostic records and uploaded clinical files (PDF, JPG, PNG) are securely stored on local disk and referenced in MongoDB. Each record is strictly isolated to your authenticated account.
        </div>
      </div>

      {/* Aligned Toolbar: Filter Tabs & Search Field */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-xl)',
          padding: '1rem 1.5rem',
          marginBottom: '1.75rem',
          boxShadow: 'var(--shadow-xs)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1.25rem',
          flexWrap: 'wrap'
        }}
      >
        {/* Category Tabs */}
        <div className="records-filter-tabs" style={{ marginBottom: 0, paddingBottom: 0, borderBottom: 'none' }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`record-filter-tab ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Input Box */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: '1', maxWidth: '380px', minWidth: '240px' }}>
          <div style={{ position: 'relative', width: '100%' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search by test, physician, or department..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '2.4rem', paddingRight: searchQuery ? '2.4rem' : '1rem', fontSize: '0.88rem' }}
            />
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-light)'
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-light)',
                  cursor: 'pointer',
                  display: 'flex'
                }}
                title="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Record Counter Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', padding: '0 0.5rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-light)', fontWeight: 600 }}>
          Showing <strong>{filteredRecords.length}</strong> of <strong>{records.length}</strong> electronic records
        </span>
        {(searchQuery || activeCategory !== 'All') && (
          <button
            type="button"
            onClick={handleResetFilters}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--primary)',
              fontSize: '0.825rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <RotateCcw size={13} />
            <span>Reset filters</span>
          </button>
        )}
      </div>

      {/* Records Table / List Container */}
      <div className="records-table-container">
        {recordsLoading && records.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 2rem' }}>
            <Activity size={36} className="spin-slow" color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
              Loading your diagnostic reports and clinical records from the database...
            </p>
          </div>
        ) : recordsError ? (
          <div style={{ padding: '2.5rem 2rem', textAlign: 'center' }}>
            <div
              style={{
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                borderRadius: 'var(--radius-lg)',
                padding: '1.25rem 1.5rem',
                maxWidth: '520px',
                margin: '0 auto',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.85rem'
              }}
            >
              <AlertCircle size={32} color="#DC2626" />
              <div>
                <strong style={{ color: '#991B1B', display: 'block', marginBottom: '0.25rem' }}>
                  Failed to load health records
                </strong>
                <p style={{ fontSize: '0.875rem', color: '#B91C1C', margin: 0 }}>
                  {recordsError}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => fetchRecords()}
                style={{ marginTop: '0.5rem' }}
              >
                <RefreshCw size={14} />
                <span>Try Again</span>
              </button>
            </div>
          </div>
        ) : records.length === 0 ? (
          /* Empty Database State */
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: 'var(--bg-lavender-tint)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.25rem'
              }}
            >
              <FileText size={32} />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              No Health Records Found
            </h3>
            <p style={{ fontSize: '0.925rem', color: 'var(--text-muted)', maxWidth: '440px', margin: '0 auto 1.5rem', lineHeight: 1.5 }}>
              You do not have any electronic diagnostic reports or consultation summaries registered yet.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setIsAddModalOpen(true)}
            >
              <Plus size={16} />
              <span>Add Your First Health Record</span>
            </button>
          </div>
        ) : filteredRecords.length > 0 ? (
          <table className="records-table" aria-label="Medical Records">
            <thead>
              <tr>
                <th style={{ width: '40%' }}>Document Name & Description</th>
                <th>Category</th>
                <th>Date Logged</th>
                <th>Ordering Physician</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((rec) => {
                const recId = rec.id || rec._id;
                const recCategory = rec.category || rec.recordType || 'Lab Reports';
                const recSummary = rec.summary || rec.notes || 'Electronic diagnostic report';
                const recDoctor = rec.doctor || 'Attending Physician';
                const recDept = rec.department || 'General Medicine';
                const recFileType = rec.fileType || 'PDF';
                const recSize = rec.size || '180 KB';
                const recStatus = rec.status || 'Verified';

                return (
                  <tr key={recId}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 'var(--radius-md)',
                            background: 'var(--bg-lavender-tint)',
                            color: 'var(--primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          <FileText size={20} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.975rem' }}>
                            {rec.title}
                          </div>
                          <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.4 }}>
                            {recSummary}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--primary)', marginTop: 4, fontWeight: 600, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                            {rec.hasFile ? (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: '#047857', background: '#ECFDF5', padding: '0.15rem 0.45rem', borderRadius: '4px', border: '1px solid #A7F3D0' }}>
                                <Paperclip size={12} />
                                <span>{rec.originalName || rec.fileName} ({rec.size || 'Attached'})</span>
                              </span>
                            ) : (
                              <span>{recFileType} • {recSize}</span>
                            )}
                            <span style={{ color: 'var(--text-light)' }}>• Record ID: {recId}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="status-pill purple" style={{ fontSize: '0.74rem' }}>
                        {recCategory}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.875rem', color: 'var(--text-main)', fontWeight: 600 }}>
                      {rec.date}
                    </td>
                    <td>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        {recDoctor}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', marginTop: 2 }}>
                        {recDept}
                      </div>
                    </td>
                    <td>
                      <span className="status-pill success" style={{ fontSize: '0.74rem' }}>
                        {recStatus}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.5rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleOpenDetailModal(rec)}
                          title="View diagnostic parameters and details"
                        >
                          <Eye size={14} />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleDownload(rec)}
                          disabled={downloadingId === recId}
                          title={rec.hasFile ? `Download ${rec.originalName || 'file'}` : 'View clinical summary'}
                        >
                          {downloadingId === recId ? (
                            <Activity size={14} className="spin-slow" />
                          ) : (
                            <Download size={14} />
                          )}
                          <span>{rec.hasFile ? (rec.fileType || 'Download') : 'Summary'}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setRecordToDelete(rec)}
                          title="Delete Health Record"
                          style={{
                            background: '#FEE2E2',
                            color: '#DC2626',
                            border: '1px solid #FECACA',
                            padding: '0.45rem 0.65rem'
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          /* Filtered Empty State */
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: 'var(--bg-lavender-tint)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.25rem'
              }}
            >
              <FileQuestion size={32} />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              No Matching Health Records Found
            </h3>
            <p style={{ fontSize: '0.925rem', color: 'var(--text-muted)', maxWidth: '440px', margin: '0 auto 1.5rem', lineHeight: 1.5 }}>
              No documents matched <strong>"{searchQuery}"</strong> under the <em>{activeCategory}</em> category. Try adjusting your query or reset your filters.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleResetFilters}
            >
              <RotateCcw size={15} />
              <span>Reset Search & Filters</span>
            </button>
          </div>
        )}
      </div>

      {/* ====================================================================
          MODAL 1: High-Readability Record Details & Edit Commentary Modal
          ==================================================================== */}
      {selectedRecord && (
        <div
          className="modal-backdrop-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-modal-title"
        >
          <div className="report-modal-dialog">
            {/* Modal Header */}
            <div className="report-modal-header">
              <div>
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 800, color: 'var(--primary)', letterSpacing: '0.06em' }}>
                  Smart Healthcare Clinical Laboratory • Electronic Patient Record
                </div>
                <h3 id="record-modal-title" style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: 4, color: 'var(--text-main)' }}>
                  {selectedRecord.title}
                </h3>
              </div>

              <button
                type="button"
                className="sidebar-close-mobile"
                style={{ display: 'block', padding: 6 }}
                onClick={() => setSelectedRecord(null)}
                aria-label="Close modal dialog"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="report-modal-body">
              {/* Meta Box */}
              <div className="report-meta-box">
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block', fontSize: '0.74rem', fontWeight: 700 }}>PATIENT DEMOGRAPHICS</span>
                  <strong style={{ fontSize: '0.95rem' }}>{profile.fullName}</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                    ID: {profile.id || 'PT-ONLINE'} • {profile.gender || 'Not specified'} • {profile.age || '32'} yrs
                  </div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block', fontSize: '0.74rem', fontWeight: 700 }}>EXAMINATION DATE</span>
                  <strong style={{ fontSize: '0.95rem' }}>{selectedRecord.date}</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                    Category: {selectedRecord.category || selectedRecord.recordType}
                  </div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block', fontSize: '0.74rem', fontWeight: 700 }}>ATTENDING PHYSICIAN</span>
                  <strong style={{ fontSize: '0.95rem' }}>{selectedRecord.doctor || 'Attending Physician'}</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                    {selectedRecord.department || 'General Medicine'}
                  </div>
                </div>
              </div>

              {/* Lab Parameters Table */}
              <h4 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: '0.85rem', color: 'var(--text-main)' }}>
                Detailed Diagnostic & Laboratory Findings
              </h4>

              <table className="report-test-table">
                <thead>
                  <tr>
                    <th>Assay / Parameter</th>
                    <th>Result Value</th>
                    <th>Reference Range</th>
                    <th>Clinical Status</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedRecord.labDetails && selectedRecord.labDetails.length > 0 ? (
                    selectedRecord.labDetails.map((item, idx) => (
                      <tr key={idx} style={{ background: idx % 2 === 0 ? '#FFFFFF' : 'var(--bg-surface)' }}>
                        <td style={{ fontWeight: 700, color: 'var(--text-main)', padding: '0.85rem 1rem' }}>{item.test}</td>
                        <td style={{ fontWeight: 800, color: 'var(--primary)', fontSize: '0.95rem', padding: '0.85rem 1rem' }}>{item.value}</td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.88rem', padding: '0.85rem 1rem' }}>{item.range}</td>
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <span className="status-pill success" style={{ fontSize: '0.72rem' }}>
                            {item.status || 'Normal'}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-light)', padding: '1.5rem' }}>
                        Summary: {selectedRecord.summary || selectedRecord.notes || 'No specific laboratory parameters logged.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Physician Review & Certification (With Live Edit Commentary Support) */}
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.25rem 1.5rem',
                  marginBottom: '1.5rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                  <div style={{ fontSize: '0.825rem', fontWeight: 800, color: 'var(--primary)' }}>
                    Physician Review & Clinical Commentary:
                  </div>
                  {!isEditingCommentary ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEditedCommentary(selectedRecord.doctorComments || selectedRecord.summary || selectedRecord.notes || '');
                        setIsEditingCommentary(true);
                      }}
                      className="btn btn-outline btn-sm"
                      style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}
                    >
                      <Edit3 size={13} />
                      <span>Edit Commentary</span>
                    </button>
                  ) : (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={handleSaveCommentary}
                        disabled={isSavingCommentary}
                        className="btn btn-primary btn-sm"
                        style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}
                      >
                        <Save size={13} />
                        <span>{isSavingCommentary ? 'Saving...' : 'Save'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditingCommentary(false)}
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                {isEditingCommentary ? (
                  <textarea
                    className="form-input"
                    rows={3}
                    value={editedCommentary}
                    onChange={(e) => setEditedCommentary(e.target.value)}
                    style={{ width: '100%', fontSize: '0.9rem', lineHeight: 1.5 }}
                    placeholder="Enter updated clinical commentary or review notes..."
                  />
                ) : (
                  <p style={{ fontSize: '0.925rem', color: 'var(--text-main)', margin: 0, lineHeight: 1.5 }}>
                    "{selectedRecord.doctorComments || selectedRecord.summary || selectedRecord.notes || 'Routine follow-up recommended.'}"
                  </p>
                )}

                <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileCheck size={16} color="#059669" />
                  <span>Verified & authorized electronically for {profile.fullName}</span>
                </div>
              </div>

              {/* Modal Actions */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderTop: '1px solid var(--border-light)',
                  paddingTop: '1.25rem'
                }}
              >
                <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', fontStyle: 'italic' }}>
                  Document ID: {selectedRecord.id || selectedRecord._id}
                </div>

                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedRecord(null)}
                  >
                    Close Preview
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={downloadingId === (selectedRecord.id || selectedRecord._id)}
                    onClick={() => handleDownload(selectedRecord)}
                  >
                    {downloadingId === (selectedRecord.id || selectedRecord._id) ? (
                      <>
                        <Activity size={14} className="spin-slow" />
                        <span>Downloading...</span>
                      </>
                    ) : (
                      <>
                        <Download size={14} />
                        <span>{selectedRecord.hasFile ? `Download ${selectedRecord.fileType || 'Document'}` : 'Export Details'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 2: Add New Health Record Modal (POST /api/records)
          ==================================================================== */}
      {isAddModalOpen && (
        <div
          className="modal-backdrop-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-record-modal-title"
        >
          <div className="report-modal-dialog" style={{ maxWidth: '580px' }}>
            <div className="report-modal-header">
              <div>
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 800, color: 'var(--primary)', letterSpacing: '0.06em' }}>
                  Electronic Health Records
                </div>
                <h3 id="add-record-modal-title" style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 4, color: 'var(--text-main)' }}>
                  Register New Health Record
                </h3>
              </div>

              <button
                type="button"
                className="sidebar-close-mobile"
                style={{ display: 'block', padding: 6 }}
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Close add record modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddRecordSubmit} className="report-modal-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-main)' }}>
                    Document / Report Title *
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Comprehensive Metabolic Panel (CMP)"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-main)' }}>
                      Category / Document Type *
                    </label>
                    <select
                      className="form-input"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      required
                    >
                      <option value="Lab Reports">Lab Reports</option>
                      <option value="Radiology">Radiology</option>
                      <option value="Doctor Notes">Doctor Notes</option>
                      <option value="Prescriptions">Prescriptions</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-main)' }}>
                      Examination Date *
                    </label>
                    <input
                      type="date"
                      className="form-input"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-main)' }}>
                      Attending Physician
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Dr. Sarah Mitchell"
                      value={newDoctor}
                      onChange={(e) => setNewDoctor(e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-main)' }}>
                      Department
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Pathology & Diagnostics"
                      value={newDepartment}
                      onChange={(e) => setNewDepartment(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-main)' }}>
                    Clinical Findings / Summary
                  </label>
                  <textarea
                    className="form-input"
                    rows={3}
                    placeholder="Enter clinical assessment, laboratory findings, or physician recommendations..."
                    value={newSummary}
                    onChange={(e) => setNewSummary(e.target.value)}
                  />
                </div>

                {/* File Attachment Dropzone */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-main)' }}>
                    Attach Medical Document (PDF, PNG, JPG - max 10MB)
                  </label>

                  <div
                    style={{
                      border: '2px dashed',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                      textAlign: 'center',
                      background: selectedFile ? '#F0FDF4' : 'var(--bg-surface)',
                      borderColor: selectedFile ? '#86EFAC' : 'var(--border-light)',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      id="health-record-file-input"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      onChange={handleFileChange}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        opacity: 0,
                        cursor: 'pointer'
                      }}
                    />

                    {selectedFile ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textAlign: 'left' }}>
                          <div
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: '6px',
                              background: '#DCFCE7',
                              color: '#16A34A',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}
                          >
                            <FileCheck size={20} />
                          </div>
                          <div>
                            <strong style={{ fontSize: '0.875rem', color: '#166534', display: 'block', wordBreak: 'break-all' }}>
                              {selectedFile.name}
                            </strong>
                            <span style={{ fontSize: '0.75rem', color: '#15803D' }}>
                              {(selectedFile.size / 1024).toFixed(1)} KB • {selectedFile.type || 'Document'}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#DC2626',
                            cursor: 'pointer',
                            padding: '0.25rem',
                            display: 'flex'
                          }}
                          title="Remove attached file"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    ) : (
                      <div>
                        <UploadCloud size={28} style={{ color: 'var(--primary)', margin: '0 auto 0.5rem' }} />
                        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>
                          Click or drag a file to attach to this record
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', marginTop: '0.25rem' }}>
                          Supports PDF, JPG, JPEG, and PNG files up to 10MB
                        </div>
                      </div>
                    )}
                  </div>

                  {fileError && (
                    <div style={{ color: '#DC2626', fontSize: '0.8rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <AlertCircle size={14} />
                      <span>{fileError}</span>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    background: 'var(--bg-lavender-tint)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.75rem 1rem',
                    fontSize: '0.8rem',
                    color: '#4C1D95'
                  }}
                >
                  <strong>Private Storage Notice:</strong> Medical documents are saved to dedicated server storage. Only file metadata is kept in MongoDB, and downloads require your authenticated patient session.
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.75rem',
                  marginTop: '1.5rem',
                  paddingTop: '1.25rem',
                  borderTop: '1px solid var(--border-light)'
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={isSubmittingRecord}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={isSubmittingRecord}
                >
                  {isSubmittingRecord ? (
                    <>
                      <Activity size={14} className="spin-slow" />
                      <span>Uploading & Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save size={14} />
                      <span>Save Health Record</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 3: Delete Record Confirmation Dialog (DELETE /api/records/:id)
          ==================================================================== */}
      {recordToDelete && (
        <div
          className="modal-backdrop-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-record-modal-title"
        >
          <div className="report-modal-dialog" style={{ maxWidth: '480px' }}>
            <div className="report-modal-header" style={{ background: '#FEF2F2' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    background: '#FEE2E2',
                    color: '#DC2626',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <Trash2 size={18} />
                </div>
                <div>
                  <h3 id="delete-record-modal-title" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#991B1B', margin: 0 }}>
                    Delete Health Record
                  </h3>
                  <div style={{ fontSize: '0.78rem', color: '#B91C1C', marginTop: 2 }}>
                    This action cannot be undone
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="sidebar-close-mobile"
                style={{ display: 'block', padding: 6 }}
                onClick={() => setRecordToDelete(null)}
                aria-label="Close delete dialog"
              >
                <X size={20} />
              </button>
            </div>

            <div className="report-modal-body">
              <p style={{ fontSize: '0.925rem', color: 'var(--text-main)', lineHeight: 1.5, margin: 0 }}>
                Are you sure you want to permanently delete <strong>"{recordToDelete.title}"</strong> from your medical records?
              </p>
              {recordToDelete.hasFile && (
                <div style={{ fontSize: '0.825rem', color: '#DC2626', marginTop: '0.5rem', background: '#FEF2F2', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #FECACA' }}>
                  ⚠️ Any attached document file (<code>{recordToDelete.originalName || recordToDelete.fileName}</code>) will also be permanently deleted from server storage.
                </div>
              )}
              <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.65rem' }}>
                Record ID: <code>{recordToDelete.id || recordToDelete._id}</code> • Logged: {recordToDelete.date}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.75rem',
                  marginTop: '1.75rem',
                  paddingTop: '1.25rem',
                  borderTop: '1px solid var(--border-light)'
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setRecordToDelete(null)}
                  disabled={isDeleting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  style={{
                    background: '#DC2626',
                    color: '#FFFFFF',
                    border: 'none',
                    fontWeight: 700,
                    padding: '0.5rem 1rem',
                    borderRadius: 'var(--radius-md)'
                  }}
                >
                  {isDeleting ? 'Deleting...' : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
