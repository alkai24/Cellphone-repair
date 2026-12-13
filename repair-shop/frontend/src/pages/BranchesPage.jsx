import { useCallback, useEffect, useState } from 'react';
import apiClient from '../api/client';
import StatusPill from '../components/StatusPill';
import './BranchesPage.css';

const empty = { shop_name: '', barangay: '', city: '', address: '', contact_number: '' };

export default function BranchesPage() {
  const [form, setForm] = useState(empty);
  const [branches, setBranches] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get('/resources.php', { params: { resource: 'shops' } });
      setBranches(response.data.items || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load branches.');
    }
  }, []);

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
      await apiClient.post('/resources.php?resource=shops', form);
      setForm(empty);
      setMessage('Branch added successfully.');
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not add branch.');
    } finally {
      setSaving(false);
    }
  };

  const toggleBranchStatus = async (branch) => {
    const nextStatus = branch.status === 'active' ? 'inactive' : 'active';
    setError('');
    setMessage('');
    try {
      await apiClient.patch('/resources.php?resource=shops', {
        shop_id: branch.shop_id,
        status: nextStatus,
      });
      setMessage(`${branch.shop_name} marked as ${nextStatus}.`);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update branch status.');
    }
  };

  return (
    <div className="branches-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">OWNER CONTROLS</p>
          <h1>Branches</h1>
          <p className="page-subtitle">Manage all RepairFlow branch locations from one shared database.</p>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card">
        <h2>Add branch</h2>
        <form className="form-grid" onSubmit={submit}>
          <div className="field">
            <label>Branch name</label>
            <input className="input" value={form.shop_name} onChange={(e) => setForm({ ...form, shop_name: e.target.value })} placeholder="e.g. Makati Branch" required />
          </div>
          <div className="field">
            <label>Barangay</label>
            <input className="input" value={form.barangay} onChange={(e) => setForm({ ...form, barangay: e.target.value })} placeholder="e.g. Poblacion" required />
          </div>
          <div className="field">
            <label>City</label>
            <input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="e.g. Makati" required />
          </div>
          <div className="field">
            <label>Contact number</label>
            <input className="input" value={form.contact_number} onChange={(e) => setForm({ ...form, contact_number: e.target.value })} placeholder="09XXXXXXXXX" required />
          </div>
          <div className="field span-2">
            <label>Street address</label>
            <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Building, Street name" required />
          </div>
          <div className="span-2">
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Adding…' : 'Add branch'}
            </button>
          </div>
        </form>
      </section>

      <section className="card branches-list-card">
        <h2>Current branches ({branches.length})</h2>
        {branches.length === 0 ? (
          <div className="empty-state">No branches found.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Branch name</th>
                  <th>Location</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {branches.map((branch) => (
                  <tr key={branch.shop_id}>
                    <td className="cell-strong">{branch.shop_name}</td>
                    <td>
                      {branch.address}
                      <span className="cell-sub">{branch.barangay}, {branch.city}</span>
                    </td>
                    <td>{branch.contact_number}</td>
                    <td><StatusPill value={branch.status} /></td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn-sm ${branch.status === 'active' ? 'btn-danger' : 'btn-primary'}`}
                        onClick={() => toggleBranchStatus(branch)}
                      >
                        {branch.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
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
