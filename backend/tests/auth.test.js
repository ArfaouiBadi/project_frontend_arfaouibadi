const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const User = require('../src/models/User');
const Order = require('../src/models/Order');
const db = require('./db');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const alice = { name: 'Alice', email: 'Alice@Example.com', password: 'motdepasse123' };
const register = (body = alice) => request(app).post('/api/auth/register').send(body);

describe('POST /api/auth/register', () => {
  it('creates a customer and returns a token, never the password hash', async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({ id: expect.any(String), name: 'Alice', email: 'alice@example.com', role: 'customer' });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);

    const stored = await User.findOne().select('+passwordHash');
    expect(stored.passwordHash).not.toContain(alice.password);
  });

  it('ignores a role sent by the client', async () => {
    const res = await register({ ...alice, role: 'admin' });
    expect(res.body.user.role).toBe('customer');
  });

  it('rejects a duplicate e-mail, whatever its case', async () => {
    await register();
    const res = await register({ ...alice, email: 'ALICE@example.com' });
    expect(res.status).toBe(409);
  });

  it('validates name, e-mail and password length', async () => {
    expect((await register({ ...alice, name: ' ' })).status).toBe(400);
    expect((await register({ ...alice, email: 'not-an-email' })).status).toBe(400);
    const short = await register({ ...alice, password: 'short' });
    expect(short.status).toBe(400);
    expect(short.body.error).toMatch(/8 caractères/);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => register());

  it('logs in with the right password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: alice.password });
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('alice@example.com');
  });

  it('gives the same error for a wrong password and an unknown e-mail', async () => {
    const wrongPassword = await request(app).post('/api/auth/login').send({ email: alice.email, password: 'wrong-password' });
    const unknownEmail = await request(app).post('/api/auth/login').send({ email: 'bob@example.com', password: 'whatever1' });
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error).toBe(unknownEmail.body.error);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the logged-in user', async () => {
    const { token } = (await register()).body;
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Alice');
  });

  it('rejects a missing, forged or expired token', async () => {
    const { user } = (await register()).body;
    expect((await request(app).get('/api/auth/me')).status).toBe(401);

    const forged = jwt.sign({ sub: user.id }, 'not-the-secret');
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`)).status).toBe(401);

    const expired = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: -10 });
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`)).status).toBe(401);
  });
});

describe('GET /api/orders/mine', () => {
  it("returns only the logged-in customer's orders", async () => {
    const { token, user } = (await register()).body;
    const other = await User.create({ name: 'Bob', email: 'bob@example.com', passwordHash: 'x:y' });
    await Order.create([
      { items: [], total: 1000, user: user.id },
      { items: [], total: 2000, user: other.id },
      { items: [], total: 3000 },
    ]);

    const res = await request(app).get('/api/orders/mine').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.map((o) => o.total)).toEqual([1000]);
  });

  it('requires a login', async () => {
    expect((await request(app).get('/api/orders/mine')).status).toBe(401);
  });
});
