require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');
// Real products (names, brands, photos from the DummyJSON dataset) with specs and prices in cents
const products = require('./data/products.json');

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await Product.deleteMany({});
  await Product.insertMany(products);
  console.log(`Seeded ${products.length} products`);
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
