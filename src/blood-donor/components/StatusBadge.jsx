import React from 'react';
import {
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  MapPin,
  CalendarCheck,
  ShieldCheck,
  Ban
} from 'lucide-react';

export const STATUS_CONFIG = {
  'Pending': {
    label: 'Pending',
    color: '#D97706',
    bg: '#FFFBEB',
    border: '#FDE68A',
    icon: Clock
  },
  'Under Review': {
    label: 'Under Review',
    color: '#2563EB',
    bg: '#EFF6FF',
    border: '#BFDBFE',
    icon: AlertCircle
  },
  'Approved': {
    label: 'Approved',
    color: '#059669',
    bg: '#ECFDF5',
    border: '#A7F3D0',
    icon: CheckCircle2
  },
  'Rejected': {
    label: 'Rejected',
    color: '#DC2626',
    bg: '#FEF2F2',
    border: '#FECACA',
    icon: XCircle
  },
  'Center Recommended': {
    label: 'Center Recommended',
    color: '#7C3AED',
    bg: '#F5F3FF',
    border: '#DDD6FE',
    icon: MapPin
  },
  'Confirmed': {
    label: 'Confirmed',
    color: '#0D9488',
    bg: '#F0FDFA',
    border: '#99F6E4',
    icon: CalendarCheck
  },
  'Completed': {
    label: 'Completed',
    color: '#16A34A',
    bg: '#F0FDF4',
    border: '#BBF7D0',
    icon: ShieldCheck
  },
  'Cancelled': {
    label: 'Cancelled',
    color: '#6B7280',
    bg: '#F3F4F6',
    border: '#E5E7EB',
    icon: Ban
  }
};

export default function StatusBadge({ status = 'Pending', size = 'sm' }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG['Pending'];
  const Icon = config.icon;

  const isSmall = size === 'sm';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: isSmall ? '0.35rem' : '0.5rem',
        padding: isSmall ? '0.2rem 0.65rem' : '0.35rem 0.85rem',
        borderRadius: '9999px',
        fontSize: isSmall ? '0.78rem' : '0.86rem',
        fontWeight: 600,
        color: config.color,
        backgroundColor: config.bg,
        border: `1px solid ${config.border}`,
        whiteSpace: 'nowrap',
        lineHeight: 1.2
      }}
    >
      <Icon size={isSmall ? 13 : 15} strokeWidth={2.2} />
      <span>{config.label}</span>
    </span>
  );
}
