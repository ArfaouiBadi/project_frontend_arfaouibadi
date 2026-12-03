const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL?.split(',') ?? '*' }));
// Must be registered before express.json(), which would consume the raw body
app.use('/api/webhooks/stripe', express.raw({ type: 'application/json' }), require('./routes/webhook'));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/products', require('./routes/products'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/checkout', require('./routes/checkout'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// Express 5 forwards errors thrown in async handlers here
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.code === 11000) err.status = 409; // unique index violation, e.g. two sign-ups with the same e-mail at once
  const status = err.status ?? (['ValidationError', 'CastError'].includes(err.name) ? 400 : 500);
  // Messages of errors we raised on purpose (httpError) are safe to show; unexpected ones are not
  const expected = err.status !== undefined || status < 500;
  if (!expected) console.error(err);
  res.status(status).json({ error: expected ? err.message : 'Internal server error' });
});

module.exports = app;
