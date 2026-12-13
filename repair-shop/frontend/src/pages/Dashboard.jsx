import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import apiClient from '../api/client';
import { Icon } from '../components/Icons';
import StatusPill from '../components/StatusPill';
import { formatPeso } from '../utils/status';
import CustomerDashboard from './CustomerDashboard';
import CashierDashboard from './CashierDashboard';
import './Dashboard.css';

function StatCard({ label, value, note, icon = 'wrench', tone = 'green' }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon tone-${tone}`}>
        <Icon name={icon} size={20} />
      </div>
      <div className="stat-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
      </div>
    </div>
  );
}

function ManagerOwnerDashboard({ user, isOwner }) {
  const [data, setData] = useState({ reports: {}, jobs: [] });
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [reports, jobs] = await Promise.all([
        apiClient.get('/resources.php', { params: { resource: 'reports' } }),
        apiClient.get('/resources.php', { params: { resource: 'jobs' } }),
      ]);
      setData({ reports: reports.data, jobs: jobs.data.items || [] });
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load dashboard metrics.');
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => { load(); }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const jobs = data.reports.jobs || {};
  const payments = data.reports.payments || {};
  const inventory = data.reports.inventory || {};

  return (
    <div className="dashboard-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{isOwner ? 'OWNER OVERVIEW' : 'BRANCH MANAGER OVERVIEW'}</p>
          <h1>Welcome back, {user.full_name?.split(' ')[0] || 'Manager'}.</h1>
          <p className="page-subtitle">
            Live repair pipeline, revenue collected, and inventory alerts across{' '}
            {isOwner ? 'all branches' : 'your branch'}.
          </p>
        </div>
        <div className="actions-row">
          <Link className="btn btn-secondary" to="/jobs">
            View all jobs
          </Link>
          <Link className="btn btn-primary" to="/intake">
            <Icon name="plus" size={17} /> New intake
          </Link>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <StatCard
          label="Revenue collected"
          value={formatPeso(payments.revenue)}
          note={`Outstanding: ${formatPeso(payments.outstanding_balance)}`}
          icon="money"
          tone="green"
        />
        <StatCard
          label="Active jobs"
          value={Number(jobs.pending || 0) + Number(jobs.in_progress || 0)}
          note={`${jobs.pending || 0} awaiting intake/quote · ${jobs.in_progress || 0} in repair`}
          icon="wrench"
          tone="blue"
        />
        <StatCard
          label="Ready & released"
          value={jobs.completed || 0}
          note={`${jobs.total || 0} total repair jobs`}
          icon="check"
          tone="purple"
        />
        <StatCard
          label="Low stock alerts"
          value={inventory.low_stock || 0}
          note="Parts at or below reorder level"
          icon="box"
          tone="amber"
        />
      </div>

      <section className="card">
        <div className="card-heading">
          <div>
            <h2>Recent repair jobs</h2>
            <p>Open Repair Jobs to inspect full job details, quotes, payments, or release devices.</p>
          </div>
          <Link className="btn btn-secondary btn-sm" to="/jobs">
            Manage jobs <Icon name="arrow" size={15} />
          </Link>
        </div>

        {data.jobs.length === 0 ? (
          <div className="empty-state">No repair jobs recorded yet. Start by creating a new intake.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job #</th>
                  <th>Customer</th>
                  <th>Device</th>
                  <th>Branch</th>
                  <th>Status</th>
                  <th>Balance</th>
                  <th>Technician</th>
                </tr>
              </thead>
              <tbody>
                {data.jobs.slice(0, 8).map((job) => (
                  <tr key={job.repair_id}>
                    <td className="cell-strong">{job.job_number}</td>
                    <td>{job.customer_name}</td>
                    <td>{job.device_name}</td>
                    <td>{job.shop_name}</td>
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

function TechnicianDashboard({ user }) {
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get('/resources.php', { params: { resource: 'jobs' } });
      setJobs(response.data.items || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load assigned jobs.');
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => { load(); }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const waitingAction = jobs.filter((j) => ['received', 'diagnosing'].includes(j.repair_status)).length;
  const activeRepair = jobs.filter((j) => ['waiting_parts', 'repairing', 'testing'].includes(j.repair_status)).length;
  const readyOrDone = jobs.filter((j) => ['ready', 'released'].includes(j.repair_status)).length;

  return (
    <div className="dashboard-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">TECHNICIAN WORKSPACE</p>
          <h1>Work queue, {user.full_name?.split(' ')[0] || 'Technician'}.</h1>
          <p className="page-subtitle">
            Diagnose assigned devices, submit quotations, reserve parts, and complete repairs.
          </p>
        </div>
        <div className="actions-row">
          <Link className="btn btn-secondary" to="/parts">
            <Icon name="box" size={17} /> Parts inventory
          </Link>
          <Link className="btn btn-primary" to="/my-jobs">
            Open full queue <Icon name="arrow" size={17} />
          </Link>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <StatCard label="Assigned jobs" value={jobs.length} note="Currently assigned to you" icon="clipboard" tone="blue" />
        <StatCard label="Needs diagnosis" value={waitingAction} note="Received or diagnosing" icon="wrench" tone="amber" />
        <StatCard label="In repair / testing" value={activeRepair} note="Active bench work" icon="box" tone="purple" />
        <StatCard label="Ready / released" value={readyOrDone} note="Completed repairs" icon="check" tone="green" />
      </div>

      <section className="card">
        <div className="card-heading">
          <div>
            <h2>My assigned jobs</h2>
            <p>Go to Assigned Jobs to record diagnosis, create quotations, or update work progress.</p>
          </div>
          <Link className="btn btn-secondary btn-sm" to="/my-jobs">
            Work on jobs <Icon name="arrow" size={15} />
          </Link>
        </div>

        {jobs.length === 0 ? (
          <div className="empty-state">No repair jobs are assigned to you yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job #</th>
                  <th>Customer</th>
                  <th>Device</th>
                  <th>Issue</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {jobs.slice(0, 8).map((job) => (
                  <tr key={job.repair_id}>
                    <td className="cell-strong">{job.job_number}</td>
                    <td>{job.customer_name}</td>
                    <td>{job.device_name}</td>
                    <td>{job.problem_description}</td>
                    <td><StatusPill value={job.repair_status} /></td>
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

export default function Dashboard() {
  const storedUser = localStorage.getItem('user');
  const user = storedUser ? JSON.parse(storedUser) : null;

  if (!user) return <Navigate to="/login" replace />;

  const roles = user.roles || [];
  if (roles.includes('owner')) return <ManagerOwnerDashboard user={user} isOwner />;
  if (roles.includes('branch_manager')) return <ManagerOwnerDashboard user={user} isOwner={false} />;
  if (roles.includes('cashier') || roles.includes('receptionist')) return <CashierDashboard user={user} />;
  if (roles.includes('technician')) return <TechnicianDashboard user={user} />;
  return <CustomerDashboard user={user} />;
}
