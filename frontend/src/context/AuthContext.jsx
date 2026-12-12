import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import api, { API_BASE } from '../api/client';

const AuthContext = createContext(null);

const EMPTY_CART = {
  items: [],
  subtotal: 0,
  discountAmount: 0,
  totalAmount: 0
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [cart, setCart] = useState(EMPTY_CART);

  const pushNotification = useCallback((title, message, type = 'info') => {
    const id = Date.now() + Math.random();
    setNotifications((prev) => [{ id, title, message, type }, ...prev.slice(0, 4)]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((item) => item.id !== id));
    }, 6000);
  }, []);

  const refreshCart = useCallback(async () => {
    const token = localStorage.getItem('tc_access_token');
    if (!token) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }
    try {
      const res = await api.get('/cart');
      const data = res.data?.cart || res.data || EMPTY_CART;
      const normalized = {
        items: Array.isArray(data.items) ? data.items : [],
        subtotal: Number(data.subtotal) || 0,
        discountAmount: Number(data.discountAmount) || 0,
        totalAmount: Number(data.totalAmount) || 0
      };
      setCart(normalized);
      return normalized;
    } catch {
      return EMPTY_CART;
    }
  }, []);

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
      setCart(EMPTY_CART);
      return undefined;
    }

    if (user.role === 'customer') {
      refreshCart();
    } else {
      setCart(EMPTY_CART);
    }

    const socket = io(API_BASE, { withCredentials: true });
    socket.emit('joinRole', user.role);
    socket.emit('joinUser', user.id);

    socket.on('notification', (data) => {
      pushNotification(data.title, data.message, data.type || 'info');
    });
    socket.on('order:new', (data) => {
      pushNotification(
        'New Hardware Order',
        `Order ${data.orderNumber} (${Number(data.totalAmount).toLocaleString()} EGP) queued.`,
        'info'
      );
    });
    socket.on('shipment:updated', (data) => {
      pushNotification('Shipment Update', `${data.trackingCode} is now ${data.status}.`, 'success');
    });

    return () => {
      socket.disconnect();
    };
  }, [user, pushNotification, refreshCart]);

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
    setCart(EMPTY_CART);
  }

  const cartSubtotal = cart.subtotal;
  const cartTotal = cart.totalAmount;
  const cartDiscount = cart.discountAmount;
  const cartCount = cart.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        notifications,
        pushNotification,
        cart,
        cartSubtotal,
        cartTotal,
        cartDiscount,
        cartCount,
        refreshCart
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}