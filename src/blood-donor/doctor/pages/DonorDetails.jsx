import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  Search,
  ShieldCheck,
  Lock,
  Eye,
  X
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import './DoctorPages.css';

export default function DonorDetails() {
  const {
    doctorAppointments,
    screeningList,
    screeningHistory,
    loadDonorScreeningHistory,
    screeningLoading,
    isDoctorAuthenticated,
    loadDoctorAppointments,
    loadScreeningList
  } = useBloodDonor();

  const [search, setSearch] = useState('');
  const [selectedDonor, setSelectedDonor] = useState(null);

  // Load real doctor appointments and screening list if not yet populated
  useEffect(() => {
    if (isDoctorAuthenticated) {
      if (!doctorAppointments || doctorAppointments.length === 0) {
        loadDoctorAppointments();
      }
      if (!screeningList || screeningList.length === 0) {
        loadScreeningList({}, 'doctor');
      }
    }
  }, [isDoctorAuthenticated, doctorAppointments, screeningList, loadDoctorAppointments, loadScreeningList]);

  // Load real chronological screening history when a donor is inspected
  useEffect(() => {
    if (selectedDonor) {
      const donorId = selectedDonor.donorId || selectedDonor._id || selectedDonor.id;
      if (donorId) {
        loadDonorScreeningHistory(donorId, 'doctor');
      }
    }
  }, [selectedDonor, loadDonorScreeningHistory]);

  // Consolidated donor directory derived strictly from real appointments and screening submissions
  const donorsList = useMemo(() => {
    const donorMap = new Map();

    // 1. Extract real donor records from appointments
    (doctorAppointments || []).forEach((apt) => {
      // donorId can be string ID or populated object (or stored in apt.donorDetails)
      const details = apt.donorDetails || (typeof apt.donorId === 'object' && apt.donorId !== null ? apt.donorId : null);
      const rawId = (details && (details._id || details.id)) || (typeof apt.donorId === 'string' ? apt.donorId : (apt.donorId?._id || apt.donorId?.id));
      
      if (rawId) {
        const id = rawId.toString();
        if (!donorMap.has(id)) {
          donorMap.set(id, {
            id,
            _id: id,
            donorId: id,
            fullName: details?.fullName || apt.donorName || 'Unnamed Donor',
            age: details?.age !== undefined && details?.age !== null ? `${details.age} years` : apt.donorAge !== undefined && apt.donorAge !== null ? `${apt.donorAge} years` : 'Not provided.',
            dateOfBirth: details?.dateOfBirth || 'Not provided.',
            gender: details?.gender || 'Not provided.',
            bloodGroup: details?.bloodGroup || apt.bloodGroup || 'Not provided.',
            mobileNumber: details?.phone || details?.mobileNumber || apt.contactNumber || 'Not provided.',
            email: details?.email || 'Not provided.',
            city: details?.city || apt.city || 'Not provided.',
            area: details?.area || apt.area || apt.preferredArea || 'Not provided.',
            address: details?.address || 'Not provided.',
            registrationDate: details?.createdAt ? new Date(details.createdAt).toLocaleDateString() : apt.createdAt ? new Date(apt.createdAt).toLocaleDateString() : 'Not recorded',
            totalDonations: typeof details?.totalDonations === 'number' ? details.totalDonations : 0
          });
        }
      }
    });

    // 2. Extract real donor records from screening list
    (screeningList || []).forEach((s) => {
      const details = s.donorDetails || (typeof s.donorId === 'object' && s.donorId !== null ? s.donorId : null);
      const rawId = (details && (details._id || details.id)) || (typeof s.donorId === 'string' ? s.donorId : (s.donorId?._id || s.donorId?.id));

      if (rawId) {
        const id = rawId.toString();
        if (!donorMap.has(id)) {
          donorMap.set(id, {
            id,
            _id: id,
            donorId: id,
            fullName: details?.fullName || 'Unnamed Donor',
            age: details?.age !== undefined && details?.age !== null ? `${details.age} years` : 'Not provided.',
            dateOfBirth: details?.dateOfBirth || 'Not provided.',
            gender: details?.gender || 'Not provided.',
            bloodGroup: details?.bloodGroup || 'Not provided.',
            mobileNumber: details?.phone || details?.mobileNumber || 'Not provided.',
            email: details?.email || 'Not provided.',
            city: details?.city || 'Not provided.',
            area: details?.area || 'Not provided.',
            address: details?.address || 'Not provided.',
            registrationDate: details?.createdAt ? new Date(details.createdAt).toLocaleDateString() : s.createdAt ? new Date(s.createdAt).toLocaleDateString() : 'Not recorded',
            totalDonations: typeof details?.totalDonations === 'number' ? details.totalDonations : 0
          });
        }
      }
    });

    const list = Array.from(donorMap.values());

    return list.filter((donor) => {
      const q = search.toLowerCase().trim();
      return (
        !q ||
        donor.fullName.toLowerCase().includes(q) ||
        donor.bloodGroup.toLowerCase().includes(q) ||
        donor.city.toLowerCase().includes(q) ||
        donor.id.toLowerCase().includes(q)
      );
    });
  }, [doctorAppointments, screeningList, search]);

  return (
    <div className="doc-donors-page">
      <div className="doc-card">
        <div className="doc-card-header">
          <div>
            <h2 className="doc-card-title">
              <Users size={22} />
              <span>Registered Donor Directory & Clinical Profiles</span>
            </h2>
            <div className="doc-card-subtitle">
              Confidential patient and donor health records accessible strictly to authorized medical personnel.
            </div>
          </div>
        </div>

        {/* Privacy & Security Notice */}
        <div className="doc-privacy-box">
          <Lock size={18} />
          <div>
            <strong>Medical Confidentiality Protected (HIPAA / Clinical Ethics Boundary)</strong>
            <span>
              All donor contact information and self-reported health baselines are accessible solely
              for clinical evaluation and emergency transfusion matching. Unauthorized distribution or
              export of donor information is strictly prohibited.
            </span>
          </div>
        </div>

        {/* Search Toolbar */}
        <div className="doc-toolbar">
          <div className="doc-search-wrapper">
            <Search size={18} className="doc-search-icon" />
            <input
              type="text"
              className="doc-search-input"
              placeholder="Search by Donor Name, Blood Group, City or Donor ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Donor Directory Table */}
        <div className="doc-table-wrapper">
          <table className="doc-table">
            <thead>
              <tr>
                <th>Donor ID</th>
                <th>Full Name</th>
                <th>Blood Group</th>
                <th>Age & Gender</th>
                <th>Location</th>
                <th>Phone Number</th>
                <th>Donation Count</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {donorsList.length > 0 ? (
                donorsList.map((donor) => (
                  <tr key={donor.id}>
                    <td>
                      <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--primary)' }}>
                        {donor.id}
                      </span>
                    </td>
                    <td>
                      <strong>{donor.fullName}</strong>
                    </td>
                    <td>
                      <span className="doc-blood-chip">{donor.bloodGroup}</span>
                    </td>
                    <td>
                      <div>{donor.age}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>{donor.gender}</div>
                    </td>
                    <td>
                      <div>{donor.area}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>{donor.city}</div>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.84rem' }}>{donor.mobileNumber}</span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 700 }}>{donor.totalDonations} Completed</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="doc-btn doc-btn-secondary"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                        onClick={() => setSelectedDonor(donor)}
                      >
                        <Eye size={13} />
                        <span>Inspect Details</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-light)' }}>
                    <Users size={32} style={{ display: 'block', margin: '0 auto 0.5rem', opacity: 0.35 }} />
                    <strong style={{ fontSize: '0.95rem' }}>
                      {search ? `No donors matching "${search}"` : 'No registered donors found.'}
                    </strong>
                    <div style={{ fontSize: '0.82rem', marginTop: '0.25rem' }}>
                      {search ? 'Try clearing or modifying your search filter.' : 'Donors will appear here as appointments and clinical screening submissions are received.'}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Donor Profile Modal */}
      {selectedDonor && (
        <div className="doc-modal-backdrop" onClick={() => setSelectedDonor(null)}>
          <div className="doc-modal-card" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
            <div className="doc-modal-header">
              <h3 className="doc-modal-title">
                <Users size={20} color="var(--primary)" />
                <span>Clinical Donor Profile: {selectedDonor.fullName}</span>
              </h3>
              <button
                type="button"
                className="doc-mobile-close"
                style={{ display: 'block' }}
                onClick={() => setSelectedDonor(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="doc-modal-body">
              {/* Header Box */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1.25rem',
                  background: 'var(--bg-surface)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)'
                }}
              >
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-main)' }}>
                    {selectedDonor.fullName}
                  </h4>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-light)', marginTop: 3 }}>
                    ID: <strong style={{ fontFamily: 'monospace' }}>{selectedDonor.id}</strong> • Registered on {selectedDonor.registrationDate}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="doc-blood-chip" style={{ fontSize: '1.1rem', padding: '0.3rem 0.85rem' }}>
                    {selectedDonor.bloodGroup}
                  </span>
                </div>
              </div>

              {/* Personal & Demographic Details */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', fontSize: '0.88rem' }}>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block' }}>Date of Birth</span>
                  <strong>
                    {selectedDonor.dateOfBirth !== 'Not provided.'
                      ? `${selectedDonor.dateOfBirth} (Age ${selectedDonor.age})`
                      : selectedDonor.age !== 'Not provided.'
                      ? `${selectedDonor.age}`
                      : 'Not provided.'}
                  </strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block' }}>Gender</span>
                  <strong>{selectedDonor.gender}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block' }}>Contact Phone</span>
                  <strong>{selectedDonor.mobileNumber}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block' }}>Email Address</span>
                  <strong>{selectedDonor.email}</strong>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <span style={{ color: 'var(--text-light)', display: 'block' }}>Residential Address</span>
                  <strong>
                    {selectedDonor.address !== 'Not provided.' && (selectedDonor.area !== 'Not provided.' || selectedDonor.city !== 'Not provided.')
                      ? `${selectedDonor.address}, ${selectedDonor.area}, ${selectedDonor.city}`
                      : selectedDonor.address !== 'Not provided.'
                      ? selectedDonor.address
                      : 'Not provided.'}
                  </strong>
                </div>
              </div>

              {/* Clinical Eligibility & Screening History */}
              <div
                style={{
                  padding: '1rem',
                  background: 'var(--bg-surface, #FAF5FF)',
                  border: '1.5px solid var(--border-light, #e2e8f0)',
                  borderRadius: 'var(--radius-md, 8px)'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.4rem',
                    marginBottom: '0.75rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary)' }}>
                    <ShieldCheck size={18} />
                    <span>Clinical Eligibility & Screening Assessments</span>
                  </div>
                  {screeningLoading && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>
                      Loading records...
                    </span>
                  )}
                </div>

                {screeningHistory && screeningHistory.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {screeningHistory.slice(0, 3).map((assessment) => {
                      const status = assessment.eligibilityStatus || 'Pending';
                      const badgeBg =
                        status === 'Eligible'
                          ? '#ecfdf5'
                          : status === 'Temporarily Deferred'
                          ? '#fffbeb'
                          : status === 'Permanently Ineligible'
                          ? '#fef2f2'
                          : '#eff6ff';
                      const badgeColor =
                        status === 'Eligible'
                          ? '#059669'
                          : status === 'Temporarily Deferred'
                          ? '#d97706'
                          : status === 'Permanently Ineligible'
                          ? '#dc2626'
                          : '#2563eb';

                      return (
                        <div
                          key={assessment._id || assessment.id}
                          style={{
                            background: '#ffffff',
                            border: '1px solid #e2e8f0',
                            borderRadius: '6px',
                            padding: '0.75rem',
                            fontSize: '0.82rem'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '0.2rem 0.55rem',
                                borderRadius: '999px',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                background: badgeBg,
                                color: badgeColor
                              }}
                            >
                              {status}
                            </span>
                            <span style={{ color: '#64748b', fontSize: '0.75rem' }}>
                              {assessment.finalizedAt
                                ? new Date(assessment.finalizedAt).toLocaleDateString()
                                : assessment.createdAt
                                ? new Date(assessment.createdAt).toLocaleDateString()
                                : 'Recent'}
                            </span>
                          </div>

                          {/* Physiological measurements if available */}
                          {(() => {
                            const phys = assessment.physiologicalMeasurements || assessment.clinicalMeasurements;
                            if (!phys) return null;
                            return (
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.35rem', margin: '0.4rem 0', color: '#334155' }}>
                                <div>
                                  <span style={{ color: '#64748b' }}>Hb: </span>
                                  <strong>{phys.hemoglobinGdl ? `${phys.hemoglobinGdl} g/dL` : 'Not provided.'}</strong>
                                </div>
                                <div>
                                  <span style={{ color: '#64748b' }}>Weight: </span>
                                  <strong>{phys.weightKg ? `${phys.weightKg} kg` : 'Not provided.'}</strong>
                                </div>
                                <div>
                                  <span style={{ color: '#64748b' }}>BP: </span>
                                  <strong>
                                    {(phys.bloodPressureSystolic && phys.bloodPressureDiastolic)
                                      ? `${phys.bloodPressureSystolic}/${phys.bloodPressureDiastolic} mmHg`
                                      : (phys.systolicBp && phys.diastolicBp)
                                      ? `${phys.systolicBp}/${phys.diastolicBp} mmHg`
                                      : 'Not provided.'}
                                  </strong>
                                </div>
                                <div>
                                  <span style={{ color: '#64748b' }}>Pulse: </span>
                                  <strong>{phys.pulseBpm ? `${phys.pulseBpm} bpm` : 'Not provided.'}</strong>
                                </div>
                                <div>
                                  <span style={{ color: '#64748b' }}>Temp: </span>
                                  <strong>{phys.temperatureCelsius ? `${phys.temperatureCelsius} °C` : 'Not provided.'}</strong>
                                </div>
                              </div>
                            );
                          })()}

                          {/* Reviewer & Rationale */}
                          {assessment.decisionRationale && (
                            <div style={{ marginTop: '0.35rem', color: '#475569' }}>
                              <span style={{ fontWeight: 600 }}>Clinical Rationale: </span>
                              <span>{assessment.decisionRationale}</span>
                            </div>
                          )}

                          {assessment.reviewedByDoctorName && (
                            <div style={{ fontSize: '0.73rem', color: '#64748b', marginTop: '0.25rem' }}>
                              Verified by: Dr. {assessment.reviewedByDoctorName} {assessment.reviewedByLicenseNumber ? `(Lic: ${assessment.reviewedByLicenseNumber})` : ''}
                            </div>
                          )}

                          {status === 'Temporarily Deferred' && assessment.deferralEndDate && (
                            <div style={{ fontSize: '0.75rem', color: '#d97706', marginTop: '0.25rem', fontWeight: 600 }}>
                              Deferred until: {new Date(assessment.deferralEndDate).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.84rem', color: '#64748b', padding: '0.75rem 0' }}>
                    No recorded screening assessments on file.
                  </div>
                )}
              </div>

              {/* Disclaimer */}
              <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', fontStyle: 'italic', lineHeight: 1.4 }}>
                * Final eligibility is strictly confirmed by licensed medical staff upon in-person testing at the assigned blood center.
              </div>
            </div>

            <div className="doc-modal-footer">
              <button
                type="button"
                className="doc-btn doc-btn-secondary"
                onClick={() => setSelectedDonor(null)}
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
