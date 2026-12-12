# TechCart: PC Hardware Order System

Multi-Vendor Smart Logistics & Inventory Platform built with Node.js, Express, MongoDB, Socket.io, and React (Vite).

## Live Production URLs
- Frontend (Vercel): `https://your-techcart-frontend.vercel.app`
- Backend API (Render): `https://your-techcart-backend.onrender.com`
- Health Check: `https://your-techcart-backend.onrender.com/api/health`

## Demo Credentials
Password for all accounts: `Password123!`

| Role | Email | Access Scope |
| :--- | :--- | :--- |
| Super Admin | `admin@techcart.io` | Analytics Dashboard, Inventory Restock, Background Jobs, Full Access |
| Vendor / Staff | `vendor@techcart.io` | Product Management, Stock Restock, Cloudinary Uploads, Fulfillment Queue |
| Customer | `customer@techcart.io` | Catalog Filtering, Shopping Cart, Stripe Checkout, Order Tracking |

## System Architecture
```text
[React SPA (Vercel)] <── HTTPS REST /api/v1 & WebSockets (Socket.io) ──> [Node.js + Express (Render)]
                                                                               │
                              ┌────────────────────────┬───────────────────────┴────────────────┐
                              ▼                        ▼                                        ▼
                      [MongoDB Atlas]           [Cloudinary Media]                        [Stripe API]
                    (9 Collections + Job Queue)