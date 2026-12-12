import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'customer',
    companyName: '',
    warehouseCity: ''
  });
  const [error, setError] = useState('');

  const emailInvalid = form.email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
  const passInvalid = form.password.length > 0 && form.password.length < 6;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (emailInvalid || passInvalid || form.name.trim().length < 2) {
      setError('Please complete all required fields accurately.');
      return;
    }
    try {
      const user = await register(form);
      navigate(user.role === 'vendor' ? '/vendor' : '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  }

  return (
    <section className="auth-card">
      <h1>Create TechCart Account</h1>
      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="reg-name">Full Name</label>
        <input
          id="reg-name"
          type="text"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />

        <label htmlFor="reg-email">Email</label>
        <input
          id="reg-email"
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        {emailInvalid && <span className="field-error">Invalid email format.</span>}

        <label htmlFor="reg-pass">Password</label>
        <input
          id="reg-pass"
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
        />
        {passInvalid && <span className="field-error">Minimum 6 characters required.</span>}

        <label htmlFor="reg-role">Account Role</label>
        <select
          id="reg-role"
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
        >
          <option value="customer">Customer</option>
          <option value="vendor">Hardware Vendor / Logistics Staff</option>
        </select>

        {form.role === 'vendor' && (
          <>
            <label htmlFor="reg-company">Company Name</label>
            <input
              id="reg-company"
              type="text"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            />
            <label htmlFor="reg-city">Warehouse City</label>
            <input
              id="reg-city"
              type="text"
              value={form.warehouseCity}
              onChange={(e) => setForm({ ...form, warehouseCity: e.target.value })}
            />
          </>
        )}

        <button type="submit" className="btn btn-primary full-width">
          Register
        </button>
      </form>
      <p className="muted-link">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </section>
  );
}