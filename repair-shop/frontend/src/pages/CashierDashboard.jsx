import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/client';
import { Icon } from '../components/Icons';
import StatusPill from '../components/StatusPill';
import { formatPeso } from '../utils/status';
import './CashierDashboard.css';

export default function CashierDashboard({ user }) {
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get('/resources.php', { params: { resource: 'jobs' } });
      setJobs(response.data.items || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load branch jobs.');
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => { load(); }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const ready = jobs.filter((job) => job.repair_status === 'ready').length;
  const waitingApproval = jobs.filter((job) => job.repair_status === 'waiting_approval').length;
  const intakeQueue = jobs.filter((job) => ['received', 'waiting_parts'].includes(job.repair_status)).length;

  return (
    <div className="dashboard-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">COUNTER &amp; CASHIER WORKSPACE</p>
          <h1>Keep the front counter moving.</h1>
          <p className="page-subtitle">
            Record device intake, print claim stubs, collect payments, and release completed repairs.
          </p>
        </div>
        <Link className="btn btn-primary" to="/intake">
          <Icon name="plus" size={17} /> New intake
        </Link>
      </header>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon tone-blue"><Icon name="wrench" size={20} /></div>
          <div className="stat-copy">
            <span>Branch jobs</span>
            <strong>{jobs.length}</strong>
            <small>Total active &amp; historical</small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon tone-amber"><Icon name="inbox" size={20} /></div>
          <div className="stat-copy">
            <span>Awaiting approval</span>
            <strong>{waitingApproval}</strong>
            <small>Confirm customer quote</small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon tone-purple"><Icon name="clipboard" size={20} /></div>
          <div className="stat-copy">
            <span>Received / parts</span>
            <strong>{intakeQueue}</strong>
            <small>Ready for assignment or parts</small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon tone-green"><Icon name="check" size={20} /></div>
          <div className="stat-copy">
            <span>Ready for pickup</span>
            <strong>{ready}</strong>
            <small>Collect payment &amp; release</small>
          </div>
        </div>
      </div>

      <section className="card counter-tools-card">
        <div className="card-heading">
          <div>
            <h2>Quick counter actions</h2>
            <p>Jump straight into the most common front-desk tasks.</p>
          </div>
        </div>
        <div className="counter-actions-grid">
          <Link to="/intake" className="counter-action-tile">
            <Icon name="plus" size={20} />
            <strong>New intake</strong>
            <small>Check in a device and print a claim stub.</small>
          </Link>
          <Link to="/jobs" className="counter-action-tile">
            <Icon name="wrench" size={20} />
            <strong>Repair jobs</strong>
            <small>Assign technicians, record quote approval, and release devices.</small>
          </Link>
          <Link to="/payments" className="counter-action-tile">
            <Icon name="money" size={20} />
            <strong>Payments &amp; receipts</strong>
            <small>Collect payment, settle balances, and print receipts.</small>
          </Link>
          <Link to="/warranty" className="counter-action-tile">
            <Icon name="shield" size={20} />
            <strong>Warranty returns</strong>
            <small>Open a linked warranty job for eligible released repairs.</small>
          </Link>
        </div>
      </section>

      <section className="card">
        <div className="card-heading">
          <div>
            <h2>Recent branch jobs</h2>
            <p>Signed in as {user.full_name} ({user.roles?.join(', ')})</p>
          </div>
          <Link className="btn btn-secondary btn-sm" to="/jobs">
            View all <Icon name="arrow" size={15} />
          </Link>
        </div>

        {jobs.length === 0 ? (
          <div className="empty-state">No repair jobs yet. Start with a new intake.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job #</th>
                  <th>Customer</th>
                  <th>Device</th>
                  <th>Status</th>
                  <th>Balance</th>
                  <th>Technician</th>
                </tr>
              </thead>
              <tbody>
                {jobs.slice(0, 8).map((job) => (
                  <tr key={job.repair_id}>
                    <td className="cell-strong">{job.job_number}</td>
                    <td>{job.customer_name}</td>
                    <td>{job.device_name}</td>
                    <td><StatusPill value={job.repair_status} /></td>
                    <td>{formatPeso(job.customer_balance)}</td>
                    <td>{job.technician_name}</td>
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
