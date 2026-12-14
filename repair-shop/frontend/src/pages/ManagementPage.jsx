import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import apiClient from '../api/client';
import { Icon } from '../components/Icons';
import JobDetailModal from '../components/JobDetailModal';
import StatusPill from '../components/StatusPill';
import { formatDate, formatDateTime, formatPeso, formatStatus } from '../utils/status';
import './ManagementPage.css';

const CONFIGS = {
  customers: ['Customers', 'Manage walk-in and registered customer profiles.', 'Add customer'],
  jobs: ['Repair jobs', 'Click any job to diagnose, quote, collect payment, or release.', 'New intake'],
  'my-jobs': ['Assigned jobs', 'Manage repair jobs assigned to you.', null],
  'my-history': ['Repair history', 'Review all your past and active repairs.', null],
  devices: ['My devices', 'All smartphones and devices registered under your account.', null],
  payments: ['Payments & receipts', 'Collect payments, settle balances, and issue official receipts.', 'Record payment'],
  reports: ['Operational reports', 'Live summary of jobs, revenue, and low stock items.', null],
};

const STATUS_FILTERS = [
  'all',
  'received',
  'diagnosing',
  'waiting_approval',
  'waiting_parts',
  'repairing',
  'testing',
  'ready',
  'released',
];

function ReportView({ data }) {
  const jobs = data?.jobs || {};
  const payments = data?.payments || {};
  const inventory = data?.inventory || {};

  return (
    <div className="report-grid">
      <div className="card report-metric">
        <span>Total repair jobs</span>
        <strong>{jobs.total || 0}</strong>
        <small>{jobs.pending || 0} received / awaiting quote</small>
      </div>
      <div className="card report-metric">
        <span>In repair / testing</span>
        <strong>{jobs.in_progress || 0}</strong>
        <small>{jobs.completed || 0} ready or released</small>
      </div>
      <div className="card report-metric">
        <span>Collected revenue</span>
        <strong>{formatPeso(payments.revenue)}</strong>
        <small>Outstanding: {formatPeso(payments.outstanding_balance)}</small>
      </div>
      <div className="card report-metric metric-warn">
        <span>Low stock parts</span>
        <strong>{inventory.low_stock || 0}</strong>
        <small>At or below reorder threshold</small>
      </div>
    </div>
  );
}

function AddCustomerModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ first_name: '', middle_name: '', last_name: '', phone_number: '', address: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiClient.post('/resources.php', { resource: 'customers', ...form });
      onSaved('Customer added successfully.');
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save customer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal-card" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">NEW CUSTOMER</p>
            <h2>Add customer profile</h2>
          </div>
          <button type="button" className="modal-close" onClick={onClose}>×</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form className="form-stack" onSubmit={submit}>
          <div className="form-grid">
            <div className="field">
              <label>First name</label>
              <input className="input" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required />
            </div>
            <div className="field">
              <label>Middle name <small>optional</small></label>
              <input className="input" value={form.middle_name} onChange={(e) => setForm({ ...form, middle_name: e.target.value })} placeholder="Optional" />
            </div>
            <div className="field span-2">
              <label>Last name</label>
              <input className="input" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required />
            </div>
          </div>
          <div className="field">
            <label>Mobile number</label>
            <input className="input" value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} placeholder="09XXXXXXXXX" required />
          </div>
          <div className="field">
            <label>Address</label>
            <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Optional" />
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save customer'}
          </button>
        </form>
      </div>
    </div>
  );
}

function RecordPaymentModal({ jobs, onClose, onSaved }) {
  const [form, setForm] = useState({
    repair_id: '',
    amount: '',
    payment_method: 'cash',
    payment_status: 'completed',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const selectJob = (repairId) => {
    const picked = jobs.find((j) => String(j.repair_id) === String(repairId));
    setForm((prev) => ({
      ...prev,
      repair_id: repairId,
      amount: picked && Number(picked.customer_balance) > 0 ? String(picked.customer_balance) : prev.amount,
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await apiClient.post('/resources.php', {
        resource: 'payments',
        repair_id: Number(form.repair_id),
        amount: Number(form.amount),
        payment_method: form.payment_method,
        payment_status: form.payment_status,
      });
      onSaved(res.data.message || 'Payment recorded.');
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not record payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal-card" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">COUNTER PAYMENT</p>
            <h2>Record payment</h2>
          </div>
          <button type="button" className="modal-close" onClick={onClose}>×</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form className="form-stack" onSubmit={submit}>
          <div className="field">
            <label>Repair job</label>
            <select className="select" value={form.repair_id} onChange={(e) => selectJob(e.target.value)} required>
              <option value="">Choose a repair job</option>
              {jobs.map((job) => (
                <option key={job.repair_id} value={job.repair_id}>
                  {job.job_number} · {job.customer_name} ({job.device_name}) — Bal: {formatPeso(job.customer_balance)}
                </option>
              ))}
            </select>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Amount (₱)</label>
              <input type="number" min="0.01" step="0.01" className="input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
            </div>
            <div className="field">
              <label>Payment method</label>
              <select className="select" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
                <option value="cash">Cash</option>
                <option value="online">GCash / Maya / Online</option>
                <option value="credit_card">Credit / Debit Card</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label>Status</label>
            <select className="select" value={form.payment_status} onChange={(e) => setForm({ ...form, payment_status: e.target.value })}>
              <option value="completed">Completed — deduct balance &amp; issue receipt</option>
              <option value="pending">Pending — payment instruction</option>
            </select>
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? 'Recording…' : 'Save payment'}
          </button>
        </form>
      </div>
    </div>
  );
}

function ReceiptModal({ payment, onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal-card printable-sheet" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">OFFICIAL RECEIPT</p>
            <h2>{payment.receipt_number || `PAY-${payment.payment_id}`}</h2>
          </div>
          <div className="actions-row no-print">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
              <Icon name="printer" size={15} /> Print
            </button>
            <button type="button" className="modal-close" onClick={onClose}>×</button>
          </div>
        </div>

        <div className="receipt-body">
          <div className="receipt-row"><span>Branch</span><strong>{payment.shop_name}</strong></div>
          <div className="receipt-row"><span>Job Order #</span><strong>{payment.job_number}</strong></div>
          <div className="receipt-row"><span>Customer</span><strong>{payment.customer_name}</strong></div>
          <div className="receipt-row"><span>Device</span><strong>{payment.device_name}</strong></div>
          <div className="receipt-row"><span>Payment Date</span><strong>{formatDateTime(payment.payment_date)}</strong></div>
          <div className="receipt-row"><span>Method</span><strong style={{ textTransform: 'capitalize' }}>{payment.payment_method.replaceAll('_', ' ')}</strong></div>
          <div className="receipt-row receipt-total"><span>Amount Paid</span><strong>{formatPeso(payment.amount)}</strong></div>
          <div className="receipt-row"><span>Remaining Balance</span><strong>{formatPeso(payment.customer_balance)}</strong></div>
        </div>
      </div>
    </div>
  );
}

export default function ManagementPage({ resource }) {
  const [title, subtitle, createLabel] = CONFIGS[resource] || CONFIGS.jobs;
  const [searchParams] = useSearchParams();
  const searchTerm = (searchParams.get('search') || '').toLowerCase();

  const apiResource = resource === 'my-jobs' || resource === 'my-history' ? 'jobs' : resource;
  const currentUser = JSON.parse(localStorage.getItem('user') || 'null');
  const roles = useMemo(() => currentUser?.roles || [], [currentUser]);
  const isOwner = roles.includes('owner');
  const isManager = roles.includes('branch_manager');
  const isCashier = roles.includes('cashier') || roles.includes('receptionist');
  const isTech = roles.includes('technician');
  const isFrontDesk = isOwner || isManager || isCashier;

  const isJobsView = ['jobs', 'my-jobs', 'my-history'].includes(resource);
  const canCreateCustomer = resource === 'customers' && (isFrontDesk || isTech);
  const canCreatePayment = resource === 'payments' && isFrontDesk;
  const canCreateIntake = resource === 'jobs' && isFrontDesk;

  const [items, setItems] = useState([]);
  const [jobsForPayment, setJobsForPayment] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [report, setReport] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedRepairId, setSelectedRepairId] = useState(null);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const reqs = [apiClient.get('/resources.php', { params: { resource: apiResource } })];
      if (isJobsView && isFrontDesk) {
        reqs.push(apiClient.get('/resources.php', { params: { resource: 'staff' } }));
      }
      if (resource === 'payments' && isFrontDesk) {
        reqs.push(apiClient.get('/resources.php', { params: { resource: 'jobs' } }));
      }

      const responses = await Promise.all(reqs);
      if (apiResource === 'reports') {
        setReport(responses[0].data);
      } else {
        setItems(responses[0].data.items || []);
      }

      if (isJobsView && isFrontDesk && responses[1]) {
        setTechnicians(
          (responses[1].data.items || []).filter((s) => String(s.roles || '').includes('technician'))
        );
      }
      if (resource === 'payments' && isFrontDesk && responses[1]) {
        setJobsForPayment(responses[1].data.items || []);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load records from the server.');
    } finally {
      setLoading(false);
    }
  }, [apiResource, isFrontDesk, isJobsView, resource]);

  useEffect(() => {
    const id = setTimeout(() => { load(); }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const markPaymentPaid = async (payment) => {
    setError('');
    setNotice('');
    try {
      const res = await apiClient.patch('/resources.php?resource=payments', {
        payment_id: payment.payment_id,
        payment_status: 'completed',
      });
      setNotice(
        res.data.receipt_number
          ? `Payment settled. Receipt ${res.data.receipt_number} issued.`
          : 'Payment marked as completed.'
      );
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update payment.');
    }
  };

  const quickRelease = async (e, job) => {
    e.stopPropagation();
    setError('');
    setNotice('');
    try {
      const res = await apiClient.post('/workflow.php?action=release', { repair_id: job.repair_id });
      setNotice(res.data.message || 'Device released.');
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not release device.');
    }
  };

  const visibleItems = useMemo(() => {
    let list = items;
    if (isJobsView && statusFilter !== 'all') {
      list = list.filter((item) => item.repair_status === statusFilter);
    }
    if (searchTerm) {
      list = list.filter((item) =>
        Object.values(item).some((val) => String(val ?? '').toLowerCase().includes(searchTerm))
      );
    }
    return list;
  }, [items, isJobsView, statusFilter, searchTerm]);

  return (
    <div className="management-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">
            {isOwner ? 'OWNER CONTROLS' : isManager ? 'BRANCH MANAGER' : isCashier ? 'COUNTER WORKSPACE' : isTech ? 'TECHNICIAN WORKSPACE' : 'CUSTOMER PORTAL'}
          </p>
          <h1>{title}</h1>
          <p className="page-subtitle">
            {subtitle}
            {searchTerm && ` · Filtering by “${searchTerm}”`}
          </p>
        </div>

        <div className="actions-row">
          {canCreateIntake && (
            <Link className="btn btn-primary" to="/intake">
              <Icon name="plus" size={17} /> {createLabel}
            </Link>
          )}
          {canCreateCustomer && (
            <button type="button" className="btn btn-primary" onClick={() => setShowAddCustomer(true)}>
              <Icon name="plus" size={17} /> {createLabel}
            </button>
          )}
          {canCreatePayment && (
            <button type="button" className="btn btn-primary" onClick={() => setShowAddPayment(true)}>
              <Icon name="plus" size={17} /> {createLabel}
            </button>
          )}
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      {isJobsView && (
        <div className="filter-pills">
          {STATUS_FILTERS.map((code) => (
            <button
              key={code}
              type="button"
              className={`filter-pill ${statusFilter === code ? 'active' : ''}`}
              onClick={() => setStatusFilter(code)}
            >
              {code === 'all' ? 'All Jobs' : formatStatus(code)}
            </button>
          ))}
        </div>
      )}

      {resource === 'reports' ? (
        <ReportView data={report} />
      ) : (
        <section className="card">
          {loading ? (
            <div className="empty-state">Loading records…</div>
          ) : visibleItems.length === 0 ? (
            <div className="empty-state">
              {searchTerm || statusFilter !== 'all'
                ? 'No matching records found for this filter.'
                : 'No records found yet.'}
            </div>
          ) : (
            <div className="table-wrap">
              {resource === 'customers' && (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Mobile</th>
                      <th>Address</th>
                      <th>Total Repairs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleItems.map((c) => (
                      <tr key={c.customer_id}>
                        <td className="cell-strong">{[c.first_name, c.middle_name, c.last_name].filter(Boolean).join(' ')}</td>
                        <td>{c.phone_number}</td>
                        <td>{c.address || '—'}</td>
                        <td>{c.repair_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {resource === 'devices' && (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Device</th>
                      <th>Type</th>
                      <th>Color</th>
                      <th>IMEI</th>
                      <th>Repairs</th>
                      <th>Last Service</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleItems.map((d) => (
                      <tr key={d.cellphone_id}>
                        <td className="cell-strong">{d.brand} {d.model}</td>
                        <td>{d.device_type}</td>
                        <td>{d.color}</td>
                        <td>{d.imei}</td>
                        <td>{d.repair_count}</td>
                        <td>{formatDate(d.last_repair_date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {resource === 'payments' && (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Receipt / Ref</th>
                      <th>Job #</th>
                      <th>Customer</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleItems.map((p) => (
                      <tr key={p.payment_id}>
                        <td className="cell-strong">{p.receipt_number || `PAY-${p.payment_id}`}</td>
                        <td>{p.job_number}</td>
                        <td>
                          {p.customer_name}
                          <span className="cell-sub">{p.device_name}</span>
                        </td>
                        <td className="cell-strong">{formatPeso(p.amount)}</td>
                        <td style={{ textTransform: 'capitalize' }}>{String(p.payment_method || '').replaceAll('_', ' ')}</td>
                        <td><StatusPill value={p.payment_status} /></td>
                        <td>{formatDate(p.payment_date)}</td>
                        <td>
                          <div className="actions-row">
                            {isFrontDesk && p.payment_status === 'pending' && (
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => markPaymentPaid(p)}>
                                Mark paid
                              </button>
                            )}
                            {p.payment_status === 'completed' && (
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReceiptPayment(p)}>
                                <Icon name="printer" size={14} /> Receipt
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {isJobsView && (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Job #</th>
                      <th>Customer</th>
                      <th>Device &amp; IMEI</th>
                      <th>Status</th>
                      <th>Balance</th>
                      <th>Technician</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleItems.map((job) => (
                      <tr
                        key={job.repair_id}
                        className="clickable"
                        onClick={() => setSelectedRepairId(job.repair_id)}
                      >
                        <td>
                          <span className="cell-strong">{job.job_number}</span>
                          {job.claim_stub_number && <span className="cell-sub">Stub {job.claim_stub_number}</span>}
                        </td>
                        <td>
                          <span className="cell-strong">{job.customer_name}</span>
                          <span className="cell-sub">{job.customer_phone}</span>
                        </td>
                        <td>
                          <span className="cell-strong">{job.device_name}</span>
                          <span className="cell-sub">{job.imei} · {job.shop_name}</span>
                        </td>
                        <td><StatusPill value={job.repair_status} /></td>
                        <td className="cell-strong">{formatPeso(job.customer_balance)}</td>
                        <td>{job.technician_name}</td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="actions-row">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setSelectedRepairId(job.repair_id)}
                            >
                              Open
                            </button>
                            {isFrontDesk && job.repair_status === 'ready' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={(e) => quickRelease(e, job)}
                              >
                                Release
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </section>
      )}

      {selectedRepairId && (
        <JobDetailModal
          repairId={selectedRepairId}
          technicians={technicians}
          userRoles={roles}
          onClose={() => setSelectedRepairId(null)}
          onUpdated={load}
        />
      )}

      {showAddCustomer && (
        <AddCustomerModal
          onClose={() => setShowAddCustomer(false)}
          onSaved={(msg) => {
            setNotice(msg);
            load();
          }}
        />
      )}

      {showAddPayment && (
        <RecordPaymentModal
          jobs={jobsForPayment}
          onClose={() => setShowAddPayment(false)}
          onSaved={(msg) => {
            setNotice(msg);
            load();
          }}
        />
      )}

      {receiptPayment && (
        <ReceiptModal payment={receiptPayment} onClose={() => setReceiptPayment(null)} />
      )}
    </div>
  );
}
