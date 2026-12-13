import { useCallback, useEffect, useState } from 'react';
import apiClient from '../api/client';
import StatusPill from '../components/StatusPill';
import { formatDateTime } from '../utils/status';
import './RepairRequest.css';

export default function RepairRequest() {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const roles = user?.roles || [];
  const isCustomer = roles.includes('customer');
  const isFrontDesk =
    roles.includes('owner') ||
    roles.includes('branch_manager') ||
    roles.includes('cashier') ||
    roles.includes('receptionist');

  const [form, setForm] = useState({
    shop_id: '',
    brand: '',
    device_type: 'Smartphone',
    device_model: '',
    color: '',
    description: '',
    contact_info: '',
  });
  const [branches, setBranches] = useState([]);
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const reqs = [apiClient.get('/resources.php', { params: { resource: 'requests' } })];
      if (isCustomer) {
        reqs.push(apiClient.get('/resources.php', { params: { resource: 'shops' } }));
      }
      const [reqRes, shopRes] = await Promise.all(reqs);
      setRequests(reqRes.data.items || []);
      if (shopRes) {
        const list = shopRes.data.items || [];
        setBranches(list);
        if (list.length > 0) {
          setForm((prev) => (prev.shop_id ? prev : { ...prev, shop_id: String(list[0].shop_id) }));
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load repair requests.');
    }
  }, [isCustomer]);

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
      const response = await apiClient.post('/resources.php', { ...form, resource: 'requests' });
      setMessage(
        `${response.data.message}. Request ${response.data.request_number} created (Job ${response.data.job_number}).`
      );
      setForm((prev) => ({
        ...prev,
        brand: '',
        device_model: '',
        color: '',
        description: '',
      }));
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit your repair request.');
    } finally {
      setSaving(false);
    }
  };

  const reviewRequest = async (requestId, status) => {
    setError('');
    setMessage('');
    try {
      const res = await apiClient.patch('/resources.php?resource=requests', {
        request_id: requestId,
        status,
      });
      setMessage(res.data.message || `Request ${status}.`);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update request status.');
    }
  };

  return (
    <div className="request-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{isCustomer && !isFrontDesk ? 'CUSTOMER SERVICE' : 'INCOMING REQUESTS'}</p>
          <h1>{isCustomer && !isFrontDesk ? 'Request a repair' : 'Repair requests'}</h1>
          <p className="page-subtitle">
            {isCustomer && !isFrontDesk
              ? 'Choose your preferred branch and tell us what needs fixing.'
              : 'Review incoming customer requests and approve or decline them.'}
          </p>
        </div>
      </header>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {isCustomer && !isFrontDesk && (
        <section className="card request-form-card">
          <h2>New repair request</h2>
          <form onSubmit={submit} className="form-grid request-form">
            <div className="field span-2">
              <label htmlFor="req-shop">Preferred branch</label>
              <select
                id="req-shop"
                className="select"
                value={form.shop_id}
                onChange={(e) => setForm({ ...form, shop_id: e.target.value })}
                required
              >
                <option value="">Select a branch</option>
                {branches.map((b) => (
                  <option key={b.shop_id} value={b.shop_id}>
                    {b.shop_name} — {b.address}, {b.city}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="req-brand">Brand</label>
              <input
                id="req-brand"
                className="input"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="e.g. Apple, Samsung"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="req-model">Device model</label>
              <input
                id="req-model"
                className="input"
                value={form.device_model}
                onChange={(e) => setForm({ ...form, device_model: e.target.value })}
                placeholder="e.g. iPhone 13"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="req-type">Device type</label>
              <select
                id="req-type"
                className="select"
                value={form.device_type}
                onChange={(e) => setForm({ ...form, device_type: e.target.value })}
              >
                <option value="Smartphone">Smartphone</option>
                <option value="Tablet">Tablet</option>
                <option value="Laptop">Laptop</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="req-contact">Contact mobile number</label>
              <input
                id="req-contact"
                className="input"
                value={form.contact_info}
                onChange={(e) => setForm({ ...form, contact_info: e.target.value })}
                placeholder="09XXXXXXXXX"
                required
              />
            </div>

            <div className="field span-2">
              <label htmlFor="req-desc">Issue description</label>
              <textarea
                id="req-desc"
                className="textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe what is wrong with your device…"
                required
              />
            </div>

            <div className="span-2">
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? 'Submitting…' : 'Submit repair request'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card">
        <div className="card-heading">
          <div>
            <h2>{isCustomer && !isFrontDesk ? 'My submitted requests' : 'Customer request queue'}</h2>
            <p>Requests are automatically linked to repair jobs for smooth tracking.</p>
          </div>
        </div>

        {requests.length === 0 ? (
          <div className="empty-state">No repair requests submitted yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Request #</th>
                  <th>Customer</th>
                  <th>Device &amp; Issue</th>
                  <th>Branch</th>
                  <th>Date</th>
                  <th>Status</th>
                  {isFrontDesk && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => (
                  <tr key={req.request_id}>
                    <td>
                      <span className="cell-strong">{req.request_number}</span>
                      {req.job_number && <span className="cell-sub">Job {req.job_number}</span>}
                    </td>
                    <td>
                      <span className="cell-strong">{req.customer_name}</span>
                      <span className="cell-sub">{req.customer_phone}</span>
                    </td>
                    <td>
                      <span className="cell-strong">{req.device_name}</span>
                      <span className="cell-sub">{req.description}</span>
                    </td>
                    <td>{req.shop_name}</td>
                    <td>{formatDateTime(req.request_date)}</td>
                    <td><StatusPill value={req.status} /></td>
                    {isFrontDesk && (
                      <td>
                        {req.status === 'pending' ? (
                          <div className="actions-row">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => reviewRequest(req.request_id, 'approved')}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => reviewRequest(req.request_id, 'declined')}
                            >
                              Decline
                            </button>
                          </div>
                        ) : (
                          <span className="cell-sub">Reviewed</span>
                        )}
                      </td>
                    )}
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
