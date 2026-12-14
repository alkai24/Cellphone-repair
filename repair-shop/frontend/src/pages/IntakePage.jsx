import { useEffect, useState } from 'react';
import apiClient from '../api/client';
import { Icon } from '../components/Icons';
import { formatDate } from '../utils/status';
import './IntakePage.css';

const initialForm = {
  shop_id: '',
  mobile_number: '',
  first_name: '',
  middle_name: '',
  last_name: '',
  address: '',
  brand: '',
  device_type: 'Smartphone',
  device_model: '',
  imei: '',
  color: '',
  problem_description: '',
  damage_description: '',
  accessories: '',
  alternate_contact: '',
  estimated_pickup_date: '',
};

export default function IntakePage() {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const isOwner = user?.roles?.includes('owner');

  const [form, setForm] = useState({ ...initialForm, shop_id: user?.shop_id ? String(user.shop_id) : '' });
  const [branches, setBranches] = useState([]);
  const [lookupNotice, setLookupNotice] = useState('');
  const [stub, setStub] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOwner) {
      apiClient
        .get('/resources.php', { params: { resource: 'shops' } })
        .then((res) => setBranches(res.data.items || []))
        .catch(() => {});
    }
  }, [isOwner]);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const lookupCustomer = async () => {
    const phone = form.mobile_number.trim();
    if (!phone) return;
    setLookupNotice('');
    try {
      const res = await apiClient.get('/resources.php', {
        params: { resource: 'customers', phone },
      });
      if (res.data.customer) {
        const c = res.data.customer;
        setForm((prev) => ({
          ...prev,
          first_name: c.first_name || '',
          middle_name: c.middle_name || '',
          last_name: c.last_name || '',
          address: c.address || '',
        }));
        const displayName = [c.first_name, c.middle_name, c.last_name].filter(Boolean).join(' ');
        setLookupNotice(`Returning customer found: ${displayName}`);
      } else {
        setLookupNotice('No existing customer found with that number — fill in their name below.');
      }
    } catch {
      setLookupNotice('Could not look up customer right now.');
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setStub(null);
    try {
      const response = await apiClient.post('/workflow.php?action=intake', form);
      setStub(response.data.stub || {
        job_number: response.data.job_number,
        claim_stub_number: response.data.claim_stub_number,
      });
      setForm({ ...initialForm, shop_id: user?.shop_id ? String(user.shop_id) : '' });
      setLookupNotice('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save the intake record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="intake-page">
      <header className="page-header no-print">
        <div>
          <p className="eyebrow">COUNTER CHECK-IN</p>
          <h1>Receive a device</h1>
          <p className="page-subtitle">
            Look up returning customers, record the device condition, and print an official claim stub.
          </p>
        </div>
      </header>

      {error && <div className="alert alert-error no-print">{error}</div>}

      {stub && (
        <section className="card claim-stub-card printable-sheet">
          <div className="stub-header">
            <div>
              <p className="eyebrow">OFFICIAL CLAIM STUB</p>
              <h2>{stub.claim_stub_number}</h2>
              <p className="stub-sub">
                Job Order: <strong>{stub.job_number}</strong>
                {stub.branch_name ? ` · ${stub.branch_name}` : ''}
              </p>
            </div>
            <div className="actions-row no-print">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                <Icon name="printer" size={16} /> Print claim stub
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStub(null)}>
                Dismiss
              </button>
            </div>
          </div>

          <div className="stub-grid">
            <div><small>Customer</small><strong>{stub.customer_name}</strong></div>
            <div><small>Mobile Number</small><strong>{stub.mobile_number}</strong></div>
            <div><small>Device</small><strong>{stub.device_name} ({stub.color || 'N/A'})</strong></div>
            <div><small>IMEI</small><strong>{stub.imei}</strong></div>
            <div><small>Estimated Pickup</small><strong>{stub.pickup_date ? formatDate(stub.pickup_date) : 'To be confirmed'}</strong></div>
            <div><small>Received At</small><strong>{stub.received_at}</strong></div>
            <div className="span-2"><small>Reported Issue</small><strong>{stub.problem}</strong></div>
            {stub.damage && <div className="span-2"><small>Physical Condition</small><strong>{stub.damage}</strong></div>}
            {stub.accessories && <div className="span-2"><small>Accessories Left</small><strong>{stub.accessories}</strong></div>}
          </div>

          <p className="stub-footer">
            Track repair status anytime online using Job Order <strong>{stub.job_number}</strong> and mobile number{' '}
            <strong>{stub.mobile_number}</strong>. Present this stub when claiming your device.
          </p>
        </section>
      )}

      <form className="card intake-form no-print" onSubmit={submit}>
        <div className="intake-section-head">
          <span className="intake-step">01</span>
          <div>
            <h2>Customer details</h2>
            <p>Enter a mobile number and click Look up to auto-fill returning customers.</p>
          </div>
        </div>

        <div className="form-grid">
          {isOwner && branches.length > 0 && (
            <div className="field span-2">
              <label htmlFor="intake-shop">Receiving branch</label>
              <select
                id="intake-shop"
                name="shop_id"
                className="select"
                value={form.shop_id}
                onChange={update}
                required
              >
                <option value="">Choose branch</option>
                {branches.map((b) => (
                  <option key={b.shop_id} value={b.shop_id}>
                    {b.shop_name} — {b.city}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="field">
            <label htmlFor="intake-mobile">Mobile number</label>
            <div className="phone-lookup-row">
              <input
                id="intake-mobile"
                name="mobile_number"
                className="input"
                value={form.mobile_number}
                onChange={update}
                placeholder="09XXXXXXXXX"
                required
              />
              <button type="button" className="btn btn-secondary" onClick={lookupCustomer}>
                Look up
              </button>
            </div>
            {lookupNotice && <small className="lookup-note">{lookupNotice}</small>}
          </div>

          <div className="field">
            <label htmlFor="intake-alt">Alternate contact</label>
            <input
              id="intake-alt"
              name="alternate_contact"
              className="input"
              value={form.alternate_contact}
              onChange={update}
              placeholder="Optional backup name or number"
            />
          </div>

          <div className="field">
            <label htmlFor="intake-first">First name</label>
            <input
              id="intake-first"
              name="first_name"
              className="input"
              value={form.first_name}
              onChange={update}
              placeholder="Required for new customers"
            />
          </div>

          <div className="field">
            <label htmlFor="intake-middle">Middle name <small>optional</small></label>
            <input
              id="intake-middle"
              name="middle_name"
              className="input"
              value={form.middle_name}
              onChange={update}
              placeholder="Optional"
            />
          </div>

          <div className="field">
            <label htmlFor="intake-last">Last name</label>
            <input
              id="intake-last"
              name="last_name"
              className="input"
              value={form.last_name}
              onChange={update}
              placeholder="Required for new customers"
            />
          </div>

          <div className="field">
            <label htmlFor="intake-address">Address</label>
            <input
              id="intake-address"
              name="address"
              className="input"
              value={form.address}
              onChange={update}
              placeholder="Optional customer address"
            />
          </div>
        </div>

        <div className="intake-section-head">
          <span className="intake-step">02</span>
          <div>
            <h2>Device &amp; issue</h2>
            <p>Record the exact brand, model, IMEI, and physical condition as received.</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="intake-brand">Brand</label>
            <input
              id="intake-brand"
              name="brand"
              className="input"
              value={form.brand}
              onChange={update}
              placeholder="e.g. Apple, Samsung, Xiaomi"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="intake-model">Device model</label>
            <input
              id="intake-model"
              name="device_model"
              className="input"
              value={form.device_model}
              onChange={update}
              placeholder="e.g. iPhone 13, Galaxy S22"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="intake-type">Device type</label>
            <select id="intake-type" name="device_type" className="select" value={form.device_type} onChange={update}>
              <option value="Smartphone">Smartphone</option>
              <option value="Tablet">Tablet</option>
              <option value="Laptop">Laptop</option>
              <option value="Smartwatch">Smartwatch</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="intake-color">Color</label>
            <input
              id="intake-color"
              name="color"
              className="input"
              value={form.color}
              onChange={update}
              placeholder="e.g. Midnight Black"
            />
          </div>

          <div className="field span-2">
            <label htmlFor="intake-imei">IMEI / Serial number</label>
            <input
              id="intake-imei"
              name="imei"
              className="input"
              value={form.imei}
              onChange={update}
              placeholder="15-digit IMEI or serial number"
              required
            />
          </div>

          <div className="field span-2">
            <label htmlFor="intake-problem">Problem description</label>
            <textarea
              id="intake-problem"
              name="problem_description"
              className="textarea"
              value={form.problem_description}
              onChange={update}
              placeholder="Describe the customer's reported issue…"
              required
            />
          </div>

          <div className="field span-2">
            <label htmlFor="intake-damage">Pre-existing physical condition</label>
            <textarea
              id="intake-damage"
              name="damage_description"
              className="textarea"
              value={form.damage_description}
              onChange={update}
              placeholder="Cracks, scratches, dents, liquid indicators, missing screws…"
            />
          </div>
        </div>

        <div className="intake-section-head">
          <span className="intake-step">03</span>
          <div>
            <h2>Handoff &amp; claim stub details</h2>
            <p>Printed directly on the customer&apos;s claim stub.</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="intake-accessories">Accessories left with device</label>
            <input
              id="intake-accessories"
              name="accessories"
              className="input"
              value={form.accessories}
              onChange={update}
              placeholder="Case, SIM tray, charger, cable…"
            />
          </div>

          <div className="field">
            <label htmlFor="intake-pickup">Estimated pickup date</label>
            <input
              id="intake-pickup"
              type="date"
              name="estimated_pickup_date"
              className="input"
              value={form.estimated_pickup_date}
              onChange={update}
            />
          </div>
        </div>

        <div className="intake-submit-row">
          <button className="btn btn-primary" type="submit" disabled={saving}>
            <Icon name="check" size={18} />
            {saving ? 'Saving intake…' : 'Save intake & generate claim stub'}
          </button>
        </div>
      </form>
    </div>
  );
}
