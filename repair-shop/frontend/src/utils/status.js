export const STATUS_LABELS = {
  received: 'Received',
  diagnosing: 'Diagnosing',
  waiting_approval: 'Waiting Approval',
  waiting_parts: 'Waiting Parts',
  repairing: 'Repairing',
  testing: 'Testing',
  ready: 'Ready for Pickup',
  released: 'Released',
  cancelled: 'Cancelled',
  unrepairable: 'Unrepairable',
  pending: 'Pending',
  approved: 'Approved',
  declined: 'Declined',
  completed: 'Completed',
  failed: 'Failed',
  refunded: 'Refunded',
  active: 'Active',
  inactive: 'Inactive',
  disabled: 'Disabled',
};

export function formatStatus(status) {
  if (!status) return 'Received';
  return STATUS_LABELS[status] || String(status).replaceAll('_', ' ');
}

export function statusTone(status) {
  if (['ready', 'released', 'completed', 'approved', 'active'].includes(status)) return 'green';
  if (['diagnosing', 'repairing', 'testing'].includes(status)) return 'blue';
  if (['cancelled', 'unrepairable', 'declined', 'failed', 'disabled', 'inactive'].includes(status)) return 'red';
  return 'amber';
}

export function formatPeso(amount) {
  return `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
