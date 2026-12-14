import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import BrandLogo from '../components/BrandLogo';
import { Icon } from '../components/Icons';
import './Login.css';

export default function Register() {
  const [form, setForm] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    address: '',
    password: '',
    confirm_password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const handleRegister = async (event) => {
    event.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const response = await apiClient.post('/register.php', {
        first_name: form.first_name,
        middle_name: form.middle_name,
        last_name: form.last_name,
        email: form.email,
        phone_number: form.phone_number,
        address: form.address,
        password: form.password,
      });
      localStorage.setItem('user', JSON.stringify(response.data.user));
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <div className="auth-showcase-inner">
          <Link to="/" className="auth-brand-link">
            <BrandLogo size="lg" subtitle="CUSTOMER PORTAL" />
          </Link>

          <div className="auth-showcase-copy">
            <p className="eyebrow">CUSTOMER ACCOUNT</p>
            <h1>
              Track every repair
              <br />
              <em>in one place.</em>
            </h1>
            <p className="auth-showcase-desc">
              Create your Calibr customer account to submit repair requests online, view live
              repair milestones, review payment history, and manage all your devices.
            </p>
          </div>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <span className="auth-feature-icon"><Icon name="phone" size={18} /></span>
              <div>
                <strong>Auto-linked walk-in history</strong>
                <small>Using your intake mobile number automatically links past repairs</small>
              </div>
            </div>
            <div className="auth-feature-item">
              <span className="auth-feature-icon"><Icon name="inbox" size={18} /></span>
              <div>
                <strong>Online repair requests</strong>
                <small>Choose your preferred branch and describe your issue ahead of time</small>
              </div>
            </div>
            <div className="auth-feature-item">
              <span className="auth-feature-icon"><Icon name="check" size={18} /></span>
              <div>
                <strong>Real-time status &amp; notifications</strong>
                <small>See technician updates, quotations, and pickup readiness</small>
              </div>
            </div>
          </div>
        </div>

        <footer className="auth-showcase-footer">
          <span>CALIBR CUSTOMER PORTAL</span>
          <span>© {new Date().getFullYear()} Calibr</span>
        </footer>
      </section>

      <section className="auth-panel">
        <div className="auth-card auth-card-wide">
          <div className="auth-mobile-brand">
            <Link to="/"><BrandLogo size="md" /></Link>
          </div>

          <div className="auth-heading">
            <p className="eyebrow">GET STARTED</p>
            <h2>Create your account</h2>
            <p>Fill in your details below to register as a Calibr customer.</p>
          </div>

          {error && <div className="alert alert-error" role="alert">{error}</div>}

          <form onSubmit={handleRegister} className="auth-form">
            <div className="form-grid">
              <div className="field">
                <label htmlFor="first_name">First name</label>
                <input
                  id="first_name"
                  name="first_name"
                  className="input"
                  value={form.first_name}
                  onChange={update}
                  placeholder="e.g. Maria Clara"
                  autoComplete="given-name"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="middle_name">Middle name <small>optional</small></label>
                <input
                  id="middle_name"
                  name="middle_name"
                  className="input"
                  value={form.middle_name}
                  onChange={update}
                  placeholder="e.g. Reyes"
                  autoComplete="additional-name"
                />
              </div>

              <div className="field span-2">
                <label htmlFor="last_name">Last name</label>
                <input
                  id="last_name"
                  name="last_name"
                  className="input"
                  value={form.last_name}
                  onChange={update}
                  placeholder="e.g. Santos"
                  autoComplete="family-name"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={update}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="phone_number">Mobile number</label>
                <input
                  id="phone_number"
                  name="phone_number"
                  className="input"
                  value={form.phone_number}
                  onChange={update}
                  placeholder="09XXXXXXXXX"
                  autoComplete="tel"
                  required
                />
              </div>

              <div className="field span-2">
                <label htmlFor="address">Home address</label>
                <input
                  id="address"
                  name="address"
                  className="input"
                  value={form.address}
                  onChange={update}
                  placeholder="Street, Barangay, City"
                  autoComplete="street-address"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="reg_password">Password</label>
                <div className="input-icon-wrap">
                  <input
                    id="reg_password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={update}
                    placeholder="Minimum 8 characters"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="icon-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <Icon name="eye" size={18} />
                  </button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="confirm_password">Confirm password</label>
                <input
                  id="confirm_password"
                  name="confirm_password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  value={form.confirm_password}
                  onChange={update}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <button className="btn btn-primary auth-submit" type="submit" disabled={loading}>
              {loading ? 'Creating account…' : <>Create account <Icon name="arrow" size={18} /></>}
            </button>
          </form>

          <div className="auth-footer-links">
            <p>
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
            <p>
              Just checking a job? <Link to="/status">Track repair status</Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
