import { useCallback, useEffect, useState } from 'react';
import apiClient from '../api/client';
import { formatPeso } from '../utils/status';
import './WorkflowTools.css';

export default function PartsPage() {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const roles = user?.roles || [];
  const isOwner = roles.includes('owner');
  const isFrontDesk =
    isOwner ||
    roles.includes('branch_manager') ||
    roles.includes('cashier') ||
    roles.includes('receptionist');
  const canUseParts = isOwner || roles.includes('branch_manager') || roles.includes('technician');

  const [parts, setParts] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [branches, setBranches] = useState([]);
  const [useForm, setUseForm] = useState({ repair_id: '', part_id: '', quantity: 1 });
  const [mode, setMode] = useState('reserve');
  const [addForm, setAddForm] = useState({
    shop_id: user?.shop_id ? String(user.shop_id) : '',
    part_name: '',
    compatible_model: '',
    stock_quantity: 5,
    unit_price: '',
    reorder_level: 3,
  });
  const [transferForm, setTransferForm] = useState({
    part_id: '',
    from_shop_id: '',
    to_shop_id: '',
    quantity: 1,
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const reqs = [
        apiClient.get('/resources.php', { params: { resource: 'parts' } }),
        apiClient.get('/resources.php', { params: { resource: 'jobs' } }),
      ];
      if (isOwner) {
        reqs.push(apiClient.get('/resources.php', { params: { resource: 'shops' } }));
      }
      const [partsRes, jobsRes, shopsRes] = await Promise.all(reqs);
      setParts(partsRes.data.items || []);
      setJobs(
        (jobsRes.data.items || []).filter(
          (j) => !['released', 'cancelled', 'unrepairable'].includes(j.repair_status)
        )
      );
      if (shopsRes) setBranches(shopsRes.data.items || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load parts inventory.');
    }
  }, [isOwner]);

  useEffect(() => {
    const id = setTimeout(() => { load(); }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const submitUsePart = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await apiClient.post(
        `/workflow.php?action=${mode === 'reserve' ? 'reserve_part' : 'use_part'}`,
        {
          repair_id: Number(useForm.repair_id),
          part_id: Number(useForm.part_id),
          quantity: Number(useForm.quantity),
        }
      );
      setMessage(res.data.message || 'Parts updated.');
      setUseForm({ repair_id: '', part_id: '', quantity: 1 });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update parts.');
    }
  };

  const submitAddPart = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await apiClient.post('/resources.php?resource=parts', {
        ...addForm,
        shop_id: addForm.shop_id ? Number(addForm.shop_id) : undefined,
        stock_quantity: Number(addForm.stock_quantity),
        unit_price: Number(addForm.unit_price),
        reorder_level: Number(addForm.reorder_level),
      });
      setMessage(res.data.message || 'Part added to inventory.');
      setAddForm((prev) => ({
        ...prev,
        part_name: '',
        compatible_model: '',
        stock_quantity: 5,
        unit_price: '',
      }));
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not add spare part.');
    }
  };

  const quickRestock = async (part, delta) => {
    setError('');
    setMessage('');
    try {
      await apiClient.patch('/resources.php?resource=parts', {
        part_id: part.part_id,
        add_stock: delta,
      });
      setMessage(`Restocked ${part.part_name} (+${delta}).`);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not restock part.');
    }
  };

  const submitTransfer = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await apiClient.post('/workflow.php?action=transfer', {
        part_id: Number(transferForm.part_id),
        from_shop_id: Number(transferForm.from_shop_id),
        to_shop_id: Number(transferForm.to_shop_id),
        quantity: Number(transferForm.quantity),
      });
      setMessage(res.data.message || 'Stock transferred.');
      setTransferForm({ part_id: '', from_shop_id: '', to_shop_id: '', quantity: 1 });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not complete stock transfer.');
    }
  };

  const onSelectTransferPart = (partId) => {
    const picked = parts.find((p) => String(p.part_id) === String(partId));
    setTransferForm((prev) => ({
      ...prev,
      part_id: partId,
      from_shop_id: picked ? String(picked.shop_id) : '',
    }));
  };

  return (
    <div className="workflow-tools">
      <header className="page-header">
        <div>
          <p className="eyebrow">INVENTORY &amp; PARTS</p>
          <h1>Parts inventory</h1>
          <p className="page-subtitle">
            Manage branch stock levels, reserve or deduct parts for active repair jobs, and transfer stock.
          </p>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="tools-grid">
        {canUseParts && (
          <section className="card">
            <h2>Reserve or use part on a job</h2>
            <form className="form-grid" onSubmit={submitUsePart}>
              <div className="field span-2">
                <label>Active repair job</label>
                <select
                  className="select"
                  value={useForm.repair_id}
                  onChange={(e) => setUseForm({ ...useForm, repair_id: e.target.value })}
                  required
                >
                  <option value="">Choose a repair job</option>
                  {jobs.map((job) => (
                    <option key={job.repair_id} value={job.repair_id}>
                      {job.job_number} · {job.customer_name} ({job.device_name})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field span-2">
                <label>Spare part</label>
                <select
                  className="select"
                  value={useForm.part_id}
                  onChange={(e) => setUseForm({ ...useForm, part_id: e.target.value })}
                  required
                >
                  <option value="">Choose spare part</option>
                  {parts.map((part) => (
                    <option key={part.part_id} value={part.part_id}>
                      {part.part_name} ({part.shop_name}) · {part.stock_quantity} in stock
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Quantity</label>
                <input
                  type="number"
                  min="1"
                  className="input"
                  value={useForm.quantity}
                  onChange={(e) => setUseForm({ ...useForm, quantity: e.target.value })}
                  required
                />
              </div>

              <div className="field">
                <label>Action</label>
                <select className="select" value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="reserve">Reserve for job</option>
                  <option value="use">Use &amp; deduct stock</option>
                </select>
              </div>

              <div className="span-2">
                <button className="btn btn-primary" type="submit">Save parts update</button>
              </div>
            </form>
          </section>
        )}

        {isFrontDesk && (
          <section className="card">
            <h2>Add new spare part</h2>
            <form className="form-grid" onSubmit={submitAddPart}>
              {isOwner && (
                <div className="field span-2">
                  <label>Branch</label>
                  <select
                    className="select"
                    value={addForm.shop_id}
                    onChange={(e) => setAddForm({ ...addForm, shop_id: e.target.value })}
                    required
                  >
                    <option value="">Select branch</option>
                    {branches.map((b) => (
                      <option key={b.shop_id} value={b.shop_id}>{b.shop_name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="field">
                <label>Part name</label>
                <input
                  className="input"
                  value={addForm.part_name}
                  onChange={(e) => setAddForm({ ...addForm, part_name: e.target.value })}
                  placeholder="e.g. iPhone 14 Pro Screen"
                  required
                />
              </div>

              <div className="field">
                <label>Compatible model</label>
                <input
                  className="input"
                  value={addForm.compatible_model}
                  onChange={(e) => setAddForm({ ...addForm, compatible_model: e.target.value })}
                  placeholder="e.g. iPhone 14 Pro"
                  required
                />
              </div>

              <div className="field">
                <label>Initial stock</label>
                <input
                  type="number"
                  min="0"
                  className="input"
                  value={addForm.stock_quantity}
                  onChange={(e) => setAddForm({ ...addForm, stock_quantity: e.target.value })}
                  required
                />
              </div>

              <div className="field">
                <label>Unit price (₱)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="input"
                  value={addForm.unit_price}
                  onChange={(e) => setAddForm({ ...addForm, unit_price: e.target.value })}
                  required
                />
              </div>

              <div className="field">
                <label>Low-stock alert threshold</label>
                <input
                  type="number"
                  min="0"
                  className="input"
                  value={addForm.reorder_level}
                  onChange={(e) => setAddForm({ ...addForm, reorder_level: e.target.value })}
                />
              </div>

              <div className="span-2">
                <button className="btn btn-primary" type="submit">Add spare part</button>
              </div>
            </form>
          </section>
        )}
      </div>

      {isOwner && branches.length > 1 && (
        <section className="card section-spaced">
          <h2>Inter-branch stock transfer</h2>
          <form className="form-grid" onSubmit={submitTransfer}>
            <div className="field">
              <label>Source part</label>
              <select
                className="select"
                value={transferForm.part_id}
                onChange={(e) => onSelectTransferPart(e.target.value)}
                required
              >
                <option value="">Choose part to move</option>
                {parts.map((p) => (
                  <option key={p.part_id} value={p.part_id}>
                    {p.part_name} ({p.shop_name} · {p.stock_quantity} pcs)
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Destination branch</label>
              <select
                className="select"
                value={transferForm.to_shop_id}
                onChange={(e) => setTransferForm({ ...transferForm, to_shop_id: e.target.value })}
                required
              >
                <option value="">Choose destination branch</option>
                {branches
                  .filter((b) => String(b.shop_id) !== String(transferForm.from_shop_id))
                  .map((b) => (
                    <option key={b.shop_id} value={b.shop_id}>{b.shop_name}</option>
                  ))}
              </select>
            </div>

            <div className="field">
              <label>Quantity to transfer</label>
              <input
                type="number"
                min="1"
                className="input"
                value={transferForm.quantity}
                onChange={(e) => setTransferForm({ ...transferForm, quantity: e.target.value })}
                required
              />
            </div>

            <div className="field" style={{ justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" type="submit">Transfer stock</button>
            </div>
          </form>
        </section>
      )}

      <section className="card section-spaced">
        <div className="card-heading">
          <div>
            <h2>Current branch inventory</h2>
            <p>Items highlighted in amber are at or below their reorder level.</p>
          </div>
        </div>

        {parts.length === 0 ? (
          <div className="empty-state">No spare parts in inventory yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Part name</th>
                  <th>Compatible model</th>
                  <th>Branch</th>
                  <th>Unit price</th>
                  <th>Stock</th>
                  <th>Reserved</th>
                  {isFrontDesk && <th>Restock</th>}
                </tr>
              </thead>
              <tbody>
                {parts.map((part) => {
                  const isLow = Number(part.stock_quantity) <= Number(part.reorder_level);
                  return (
                    <tr key={part.part_id}>
                      <td className="cell-strong">{part.part_name}</td>
                      <td>{part.compatible_model}</td>
                      <td>{part.shop_name}</td>
                      <td>{formatPeso(part.unit_price)}</td>
                      <td>
                        <span className={`status-pill ${isLow ? 'tone-amber' : 'tone-green'}`}>
                          {part.stock_quantity} pcs {isLow ? '· Low' : ''}
                        </span>
                      </td>
                      <td>{part.reserved_quantity || 0} pcs</td>
                      {isFrontDesk && (
                        <td>
                          <div className="actions-row">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => quickRestock(part, 5)}>
                              +5
                            </button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => quickRestock(part, 10)}>
                              +10
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
