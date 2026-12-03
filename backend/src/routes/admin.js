const router = require('express').Router();
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const httpError = require('../httpError');
const { requireAdmin } = require('../auth');

router.use(requireAdmin);

const DAYS = 14;
const LOW_STOCK = 3;

router.get('/stats', async (req, res) => {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - (DAYS - 1));

  const paid = { $match: { status: 'paid' } };
  const [totals, byDay, bestSellers, lowStock, customers, pendingOrders] = await Promise.all([
    Order.aggregate([paid, { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { status: 'paid', createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      paid,
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          quantity: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        },
      },
      { $sort: { quantity: -1, revenue: -1 } },
      { $limit: 5 },
    ]),
    Product.find({ stock: { $lte: LOW_STOCK } }).sort({ stock: 1, name: 1 }).select('name brand stock image'),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments({ status: 'pending' }),
  ]);

  // One entry per day, including days without sales, so the chart has no gaps
  const revenueByDay = Array.from({ length: DAYS }, (_, i) => {
    const day = new Date(since);
    day.setUTCDate(day.getUTCDate() + i);
    const date = day.toISOString().slice(0, 10);
    const hit = byDay.find((d) => d._id === date);
    return { date, revenue: hit?.revenue ?? 0, orders: hit?.orders ?? 0 };
  });

  res.json({
    revenue: totals[0]?.revenue ?? 0,
    paidOrders: totals[0]?.orders ?? 0,
    pendingOrders,
    customers,
    revenueByDay,
    bestSellers,
    lowStock,
  });
});

// Only these fields can be written through the API (no _id, timestamps, etc.)
const PRODUCT_FIELDS = ['name', 'brand', 'description', 'price', 'category', 'stock', 'image', 'images', 'specs'];
const pick = (body) => Object.fromEntries(PRODUCT_FIELDS.filter((k) => body?.[k] !== undefined).map((k) => [k, body[k]]));

router.post('/products', async (req, res) => {
  res.status(201).json(await Product.create(pick(req.body)));
});

router.put('/products/:id', async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, pick(req.body), {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!product) throw httpError(404, 'Product not found');
  res.json(product);
});

router.delete('/products/:id', async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw httpError(404, 'Product not found');
  res.status(204).end();
});

router.get('/orders', async (req, res) => {
  const filter = ['pending', 'paid', 'failed'].includes(req.query.status) ? { status: req.query.status } : {};
  // shortcut: returns the 200 most recent orders, no pagination; add page/limit params when the shop grows
  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(200).populate('user', 'name email').select('-cart');
  res.json(orders);
});

router.get('/users', async (req, res) => {
  const [users, spending] = await Promise.all([
    User.find().sort({ createdAt: -1 }).lean(),
    Order.aggregate([
      { $match: { status: 'paid', user: { $ne: null } } },
      { $group: { _id: '$user', orders: { $sum: 1 }, spent: { $sum: '$total' } } },
    ]),
  ]);
  const byUser = new Map(spending.map((s) => [String(s._id), s]));
  res.json(
    users.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
      orders: byUser.get(String(u._id))?.orders ?? 0,
      spent: byUser.get(String(u._id))?.spent ?? 0,
    })),
  );
});

module.exports = router;
