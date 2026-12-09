import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import './Register.css';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', password: '', phone_number: '', address: '' });
  const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const submit = async (event) => { event.preventDefault(); setError(''); setLoading(true); try { const response = await apiClient.post('/register.php', form); localStorage.setItem('user', JSON.stringify(response.data.user)); navigate('/dashboard'); } catch (err) { setError(err.response?.data?.error || 'Could not create your account.'); } finally { setLoading(false); } };
  return <main className="register-page"><section className="register-card"><Link className="register-brand" to="/">Repair<span>Flow</span></Link><div className="register-heading"><p className="register-eyebrow">CUSTOMER REGISTRATION</p><h1>Create your account</h1><p>Register to track your repairs, devices, and payments.</p></div>{error && <div className="register-error">{error}</div>}<form onSubmit={submit} className="register-form"><label>Full name<input name="full_name" value={form.full_name} onChange={update} placeholder="Juan Dela Cruz" required /></label><label>Email address<input name="email" type="email" value={form.email} onChange={update} placeholder="juan@example.com" required /></label><label>Password<input name="password" type="password" value={form.password} onChange={update} placeholder="At least 8 characters" minLength="8" required /></label><label>Phone number<input name="phone_number" value={form.phone_number} onChange={update} placeholder="09XXXXXXXXX" required /></label><label>Address<input name="address" value={form.address} onChange={update} placeholder="Your address" required /></label><button className="register-button" disabled={loading}>{loading ? 'Creating account…' : 'Create customer account'}</button></form><p className="register-login">Already have an account? <Link to="/">Sign in</Link></p><p className="register-note">Technician and owner accounts are created by the shop owner for security.</p></section></main>;
}
