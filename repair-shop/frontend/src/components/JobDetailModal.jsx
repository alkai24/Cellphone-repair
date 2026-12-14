import { useCallback, useEffect, useState } from 'react';
import apiClient from '../api/client';
import { Icon } from './Icons';
import StatusPill from './StatusPill';
import { formatDate, formatDateTime, formatPeso, formatStatus } from '../utils/status';
import './JobDetailModal.css';

export default function JobDetailModal({ repairId, technicians = [], userRoles = [], onClose, onUpdated }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activePanel, setActivePanel] = useState('');
  const [saving, setSaving] = useState(false);

  // Action form states
  const [diagnosis, setDiagnosis] = useState('');
  const [quoteAmount, setQuoteAmount] = useState('');
  const [diagFee, setDiagFee] = useState('0');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [decision, setDecision] = useState('approved');
  const [decisionMobile, setDecisionMobile] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('cash');
  const [payStatus, setPayStatus] = useState('completed');
  const [messageText, setMessageText] = useState('');
  const [statusNote, setStatusNote] = useState('');

  const isOwner = userRoles.includes('owner');
  const isManager = userRoles.includes('branch_manager');
  const isCashier = userRoles.includes('cashier') || userRoles.includes('receptionist');
  const isTech = userRoles.includes('technician');
  const isFrontDesk = isOwner || isManager || isCashier;
  const canWorkTech = isTech || isOwner || isManager;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/resources.php', {
        params: { resource: 'job_detail', repair_id: repairId },
      });
      setDetail(res.data);
      setDiagnosis(res.data.job.diagnosis || '');
      setDecisionMobile(res.data.job.customer_phone || '');
      setPayAmount(res.data.job.customer_balance > 0 ? String(res.data.job.customer_balance) : '');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load repair job details.');
    } finally {
      setLoading(false);
    }
  }, [repairId]);

  useEffect(() => {
    const id = setTimeout(() => { load(); }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const runAction = async (fn, successMsg) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await fn();
      setNotice(res?.data?.message || successMsg);
      setActivePanel('');
      await load();
      if (onUpdated) onUpdated();
    } catch (err) {
      setError(err.response?.data?.error || 'Action failed.');
    } finally {
      setSaving(false);
    }
  };

  const job = detail?.job;

  const nextStatusButtons = (() => {
    if (!job || !canWorkTech) return [];
    const s = job.repair_status;
    if (s === 'waiting_parts') return [['repairing', 'Start Repair']];
    if (s === 'repairing') return [['testing', 'Move to Testing']];
    if (s === 'testing') return [['ready', 'Mark Ready for Pickup']];
    return [];
  })();

  const branchTechs = technicians.filter(
    (t) => !job || !t.shop_id || String(t.shop_id) === String(job.shop_id)
  );

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal-card modal-wide printable-sheet" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">
              REPAIR JOB DETAIL {job?.claim_stub_number ? `· STUB ${job.claim_stub_number}` : ''}
            </p>
            <h2>{job ? `${job.job_number} — ${job.device_name}` : 'Loading repair job…'}</h2>
          </div>
          <div className="actions-row no-print">
            {job && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
                <Icon name="printer" size={15} /> Print sheet
              </button>
            )}
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
              ×
            </button>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {notice && <div className="alert alert-success">{notice}</div>}

        {loading || !job ? (
          <div className="empty-state">Loading full repair record…</div>
        ) : (
          <div className="job-detail-body">
            {/* Top Meta Grid */}
            <div className="detail-meta-grid">
              <div className="detail-box">
                <small>Status</small>
                <div className="detail-status-wrap"><StatusPill value={job.repair_status} /></div>
              </div>
              <div className="detail-box">
                <small>Customer</small>
                <strong>{job.customer_name}</strong>
                <span>{job.customer_phone}</span>
              </div>
              <div className="detail-box">
                <small>Device &amp; IMEI</small>
                <strong>{job.device_name} ({job.color || 'N/A'})</strong>
                <span>IMEI: {job.imei}</span>
              </div>
              <div className="detail-box">
                <small>Branch &amp; Pickup</small>
                <strong>{job.shop_name}</strong>
                <span>Pickup: {job.pickup_date ? formatDate(job.pickup_date) : 'TBD'}</span>
              </div>
              <div className="detail-box">
                <small>Quotation / Fee</small>
                <strong>{formatPeso(job.quotation_amount)}</strong>
                <span>Diag. fee: {formatPeso(job.diagnostic_fee)}</span>
              </div>
              <div className="detail-box">
                <small>Balance Due</small>
                <strong className={Number(job.customer_balance) > 0 ? 'text-amber' : 'text-green'}>
                  {formatPeso(job.customer_balance)}
                </strong>
                <span>
                  {job.warranty_expires_at ? `Warranty until ${formatDate(job.warranty_expires_at)}` : `${job.warranty_days || 30}-day warranty`}
                </span>
              </div>
            </div>

            {/* Problem & Diagnosis */}
            <div className="detail-notes-row">
              <div className="detail-block">
                <h3>Reported issue &amp; condition</h3>
                <p>{job.problem_description}</p>
                {job.damage_description && <p className="detail-sub"><strong>Physical condition:</strong> {job.damage_description}</p>}
                {job.accessories && <p className="detail-sub"><strong>Accessories:</strong> {job.accessories}</p>}
              </div>
              <div className="detail-block">
                <h3>Technician diagnosis</h3>
                <p>{job.diagnosis || 'No diagnosis recorded yet.'}</p>
                <p className="detail-sub"><strong>Assigned technician:</strong> {job.technician_name}</p>
              </div>
            </div>

            {/* Staff Workflow Action Bar */}
            {(isFrontDesk || isTech) && (
              <div className="detail-actions-panel no-print">
                <div className="detail-actions-top">
                  {isFrontDesk && (
                    <div className="assign-inline">
                      <label htmlFor="assign-tech-select">Assign Technician:</label>
                      <select
                        id="assign-tech-select"
                        className="select select-compact"
                        value={job.technician_id || ''}
                        disabled={saving}
                        onChange={(e) =>
                          runAction(
                            () =>
                              apiClient.patch('/resources.php?resource=jobs', {
                                repair_id: job.repair_id,
                                technician_id: e.target.value || null,
                              }),
                            'Technician updated'
                          )
                        }
                      >
                        <option value="">Unassigned</option>
                        {branchTechs.map((tech) => (
                          <option key={tech.user_id} value={tech.user_id}>
                            {tech.full_name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="actions-row">
                    {canWorkTech && (!job.diagnosis || ['received', 'diagnosing'].includes(job.repair_status)) && !['released', 'cancelled', 'unrepairable'].includes(job.repair_status) && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActivePanel(activePanel === 'diagnosis' ? '' : 'diagnosis')}>
                        Record diagnosis
                      </button>
                    )}

                    {(canWorkTech || isFrontDesk) && !['released', 'cancelled', 'unrepairable'].includes(job.repair_status) && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActivePanel(activePanel === 'quote' ? '' : 'quote')}>
                        Create quotation
                      </button>
                    )}

                    {isFrontDesk && job.repair_status === 'waiting_approval' && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => setActivePanel(activePanel === 'decision' ? '' : 'decision')}>
                        Record approval
                      </button>
                    )}

                    {nextStatusButtons.map(([nextCode, label]) => (
                      <button
                        key={nextCode}
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={saving}
                        onClick={() =>
                          runAction(
                            () =>
                              apiClient.patch('/workflow.php?action=status', {
                                repair_id: job.repair_id,
                                status: nextCode,
                                note: statusNote,
                              }),
                            `Status updated to ${formatStatus(nextCode)}`
                          )
                        }
                      >
                        {label}
                      </button>
                    ))}

                    {isFrontDesk && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActivePanel(activePanel === 'payment' ? '' : 'payment')}>
                        Collect / set payment
                      </button>
                    )}

                    {isFrontDesk && job.repair_status === 'ready' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={saving}
                        onClick={() =>
                          runAction(
                            () => apiClient.post('/workflow.php?action=release', { repair_id: job.repair_id }),
                            'Device released and warranty activated'
                          )
                        }
                      >
                        Release device
                      </button>
                    )}

                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActivePanel(activePanel === 'message' ? '' : 'message')}>
                      Message customer
                    </button>

                    {canWorkTech && !['released', 'cancelled', 'unrepairable'].includes(job.repair_status) && (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setActivePanel(activePanel === 'cancel' ? '' : 'cancel')}>
                        Cancel / Unrepairable
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Sub-Forms */}
                {activePanel === 'diagnosis' && (
                  <form
                    className="inline-workflow-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      runAction(
                        () => apiClient.post('/workflow.php?action=diagnosis', { repair_id: job.repair_id, diagnosis }),
                        'Diagnosis saved'
                      );
                    }}
                  >
                    <div className="field">
                      <label>Technician Diagnosis</label>
                      <textarea className="textarea" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="Describe root cause, parts needed, and repair plan…" required />
                    </div>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>Save diagnosis</button>
                  </form>
                )}

                {activePanel === 'quote' && (
                  <form
                    className="inline-workflow-form form-grid"
                    onSubmit={(e) => {
                      e.preventDefault();
                      runAction(
                        () =>
                          apiClient.post('/workflow.php?action=quote', {
                            repair_id: job.repair_id,
                            amount: Number(quoteAmount),
                            diagnostic_fee: Number(diagFee || 0),
                            quote_notes: quoteNotes,
                          }),
                        'Quotation created'
                      );
                    }}
                  >
                    <div className="field">
                      <label>Repair quotation (₱)</label>
                      <input type="number" min="0" step="0.01" className="input" value={quoteAmount} onChange={(e) => setQuoteAmount(e.target.value)} required />
                    </div>
                    <div className="field">
                      <label>Diagnostic fee (₱)</label>
                      <input type="number" min="0" step="0.01" className="input" value={diagFee} onChange={(e) => setDiagFee(e.target.value)} />
                    </div>
                    <div className="field span-2">
                      <label>Quotation breakdown / notes</label>
                      <textarea className="textarea" value={quoteNotes} onChange={(e) => setQuoteNotes(e.target.value)} placeholder="Parts cost, labor, turnaround time…" />
                    </div>
                    <div className="span-2">
                      <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>Send quotation for approval</button>
                    </div>
                  </form>
                )}

                {activePanel === 'decision' && (
                  <form
                    className="inline-workflow-form form-grid"
                    onSubmit={(e) => {
                      e.preventDefault();
                      runAction(
                        () =>
                          apiClient.post('/workflow.php?action=quote_decision', {
                            repair_id: job.repair_id,
                            decision,
                            mobile_number: decisionMobile,
                          }),
                        'Customer decision recorded'
                      );
                    }}
                  >
                    <div className="field">
                      <label>Customer decision</label>
                      <select className="select" value={decision} onChange={(e) => setDecision(e.target.value)}>
                        <option value="approved">Approved — proceed with repair</option>
                        <option value="declined">Declined — cancel repair (charge diag. fee only)</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Verify customer mobile number</label>
                      <input className="input" value={decisionMobile} onChange={(e) => setDecisionMobile(e.target.value)} required />
                    </div>
                    <div className="span-2">
                      <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>Confirm decision</button>
                    </div>
                  </form>
                )}

                {activePanel === 'payment' && (
                  <form
                    className="inline-workflow-form form-grid"
                    onSubmit={(e) => {
                      e.preventDefault();
                      runAction(
                        () =>
                          apiClient.post('/resources.php', {
                            resource: 'payments',
                            repair_id: job.repair_id,
                            amount: Number(payAmount),
                            payment_method: payMethod,
                            payment_status: payStatus,
                          }),
                        'Payment saved'
                      );
                    }}
                  >
                    <div className="field">
                      <label>Amount (₱)</label>
                      <input type="number" min="0.01" step="0.01" className="input" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required />
                    </div>
                    <div className="field">
                      <label>Method</label>
                      <select className="select" value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                        <option value="cash">Cash</option>
                        <option value="online">GCash / Maya / Online</option>
                        <option value="credit_card">Credit / Debit Card</option>
                        <option value="bank_transfer">Bank Transfer</option>
                      </select>
                    </div>
                    <div className="field span-2">
                      <label>Payment type</label>
                      <select className="select" value={payStatus} onChange={(e) => setPayStatus(e.target.value)}>
                        <option value="completed">Paid now — deduct balance &amp; issue receipt</option>
                        <option value="pending">Pending — send payment instruction to customer</option>
                      </select>
                    </div>
                    <div className="span-2">
                      <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>Save payment</button>
                    </div>
                  </form>
                )}

                {activePanel === 'message' && (
                  <form
                    className="inline-workflow-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      runAction(
                        () =>
                          apiClient.post('/workflow.php?action=message', {
                            repair_id: job.repair_id,
                            message: messageText,
                            notification_type: job.repair_status === 'ready' ? 'ready' : 'message',
                          }),
                        'Customer notification sent'
                      ).then(() => setMessageText(''));
                    }}
                  >
                    <div className="field">
                      <label>Customer update / notification</label>
                      <textarea className="textarea" value={messageText} onChange={(e) => setMessageText(e.target.value)} placeholder="Your device is ready for pickup at our branch counter." required />
                    </div>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>Send message</button>
                  </form>
                )}

                {activePanel === 'cancel' && (
                  <div className="inline-workflow-form">
                    <div className="field">
                      <label>Reason / note</label>
                      <input className="input" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} placeholder="e.g. Liquid damage beyond board repair" />
                    </div>
                    <div className="actions-row">
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={saving}
                        onClick={() =>
                          runAction(
                            () => apiClient.patch('/workflow.php?action=status', { repair_id: job.repair_id, status: 'unrepairable', note: statusNote }),
                            'Marked as unrepairable'
                          )
                        }
                      >
                        Mark Unrepairable
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={saving}
                        onClick={() =>
                          runAction(
                            () => apiClient.patch('/workflow.php?action=status', { repair_id: job.repair_id, status: 'cancelled', note: statusNote }),
                            'Repair job cancelled'
                          )
                        }
                      >
                        Cancel Job
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Sub-tables: Payments, Parts, History, Notes */}
            <div className="detail-sections-grid">
              <div className="detail-block">
                <h3>Payments &amp; receipts ({detail.payments.length})</h3>
                {detail.payments.length === 0 ? (
                  <p className="detail-muted">No payments recorded yet.</p>
                ) : (
                  <ul className="detail-list">
                    {detail.payments.map((p) => (
                      <li key={p.payment_id}>
                        <div>
                          <strong>{formatPeso(p.amount)}</strong> · {p.payment_method.replaceAll('_', ' ')}
                          {p.receipt_number && <span className="receipt-tag">{p.receipt_number}</span>}
                          <small>{formatDateTime(p.payment_date)}</small>
                        </div>
                        <StatusPill value={p.payment_status} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="detail-block">
                <h3>Parts used ({detail.parts.length})</h3>
                {detail.parts.length === 0 ? (
                  <p className="detail-muted">No spare parts deducted for this job.</p>
                ) : (
                  <ul className="detail-list">
                    {detail.parts.map((pt) => (
                      <li key={pt.part_id}>
                        <div>
                          <strong>{pt.part_name}</strong>
                          <small>Qty {pt.quantity_used} × {formatPeso(pt.unit_price_at_use)}</small>
                        </div>
                        <strong>{formatPeso(pt.quantity_used * pt.unit_price_at_use)}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="detail-block">
                <h3>Status history ({detail.history.length})</h3>
                {detail.history.length === 0 ? (
                  <p className="detail-muted">No status transitions logged yet.</p>
                ) : (
                  <ul className="detail-list">
                    {detail.history.map((h) => (
                      <li key={h.history_id}>
                        <div>
                          <strong>{formatStatus(h.new_status)}</strong>
                          {h.note && <p className="detail-sub">{h.note}</p>}
                          <small>{h.changed_by_name} · {formatDateTime(h.changed_at)}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="detail-block">
                <h3>Customer messages ({detail.notes.length})</h3>
                {detail.notes.length === 0 ? (
                  <p className="detail-muted">No messages sent yet.</p>
                ) : (
                  <ul className="detail-list">
                    {detail.notes.map((n) => (
                      <li key={n.note_id}>
                        <div>
                          <strong>{n.author}</strong>
                          <p className="detail-sub">{n.note_text}</p>
                          <small>{formatDateTime(n.created_at)}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
