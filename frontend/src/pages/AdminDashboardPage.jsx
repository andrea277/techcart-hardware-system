import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const CHART_COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#f87171', '#a78bfa', '#fb923c'];

export default function AdminDashboardPage() {
  const { pushNotification } = useAuth();
  const [data, setData] = useState(null);

  async function loadDashboard() {
    const res = await api.get('/analytics/dashboard');
    setData(res.data);
  }

  useEffect(() => {
    loadDashboard().catch(() => {});
  }, []);

  async function handleQueueReport() {
    await api.post('/analytics/reports/inventory');
    pushNotification('Job Queued', 'Background inventory report job added to queue.', 'info');
    setTimeout(() => loadDashboard().catch(() => {}), 1500);
  }

  if (!data) {
    return <div className="container">Loading analytics dashboard...</div>;
  }

  return (
    <section className="container">
      <div className="row-between">
        <h1>Admin Analytics & Operations Dashboard</h1>
        <button type="button" className="btn btn-primary" onClick={handleQueueReport}>
          Generate Background Report
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Total Revenue</span>
          <strong>{Number(data.kpis.totalRevenue).toLocaleString()} EGP</strong>
        </div>
        <div className="kpi-card">
          <span>Total Orders</span>
          <strong>{data.kpis.totalOrders}</strong>
        </div>
        <div className="kpi-card">
          <span>Catalog Products</span>
          <strong>{data.kpis.totalProducts}</strong>
        </div>
        <div className="kpi-card">
          <span>Registered Users</span>
          <strong>{data.kpis.totalUsers}</strong>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <h2>Revenue by Hardware Category</h2>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.revenueByCategory}>
                <XAxis dataKey="category" stroke="#cbd5e1" />
                <YAxis stroke="#cbd5e1" />
                <Tooltip />
                <Bar dataKey="revenue" fill="#38bdf8" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2>Orders by Fulfillment Status</h2>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={data.ordersByStatus} dataKey="count" nameKey="status" outerRadius={90} label>
                  {data.ordersByStatus.map((entry, idx) => (
                    <Cell key={entry.status} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <h2>Low Stock Hardware Alerts</h2>
          {data.lowStockProducts.length === 0 ? (
            <p>All hardware stock levels are healthy.</p>
          ) : (
            <ul>
              {data.lowStockProducts.map((p) => (
                <li key={p._id}>
                  <strong>{p.sku}</strong> — {p.name} ({p.stock} left)
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h2>Background Job Queue Monitor</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Job Type</th>
                  <th>Status</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {data.recentJobs.map((job) => (
                  <tr key={job._id}>
                    <td>{job.type}</td>
                    <td>
                      <span className="badge">{job.status}</span>
                    </td>
                    <td>{job.result || 'Queued'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}