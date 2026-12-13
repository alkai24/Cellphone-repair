import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import './Login.css';

function BrandMark() {
  return <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>;
}

function Icon({ name }) {
  const icons = {
    user: <><circle cx="12" cy="8" r="3.2" /><path d="M5.5 19c.7-3 2.8-4.5 6.5-4.5s5.8 1.5 6.5 4.5" /></>,
    lock: <><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    eye: <><path d="M2.5 12s3.2-5 9.5-5 9.5 5 9.5 5-3.2 5-9.5 5-9.5-5-9.5-5Z" /><circle cx="12" cy="12" r="2.2" /></>,
    arrow: <><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></>,
    shield: <><path d="M12 3 19 6v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></>,
    chart: <><path d="M4 19V5" /><path d="M4 19h16" /><path d="m7 15 3-4 3 2 4-6" /></>,
    wrench: <><path d="M14.5 6.5a4.5 4.5 0 0 0-5.8 5.8L4 17a2.1 2.1 0 1 0 3 3l4.7-4.7a4.5 4.5 0 0 0 5.8-5.8l-2.8 2.1-2.5-2.5 2.3-2.6Z" /></>,
  };
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}

export default function Login() {
  const [username, setUsername] = useState('owner');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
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
    <main className="login-page">
      <section className="login-showcase">
        <div className="showcase-orb showcase-orb-one" /><div className="showcase-orb showcase-orb-two" />
        <div className="showcase-content">
          <div className="brand brand-light"><BrandMark /><span>Repair<span>Flow</span></span></div>
          <div className="showcase-copy">
            <p className="eyebrow"><span className="eyebrow-dot" /> SMART REPAIR MANAGEMENT</p>
            <h1>Keep every repair<br /><em>moving forward.</em></h1>
            <p className="showcase-description">A simple command center for your technicians, customers, and growing repair business.</p>
          </div>
          <div className="feature-list">
            <div className="feature-item"><span className="feature-icon"><Icon name="chart" /></span><span><strong>See the bigger picture</strong><small>Track every job in real time</small></span></div>
            <div className="feature-item"><span className="feature-icon"><Icon name="wrench" /></span><span><strong>Work without the guesswork</strong><small>Keep teams aligned from intake to release</small></span></div>
            <div className="feature-item"><span className="feature-icon"><Icon name="shield" /></span><span><strong>Built for your business</strong><small>Secure data for every branch</small></span></div>
          </div>
        </div>
        <div className="showcase-footer"><span>REPAIR SHOP MANAGEMENT</span><span>© {new Date().getFullYear()} RepairFlow</span></div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="brand brand-dark"><BrandMark /><span>Repair<span>Flow</span></span></div>
          <div className="login-heading"><p className="eyebrow">WELCOME BACK</p><h2>Sign in to your workspace</h2><p>Enter your account details to continue managing your repairs.</p></div>
          {error && <div className="login-error" role="alert">{error}</div>}
          <form onSubmit={handleLogin} className="login-form">
            <label htmlFor="username">Username</label>
            <div className="input-wrap"><Icon name="user" /><input id="username" type="text" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Enter your username" autoComplete="username" required /></div>
            <div className="label-row"><label htmlFor="password">Password</label><button type="button" className="text-button">Forgot password?</button></div>
            <div className="input-wrap"><Icon name="lock" /><input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" required /><button type="button" className="icon-button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}><Icon name="eye" /></button></div>
            <button className="login-button" type="submit" disabled={loading}>{loading ? 'Signing in…' : <>Sign in <Icon name="arrow" /></>}</button>
          </form>
          <div className="secure-note"><Icon name="shield" /> Your session is protected with secure authentication.</div>
          <p className="login-help">Customers do not need an account. <Link to="/status">Check repair status</Link> using your job number and mobile number.</p>
        </div>
      </section>
    </main>
  );
}
