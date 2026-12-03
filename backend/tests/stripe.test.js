process.env.STRIPE_SECRET_KEY = 'sk_test_dummy';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret';

const request = require('supertest');
const app = require('../src/app');
const getStripe = require('../src/stripe');
const Product = require('../src/models/Product');
const Cart = require('../src/models/Cart');
const Order = require('../src/models/Order');
const User = require('../src/models/User');
const { signToken } = require('../src/auth');
const db = require('./db');

beforeAll(db.connect);
afterEach(async () => {
  jest.restoreAllMocks();
  await db.clear();
});
afterAll(db.close);

// Real Stripe client, but the network call is mocked: no request ever leaves the machine
const mockPaymentIntent = () =>
  jest
    .spyOn(getStripe().paymentIntents, 'create')
    .mockResolvedValue({ id: 'pi_test_123', client_secret: 'pi_test_123_secret_abc' });

// Signs the payload exactly like Stripe does, so signature verification is really exercised
function sendWebhook(type, paymentIntentId, signature) {
  const payload = JSON.stringify({ id: 'evt_test', type, data: { object: { id: paymentIntentId } } });
  const header =
    signature ?? getStripe().webhooks.generateTestHeaderString({ payload, secret: process.env.STRIPE_WEBHOOK_SECRET });
  return request(app)
    .post('/api/webhooks/stripe')
    .set('Content-Type', 'application/json')
    .set('Stripe-Signature', header)
    .send(payload);
}

async function cartWith(...lines) {
  return Cart.create({ items: lines.map(([product, quantity]) => ({ product: product._id, quantity })) });
}

describe('POST /api/checkout', () => {
  it('creates a pending order and a PaymentIntent for the server-computed total', async () => {
    const create = mockPaymentIntent();
    const laptop = await Product.create({ name: 'Laptop', category: 'Laptops', price: 100000, stock: 5 });
    const mouse = await Product.create({ name: 'Mouse', category: 'Accessories', price: 2500, stock: 5 });
    const cart = await cartWith([laptop, 1], [mouse, 2]);

    const res = await request(app).post('/api/checkout').send({ cartId: cart.id });

    expect(res.status).toBe(201);
    expect(res.body.clientSecret).toBe('pi_test_123_secret_abc');
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ amount: 105000, currency: 'eur' }));
    const order = await Order.findById(res.body.orderId);
    expect(order).toMatchObject({ status: 'pending', total: 105000, paymentIntentId: 'pi_test_123' });
  });

  it('links the order to the customer when logged in', async () => {
    mockPaymentIntent();
    const user = await User.create({ name: 'Alice', email: 'alice@example.com', passwordHash: 'x:y' });
    const p = await Product.create({ name: 'Mouse', category: 'Accessories', price: 2500, stock: 5 });
    const cart = await cartWith([p, 1]);

    const res = await request(app)
      .post('/api/checkout')
      .set('Authorization', `Bearer ${signToken(user)}`)
      .send({ cartId: cart.id });
    expect((await Order.findById(res.body.orderId)).user.toString()).toBe(user.id);
  });

  it('rejects an empty or unknown cart', async () => {
    const empty = await Cart.create({});
    expect((await request(app).post('/api/checkout').send({ cartId: empty.id })).status).toBe(400);
    expect((await request(app).post('/api/checkout').send({ cartId: '507f1f77bcf86cd799439011' })).status).toBe(400);
  });

  it('rejects a cart that exceeds the current stock', async () => {
    const create = mockPaymentIntent();
    const p = await Product.create({ name: 'GPU', category: 'Parts', price: 50000, stock: 1 });
    const cart = await cartWith([p, 1]);
    await Product.updateOne({ _id: p._id }, { stock: 0 });

    const res = await request(app).post('/api/checkout').send({ cartId: cart.id });
    expect(res.status).toBe(409);
    expect(create).not.toHaveBeenCalled();
  });

  it('marks the order as failed when Stripe errors', async () => {
    jest.spyOn(getStripe().paymentIntents, 'create').mockRejectedValue(new Error('Stripe down'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const p = await Product.create({ name: 'RAM', category: 'Parts', price: 6000, stock: 2 });
    const cart = await cartWith([p, 1]);

    const res = await request(app).post('/api/checkout').send({ cartId: cart.id });
    expect(res.status).toBe(502);
    expect(res.body.error).toMatch(/paiement est indisponible/);
    expect(await Order.findOne()).toMatchObject({ status: 'failed' });
  });
});

describe('POST /api/webhooks/stripe', () => {
  let product;
  let cart;
  let order;

  beforeEach(async () => {
    product = await Product.create({ name: 'Monitor', category: 'Monitors', price: 30000, stock: 5 });
    cart = await cartWith([product, 2]);
    order = await Order.create({
      items: [{ product: product._id, name: 'Monitor', price: 30000, quantity: 2 }],
      total: 60000,
      cart: cart._id,
      paymentIntentId: 'pi_test_123',
    });
  });

  it('rejects an invalid signature', async () => {
    const res = await sendWebhook('payment_intent.succeeded', 'pi_test_123', 't=1,v1=bad');
    expect(res.status).toBe(400);
    expect((await Order.findById(order.id)).status).toBe('pending');
  });

  it('marks the order paid, decrements stock and deletes the cart on success', async () => {
    const res = await sendWebhook('payment_intent.succeeded', 'pi_test_123');
    expect(res.status).toBe(200);
    expect((await Order.findById(order.id)).status).toBe('paid');
    expect((await Product.findById(product.id)).stock).toBe(3);
    expect(await Cart.findById(cart.id)).toBeNull();
  });

  it('is idempotent when Stripe sends the same event twice', async () => {
    await sendWebhook('payment_intent.succeeded', 'pi_test_123');
    await sendWebhook('payment_intent.succeeded', 'pi_test_123');
    expect((await Product.findById(product.id)).stock).toBe(3);
  });

  it('marks the order failed on payment failure', async () => {
    await sendWebhook('payment_intent.payment_failed', 'pi_test_123');
    expect((await Order.findById(order.id)).status).toBe('failed');
    expect((await Product.findById(product.id)).stock).toBe(5);
  });
});

describe('GET /api/orders/:id', () => {
  it('returns the order status', async () => {
    const order = await Order.create({ items: [], total: 0, paymentIntentId: 'pi_x' });
    const res = await request(app).get(`/api/orders/${order.id}`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('pending');
  });
});
