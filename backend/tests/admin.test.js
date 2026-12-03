const request = require('supertest');
const app = require('../src/app');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');
const Cart = require('../src/models/Cart');
const User = require('../src/models/User');
const { hashPassword, signToken } = require('../src/auth');
const db = require('./db');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

let adminToken;
let customer;
let customerToken;

beforeEach(async () => {
  const passwordHash = await hashPassword('password123');
  const admin = await User.create({ name: 'Admin', email: 'admin@example.com', passwordHash, role: 'admin' });
  customer = await User.create({ name: 'Alice', email: 'alice@example.com', passwordHash });
  adminToken = signToken(admin);
  customerToken = signToken(customer);
});

const asAdmin = (req) => req.set('Authorization', `Bearer ${adminToken}`);
const laptop = { name: 'Laptop', brand: 'Acme', category: 'Ordinateurs', price: 99900, stock: 5 };

describe('access control', () => {
  it('rejects guests (401) and customers (403)', async () => {
    expect((await request(app).get('/api/admin/stats')).status).toBe(401);
    const res = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(403);
  });

  it('applies a role change immediately, even with an existing token', async () => {
    await User.updateOne({ email: 'admin@example.com' }, { role: 'customer' });
    expect((await asAdmin(request(app).get('/api/admin/stats'))).status).toBe(403);
  });
});

describe('products', () => {
  it('creates, updates and deletes a product', async () => {
    const created = await asAdmin(request(app).post('/api/admin/products')).send(laptop);
    expect(created.status).toBe(201);

    const updated = await asAdmin(request(app).put(`/api/admin/products/${created.body._id}`)).send({ price: 89900, stock: 2 });
    expect(updated.body).toMatchObject({ name: 'Laptop', price: 89900, stock: 2 });

    const deleted = await asAdmin(request(app).delete(`/api/admin/products/${created.body._id}`));
    expect(deleted.status).toBe(204);
    expect(await Product.countDocuments()).toBe(0);
  });

  it('validates updates and ignores fields that are not editable', async () => {
    const p = await Product.create(laptop);
    expect((await asAdmin(request(app).put(`/api/admin/products/${p.id}`)).send({ price: -5 })).status).toBe(400);
    expect((await asAdmin(request(app).put(`/api/admin/products/${p.id}`)).send({ stock: 1.5 })).status).toBe(400);

    const res = await asAdmin(request(app).post('/api/admin/products')).send({ ...laptop, _id: '507f1f77bcf86cd799439011', createdAt: '2000-01-01' });
    expect(res.body._id).not.toBe('507f1f77bcf86cd799439011');
  });

  it('returns 404 for an unknown product', async () => {
    const res = await asAdmin(request(app).put('/api/admin/products/507f1f77bcf86cd799439011')).send({ stock: 1 });
    expect(res.status).toBe(404);
  });

  it('drops a deleted product from existing carts', async () => {
    const p = await Product.create(laptop);
    const cart = await Cart.create({ items: [{ product: p._id, quantity: 1 }] });
    await asAdmin(request(app).delete(`/api/admin/products/${p.id}`));
    const res = await request(app).get(`/api/cart/${cart.id}`);
    expect(res.body.items).toEqual([]);
  });
});

describe('orders, users and stats', () => {
  beforeEach(async () => {
    const p = await Product.create({ ...laptop, stock: 2 });
    await Product.create({ ...laptop, name: 'Mouse', stock: 40 });
    const item = (quantity) => ({ product: p._id, name: 'Laptop', price: 99900, quantity });
    await Order.create([
      { items: [item(1)], total: 99900, status: 'paid', user: customer._id },
      { items: [item(2)], total: 199800, status: 'paid' },
      { items: [item(1)], total: 99900, status: 'pending', user: customer._id },
      { items: [item(1)], total: 99900, status: 'failed' },
    ]);
  });

  it('lists orders with the customer, filterable by status', async () => {
    const all = await asAdmin(request(app).get('/api/admin/orders'));
    expect(all.body).toHaveLength(4);

    const paid = await asAdmin(request(app).get('/api/admin/orders?status=paid'));
    expect(paid.body).toHaveLength(2);
    expect(paid.body.find((o) => o.user)?.user).toEqual({ _id: customer.id, name: 'Alice', email: 'alice@example.com' });
  });

  it('lists users with their paid orders and spending, without password hashes', async () => {
    const res = await asAdmin(request(app).get('/api/admin/users'));
    const alice = res.body.find((u) => u.email === 'alice@example.com');
    expect(alice).toMatchObject({ name: 'Alice', role: 'customer', orders: 1, spent: 99900 });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
  });

  it('computes revenue, best sellers and low stock from paid orders only', async () => {
    const res = await asAdmin(request(app).get('/api/admin/stats'));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ revenue: 299700, paidOrders: 2, pendingOrders: 1, customers: 1 });
    expect(res.body.bestSellers[0]).toMatchObject({ name: 'Laptop', quantity: 3, revenue: 299700 });
    expect(res.body.lowStock.map((p) => p.name)).toEqual(['Laptop']);
    expect(res.body.revenueByDay).toHaveLength(14);
    expect(res.body.revenueByDay.at(-1)).toMatchObject({ revenue: 299700, orders: 2 });
  });
});
