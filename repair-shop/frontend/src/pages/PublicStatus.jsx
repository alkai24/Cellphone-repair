import { useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/client';
import BrandLogo from '../components/BrandLogo';
import { Icon } from '../components/Icons';
import StatusPill from '../components/StatusPill';
import { formatDate, formatDateTime, formatPeso, formatStatus } from '../utils/status';
import './PublicStatus.css';

export default function PublicStatus() {
  const [jobNumber, setJobNumber] = useState('');
  const [mobile, setMobile] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const response = await apiClient.get('/workflow.php', {
        params: {
          action: 'public_status',
          job_number: jobNumber.trim(),
          mobile_number: mobile.trim(),
        },
      });
      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'We could not find that repair. Check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="public-status-page">
      <nav className="status-nav">
        <Link to="/"><BrandLogo size="md" /></Link>
        <div className="status-nav-actions">
          <Link to="/register" className="btn btn-secondary btn-sm">Create account</Link>
          <Link to="/login" className="btn btn-primary btn-sm">Sign in</Link>
        </div>
      </nav>

      <section className="status-container">
        <div className="card status-card">
          <p className="eyebrow">LIVE REPAIR TRACKER</p>
          <h1>Track your repair</h1>
          <p className="status-lead">
            Enter the job order number from your claim stub and the mobile number recorded at check-in.
          </p>

          <form className="form-grid status-form" onSubmit={submit}>
            <div className="field">
              <label htmlFor="job_number">Job order number</label>
              <input
                id="job_number"
                className="input"
                value={jobNumber}
                onChange={(e) => setJobNumber(e.target.value)}
                placeholder="e.g. RJ-2026-0001"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="mobile_number">Mobile number</label>
              <input
                id="mobile_number"
                className="input"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="e.g. 09998887777"
                required
              />
            </div>

            <div className="span-2">
              <button className="btn btn-primary" type="submit" disabled={loading}>
                <Icon name="search" size={17} />
                {loading ? 'Checking…' : 'Check repair status'}
              </button>
            </div>
          </form>

          {error && <div className="alert alert-error status-alert">{error}</div>}

          {result && (
            <div className="status-result">
              <div className="status-result-header">
                <div>
                  <span className="status-job-code">
                    {result.job_number}
                    {result.claim_stub_number ? ` · Stub ${result.claim_stub_number}` : ''}
                  </span>
                  <h2>{result.device_name || 'Your Device'}</h2>
                </div>
                <StatusPill value={result.status} />
              </div>

              <div className="status-details-grid">
                <div>
                  <small>Branch</small>
                  <strong>{result.branch}</strong>
                </div>
                <div>
                  <small>Estimated pickup</small>
                  <strong>{result.pickup_date ? formatDate(result.pickup_date) : 'To be confirmed'}</strong>
                </div>
                <div>
                  <small>Quotation</small>
                  <strong>{formatPeso(result.quotation_amount)}</strong>
                </div>
                <div>
                  <small>Remaining balance</small>
                  <strong>{formatPeso(result.balance)}</strong>
                </div>
                {result.warranty_expires_at && (
                  <div>
                    <small>Warranty valid until</small>
                    <strong>{formatDate(result.warranty_expires_at)}</strong>
                  </div>
                )}
                {result.branch_contact && (
                  <div>
                    <small>Branch contact</small>
                    <strong>{result.branch_contact}</strong>
                  </div>
                )}
              </div>

              {result.history && result.history.length > 0 && (
                <div className="status-timeline">
                  <h3>Progress timeline</h3>
                  <ul>
                    {result.history.map((item, idx) => (
                      <li key={`${item.changed_at}-${idx}`}>
                        <span className="timeline-dot" />
                        <div>
                          <strong>{formatStatus(item.new_status)}</strong>
                          {item.note && <p>{item.note}</p>}
                          <small>{formatDateTime(item.changed_at)}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
