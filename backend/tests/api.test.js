const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Job = require('../src/models/Job');
const { processNextJob } = require('../src/services/jobQueue');

let mongoServer;
let adminToken;
let vendorToken;
let customerToken;
let customerRefreshToken;
let categoryId;
let productId;
let shipmentId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  await User.create({
    name: 'Test Admin',
    email: 'admin@test.com',
    password: 'Password123!',
    role: 'admin'
  });

  const adminLogin = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'admin@test.com', password: 'Password123!' });
  adminToken = adminLogin.body.accessToken;

  const vendorReg = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Test Vendor',
      email: 'vendor@test.com',
      password: 'Password123!',
      role: 'vendor',
      companyName: 'Test Hardware Co',
      warehouseCity: 'Cairo'
    });
  vendorToken = vendorReg.body.accessToken;

  const catRes = await request(app)
    .post('/api/v1/meta/categories')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'GPUs', description: 'Graphics Cards' });
  categoryId = catRes.body.category._id;
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('TechCart Automated Test Suite', () => {
  test('1. Health endpoint returns 200 and connected database status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.dbState).toBe('connected');
  });

  test('2. Security headers from Helmet are present', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  test('3. Customer registration succeeds and issues JWT tokens', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Test Customer',
        email: 'customer@test.com',
        password: 'Password123!'
      });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('customer');
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    customerToken = res.body.accessToken;
    customerRefreshToken = res.body.refreshToken;
  });

  test('4. Duplicate email registration returns 409 conflict', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Duplicate User',
        email: 'customer@test.com',
        password: 'Password123!'
      });
    expect(res.status).toBe(409);
  });

  test('5. Login fails with wrong password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'customer@test.com', password: 'WrongPassword!' });
    expect(res.status).toBe(401);
  });

  test('6. NoSQL injection payload in login is sanitized and rejected', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: { $ne: '' }, password: { $ne: '' } });
    expect(res.status).toBe(400);
  });

  test('7. Refresh token rotation issues new tokens and revokes old token', async () => {
    const res1 = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: customerRefreshToken });
    expect(res1.status).toBe(200);
    expect(res1.body.accessToken).toBeDefined();

    const res2 = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: customerRefreshToken });
    expect(res2.status).toBe(403);

    customerToken = res1.body.accessToken;
    customerRefreshToken = res1.body.refreshToken;
  });

  test('8. Unauthenticated user cannot access protected cart route', async () => {
    const res = await request(app).get('/api/v1/cart');
    expect(res.status).toBe(401);
  });

  test('9. RBAC blocks customer from accessing admin analytics', async () => {
    const res = await request(app)
      .get('/api/v1/analytics/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(403);
  });

  test('10. Vendor can create a PC hardware product', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({
        name: 'RTX 5060 Test Edition',
        sku: 'GPU-TEST-5060',
        brand: 'NVIDIA',
        description: 'High performance test GPU',
        price: 400,
        stock: 6,
        lowStockThreshold: 5,
        category: categoryId
      });
    expect(res.status).toBe(201);
    expect(res.body.product.sku).toBe('GPU-TEST-5060');
    productId = res.body.product._id;
  });

  test('11. Customer cannot create a product (RBAC enforced)', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Unauthorized GPU',
        sku: 'GPU-BAD-1',
        brand: 'Test',
        description: 'Should fail',
        price: 100,
        stock: 5,
        category: categoryId
      });
    expect(res.status).toBe(403);
  });

  test('12. Products endpoint supports filtering and pagination', async () => {
    const res = await request(app)
      .get('/api/v1/products?search=RTX&minPrice=300&maxPrice=500&page=1&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.products.length).toBe(1);
    expect(res.body.pagination.total).toBe(1);
  });

  test('13. Customer can add hardware item to shopping cart', async () => {
    const res = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId, quantity: 2 });
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBe(1);
    expect(res.body.totalAmount).toBe(800);
  });

  test('14. Checkout creates order, shipment, decrements stock, and queues jobs', async () => {
    const res = await request(app)
      .post('/api/v1/orders/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        street: '10 Nile Corniche',
        city: 'Cairo',
        phone: '01012345678'
      });
    expect(res.status).toBe(201);
    expect(res.body.order.totalAmount).toBe(800);
    expect(res.body.shipments.length).toBe(1);
    shipmentId = res.body.shipments[0]._id;

    const updatedProduct = await Product.findById(productId);
    expect(updatedProduct.stock).toBe(4);

    const jobCount = await Job.countDocuments();
    expect(jobCount).toBeGreaterThanOrEqual(2);

    const processed = await processNextJob();
    expect(processed.status).toBe('completed');
  });

  test('15. Vendor can update shipment fulfillment status', async () => {
    const res = await request(app)
      .patch(`/api/v1/orders/shipments/${shipmentId}`)
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({ status: 'packed', location: 'Cairo Hub', note: 'Ready for courier' });
    expect(res.status).toBe(200);
    expect(res.body.shipment.status).toBe('packed');
  });

  test('16. Customer can submit a review and update product average rating', async () => {
    const res = await request(app)
      .post(`/api/v1/reviews/${productId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5, comment: 'Great GPU performance' });
    expect(res.status).toBe(201);

    const product = await Product.findById(productId);
    expect(product.ratingAverage).toBe(5);
  });

  test('17. Admin can fetch aggregated analytics dashboard', async () => {
    const res = await request(app)
      .get('/api/v1/analytics/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.kpis.totalRevenue).toBe(800);
    expect(res.body.kpis.totalOrders).toBe(1);
  });
});