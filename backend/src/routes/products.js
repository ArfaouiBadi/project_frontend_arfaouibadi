const router = require('express').Router();
const Product = require('../models/Product');
const httpError = require('../httpError');

router.get('/', async (req, res) => {
  const filter = req.query.category ? { category: String(req.query.category) } : {};
  res.json(await Product.find(filter).sort({ name: 1 }));
});

router.get('/:id', async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Product not found');
  res.json(product);
});

module.exports = router;
