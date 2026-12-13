import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import BrandLogo from '../components/BrandLogo';
import { Icon } from '../components/Icons';
import './Login.css';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showResetHelp, setShowResetHelp] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await apiClient.post('/login.php', { username, password });
      localStorage.setItem('user', JSON.stringify(response.data.user));
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to connect to the repair shop server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <div className="auth-showcase-inner">
          <Link to="/" className="auth-brand-link">
            <BrandLogo size="lg" subtitle="REPAIR OPERATIONS" />
          </Link>

          <div className="auth-showcase-copy">
            <p className="eyebrow">SMART REPAIR MANAGEMENT</p>
            <h1>
              Keep every repair
              <br />
              <em>moving forward.</em>
            </h1>
            <p className="auth-showcase-desc">
              One unified command center for device intake, technician diagnosis, customer approvals,
              parts inventory, payments, and warranty service across all branches.
            </p>
          </div>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <span className="auth-feature-icon"><Icon name="chart" size={18} /></span>
              <div>
                <strong>Full lifecycle visibility</strong>
                <small>Track every device from check-in to warranty release</small>
              </div>
            </div>
            <div className="auth-feature-item">
              <span className="auth-feature-icon"><Icon name="wrench" size={18} /></span>
              <div>
                <strong>Clear team handoffs</strong>
                <small>Cashiers, managers, and technicians stay completely aligned</small>
              </div>
            </div>
            <div className="auth-feature-item">
              <span className="auth-feature-icon"><Icon name="shield" size={18} /></span>
              <div>
                <strong>Branch-isolated security</strong>
                <small>Role-based permissions with verified receipts &amp; claim stubs</small>
              </div>
            </div>
          </div>
        </div>

        <footer className="auth-showcase-footer">
          <span>REPAIRFLOW SYSTEM</span>
          <span>© {new Date().getFullYear()} RepairFlow</span>
        </footer>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <Link to="/"><BrandLogo size="md" /></Link>
          </div>

          <div className="auth-heading">
            <p className="eyebrow">WELCOME BACK</p>
            <h2>Sign in to your account</h2>
            <p>Enter your username or email to access your RepairFlow workspace.</p>
          </div>

          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {showResetHelp && (
            <div className="alert alert-info">
              <strong>Need a password reset?</strong> Staff accounts can be reset by the shop owner under{' '}
              <em>Staff Accounts</em>. Customers can visit any branch with their registered mobile number for assistance.
            </div>
          )}

          <form onSubmit={handleLogin} className="auth-form">
            <div className="field">
              <label htmlFor="username">Username or Email</label>
              <div className="input-icon-wrap">
                <Icon name="user" size={18} />
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username or email"
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="field">
              <div className="label-between">
                <label htmlFor="password">Password</label>
                <button
                  type="button"
                  className="link-inline"
                  onClick={() => setShowResetHelp((prev) => !prev)}
                >
                  Forgot password?
                </button>
              </div>
              <div className="input-icon-wrap">
                <Icon name="lock" size={18} />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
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

            <button className="btn btn-primary auth-submit" type="submit" disabled={loading}>
              {loading ? 'Signing in…' : <>Sign in <Icon name="arrow" size={18} /></>}
            </button>
          </form>

          <div className="auth-footer-links">
            <p>
              New customer? <Link to="/register">Create a free account</Link>
            </p>
            <p>
              Walk-in customer? <Link to="/status">Track repair without an account</Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
