import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CartPage() {
  const { pushNotification } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [address, setAddress] = useState({ street: '', city: 'Cairo', phone: '' });
  const [submitting, setSubmitting] = useState(false);

  async function loadCart() {
    const res = await api.get('/cart');
    setItems(res.data.items);
    setTotalAmount(res.data.totalAmount);
  }

  useEffect(() => {
    loadCart().catch(() => {});
  }, []);

  async function updateQty(productId, quantity) {
    try {
      const res = await api.put(`/cart/items/${productId}`, { quantity });
      setItems(res.data.items);
      setTotalAmount(res.data.totalAmount);
    } catch (err) {
      pushNotification('Error', err.response?.data?.message || 'Update failed', 'error');
    }
  }

  async function handleCheckout(e) {
    e.preventDefault();
    if (!address.street || !address.city || !address.phone) {
      pushNotification('Missing Details', 'Enter street, city, and phone number.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/orders/checkout', address);
      pushNotification('Order Confirmed', `Order ${res.data.order.orderNumber} placed.`, 'success');
      navigate('/orders');
    } catch (err) {
      pushNotification('Checkout Failed', err.response?.data?.message || 'Unable to checkout', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container">
      <h1>Shopping Cart</h1>
      {items.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <div className="two-col">
          <div className="card">
            <h2>Selected Hardware</h2>
            {items.map((item) => (
              <div key={item.product._id} className="cart-row">
                <div>
                  <strong>{item.product.name}</strong>
                  <p className="muted">${item.product.price} each</p>
                </div>
                <div className="qty-controls">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => updateQty(item.product._id, item.quantity - 1)}
                  >
                    -
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => updateQty(item.product._id, item.quantity + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
            <div className="cart-total">
              <strong>Total: ${totalAmount}</strong>
            </div>
          </div>

          <form className="card" onSubmit={handleCheckout}>
            <h2>Shipping & Payment</h2>
            <label htmlFor="ship-street">Street Address</label>
            <input
              id="ship-street"
              type="text"
              required
              value={address.street}
              onChange={(e) => setAddress({ ...address, street: e.target.value })}
            />
            <label htmlFor="ship-city">City</label>
            <input
              id="ship-city"
              type="text"
              required
              value={address.city}
              onChange={(e) => setAddress({ ...address, city: e.target.value })}
            />
            <label htmlFor="ship-phone">Phone Number</label>
            <input
              id="ship-phone"
              type="tel"
              required
              value={address.phone}
              onChange={(e) => setAddress({ ...address, phone: e.target.value })}
            />
            <button type="submit" className="btn btn-primary full-width" disabled={submitting}>
              {submitting ? 'Processing Payment...' : `Pay $${totalAmount} & Place Order`}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}