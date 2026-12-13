import { formatStatus, statusTone } from '../utils/status';

export default function StatusPill({ value }) {
  return <span className={`status-pill tone-${statusTone(value)}`}>{formatStatus(value)}</span>;
}
