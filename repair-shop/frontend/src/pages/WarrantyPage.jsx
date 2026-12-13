import { useCallback, useEffect, useState } from 'react';
import apiClient from '../api/client';
import StatusPill from '../components/StatusPill';
import { formatDate } from '../utils/status';
import './WorkflowTools.css';

export default function WarrantyPage() {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const isOwner = user?.roles?.includes('owner');

  const [claims, setClaims] = useState([]);
  const [eligibleJobs, setEligibleJobs] = useState([]);
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState({
    original_repair_id: '',
    claim_reason: '',
    shop_id: '',
    pickup_date: '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const reqs = [apiClient.get('/resources.php', { params: { resource: 'warranty_claims' } })];
      if (isOwner) {
        reqs.push(apiClient.get('/resources.php', { params: { resource: 'shops' } }));
      }
      const [claimRes, shopRes] = await Promise.all(reqs);
      setClaims(claimRes.data.claims || []);
      setEligibleJobs(claimRes.data.eligible_jobs || []);
      if (shopRes) setBranches(shopRes.data.items || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load warranty records.');
    }
  }, [isOwner]);

  useEffect(() => {
    const id = setTimeout(() => { load(); }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await apiClient.post('/workflow.php?action=warranty_return', {
        original_repair_id: Number(form.original_repair_id),
        claim_reason: form.claim_reason,
        shop_id: form.shop_id ? Number(form.shop_id) : undefined,
        pickup_date: form.pickup_date || undefined,
      });
      setMessage(`Warranty return job created: ${response.data.job_number}`);
      setForm({ original_repair_id: '', claim_reason: '', shop_id: '', pickup_date: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create warranty return job.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="workflow-tools">
      <header className="page-header">
        <div>
          <p className="eyebrow">WARRANTY SERVICE</p>
          <h1>Warranty returns</h1>
          <p className="page-subtitle">
            Create linked warranty jobs for released repairs still within their active warranty window.
          </p>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card">
        <h2>Start a warranty claim</h2>
        <form className="form-grid" onSubmit={submit}>
          <div className="field span-2">
            <label>Eligible released repair</label>
            <select
              className="select"
              value={form.original_repair_id}
              onChange={(e) => setForm({ ...form, original_repair_id: e.target.value })}
              required
            >
              <option value="">
                {eligibleJobs.length > 0
                  ? 'Select a released job within warranty'
                  : 'No released repairs currently within warranty'}
              </option>
              {eligibleJobs.map((job) => (
                <option key={job.repair_id} value={job.repair_id}>
                  {job.job_number} · {job.customer_name} ({job.device_name}) — Warranty until {formatDate(job.warranty_expires_at)}
                </option>
              ))}
            </select>
          </div>

          {isOwner && branches.length > 0 && (
            <div className="field">
              <label>Receiving branch <small>optional</small></label>
              <select
                className="select"
                value={form.shop_id}
                onChange={(e) => setForm({ ...form, shop_id: e.target.value })}
              >
                <option value="">Same as original branch</option>
                {branches.map((b) => (
                  <option key={b.shop_id} value={b.shop_id}>{b.shop_name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="field">
            <label>Estimated pickup date</label>
            <input
              type="date"
              className="input"
              value={form.pickup_date}
              onChange={(e) => setForm({ ...form, pickup_date: e.target.value })}
            />
          </div>

          <div className="field span-2">
            <label>Warranty claim reason</label>
            <textarea
              className="textarea"
              value={form.claim_reason}
              onChange={(e) => setForm({ ...form, claim_reason: e.target.value })}
              placeholder="Describe the recurring issue covered by warranty…"
              required
            />
          </div>

          <div className="span-2">
            <button className="btn btn-primary" type="submit" disabled={saving || eligibleJobs.length === 0}>
              {saving ? 'Creating…' : 'Create linked warranty job'}
            </button>
          </div>
        </form>
      </section>

      <section className="card section-spaced">
        <div className="card-heading">
          <div>
            <h2>Warranty claim history</h2>
            <p>All linked warranty return jobs created in your scope.</p>
          </div>
        </div>

        {claims.length === 0 ? (
          <div className="empty-state">No warranty claims recorded yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Original Job</th>
                  <th>Warranty Job</th>
                  <th>Customer &amp; Device</th>
                  <th>Reason</th>
                  <th>Claim Status</th>
                  <th>Filed Date</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((c) => (
                  <tr key={c.claim_id}>
                    <td className="cell-strong">{c.original_job_number}</td>
                    <td>
                      <span className="cell-strong">{c.warranty_job_number || '—'}</span>
                      {c.warranty_job_status && <span className="cell-sub">{c.warranty_job_status.replaceAll('_', ' ')}</span>}
                    </td>
                    <td>
                      <span className="cell-strong">{c.customer_name}</span>
                      <span className="cell-sub">{c.device_name} · {c.shop_name}</span>
                    </td>
                    <td>{c.claim_reason}</td>
                    <td><StatusPill value={c.status} /></td>
                    <td>{formatDate(c.created_at)}</td>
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
