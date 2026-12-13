import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import './Dashboard.css';
import CustomerDashboardLive from './CustomerDashboard';
import CashierDashboard from './CashierDashboard';

function Icon({ name }) {
  const paths = { jobs: <><path d="M14.5 6.5a4.5 4.5 0 0 0-5.8 5.8L4 17a2.1 2.1 0 1 0 3 3l4.7-4.7a4.5 4.5 0 0 0 5.8-5.8l-2.8 2.1-2.5-2.5 2.3-2.6Z" /></>, users: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19c.5-3 2.3-4.5 5.5-4.5s5 1.5 5.5 4.5M16 5.5a3 3 0 0 1 0 5.5M17 14.5c1.8.5 3 2 3.5 4.5" /></>, money: <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M7 10h.01M17 14h.01" /></>, check: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>, clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>, arrow: <><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></> };
  return <svg className="dashboard-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Stat({ label, value, note, tone = '' }) { return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon name={tone === 'coral' ? 'money' : tone === 'green' ? 'check' : tone === 'purple' ? 'users' : 'jobs'} /></div><div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>{note}</small></div></div>; }
function Status({ value }) { const tone = value === 'completed' || value === 'released' ? 'green' : value === 'in_progress' ? 'blue' : value === 'cancelled' ? 'coral' : 'gold'; return <span className={`status-pill ${tone}`}>{String(value || 'pending').replace('_', ' ')}</span>; }
function Empty({ text }) { return <div className="empty-state">{text}</div>; }

function OwnerDashboard({ user }) {
  const [data, setData] = useState({ reports: {}, jobs: [] }); const [error, setError] = useState('');
  const load = useCallback(async () => { try { const [reports, jobs] = await Promise.all([apiClient.get('/resources.php', { params: { resource: 'reports' } }), apiClient.get('/resources.php', { params: { resource: 'jobs' } })]); setData({ reports: reports.data, jobs: jobs.data.items || [] }); } catch (err) { setError(err.response?.data?.error || 'Could not load owner data.'); } }, []);
  // Start the live API request when the owner dashboard mounts.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);
  const jobs = data.reports.jobs || {}; const payments = data.reports.payments || {}; const inventory = data.reports.inventory || {};
  return <div className="dashboard-page"><header className="dashboard-header"><div><p className="dashboard-eyebrow">OWNER OVERSIGHT</p><h1>Good morning, {user.full_name?.split(' ')[0] || 'Owner'}.</h1><p className="dashboard-subtitle">Live progress from your repair team. Operational records are managed by technicians.</p></div><span className="owner-readonly-badge">Read-only · approve releases</span></header>{error && <div className="management-error">{error}</div>}<div className="stats-grid"><Stat label="Total revenue" value={`₱${Number(payments.revenue || 0).toLocaleString()}`} note="From recorded payments" tone="coral" /><Stat label="Open jobs" value={Number(jobs.pending || 0) + Number(jobs.in_progress || 0)} note={`${jobs.pending || 0} pending · ${jobs.in_progress || 0} active`} /><Stat label="Completed jobs" value={jobs.completed || 0} note={`${jobs.total || 0} total jobs`} tone="green" /><Stat label="Low stock" value={inventory.low_stock || 0} note="Items needing attention" tone="purple" /></div><section className="dashboard-card job-queue-card"><div className="card-heading"><div><h2>Live repair progress</h2><p>Owner view · technicians update these records</p></div><Link className="link-button" to="/jobs">View all <Icon name="arrow" /></Link></div>{data.jobs.length === 0 ? <Empty text="No repair jobs have been created yet." /> : <div className="job-table"><div className="table-heading"><span>Job</span><span>Customer</span><span>Device</span><span>Status</span><span>Technician</span></div>{data.jobs.slice(0, 8).map((job) => <div className="table-row job-row" key={job.repair_id}><strong>{job.job_number}</strong><span>{job.customer_name}</span><span>{job.device_name}</span><Status value={job.repair_status} /><span>{job.technician_name}</span></div>)}</div>}</section></div>;
}

function TechnicianDashboard({ user }) {
  const [jobs, setJobs] = useState([]); const [error, setError] = useState('');
  const load = useCallback(async () => { try { const response = await apiClient.get('/resources.php', { params: { resource: 'jobs' } }); setJobs(response.data.items || []); } catch (err) { setError(err.response?.data?.error || 'Could not load assigned jobs.'); } }, []);
  // Start the live API request when the technician dashboard mounts.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);
  const update = async (job, status) => { try { await apiClient.patch('/resources.php?resource=jobs', { repair_id: job.repair_id, repair_status: status }); load(); } catch (err) { setError(err.response?.data?.error || 'Could not update this job.'); } };
  const completed = jobs.filter((job) => ['completed', 'released'].includes(job.repair_status)).length;
  return <div className="dashboard-page"><header className="dashboard-header"><div><p className="dashboard-eyebrow">TECHNICIAN WORKSPACE</p><h1>Work queue, {user.full_name?.split(' ')[0] || 'Technician'}.</h1><p className="dashboard-subtitle">Create and update the repair work assigned to your team.</p></div><Link className="primary-action" to="/jobs">Manage repair jobs <Icon name="arrow" /></Link></header>{error && <div className="management-error">{error}</div>}<div className="stats-grid"><Stat label="Assigned jobs" value={jobs.length} note="Live from repair_job" /><Stat label="In progress" value={jobs.filter((job) => job.repair_status === 'in_progress').length} note="Currently being repaired" tone="purple" /><Stat label="Completed" value={completed} note="Waiting for owner release" tone="green" /><Stat label="Needs action" value={jobs.filter((job) => job.repair_status === 'pending').length} note="Pending work" tone="coral" /></div><section className="dashboard-card job-queue-card"><div className="card-heading"><div><h2>My assigned jobs</h2><p>Changes here are saved to MySQL</p></div><Link className="link-button" to="/my-jobs">Open full queue <Icon name="arrow" /></Link></div>{jobs.length === 0 ? <Empty text="No jobs are assigned to you yet." /> : <div className="job-table"><div className="table-heading"><span>Job</span><span>Customer</span><span>Device</span><span>Status</span><span>Actions</span></div>{jobs.map((job) => <div className="table-row job-row" key={job.repair_id}><strong>{job.job_number}</strong><span>{job.customer_name}</span><span>{job.device_name}</span><Status value={job.repair_status} /><span className="job-actions">{job.repair_status === 'pending' && <button onClick={() => update(job, 'in_progress')}>Start</button>}{job.repair_status === 'in_progress' && <button onClick={() => update(job, 'completed')}>Complete</button>}{job.repair_status === 'completed' && <span className="waiting-note">Waiting for owner</span>}</span></div>)}</div>}</section></div>;
}

function CustomerDashboard({ user }) {
  const [jobs, setJobs] = useState([]); const [payments, setPayments] = useState([]); const [error, setError] = useState('');
  useEffect(() => { Promise.all([apiClient.get('/resources.php', { params: { resource: 'jobs' } }), apiClient.get('/resources.php', { params: { resource: 'payments' } })]).then(([jobResponse, paymentResponse]) => { setJobs(jobResponse.data.items || []); setPayments(paymentResponse.data.items || []); }).catch((err) => setError(err.response?.data?.error || 'Could not load your repair data.')); }, []);
  const current = jobs[0]; const paid = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  return <div className="dashboard-page customer-dashboard"><header className="dashboard-header"><div><p className="dashboard-eyebrow">CUSTOMER PORTAL</p><h1>Hello, {user.full_name?.split(' ')[0] || 'there'}.</h1><p className="dashboard-subtitle">Track your repair progress and payment history.</p></div><Link className="primary-action" to="/requests">Request a repair <Icon name="arrow" /></Link></header>{error && <div className="management-error">{error}</div>}<div className="stats-grid"><Stat label="My repairs" value={jobs.length} note="Your active records" /><Stat label="Current status" value={current?.repair_status?.replace('_', ' ') || 'None'} note="Latest repair" tone="purple" /><Stat label="Paid so far" value={`₱${paid.toLocaleString()}`} note="Recorded payments" tone="coral" /><Stat label="Completed" value={jobs.filter((job) => ['completed', 'released'].includes(job.repair_status)).length} note="Finished repairs" tone="green" /></div><section className="dashboard-card job-queue-card"><div className="card-heading"><div><h2>My repair history</h2><p>Live records connected to your customer account</p></div></div>{jobs.length === 0 ? <Empty text="You do not have a repair record yet." /> : <div className="job-table"><div className="table-heading"><span>Job</span><span>Device</span><span>Issue</span><span>Status</span><span>Branch</span></div>{jobs.map((job) => <div className="table-row job-row" key={job.repair_id}><strong>{job.job_number}</strong><span>{job.device_name}</span><span>{job.problem_description}</span><Status value={job.repair_status} /><span>{job.shop_name}</span></div>)}</div>}</section></div>;
}

export default function Dashboard() {
  const navigate = useNavigate(); const storedUser = localStorage.getItem('user'); const user = storedUser ? JSON.parse(storedUser) : null;
  useEffect(() => { if (!user) navigate('/'); }, [navigate, user]);
  if (!user) return null;
  const roles = user.roles || [];
  if (roles.includes('owner')) return <OwnerDashboard user={user} />;
  if (roles.includes('cashier') || roles.includes('receptionist')) return <CashierDashboard user={user} />;
  if (roles.includes('technician')) return <TechnicianDashboard user={user} />;
  return <CustomerDashboardLive user={user} />;
}
