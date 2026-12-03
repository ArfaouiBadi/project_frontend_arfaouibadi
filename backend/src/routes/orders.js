const router = require('express').Router();
const Order = require('../models/Order');
const httpError = require('../httpError');
const { requireAuth } = require('../auth');

// Declared before /:id so "mine" is not read as an order id
router.get('/mine', requireAuth, async (req, res) => {
  res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).select('-cart'));
});

router.get('/:id', async (req, res) => {
  const order = await Order.findById(req.params.id).select('-cart');
  if (!order) throw httpError(404, 'Order not found');
  res.json(order);
});

module.exports = router;
