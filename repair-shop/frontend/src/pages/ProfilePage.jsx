import { useEffect, useState } from 'react';
import apiClient from '../api/client';
import './ProfilePage.css';

export default function ProfilePage() {
  const [form, setForm] = useState({ full_name: '', email: '', password: '' });
  const [profile, setProfile] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiClient
      .get('/resources.php', { params: { resource: 'profile' } })
      .then((response) => {
        const p = response.data.profile;
        setProfile(p);
        setForm({ full_name: p?.full_name || '', email: p?.email || '', password: '' });
      })
      .catch((err) => setError(err.response?.data?.error || 'Could not load your profile.'));
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await apiClient.patch('/resources.php?resource=profile', form);
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({ ...user, full_name: form.full_name, email: form.email }));
      setProfile((prev) => (prev ? { ...prev, full_name: form.full_name, email: form.email } : prev));
      setForm((prev) => ({ ...prev, password: '' }));
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">ACCOUNT SETTINGS</p>
          <h1>My profile</h1>
          <p className="page-subtitle">Update your contact details, password, and review your role access.</p>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card">
        <div className="profile-summary">
          <div className="profile-avatar">
            {(profile?.full_name || 'U').charAt(0).toUpperCase()}
          </div>
          <div>
            <h2>{profile?.full_name || 'Loading profile…'}</h2>
            <p className="profile-meta">
              @{profile?.username || '—'} ·{' '}
              <span style={{ textTransform: 'capitalize' }}>
                {String(profile?.roles || 'Member').replaceAll('_', ' ')}
              </span>{' '}
              · {profile?.shop_name || 'No specific branch'}
            </p>
          </div>
        </div>

        <form className="form-stack" onSubmit={submit}>
          <div className="field">
            <label htmlFor="prof-name">Full name</label>
            <input
              id="prof-name"
              className="input"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="prof-email">Email address</label>
            <input
              id="prof-email"
              type="email"
              className="input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Optional email address"
            />
          </div>

          <div className="field">
            <label htmlFor="prof-password">
              New password <small>Leave blank to keep your current password (min 8 characters)</small>
            </label>
            <input
              id="prof-password"
              type="password"
              minLength={8}
              className="input"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Optional new password"
            />
          </div>

          <div>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save profile changes'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
