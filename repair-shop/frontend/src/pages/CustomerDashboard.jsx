import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/client';
import { Icon } from '../components/Icons';
import StatusPill from '../components/StatusPill';
import { formatDateTime, formatPeso, formatStatus } from '../utils/status';

const STEP_STAGES = [
  { key: 'received', label: 'Received', desc: 'Checked in at shop' },
  { key: 'diagnosing', label: 'Diagnosing', desc: 'Technician inspecting' },
  { key: 'waiting_approval', label: 'Quotation', desc: 'Awaiting your approval' },
  { key: 'repairing', label: 'Repairing', desc: 'Fixing & testing device' },
  { key: 'ready', label: 'Ready / Released', desc: 'Ready for pickup' },
];

function getStageIndex(status) {
  if (status === 'received') return 0;
  if (status === 'diagnosing') return 1;
  if (status === 'waiting_approval') return 2;
  if (['waiting_parts', 'repairing', 'testing'].includes(status)) return 3;
  if (['ready', 'released'].includes(status)) return 4;
  return -1;
}

export default function CustomerDashboard({ user }) {
  const [jobs, setJobs] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notes, setNotes] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [jobResponse, paymentResponse, noteResponse] = await Promise.all([
        apiClient.get('/resources.php', { params: { resource: 'jobs' } }),
        apiClient.get('/resources.php', { params: { resource: 'payments' } }),
        apiClient.get('/resources.php', { params: { resource: 'notes' } }),
      ]);
      setJobs(jobResponse.data.items || []);
      setPayments(paymentResponse.data.items || []);
      setNotes(noteResponse.data.items || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load your repair data.');
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => { load(); }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const current = jobs[0];
  const paid = payments
    .filter((p) => p.payment_status === 'completed')
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const totalBalance = jobs.reduce((sum, job) => sum + Number(job.customer_balance || 0), 0);
  const pendingPayment = payments.find((payment) => payment.payment_status === 'pending');
  const stageIndex = current ? getStageIndex(current.repair_status) : -1;

  return (
    <div className="dashboard-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">CUSTOMER PORTAL</p>
          <h1>Hello, {user.full_name?.split(' ')[0] || 'there'}.</h1>
          <p className="page-subtitle">
            Track your live repair milestones, check balances, and view technician updates.
          </p>
        </div>
        <Link className="btn btn-primary" to="/requests">
          <Icon name="plus" size={17} /> Request a repair
        </Link>
      </header>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon tone-blue"><Icon name="phone" size={20} /></div>
          <div className="stat-copy">
            <span>My repairs</span>
            <strong>{jobs.length}</strong>
            <small>Total repair orders</small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon tone-purple"><Icon name="wrench" size={20} /></div>
          <div className="stat-copy">
            <span>Latest status</span>
            <strong>{current ? formatStatus(current.repair_status) : 'None'}</strong>
            <small>{current ? current.job_number : 'No active jobs'}</small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon tone-green"><Icon name="money" size={20} /></div>
          <div className="stat-copy">
            <span>Paid so far</span>
            <strong>{formatPeso(paid)}</strong>
            <small>Completed payments</small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon tone-amber"><Icon name="clipboard" size={20} /></div>
          <div className="stat-copy">
            <span>Balance due</span>
            <strong>{formatPeso(totalBalance)}</strong>
            <small>Remaining across active jobs</small>
          </div>
        </div>
      </div>

      {current && (
        <section className="tracking-card">
          <div className="tracking-top">
            <div>
              <p className="eyebrow">ACTIVE REPAIR · {current.job_number}</p>
              <h2>{current.device_name}</h2>
              <p>{current.problem_description}</p>
            </div>
            <StatusPill value={current.repair_status} />
          </div>

          {stageIndex >= 0 && (
            <div className="repair-stepper">
              {STEP_STAGES.map((stage, idx) => {
                const isDone = idx < stageIndex || current.repair_status === 'released';
                const isCurrent = idx === stageIndex && current.repair_status !== 'released';
                return (
                  <div
                    key={stage.key}
                    className={`stepper-item ${isDone ? 'done' : isCurrent ? 'active' : ''}`}
                  >
                    <span className="stepper-index">{isDone ? '✓' : idx + 1}</span>
                    <strong>{stage.label}</strong>
                    <small>{stage.desc}</small>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      <div className="dashboard-two-col">
        <section className="card">
          <p className="eyebrow">PAYMENT SUMMARY</p>
          <div className="payment-highlight">
            {formatPeso(pendingPayment ? pendingPayment.amount : totalBalance)}
          </div>
          <p className="payment-note">
            {pendingPayment
              ? `Payment instruction requested via ${pendingPayment.payment_method.replaceAll('_', ' ')}. Settle at the branch counter to receive your official receipt.`
              : totalBalance > 0
                ? 'Remaining balance due before device release.'
                : 'You have no pending payments at the moment.'}
          </p>
        </section>

        <section className="card">
          <div className="card-heading">
            <div>
              <h2>Latest updates</h2>
              <p>Messages from your repair team</p>
            </div>
          </div>
          {notes.length === 0 ? (
            <div className="empty-state">No shop updates yet.</div>
          ) : (
            <div className="activity-list">
              {notes.slice(0, 4).map((note) => (
                <div className="activity-item" key={note.note_id}>
                  <strong>{note.author} {note.job_number ? `· ${note.job_number}` : ''}</strong>
                  <p>{note.note_text}</p>
                  <small>{formatDateTime(note.created_at)}</small>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="card">
        <div className="card-heading">
          <div>
            <h2>Repair history</h2>
            <p>All past and current repairs linked to your account</p>
          </div>
          <Link className="btn btn-secondary btn-sm" to="/my-history">
            View full history <Icon name="arrow" size={15} />
          </Link>
        </div>

        {jobs.length === 0 ? (
          <div className="empty-state">You do not have a repair record yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job #</th>
                  <th>Device</th>
                  <th>Issue</th>
                  <th>Status</th>
                  <th>Balance</th>
                  <th>Branch</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.repair_id}>
                    <td className="cell-strong">{job.job_number}</td>
                    <td>{job.device_name}</td>
                    <td>{job.problem_description}</td>
                    <td><StatusPill value={job.repair_status} /></td>
                    <td>{formatPeso(job.customer_balance)}</td>
                    <td>{job.shop_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
