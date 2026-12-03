const router = require('express').Router();
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const getStripe = require('../stripe');
const httpError = require('../httpError');
const { optionalAuth } = require('../auth');

// Creates a pending order from the cart and a matching Stripe PaymentIntent.
// The amount is always computed server-side from DB prices, never trusted from the client.
router.post('/', optionalAuth, async (req, res) => {
  const cart = await Cart.findById(req.body.cartId).populate('items.product');
  if (!cart || cart.items.length === 0) throw httpError(400, 'Cart is empty');

  const items = cart.items.map(({ product, quantity }) => {
    if (!product) throw httpError(400, 'A product in the cart no longer exists');
    if (quantity > product.stock) throw httpError(409, `Not enough stock for "${product.name}"`);
    return { product: product._id, name: product.name, price: product.price, quantity };
  });
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const order = await Order.create({ items, total, cart: cart._id, user: req.user?._id });

  try {
    const intent = await getStripe().paymentIntents.create({
      amount: total,
      currency: order.currency,
      automatic_payment_methods: { enabled: true },
      metadata: { orderId: order.id },
    });
    order.paymentIntentId = intent.id;
    await order.save();
    res.status(201).json({ orderId: order.id, clientSecret: intent.client_secret });
  } catch (err) {
    order.status = 'failed';
    await order.save();
    console.error('Stripe PaymentIntent creation failed:', err.message);
    throw httpError(502, 'Le service de paiement est indisponible. Réessayez dans un instant.');
  }
});

module.exports = router;
