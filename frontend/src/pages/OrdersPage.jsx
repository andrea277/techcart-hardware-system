import React, { useEffect, useState } from 'react';
import api from '../api/client';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders/mine')
      .then((res) => setOrders(res.data.orders))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="container">
      <h1>My Orders & Live Logistics Tracking</h1>
      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <p>You have not placed any orders yet.</p>
      ) : (
        <div className="stack">
          {orders.map((order) => (
            <article key={order._id} className="card">
              <div className="row-between">
                <div>
                  <h2>{order.orderNumber}</h2>
                  <p className="muted">Placed on {new Date(order.createdAt).toLocaleString()}</p>
                </div>
                <span className="badge">{order.status.toUpperCase()}</span>
              </div>
              <ul className="order-items">
                {order.items.map((item, idx) => (
                  <li key={idx}>
                    {item.name} x {item.quantity} — {(item.price * item.quantity).toLocaleString()} EGP
                  </li>
                ))}
              </ul>
              <p>
                <strong>Total Paid: {Number(order.totalAmount).toLocaleString()} EGP</strong> ({order.paymentIntentId})
              </p>
              {order.shipments && order.shipments.length > 0 && (
                <div className="shipment-box">
                  <h3>Shipments</h3>
                  {order.shipments.map((s) => (
                    <div key={s._id} className="shipment-item">
                      <strong>
                        {s.trackingCode} — {s.status}
                      </strong>
                      <span className="muted"> ({s.vendor?.companyName})</span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}