import React, { useState } from 'react';
import { useAuth, ROLES } from '../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';

// Simple role switcher for fake login
const roles = [
  { label: 'Owner A', userInfo: { role: ROLES.OWNER, ownerId: 'ownerA' } },
  { label: 'Owner B', userInfo: { role: ROLES.OWNER, ownerId: 'ownerB' } },
  { label: 'Receptionist (Shop A1)', userInfo: { role: ROLES.RECEPTIONIST, shopId: 'shopA1' } },
  { label: 'Technician (Shop A1)', userInfo: { role: ROLES.TECHNICIAN, shopId: 'shopA1' } },
  { label: 'Customer (Alice)', userInfo: { role: ROLES.CUSTOMER, customerId: 'cust1' } },
];

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [selected, setSelected] = useState('');

  const handleLogin = () => {
    const roleObj = roles.find((r) => r.label === selected);
    if (roleObj) {
      login(roleObj.userInfo);
      navigate('/');
    }
  };

  return (
    <section className="login-page">
      <div className="login-card">
        <h1>RepairShop</h1>
        <p className="subtitle">Select a role to enter the demo</p>
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="select"
        >
          <option value="" disabled>Select role</option>
          {roles.map((r) => (
            <option key={r.label} value={r.label}>
              {r.label}
            </option>
          ))}
        </select>
        <button
          onClick={handleLogin}
          disabled={!selected}
          className="btn btn-primary"
        >
          Login
        </button>
      </div>
    </section>
  );
};

export default LoginPage;
