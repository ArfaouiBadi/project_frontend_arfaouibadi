const request = require('supertest');
const app = require('../src/app');
const Product = require('../src/models/Product');
const db = require('./db');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

let product;
let cartId;

beforeEach(async () => {
  product = await Product.create({ name: 'SSD', category: 'Storage', price: 7900, stock: 3 });
  cartId = (await request(app).post('/api/cart')).body._id;
});

const addItem = (quantity) => request(app).post(`/api/cart/${cartId}/items`).send({ productId: product.id, quantity });

describe('Cart API', () => {
  it('creates an empty cart', async () => {
    const res = await request(app).get(`/api/cart/${cartId}`);
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
  });

  it('adds an item and returns it populated', async () => {
    const res = await addItem(2);
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toMatchObject({ quantity: 2, product: { name: 'SSD' } });
  });

  it('increments the quantity when the same product is added again', async () => {
    await addItem(1);
    const res = await addItem(1);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].quantity).toBe(2);
  });

  it('refuses more than the available stock', async () => {
    await addItem(2);
    const res = await addItem(2);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/stock/);
  });

  it('refuses an invalid quantity', async () => {
    expect((await addItem(0)).status).toBe(400);
    expect((await addItem('2')).status).toBe(400);
  });

  it('returns 404 for an unknown product', async () => {
    const res = await request(app)
      .post(`/api/cart/${cartId}/items`)
      .send({ productId: '507f1f77bcf86cd799439011', quantity: 1 });
    expect(res.status).toBe(404);
  });

  it('updates the quantity of an item', async () => {
    await addItem(1);
    const res = await request(app).patch(`/api/cart/${cartId}/items/${product.id}`).send({ quantity: 3 });
    expect(res.status).toBe(200);
    expect(res.body.items[0].quantity).toBe(3);
  });

  it('returns 404 when updating an item that is not in the cart', async () => {
    const res = await request(app).patch(`/api/cart/${cartId}/items/${product.id}`).send({ quantity: 1 });
    expect(res.status).toBe(404);
  });

  it('removes an item', async () => {
    await addItem(1);
    const res = await request(app).delete(`/api/cart/${cartId}/items/${product.id}`);
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
  });

  it('returns 404 for an unknown cart', async () => {
    const res = await request(app).get('/api/cart/507f1f77bcf86cd799439011');
    expect(res.status).toBe(404);
  });
});
