import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <div className="nav-inner">
        <Link to="/" className="brand">
          TechCart
        </Link>
        <nav aria-label="Primary Navigation" className="nav-links">
          <Link to="/">Catalog</Link>
          {user && (user.role === 'customer' || user.role === 'admin') && (
            <>
              <Link to="/cart">Cart</Link>
              <Link to="/orders">Orders</Link>
            </>
          )}
          {user && (user.role === 'vendor' || user.role === 'admin') && (
            <Link to="/vendor">Logistics Portal</Link>
          )}
          {user && user.role === 'admin' && <Link to="/admin">Admin Dashboard</Link>}
        </nav>
        <div className="nav-actions">
          {user ? (
            <>
              <span className="user-pill">
                {user.name} ({user.role})
              </span>
              <button type="button" className="btn btn-outline" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}