const request = require('supertest');
const app = require('../src/app');
const Product = require('../src/models/Product');
const db = require('./db');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const laptop = { name: 'Laptop', category: 'Laptops', price: 99900, stock: 3 };
const mouse = { name: 'Mouse', category: 'Accessories', price: 2900, stock: 10 };

describe('GET /api/products', () => {
  it('lists products sorted by name', async () => {
    await Product.create([mouse, laptop]);
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.map((p) => p.name)).toEqual(['Laptop', 'Mouse']);
  });

  it('filters by category', async () => {
    await Product.create([mouse, laptop]);
    const res = await request(app).get('/api/products?category=Accessories');
    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe('Mouse');
  });
});

describe('GET /api/products/:id', () => {
  it('returns one product', async () => {
    const p = await Product.create(laptop);
    const res = await request(app).get(`/api/products/${p.id}`);
    expect(res.status).toBe(200);
    expect(res.body.price).toBe(99900);
  });

  it('returns 404 for an unknown id', async () => {
    const res = await request(app).get('/api/products/507f1f77bcf86cd799439011');
    expect(res.status).toBe(404);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/products/not-an-id');
    expect(res.status).toBe(400);
  });
});

describe('Product model', () => {
  it('accepts every product of the seed data', async () => {
    const data = require('../src/data/products.json');
    await expect(Product.insertMany(data)).resolves.toHaveLength(data.length);
  });

  it('rejects a negative or non-integer price', async () => {
    await expect(Product.create({ ...laptop, price: -1 })).rejects.toThrow();
    await expect(Product.create({ ...laptop, price: 10.5 })).rejects.toThrow();
  });
});
