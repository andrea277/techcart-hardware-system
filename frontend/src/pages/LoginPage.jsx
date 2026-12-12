import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const emailInvalid = email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const passwordInvalid = password.length > 0 && password.length < 6;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (emailInvalid || passwordInvalid) {
      setError('Please fix validation errors before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (user.role === 'admin') {
        navigate('/admin');
      } else if (user.role === 'vendor') {
        navigate('/vendor');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-card">
      <h1>Sign in to TechCart</h1>
      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="login-email">Email Address</label>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          aria-invalid={emailInvalid}
        />
        {emailInvalid && <span className="field-error">Enter a valid email address.</span>}

        <label htmlFor="login-password">Password</label>
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          aria-invalid={passwordInvalid}
        />
        {passwordInvalid && <span className="field-error">Password must be at least 6 characters.</span>}

        <button type="submit" className="btn btn-primary full-width" disabled={submitting}>
          {submitting ? 'Signing in...' : 'Login'}
        </button>
      </form>
      <div className="demo-creds">
        <p>Demo Accounts (Password: Password123!)</p>
        <ul>
          <li>Admin: admin@techcart.io</li>
          <li>Vendor: vendor@techcart.io</li>
          <li>Customer: customer@techcart.io</li>
        </ul>
      </div>
      <p className="muted-link">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </section>
  );
}