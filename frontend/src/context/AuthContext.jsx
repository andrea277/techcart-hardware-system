import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import api, { API_BASE } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);

  function pushNotification(title, message, type = 'info') {
    const id = Date.now() + Math.random();
    setNotifications((prev) => [{ id, title, message, type }, ...prev.slice(0, 4)]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((item) => item.id !== id));
    }, 6000);
  }

  async function loadUser() {
    const token = localStorage.getItem('tc_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
    } catch {
      localStorage.removeItem('tc_access_token');
      localStorage.removeItem('tc_refresh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (!user) {
      return undefined;
    }
    const socket = io(API_BASE, { withCredentials: true });
    socket.emit('joinRole', user.role);
    socket.emit('joinUser', user.id);

    socket.on('notification', (data) => {
      pushNotification(data.title, data.message, data.type || 'info');
    });
    socket.on('order:new', (data) => {
      pushNotification('New Hardware Order', `Order ${data.orderNumber} ($${data.totalAmount}) queued.`, 'info');
    });
    socket.on('shipment:updated', (data) => {
      pushNotification('Shipment Update', `${data.trackingCode} is now ${data.status}.`, 'success');
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('tc_access_token', res.data.accessToken);
    localStorage.setItem('tc_refresh_token', res.data.refreshToken);
    setUser(res.data.user);
    return res.data.user;
  }

  async function register(payload) {
    const res = await api.post('/auth/register', payload);
    localStorage.setItem('tc_access_token', res.data.accessToken);
    localStorage.setItem('tc_refresh_token', res.data.refreshToken);
    setUser(res.data.user);
    return res.data.user;
  }

  async function logout() {
    const refreshToken = localStorage.getItem('tc_refresh_token');
    try {
      await api.post('/auth/logout', { refreshToken });
    } catch {
    }
    localStorage.removeItem('tc_access_token');
    localStorage.removeItem('tc_refresh_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, notifications, pushNotification }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}