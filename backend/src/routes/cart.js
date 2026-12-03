const router = require('express').Router();
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const httpError = require('../httpError');

async function loadCart(id) {
  const cart = await Cart.findById(id);
  if (!cart) throw httpError(404, 'Cart not found');
  return cart;
}

async function checkQuantity(productId, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) throw httpError(400, 'Quantity must be a positive integer');
  const product = await Product.findById(productId);
  if (!product) throw httpError(404, 'Product not found');
  if (quantity > product.stock) throw httpError(400, `Only ${product.stock} "${product.name}" left in stock`);
}

async function send(res, cart, status = 200) {
  await cart.populate('items.product');
  // A product deleted by an admin populates as null: drop it (persisted on the next save)
  cart.items = cart.items.filter((i) => i.product);
  res.status(status).json(cart);
}

router.post('/', async (req, res) => send(res, await Cart.create({}), 201));

router.get('/:id', async (req, res) => send(res, await loadCart(req.params.id)));

router.post('/:id/items', async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const cart = await loadCart(req.params.id);
  const item = cart.items.find((i) => i.product.equals(productId));
  await checkQuantity(productId, (item?.quantity ?? 0) + quantity);
  if (item) item.quantity += quantity;
  else cart.items.push({ product: productId, quantity });
  await cart.save();
  await send(res, cart);
});

router.patch('/:id/items/:productId', async (req, res) => {
  const cart = await loadCart(req.params.id);
  const item = cart.items.find((i) => i.product.equals(req.params.productId));
  if (!item) throw httpError(404, 'Item not in cart');
  await checkQuantity(req.params.productId, req.body.quantity);
  item.quantity = req.body.quantity;
  await cart.save();
  await send(res, cart);
});

router.delete('/:id/items/:productId', async (req, res) => {
  const cart = await loadCart(req.params.id);
  cart.items = cart.items.filter((i) => !i.product.equals(req.params.productId));
  await cart.save();
  await send(res, cart);
});

module.exports = router;
