import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/client';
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
  useEffect(() => { load(); }, [load]);
  const ready = jobs.filter((job) => job.repair_status === 'ready').length;
  const waiting = jobs.filter((job) => ['received', 'waiting_approval', 'waiting_parts'].includes(job.repair_status)).length;
  return <div className="cashier-page">
    <header className="cashier-header"><div><p className="cashier-eyebrow">CASHIER WORKSPACE</p><h1>Keep the counter moving.</h1><p>Handle intake, customer contact, payments, and release for your branch.</p></div><Link className="cashier-primary" to="/intake">+ New intake</Link></header>
    {error && <div className="cashier-error">{error}</div>}
    <div className="cashier-stats"><div><span>Branch jobs</span><strong>{jobs.length}</strong><small>Visible in your branch</small></div><div><span>Needs intake or review</span><strong>{waiting}</strong><small>Waiting for the next handoff</small></div><div><span>Ready for pickup</span><strong>{ready}</strong><small>Contact customer and collect</small></div></div>
    <section className="cashier-card"><div className="cashier-card-heading"><div><p className="cashier-eyebrow">COUNTER TOOLS</p><h2>Choose the next action</h2></div></div><div className="cashier-actions"><Link to="/intake">New intake<small>Find or add a customer and print a claim stub.</small></Link><Link to="/jobs">Repair jobs<small>Review jobs and hand work to technicians.</small></Link><Link to="/payments">Payments & release<small>Record payment and complete the handoff.</small></Link><Link to="/requests">Requests<small>Review incoming repair requests.</small></Link></div></section>
    <section className="cashier-card"><div className="cashier-card-heading"><div><p className="cashier-eyebrow">LIVE QUEUE</p><h2>Recent branch jobs</h2></div><Link to="/jobs">View all →</Link></div>{jobs.length === 0 ? <p className="cashier-empty">No repair jobs yet. Start with a new intake.</p> : <div className="cashier-job-list">{jobs.slice(0, 6).map((job) => <div className="cashier-job" key={job.repair_id}><strong>{job.job_number}</strong><span>{job.customer_name || 'Customer'} · {job.device_name || 'Device'}</span><b>{String(job.repair_status || 'received').replaceAll('_', ' ')}</b></div>)}</div>}</section>
    <p className="cashier-user">Signed in as {user.full_name} · {user.roles?.join(', ')}</p>
  </div>;
}
