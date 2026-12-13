import { useCallback, useEffect, useState } from 'react';
import apiClient from '../api/client';
import StatusPill from '../components/StatusPill';
import './StaffAccounts.css';

const ROLE_OPTIONS = [
  { id: 'branch_manager', label: 'Branch Manager' },
  { id: 'cashier', label: 'Cashier' },
  { id: 'receptionist', label: 'Receptionist' },
  { id: 'technician', label: 'Technician' },
];

export default function StaffAccounts() {
  const [form, setForm] = useState({
    full_name: '',
    username: '',
    email: '',
    password: '',
    roles: ['cashier'],
    shop_id: '',
  });
  const [staff, setStaff] = useState([]);
  const [branches, setBranches] = useState([]);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [staffRes, shopsRes] = await Promise.all([
        apiClient.get('/resources.php', { params: { resource: 'staff' } }),
        apiClient.get('/resources.php', { params: { resource: 'shops' } }),
      ]);
      setStaff(staffRes.data.items || []);
      const shopList = shopsRes.data.items || [];
      setBranches(shopList);
      if (shopList.length > 0) {
        setForm((prev) => (prev.shop_id ? prev : { ...prev, shop_id: String(shopList[0].shop_id) }));
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load staff accounts.');
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => { load(); }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const toggleRole = (roleId) => {
    setForm((prev) => {
      const has = prev.roles.includes(roleId);
      const next = has ? prev.roles.filter((r) => r !== roleId) : [...prev.roles, roleId];
      return { ...prev, roles: next };
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (form.roles.length === 0) {
      setError('Select at least one role for this staff account.');
      return;
    }
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await apiClient.post('/resources.php?resource=staff', {
        ...form,
        shop_id: form.shop_id ? Number(form.shop_id) : undefined,
      });
      setMessage('Staff account created. They can now sign in with their username or email.');
      setForm((prev) => ({
        ...prev,
        full_name: '',
        username: '',
        email: '',
        password: '',
        roles: ['cashier'],
      }));
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create staff account.');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (person) => {
    const nextStatus = person.account_status === 'active' ? 'disabled' : 'active';
    setError('');
    setMessage('');
    try {
      await apiClient.patch('/resources.php?resource=staff', {
        user_id: person.user_id,
        account_status: nextStatus,
      });
      setMessage(`${person.full_name} is now ${nextStatus}.`);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update staff account status.');
    }
  };

  const submitResetPassword = async (event) => {
    event.preventDefault();
    if (!resetTarget) return;
    setError('');
    setMessage('');
    try {
      await apiClient.patch('/resources.php?resource=staff', {
        user_id: resetTarget.user_id,
        new_password: newPassword,
      });
      setMessage(`Password updated for ${resetTarget.full_name}.`);
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not reset password.');
    }
  };

  return (
    <div className="staff-accounts-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">OWNER CONTROLS</p>
          <h1>Staff accounts</h1>
          <p className="page-subtitle">
            Create branch managers, cashiers, receptionists, and technicians, or manage active access.
          </p>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card">
        <h2>Create staff account</h2>
        <form className="form-grid" onSubmit={submit}>
          <div className="field">
            <label>Full name</label>
            <input
              className="input"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="e.g. Juan Dela Cruz"
              required
            />
          </div>

          <div className="field">
            <label>Username</label>
            <input
              className="input"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="e.g. tech_juan"
              required
            />
          </div>

          <div className="field">
            <label>Email <small>optional</small></label>
            <input
              type="email"
              className="input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="staff@repairflow.local"
            />
          </div>

          <div className="field">
            <label>Temporary password <small>min 8 chars, defaults to password123</small></label>
            <input
              type="password"
              className="input"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Leave blank for default"
            />
          </div>

          <div className="field span-2">
            <label>Assigned branch</label>
            <select
              className="select"
              value={form.shop_id}
              onChange={(e) => setForm({ ...form, shop_id: e.target.value })}
              required
            >
              <option value="">Select branch</option>
              {branches.map((b) => (
                <option key={b.shop_id} value={b.shop_id}>
                  {b.shop_name} — {b.city}
                </option>
              ))}
            </select>
          </div>

          <div className="field span-2">
            <label>Roles</label>
            <div className="role-checkboxes">
              {ROLE_OPTIONS.map((role) => {
                const checked = form.roles.includes(role.id);
                return (
                  <label key={role.id} className={`role-chip ${checked ? 'selected' : ''}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRole(role.id)}
                    />
                    <span>{role.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="span-2">
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Creating…' : 'Create staff account'}
            </button>
          </div>
        </form>
      </section>

      <section className="card staff-list-card">
        <h2>Current staff ({staff.length})</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username / Email</th>
                <th>Branch</th>
                <th>Roles</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((person) => {
                const isOwnerRow = String(person.roles || '').includes('owner');
                return (
                  <tr key={person.user_id}>
                    <td className="cell-strong">{person.full_name}</td>
                    <td>
                      <span className="cell-strong">{person.username}</span>
                      {person.email && <span className="cell-sub">{person.email}</span>}
                    </td>
                    <td>{person.shop_name || 'All Branches'}</td>
                    <td style={{ textTransform: 'capitalize' }}>{String(person.roles || '').replaceAll('_', ' ')}</td>
                    <td><StatusPill value={person.account_status} /></td>
                    <td>
                      <div className="actions-row">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setResetTarget(person);
                            setNewPassword('');
                          }}
                        >
                          Reset password
                        </button>
                        {!isOwnerRow && (
                          <button
                            type="button"
                            className={`btn btn-sm ${person.account_status === 'active' ? 'btn-danger' : 'btn-primary'}`}
                            onClick={() => toggleStatus(person)}
                          >
                            {person.account_status === 'active' ? 'Disable' : 'Activate'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {resetTarget && (
        <div className="modal-backdrop" onMouseDown={() => setResetTarget(null)}>
          <div className="modal-card" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <p className="eyebrow">SECURITY</p>
                <h2>Reset password for {resetTarget.full_name}</h2>
              </div>
              <button type="button" className="modal-close" onClick={() => setResetTarget(null)}>×</button>
            </div>
            <form className="form-stack" onSubmit={submitResetPassword}>
              <div className="field">
                <label>New password (minimum 8 characters)</label>
                <input
                  type="password"
                  minLength={8}
                  className="input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  required
                />
              </div>
              <button className="btn btn-primary" type="submit">Update password</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
