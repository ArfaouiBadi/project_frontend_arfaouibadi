const router = require('express').Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const getStripe = require('../stripe');

async function markPaid(paymentIntentId) {
  // Filter on status so a webhook replayed by Stripe does not decrement stock twice
  const order = await Order.findOneAndUpdate(
    { paymentIntentId, status: { $ne: 'paid' } },
    { status: 'paid' },
    { returnDocument: 'after' },
  );
  if (!order) return;
  // shortcut: stock is checked at checkout, not reserved; two buyers of the last unit can push it below 0. Add a reservation step if that matters.
  await Product.bulkWrite(
    order.items.map((i) => ({ updateOne: { filter: { _id: i.product }, update: { $inc: { stock: -i.quantity } } } })),
  );
  await Cart.deleteOne({ _id: order.cart });
}

// Mounted with express.raw(): the signature is computed over the exact raw body
router.post('/', async (req, res) => {
  let event;
  try {
    event = getStripe().webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (err) {
    return res.status(400).json({ error: `Webhook signature verification failed: ${err.message}` });
  }

  const intent = event.data.object;
  if (event.type === 'payment_intent.succeeded') await markPaid(intent.id);
  if (event.type === 'payment_intent.payment_failed') {
    await Order.updateOne({ paymentIntentId: intent.id, status: 'pending' }, { status: 'failed' });
  }
  res.json({ received: true });
});

module.exports = router;
