const router = require('express').Router();
const Order = require('../models/Order');
const httpError = require('../httpError');

router.get('/:id', async (req, res) => {
  const order = await Order.findById(req.params.id).select('-cart');
  if (!order) throw httpError(404, 'Order not found');
  res.json(order);
});

module.exports = router;
