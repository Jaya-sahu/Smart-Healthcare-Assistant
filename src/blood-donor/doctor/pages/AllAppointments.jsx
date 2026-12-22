import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck2,
  Search,
  Filter,
  Eye,
  Building2,
  Clock,
  MapPin,
  Phone,
  CheckCircle2,
  XCircle,
  X
} from 'lucide-react';
import { useBloodDonor } from '../../context/BloodDonorContext';
import StatusBadge from '../../components/StatusBadge';
import './DoctorPages.css';

export default function AllAppointments() {
  const { doctorAppointments, doctorAppointmentsLoading } = useBloodDonor();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedApt, setSelectedApt] = useState(null);

  const filtered = useMemo(() => {
    return doctorAppointments.filter((apt) => {
      const q = search.toLowerCase().trim();
      const matchQ =
        !q ||
        apt.id.toLowerCase().includes(q) ||
        (apt.donorName && apt.donorName.toLowerCase().includes(q)) ||
        (apt.city && apt.city.toLowerCase().includes(q));

      const matchStatus = statusFilter === 'All' || apt.status === statusFilter;
      return matchQ && matchStatus;
    });
  }, [doctorAppointments, search, statusFilter]);

  return (
    <div className="doc-all-appointments">
      <div className="doc-card">
        <div className="doc-card-header">
          <div>
            <h2 className="doc-card-title">
              <CalendarCheck2 size={22} />
              <span>Master Appointment Directory</span>
            </h2>
            <div className="doc-card-subtitle">
              Comprehensive clinical log of voluntary blood donor scheduling across all statuses.
            </div>
          </div>
          <Link to="/blood-donor/doctor/dashboard/recommend" className="doc-btn doc-btn-primary">
            <Building2 size={16} />
            <span>Assign Centers</span>
          </Link>
        </div>

        {/* Toolbar */}
        <div className="doc-toolbar">
          <div className="doc-search-wrapper">
            <Search size={18} className="doc-search-icon" />
            <input
              type="text"
              className="doc-search-input"
              placeholder="Search by ID, donor name, city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="doc-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses ({doctorAppointments.length})</option>
            <option value="Pending">Pending</option>
            <option value="Under Review">Under Review</option>
            <option value="Approved">Approved</option>
            <option value="Center Recommended">Center Recommended</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {/* Table */}
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#FAF5FF', borderRadius: 'var(--radius-lg)' }}>
            <p style={{ color: 'var(--text-light)', margin: 0 }}>No appointments matching current search criteria.</p>
          </div>
        ) : (
          <div className="doc-table-wrapper">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Donor</th>
                  <th>Group</th>
                  <th>Requested Date & Slot</th>
                  <th>Location</th>
                  <th>Assigned Center</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((apt) => (
                  <tr key={apt.id}>
                    <td>
                      <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--primary)' }}>
                        {apt.id}
                      </span>
                    </td>
                    <td>
                      <strong>{apt.donorName || 'Sarah Johnson'}</strong>
                    </td>
                    <td>
                      <span className="doc-blood-chip">{apt.bloodGroup || 'O+'}</span>
                    </td>
                    <td>
                      <div>{apt.requestedDate}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                        {apt.requestedTime}
                      </div>
                    </td>
                    <td>
                      <div>{apt.area}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                        {apt.city}
                      </div>
                    </td>
                    <td>
                      {apt.doctorRecommendation ? (
                        <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--primary)' }}>
                          {apt.doctorRecommendation.centerName}
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-light)', fontStyle: 'italic' }}>
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={apt.status} size="sm" />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="doc-btn doc-btn-secondary"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                        onClick={() => setSelectedApt(apt)}
                      >
                        <Eye size={13} />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedApt && (
        <div className="doc-modal-backdrop" onClick={() => setSelectedApt(null)}>
          <div className="doc-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="doc-modal-header">
              <h3 className="doc-modal-title">
                <CalendarCheck2 size={20} color="var(--primary)" />
                <span>Appointment Summary: {selectedApt.id}</span>
              </h3>
              <button
                type="button"
                className="doc-mobile-close"
                style={{ display: 'block' }}
                onClick={() => setSelectedApt(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="doc-modal-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.1rem' }}>{selectedApt.donorName || 'Voluntary Donor'}</h4>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-light)', marginTop: 2 }}>
                    Phone: {selectedApt.contactNumber} • City: {selectedApt.city}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span className="doc-blood-chip">{selectedApt.bloodGroup || 'O+'}</span>
                  <StatusBadge status={selectedApt.status} size="md" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.88rem' }}>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block' }}>Date</span>
                  <strong>{selectedApt.requestedDate}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block' }}>Time Window</span>
                  <strong>{selectedApt.requestedTime}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block' }}>Area</span>
                  <strong>{selectedApt.area}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-light)', display: 'block' }}>Assigned Center</span>
                  <strong>
                    {selectedApt.doctorRecommendation
                      ? selectedApt.doctorRecommendation.centerName
                      : 'None assigned yet'}
                  </strong>
                </div>
              </div>

              {selectedApt.additionalInfo && (
                <div style={{ padding: '0.75rem', background: '#FAF5FF', borderRadius: 'var(--radius-md)', fontSize: '0.85rem' }}>
                  <strong>Donor Notes:</strong> {selectedApt.additionalInfo}
                </div>
              )}
            </div>

            <div className="doc-modal-footer">
              <button
                type="button"
                className="doc-btn doc-btn-secondary"
                onClick={() => setSelectedApt(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
